import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { eq } from 'drizzle-orm';
import { Effect } from 'effect';
import {
  adminExtraSessionSchema,
  adminManualAttendanceSchema,
  checkinInputSchema,
  leaderboardPeriodSchema,
  reactionToggleInputSchema,
  retrospectiveInputSchema,
} from '../../shared/schemas';
import { requireAdmin, requireAuth, type AppVariables } from '../auth/middleware';
import { createDb } from '../db';
import { appSettings, attendances, sessions } from '../db/schema';
import { createProductionLayer } from '../domain/d1Layer';
import {
  buildLeaderboard,
  calculateStreaks,
  ensureTodaySession,
  evaluateUserBadges,
  performCheckin,
  performRetrospective,
  performToggleReaction,
  toKstParts,
} from '../domain/mogakko';
import { AttendanceRepository } from '../domain/services';
import type { Env } from '../env';

async function loadInviteSettings(env: Env) {
  const db = createDb(env.DB);
  const rows = await db.select().from(appSettings);
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    inviteCode: map.get('invite_code') ?? 'VIBE2026',
    allowNewSignups: (map.get('allow_new_signups') ?? 'true') === 'true',
  };
}

async function setAppSetting(env: Env, key: string, value: string) {
  const db = createDb(env.DB);
  const now = new Date().toISOString();
  await db
    .insert(appSettings)
    .values({ key, value, updatedAt: now })
    .onConflictDoUpdate({ target: appSettings.key, set: { value, updatedAt: now } });
}

export const apiRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>()
  .use('*', requireAuth)

  // 전체 앱 부트스트랩 데이터 조회 (오늘 세션, 멤버, 최근 세션, 출석, 리액션, 설정)
  .get('/bootstrap', async (c) => {
    const layer = createProductionLayer(c.env);
    const kst = toKstParts(new Date());

    const data = await Effect.runPromise(
      Effect.gen(function* () {
        yield* ensureTodaySession;
        const repo = yield* AttendanceRepository;
        const [users, allSessions, allAttendances, allReactions] = yield* Effect.all([
          repo.listUsers(),
          repo.listSessions(),
          repo.listAttendances(),
          repo.listReactions(),
        ]);
        return { users, sessions: allSessions, attendances: allAttendances, reactions: allReactions };
      }).pipe(Effect.provide(layer))
    );

    const settings = await loadInviteSettings(c.env);
    return c.json({
      todayDate: kst.dateStr,
      ...data,
      settings,
    });
  })

  // 체크인 등록 / 수정
  .post('/checkins', zValidator('json', checkinInputSchema), async (c) => {
    const user = c.get('user');
    const { goalText } = c.req.valid('json');
    const layer = createProductionLayer(c.env);
    // 로컬 개발 시 시간대 상관없이 테스트할 수 있도록 GITHUB_CLIENT_ID 설정 여부에 따라 시간 엄격 체크
    const enforceWindow = Boolean(c.env.GITHUB_CLIENT_ID);

    const result = await Effect.runPromise(
      performCheckin(user, goalText, enforceWindow).pipe(
        Effect.provide(layer),
        Effect.map((attendance) => ({ ok: true as const, attendance })),
        Effect.catch((err) =>
          Effect.succeed({ ok: false as const, errorTag: err._tag, message: String(err) })
        )
      )
    );

    if (!result.ok) {
      const status = result.errorTag === 'DatabaseError' ? 500 : 400;
      return c.json({ error: result.message, code: result.errorTag }, status);
    }

    return c.json({ attendance: result.attendance });
  })

  // 선택 회고 등록 / 수정
  .post('/retrospectives', zValidator('json', retrospectiveInputSchema), async (c) => {
    const user = c.get('user');
    const { retrospectiveText, retrospectiveUrl } = c.req.valid('json');
    const layer = createProductionLayer(c.env);

    const result = await Effect.runPromise(
      performRetrospective(user, retrospectiveText, retrospectiveUrl).pipe(
        Effect.provide(layer),
        Effect.map((attendance) => ({ ok: true as const, attendance })),
        Effect.catch((err) =>
          Effect.succeed({ ok: false as const, errorTag: err._tag, message: String(err) })
        )
      )
    );

    if (!result.ok) {
      return c.json({ error: result.message, code: result.errorTag }, 400);
    }

    return c.json({ attendance: result.attendance });
  })

  // 이모지 리액션 토글
  .post('/reactions/toggle', zValidator('json', reactionToggleInputSchema), async (c) => {
    const user = c.get('user');
    const { attendanceId, emoji } = c.req.valid('json');
    const layer = createProductionLayer(c.env);
    const kst = toKstParts(new Date());

    const result = await Effect.runPromise(
      performToggleReaction(user, attendanceId, emoji, kst.dateStr).pipe(Effect.provide(layer))
    );
    return c.json(result);
  })

  // 리더보드 조회
  .get('/leaderboard', async (c) => {
    const period = leaderboardPeriodSchema.parse(c.req.query('period') ?? 'month');
    const layer = createProductionLayer(c.env);
    const kst = toKstParts(new Date());

    const rows = await Effect.runPromise(
      Effect.gen(function* () {
        const repo = yield* AttendanceRepository;
        const [users, allSessions, allAttendances] = yield* Effect.all([
          repo.listUsers(),
          repo.listSessions(),
          repo.listAttendances(),
        ]);
        return buildLeaderboard(users, allSessions, allAttendances, period, kst.dateStr);
      }).pipe(Effect.provide(layer))
    );

    return c.json({ period, rows });
  })

  // 멤버 프로필 통계 조회
  .get('/members/:username', async (c) => {
    const username = c.req.param('username');
    const layer = createProductionLayer(c.env);
    const kst = toKstParts(new Date());

    const profile = await Effect.runPromise(
      Effect.gen(function* () {
        const repo = yield* AttendanceRepository;
        const [users, allSessions, allAttendances, allReactions] = yield* Effect.all([
          repo.listUsers(),
          repo.listSessions(),
          repo.listAttendances(),
          repo.listReactions(),
        ]);
        const member = users.find((u) => u.username === username);
        if (!member) return null;
        return {
          member,
          streaks: calculateStreaks(allSessions, allAttendances, member.id, kst.dateStr),
          badges: evaluateUserBadges(allSessions, allAttendances, allReactions, member.id, kst.dateStr),
        };
      }).pipe(Effect.provide(layer))
    );

    if (!profile) return c.json({ error: '멤버를 찾을 수 없습니다.' }, 404);
    return c.json(profile);
  })

  // --- 운영자 전용 API ---
  .post('/admin/sessions/:sessionId/toggle-cancel', requireAdmin, async (c) => {
    const sessionId = c.req.param('sessionId');
    const db = createDb(c.env.DB);
    const existing = await db.select().from(sessions).where(eq(sessions.id, sessionId)).limit(1);
    const target = existing[0];
    if (!target) return c.json({ error: '세션을 찾을 수 없습니다.' }, 404);

    const nextStatus = target.status === 'scheduled' ? 'cancelled' : 'scheduled';
    const nextNote = nextStatus === 'cancelled' ? '운영자 휴강 처리 (스트릭 유지)' : null;
    await db
      .update(sessions)
      .set({ status: nextStatus, note: nextNote })
      .where(eq(sessions.id, sessionId));

    return c.json({ id: sessionId, status: nextStatus, note: nextNote });
  })

  .post('/admin/sessions/extra', requireAdmin, zValidator('json', adminExtraSessionSchema), async (c) => {
    const { sessionDate, note } = c.req.valid('json');
    const db = createDb(c.env.DB);
    const existing = await db
      .select()
      .from(sessions)
      .where(eq(sessions.sessionDate, sessionDate))
      .limit(1);
    if (existing[0]) {
      return c.json({ error: '해당 날짜에 이미 세션이 등록되어 있습니다.' }, 409);
    }

    const extra = {
      id: `s-${sessionDate}`,
      sessionDate,
      startsAt: '20:00',
      endsAt: '22:00',
      checkinOpensAt: '19:50',
      status: 'scheduled' as const,
      isExtra: true,
      note: note || '임시 보강 세션',
    };
    await db.insert(sessions).values(extra);
    return c.json({ session: extra }, 201);
  })

  .post('/admin/invite-code/regenerate', requireAdmin, async (c) => {
    const suffix = crypto.randomUUID().slice(0, 4).toUpperCase();
    const nextCode = `VIBE-${suffix}`;
    await setAppSetting(c.env, 'invite_code', nextCode);
    return c.json({ inviteCode: nextCode });
  })

  .post('/admin/signups/toggle', requireAdmin, async (c) => {
    const current = await loadInviteSettings(c.env);
    const next = !current.allowNewSignups;
    await setAppSetting(c.env, 'allow_new_signups', String(next));
    return c.json({ allowNewSignups: next });
  })

  .post('/admin/attendances', requireAdmin, zValidator('json', adminManualAttendanceSchema), async (c) => {
    const { sessionId, userId, goalText } = c.req.valid('json');
    const db = createDb(c.env.DB);
    const sessionRows = await db.select().from(sessions).where(eq(sessions.id, sessionId)).limit(1);
    const session = sessionRows[0];
    if (!session) return c.json({ error: '세션을 찾을 수 없습니다.' }, 404);

    const record = {
      id: `a-${session.sessionDate}-${userId}`,
      sessionId,
      userId,
      goalText: goalText || '(운영자 수동 출석 보정)',
      checkedInAt: `${session.sessionDate}T20:00:00+09:00`,
    };
    await db.insert(attendances).values(record).onConflictDoNothing();
    return c.json({ attendance: record }, 201);
  })

  .delete('/admin/attendances/:attendanceId', requireAdmin, async (c) => {
    const attendanceId = c.req.param('attendanceId');
    const db = createDb(c.env.DB);
    await db.delete(attendances).where(eq(attendances.id, attendanceId));
    return c.json({ ok: true });
  });

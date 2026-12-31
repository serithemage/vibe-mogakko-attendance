import { Effect } from 'effect';
import { BADGE_DEFINITIONS } from '../../shared/badges';
import type {
  Attendance,
  BadgeDefinition,
  Reaction,
  ReactionEmoji,
  Session,
  User,
} from '../../shared/types';
import {
  CheckinRequiredError,
  CheckinWindowClosedError,
  RetrospectiveWindowClosedError,
  SessionCancelledError,
  SessionNotFoundError,
} from './errors';
import { AttendanceRepository, ClockService, SessionRoomNotifier } from './services';

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export interface KstNow {
  dateStr: string; // YYYY-MM-DD
  timeStr: string; // HH:MM
  minutesOfDay: number;
  dayOfWeek: number; // 0=일, 2=화, 4=목, 6=토
  isoString: string;
}

export function toKstParts(date: Date): KstNow {
  const kst = new Date(date.getTime() + KST_OFFSET_MS);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, '0');
  const d = String(kst.getUTCDate()).padStart(2, '0');
  const hh = kst.getUTCHours();
  const mm = kst.getUTCMinutes();
  return {
    dateStr: `${y}-${m}-${d}`,
    timeStr: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
    minutesOfDay: hh * 60 + mm,
    dayOfWeek: kst.getUTCDay(),
    isoString: date.toISOString(),
  };
}

export function isRegularMogakkoDay(dayOfWeek: number): boolean {
  // 매주 화(2), 목(4), 토(6)
  return dayOfWeek === 2 || dayOfWeek === 4 || dayOfWeek === 6;
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

// --- 순수 통계 함수 (스트릭, 배지, 리더보드) ---

export function calculateStreaks(
  sessions: Session[],
  attendances: Attendance[],
  userId: string,
  todayDateKst: string
): { current: number; longest: number } {
  // 휴강(cancelled) 세션은 제외하므로 휴강일이 끼어 있어도 스트릭이 유지됨
  const validSessions = sessions
    .filter((s) => s.status === 'scheduled' && s.sessionDate <= todayDateKst)
    .sort((a, b) => a.sessionDate.localeCompare(b.sessionDate));

  const attendedSet = new Set(
    attendances.filter((a) => a.userId === userId).map((a) => a.sessionId)
  );

  let longest = 0;
  let running = 0;

  for (const s of validSessions) {
    if (attendedSet.has(s.id)) {
      running += 1;
      if (running > longest) longest = running;
    } else if (s.sessionDate !== todayDateKst) {
      running = 0;
    }
  }

  let current = 0;
  for (let i = validSessions.length - 1; i >= 0; i--) {
    const s = validSessions[i];
    if (attendedSet.has(s.id)) {
      current += 1;
    } else if (s.sessionDate === todayDateKst) {
      continue;
    } else {
      break;
    }
  }

  return { current, longest };
}

export function evaluateUserBadges(
  sessions: Session[],
  attendances: Attendance[],
  reactions: Reaction[],
  userId: string,
  todayDateKst: string
): Array<BadgeDefinition & { earned: boolean }> {
  const userAttendances = attendances.filter((a) => a.userId === userId);
  const totalCount = userAttendances.length;
  const retroCount = userAttendances.filter((a) => Boolean(a.retrospectiveText)).length;
  const streaks = calculateStreaks(sessions, attendances, userId, todayDateKst);
  const reactionsGiven = reactions.filter((r) => r.userId === userId).length;

  // 특정 월의 열린 세션 100% 출석 여부 체크 (최소 1회 이상 열린 월 대상)
  const scheduledByMonth = new Map<string, Session[]>();
  for (const s of sessions) {
    if (s.status !== 'scheduled' || s.sessionDate > todayDateKst) continue;
    const ym = s.sessionDate.slice(0, 7);
    const list = scheduledByMonth.get(ym) ?? [];
    list.push(s);
    scheduledByMonth.set(ym, list);
  }
  const attendedSet = new Set(userAttendances.map((a) => a.sessionId));
  let monthlyPerfect = false;
  for (const [, monthSessions] of scheduledByMonth) {
    if (monthSessions.length >= 4 && monthSessions.every((s) => attendedSet.has(s.id))) {
      monthlyPerfect = true;
      break;
    }
  }

  const checks: Record<string, boolean> = {
    first_step: totalCount >= 1,
    streak_3: streaks.longest >= 3,
    streak_6: streaks.longest >= 6,
    streak_12: streaks.longest >= 12,
    total_10: totalCount >= 10,
    total_30: totalCount >= 30,
    monthly_perfect: monthlyPerfect,
    retro_10: retroCount >= 10,
    cheer_30: reactionsGiven >= 30,
  };

  return BADGE_DEFINITIONS.map((b) => ({
    ...b,
    earned: Boolean(checks[b.code]),
  }));
}

export function buildLeaderboard(
  users: User[],
  sessions: Session[],
  attendances: Attendance[],
  period: 'week' | 'month' | 'all',
  todayDateKst: string
) {
  const todayUtc = new Date(`${todayDateKst}T00:00:00Z`);
  const weekStartUtc = new Date(todayUtc);
  weekStartUtc.setUTCDate(weekStartUtc.getUTCDate() - weekStartUtc.getUTCDay()); // 일요일 시작
  const weekStartStr = weekStartUtc.toISOString().slice(0, 10);
  const currentMonthPrefix = todayDateKst.slice(0, 7);

  const validSessions = sessions.filter((s) => {
    if (s.status !== 'scheduled' || s.sessionDate > todayDateKst) return false;
    if (period === 'week') return s.sessionDate >= weekStartStr;
    if (period === 'month') return s.sessionDate.startsWith(currentMonthPrefix);
    return true;
  });

  const sessionIds = new Set(validSessions.map((s) => s.id));
  const totalSessions = validSessions.length;

  return users
    .map((user) => {
      const atts = attendances.filter((a) => a.userId === user.id && sessionIds.has(a.sessionId));
      const count = atts.length;
      const retroCount = atts.filter((a) => Boolean(a.retrospectiveText)).length;
      const rate = totalSessions > 0 ? Math.round((count / totalSessions) * 100) : 0;
      const streaks = calculateStreaks(sessions, attendances, user.id, todayDateKst);
      return {
        user,
        count,
        retroCount,
        rate,
        currentStreak: streaks.current,
        longestStreak: streaks.longest,
        totalSessions,
      };
    })
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      if (b.retroCount !== a.retroCount) return b.retroCount - a.retroCount;
      return b.longestStreak - a.longestStreak;
    });
}

// --- Effect-TS 도메인 유스케이스 ---

export const ensureTodaySession = Effect.gen(function* () {
  const clock = yield* ClockService;
  const repo = yield* AttendanceRepository;
  const kst = toKstParts(clock.now());

  const existing = yield* repo.findSessionByDate(kst.dateStr);
  if (existing) return existing;

  if (!isRegularMogakkoDay(kst.dayOfWeek)) {
    return undefined;
  }

  return yield* repo.upsertSession({
    id: `s-${kst.dateStr}`,
    sessionDate: kst.dateStr,
    startsAt: '20:00',
    endsAt: '22:00',
    checkinOpensAt: '19:50',
    status: 'scheduled',
    isExtra: false,
  });
});

export const syncUserBadges = (userId: string) =>
  Effect.gen(function* () {
    const clock = yield* ClockService;
    const repo = yield* AttendanceRepository;
    const kst = toKstParts(clock.now());

    const [sessions, attendances, reactions] = yield* Effect.all([
      repo.listSessions(),
      repo.listAttendances(),
      repo.listReactions(),
    ]);

    const evaluated = evaluateUserBadges(sessions, attendances, reactions, userId, kst.dateStr);
    for (const b of evaluated) {
      if (b.earned) {
        yield* repo.awardBadgeIfMissing(userId, b.code, kst.isoString);
      }
    }
  });

export const performCheckin = (user: User, goalText: string, enforceTimeWindow = true) =>
  Effect.gen(function* () {
    const clock = yield* ClockService;
    const repo = yield* AttendanceRepository;
    const notifier = yield* SessionRoomNotifier;
    const kst = toKstParts(clock.now());

    const session = yield* ensureTodaySession;
    if (!session) {
      return yield* Effect.fail(new SessionNotFoundError({ sessionDate: kst.dateStr }));
    }
    if (session.status === 'cancelled') {
      return yield* Effect.fail(
        new SessionCancelledError({ sessionDate: session.sessionDate, note: session.note })
      );
    }

    if (enforceTimeWindow) {
      const openMin = parseMinutes(session.checkinOpensAt);
      const endMin = parseMinutes(session.endsAt);
      if (kst.minutesOfDay < openMin || kst.minutesOfDay > endMin) {
        return yield* Effect.fail(
          new CheckinWindowClosedError({
            sessionDate: session.sessionDate,
            currentTimeKst: kst.timeStr,
            allowedRange: `${session.checkinOpensAt}~${session.endsAt}`,
          })
        );
      }
    }

    const existing = yield* repo.findAttendance(session.id, user.id);
    const saved = yield* repo.upsertAttendance({
      id: existing?.id ?? `a-${session.sessionDate}-${user.id}`,
      sessionId: session.id,
      userId: user.id,
      goalText: goalText.trim(),
      retrospectiveText: existing?.retrospectiveText,
      retrospectiveUrl: existing?.retrospectiveUrl,
      checkedInAt: existing?.checkedInAt ?? kst.isoString,
      checkedOutAt: existing?.checkedOutAt,
    });

    yield* syncUserBadges(user.id);
    yield* notifier.notifyFeedUpdated(session.sessionDate, 'checkin', user.displayName);

    return saved;
  });

export const performRetrospective = (
  user: User,
  retrospectiveText: string,
  retrospectiveUrl?: string
) =>
  Effect.gen(function* () {
    const clock = yield* ClockService;
    const repo = yield* AttendanceRepository;
    const notifier = yield* SessionRoomNotifier;
    const kst = toKstParts(clock.now());

    const session = yield* repo.findSessionByDate(kst.dateStr);
    if (!session) {
      return yield* Effect.fail(new SessionNotFoundError({ sessionDate: kst.dateStr }));
    }

    const existing = yield* repo.findAttendance(session.id, user.id);
    if (!existing) {
      return yield* Effect.fail(new CheckinRequiredError({ sessionDate: session.sessionDate }));
    }

    // 당일 23:59 KST까지 작성 가능 (sessionDate가 오늘과 다르면 마감)
    if (session.sessionDate !== kst.dateStr) {
      return yield* Effect.fail(
        new RetrospectiveWindowClosedError({ sessionDate: session.sessionDate })
      );
    }

    const saved = yield* repo.upsertAttendance({
      ...existing,
      retrospectiveText: retrospectiveText.trim(),
      retrospectiveUrl: retrospectiveUrl?.trim() || undefined,
      checkedOutAt: kst.isoString,
    });

    yield* syncUserBadges(user.id);
    yield* notifier.notifyFeedUpdated(session.sessionDate, 'retrospective', user.displayName);

    return saved;
  });

export const performToggleReaction = (
  user: User,
  attendanceId: string,
  emoji: ReactionEmoji,
  sessionDate: string
) =>
  Effect.gen(function* () {
    const repo = yield* AttendanceRepository;
    const notifier = yield* SessionRoomNotifier;

    const result = yield* repo.toggleReaction(attendanceId, user.id, emoji);
    yield* syncUserBadges(user.id);
    yield* notifier.notifyFeedUpdated(sessionDate, 'reaction', user.displayName, emoji);
    return result;
  });

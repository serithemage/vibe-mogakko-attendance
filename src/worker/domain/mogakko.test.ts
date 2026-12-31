import { Effect, Exit, Layer } from 'effect';
import { describe, expect, it } from 'vitest';
import type { Attendance, Reaction, Session, User } from '../../shared/types';
import {
  buildLeaderboard,
  calculateStreaks,
  evaluateUserBadges,
  performCheckin,
  performRetrospective,
} from './mogakko';
import {
  AttendanceRepository,
  ClockService,
  SessionRoomNotifier,
  type AttendanceRepositoryShape,
} from './services';

const testUser: User = {
  id: 'u-1',
  githubId: '10001',
  username: 'serithemage',
  displayName: '정동현',
  avatarUrl: 'https://example.com/a.png',
  role: 'admin',
  createdAt: '2026-12-01T00:00:00Z',
};

function makeInMemoryLayer(opts: {
  nowIso: string;
  initialSessions?: Session[];
  initialAttendances?: Attendance[];
}) {
  const sessions = [...(opts.initialSessions ?? [])];
  const attendances = [...(opts.initialAttendances ?? [])];
  const reactions: Reaction[] = [];
  const awardedBadges: string[] = [];
  const notifications: string[] = [];

  const repo: AttendanceRepositoryShape = {
    listUsers: () => Effect.succeed([testUser]),
    listSessions: () => Effect.succeed([...sessions]),
    findSessionByDate: (date) =>
      Effect.succeed(sessions.find((s) => s.sessionDate === date)),
    upsertSession: (session) => {
      const idx = sessions.findIndex((s) => s.id === session.id);
      if (idx >= 0) sessions[idx] = session;
      else sessions.push(session);
      return Effect.succeed(session);
    },
    listAttendances: () => Effect.succeed([...attendances]),
    findAttendance: (sessionId, userId) =>
      Effect.succeed(
        attendances.find((a) => a.sessionId === sessionId && a.userId === userId)
      ),
    upsertAttendance: (attendance) => {
      const idx = attendances.findIndex((a) => a.id === attendance.id);
      if (idx >= 0) attendances[idx] = attendance;
      else attendances.push(attendance);
      return Effect.succeed(attendance);
    },
    listReactions: () => Effect.succeed([...reactions]),
    toggleReaction: () => Effect.succeed({ added: true }),
    awardBadgeIfMissing: (_userId, badgeCode) => {
      if (!awardedBadges.includes(badgeCode)) awardedBadges.push(badgeCode);
      return Effect.void;
    },
  };

  const layer = Layer.mergeAll(
    Layer.succeed(ClockService, { now: () => new Date(opts.nowIso) }),
    Layer.succeed(AttendanceRepository, repo),
    Layer.succeed(SessionRoomNotifier, {
      notifyFeedUpdated: (date, reason) => {
        notifications.push(`${date}:${reason}`);
        return Effect.void;
      },
    })
  );

  return { layer, awardedBadges, notifications };
}

describe('Effect-TS 모각코 도메인 엔진', () => {
  it('KST 19:49 (허용 시간 전)에는 체크인이 CheckinWindowClosedError로 거절된다', async () => {
    // 2026-12-31 목요일 19:49 KST
    const { layer } = makeInMemoryLayer({ nowIso: '2026-12-31T19:49:00+09:00' });
    const exit = await Effect.runPromiseExit(
      performCheckin(testUser, '오늘 작업').pipe(Effect.provide(layer))
    );
    expect(Exit.isFailure(exit)).toBe(true);
    if (Exit.isFailure(exit)) {
      expect(String(exit.cause)).toContain('CheckinWindowClosedError');
    }
  });

  it('KST 19:50~22:00 사이 화/목/토 정기 세션에 체크인하면 출석 인정 + 첫 발걸음 배지 + 실시간 알림이 동작한다', async () => {
    const { layer, awardedBadges, notifications } = makeInMemoryLayer({
      nowIso: '2026-12-31T19:50:00+09:00',
    });
    const saved = await Effect.runPromise(
      performCheckin(testUser, 'Effect-TS 단위 테스트 작성').pipe(Effect.provide(layer))
    );
    expect(saved.goalText).toBe('Effect-TS 단위 테스트 작성');
    expect(awardedBadges).toContain('first_step');
    expect(notifications).toEqual(['2026-12-31:checkin']);
  });

  it('정기 요일(화/목/토)이 아닌 날에는 SessionNotFoundError를 반환한다', async () => {
    // 2026-12-30 수요일 20:00 KST
    const { layer } = makeInMemoryLayer({ nowIso: '2026-12-30T20:00:00+09:00' });
    const exit = await Effect.runPromiseExit(
      performCheckin(testUser, '수요일 체크인 시도').pipe(Effect.provide(layer))
    );
    expect(Exit.isFailure(exit)).toBe(true);
    if (Exit.isFailure(exit)) {
      expect(String(exit.cause)).toContain('SessionNotFoundError');
    }
  });

  it('휴강 처리된 세션에는 SessionCancelledError를 반환한다', async () => {
    const { layer } = makeInMemoryLayer({
      nowIso: '2026-12-24T20:00:00+09:00',
      initialSessions: [
        {
          id: 's-2026-12-24',
          sessionDate: '2026-12-24',
          startsAt: '20:00',
          endsAt: '22:00',
          checkinOpensAt: '19:50',
          status: 'cancelled',
          isExtra: false,
          note: '크리스마스 이브 휴강',
        },
      ],
    });
    const exit = await Effect.runPromiseExit(
      performCheckin(testUser, '휴강일 체크인').pipe(Effect.provide(layer))
    );
    expect(Exit.isFailure(exit)).toBe(true);
    if (Exit.isFailure(exit)) {
      expect(String(exit.cause)).toContain('SessionCancelledError');
    }
  });

  it('체크인 완료 후 22:30 KST(당일 23:59 이내)에 선택 회고를 저장할 수 있다', async () => {
    const { layer } = makeInMemoryLayer({
      nowIso: '2026-12-31T22:30:00+09:00',
      initialSessions: [
        {
          id: 's-2026-12-31',
          sessionDate: '2026-12-31',
          startsAt: '20:00',
          endsAt: '22:00',
          checkinOpensAt: '19:50',
          status: 'scheduled',
          isExtra: false,
        },
      ],
      initialAttendances: [
        {
          id: 'a-2026-12-31-u-1',
          sessionId: 's-2026-12-31',
          userId: 'u-1',
          goalText: '작업 시작',
          checkedInAt: '2026-12-31T20:00:00+09:00',
        },
      ],
    });

    const saved = await Effect.runPromise(
      performRetrospective(testUser, '깔끔하게 완료!', 'https://github.com/serithemage/demo').pipe(
        Effect.provide(layer)
      )
    );
    expect(saved.retrospectiveText).toBe('깔끔하게 완료!');
    expect(saved.retrospectiveUrl).toBe('https://github.com/serithemage/demo');
  });

  it('휴강일이 중간에 끼어 있어도 연속 출석 스트릭이 끊기지 않고 유지된다', () => {
    const sessions: Session[] = [
      { id: 's-1', sessionDate: '2026-12-22', startsAt: '20:00', endsAt: '22:00', checkinOpensAt: '19:50', status: 'scheduled', isExtra: false },
      { id: 's-2', sessionDate: '2026-12-24', startsAt: '20:00', endsAt: '22:00', checkinOpensAt: '19:50', status: 'cancelled', isExtra: false, note: '휴강' },
      { id: 's-3', sessionDate: '2026-12-26', startsAt: '20:00', endsAt: '22:00', checkinOpensAt: '19:50', status: 'scheduled', isExtra: false },
      { id: 's-4', sessionDate: '2026-12-29', startsAt: '20:00', endsAt: '22:00', checkinOpensAt: '19:50', status: 'scheduled', isExtra: false },
    ];
    const attendances: Attendance[] = [
      { id: 'a-1', sessionId: 's-1', userId: 'u-1', goalText: '1', checkedInAt: '2026-12-22T20:00:00+09:00' },
      { id: 'a-3', sessionId: 's-3', userId: 'u-1', goalText: '2', checkedInAt: '2026-12-26T20:00:00+09:00' },
      { id: 'a-4', sessionId: 's-4', userId: 'u-1', goalText: '3', checkedInAt: '2026-12-29T20:00:00+09:00' },
    ];

    const streaks = calculateStreaks(sessions, attendances, 'u-1', '2026-12-31');
    expect(streaks).toEqual({ current: 3, longest: 3 });

    const badges = evaluateUserBadges(sessions, attendances, [], 'u-1', '2026-12-31');
    expect(badges.find((b) => b.code === 'streak_3')?.earned).toBe(true);
  });

  it('리더보드는 출석 횟수가 같으면 회고 작성 수가 많은 멤버를 상위에 정렬한다', () => {
    const u2: User = { ...testUser, id: 'u-2', username: 'member2', displayName: '멤버2' };
    const sessions: Session[] = [
      { id: 's-1', sessionDate: '2026-12-29', startsAt: '20:00', endsAt: '22:00', checkinOpensAt: '19:50', status: 'scheduled', isExtra: false },
    ];
    const attendances: Attendance[] = [
      { id: 'a-1', sessionId: 's-1', userId: 'u-1', goalText: '1', checkedInAt: '2026-12-29T20:00:00+09:00' },
      { id: 'a-2', sessionId: 's-1', userId: 'u-2', goalText: '2', retrospectiveText: '회고 완료', checkedInAt: '2026-12-29T20:00:00+09:00' },
    ];

    const board = buildLeaderboard([testUser, u2], sessions, attendances, 'month', '2026-12-31');
    expect(board[0].user.id).toBe('u-2');
    expect(board[1].user.id).toBe('u-1');
  });
});

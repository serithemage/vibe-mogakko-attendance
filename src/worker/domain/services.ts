import { Context, type Effect } from 'effect';
import type {
  Attendance,
  Reaction,
  ReactionEmoji,
  Session,
  User,
} from '../../shared/types';
import type { DatabaseError } from './errors';

export interface ClockServiceShape {
  now: () => Date;
}

export class ClockService extends Context.Service<ClockService, ClockServiceShape>()(
  'ClockService'
) {}

export interface AttendanceRepositoryShape {
  listUsers: () => Effect.Effect<User[], DatabaseError>;
  listSessions: () => Effect.Effect<Session[], DatabaseError>;
  findSessionByDate: (date: string) => Effect.Effect<Session | undefined, DatabaseError>;
  upsertSession: (session: Session) => Effect.Effect<Session, DatabaseError>;
  listAttendances: () => Effect.Effect<Attendance[], DatabaseError>;
  findAttendance: (
    sessionId: string,
    userId: string
  ) => Effect.Effect<Attendance | undefined, DatabaseError>;
  upsertAttendance: (attendance: Attendance) => Effect.Effect<Attendance, DatabaseError>;
  listReactions: () => Effect.Effect<Reaction[], DatabaseError>;
  toggleReaction: (
    attendanceId: string,
    userId: string,
    emoji: ReactionEmoji
  ) => Effect.Effect<{ added: boolean }, DatabaseError>;
  awardBadgeIfMissing: (
    userId: string,
    badgeCode: string,
    awardedAt: string
  ) => Effect.Effect<void, DatabaseError>;
}

export class AttendanceRepository extends Context.Service<
  AttendanceRepository,
  AttendanceRepositoryShape
>()('AttendanceRepository') {}

export interface SessionRoomNotifierShape {
  notifyFeedUpdated: (
    sessionDate: string,
    reason: 'checkin' | 'retrospective' | 'reaction' | 'session_changed',
    actorName?: string,
    emoji?: ReactionEmoji
  ) => Effect.Effect<void>;
}

export class SessionRoomNotifier extends Context.Service<
  SessionRoomNotifier,
  SessionRoomNotifierShape
>()('SessionRoomNotifier') {}

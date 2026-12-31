import { and, eq } from 'drizzle-orm';
import { Effect, Layer } from 'effect';
import type { Attendance, Reaction, ReactionEmoji, Session, User } from '../../shared/types';
import { createDb } from '../db';
import { attendances, reactions, sessions, userBadges, users } from '../db/schema';
import type { Env } from '../env';
import { DatabaseError } from './errors';
import {
  AttendanceRepository,
  ClockService,
  SessionRoomNotifier,
  type AttendanceRepositoryShape,
} from './services';

function tryDb<A>(fn: () => Promise<A>, message: string): Effect.Effect<A, DatabaseError> {
  return Effect.tryPromise({
    try: fn,
    catch: (cause) => new DatabaseError({ message, cause }),
  });
}

export function createProductionLayer(env: Env) {
  const db = createDb(env.DB);

  const repo: AttendanceRepositoryShape = {
    listUsers: () =>
      tryDb(async () => {
        const rows = await db.select().from(users);
        return rows.map<User>((r) => ({
          id: r.id,
          githubId: r.githubId,
          username: r.username,
          displayName: r.displayName,
          avatarUrl: r.avatarUrl,
          role: r.role,
          createdAt: r.createdAt,
        }));
      }, 'Failed to list users'),

    listSessions: () =>
      tryDb(async () => {
        const rows = await db.select().from(sessions);
        return rows.map<Session>((r) => ({
          id: r.id,
          sessionDate: r.sessionDate,
          startsAt: r.startsAt,
          endsAt: r.endsAt,
          checkinOpensAt: r.checkinOpensAt,
          status: r.status,
          isExtra: r.isExtra,
          note: r.note ?? undefined,
        }));
      }, 'Failed to list sessions'),

    findSessionByDate: (date) =>
      tryDb(async () => {
        const rows = await db
          .select()
          .from(sessions)
          .where(eq(sessions.sessionDate, date))
          .limit(1);
        const r = rows[0];
        if (!r) return undefined;
        return {
          id: r.id,
          sessionDate: r.sessionDate,
          startsAt: r.startsAt,
          endsAt: r.endsAt,
          checkinOpensAt: r.checkinOpensAt,
          status: r.status,
          isExtra: r.isExtra,
          note: r.note ?? undefined,
        };
      }, 'Failed to find session by date'),

    upsertSession: (session) =>
      tryDb(async () => {
        await db
          .insert(sessions)
          .values({
            id: session.id,
            sessionDate: session.sessionDate,
            startsAt: session.startsAt,
            endsAt: session.endsAt,
            checkinOpensAt: session.checkinOpensAt,
            status: session.status,
            isExtra: session.isExtra,
            note: session.note ?? null,
          })
          .onConflictDoUpdate({
            target: sessions.id,
            set: {
              status: session.status,
              note: session.note ?? null,
            },
          });
        return session;
      }, 'Failed to upsert session'),

    listAttendances: () =>
      tryDb(async () => {
        const rows = await db.select().from(attendances);
        return rows.map<Attendance>((r) => ({
          id: r.id,
          sessionId: r.sessionId,
          userId: r.userId,
          goalText: r.goalText,
          retrospectiveText: r.retrospectiveText ?? undefined,
          retrospectiveUrl: r.retrospectiveUrl ?? undefined,
          checkedInAt: r.checkedInAt,
          checkedOutAt: r.checkedOutAt ?? undefined,
        }));
      }, 'Failed to list attendances'),

    findAttendance: (sessionId, userId) =>
      tryDb(async () => {
        const rows = await db
          .select()
          .from(attendances)
          .where(and(eq(attendances.sessionId, sessionId), eq(attendances.userId, userId)))
          .limit(1);
        const r = rows[0];
        if (!r) return undefined;
        return {
          id: r.id,
          sessionId: r.sessionId,
          userId: r.userId,
          goalText: r.goalText,
          retrospectiveText: r.retrospectiveText ?? undefined,
          retrospectiveUrl: r.retrospectiveUrl ?? undefined,
          checkedInAt: r.checkedInAt,
          checkedOutAt: r.checkedOutAt ?? undefined,
        };
      }, 'Failed to find attendance'),

    upsertAttendance: (attendance) =>
      tryDb(async () => {
        await db
          .insert(attendances)
          .values({
            id: attendance.id,
            sessionId: attendance.sessionId,
            userId: attendance.userId,
            goalText: attendance.goalText,
            retrospectiveText: attendance.retrospectiveText ?? null,
            retrospectiveUrl: attendance.retrospectiveUrl ?? null,
            checkedInAt: attendance.checkedInAt,
            checkedOutAt: attendance.checkedOutAt ?? null,
          })
          .onConflictDoUpdate({
            target: attendances.id,
            set: {
              goalText: attendance.goalText,
              retrospectiveText: attendance.retrospectiveText ?? null,
              retrospectiveUrl: attendance.retrospectiveUrl ?? null,
              checkedOutAt: attendance.checkedOutAt ?? null,
            },
          });
        return attendance;
      }, 'Failed to upsert attendance'),

    listReactions: () =>
      tryDb(async () => {
        const rows = await db.select().from(reactions);
        return rows.map<Reaction>((r) => ({
          id: r.id,
          attendanceId: r.attendanceId,
          userId: r.userId,
          emoji: r.emoji as ReactionEmoji,
          createdAt: r.createdAt,
        }));
      }, 'Failed to list reactions'),

    toggleReaction: (attendanceId, userId, emoji) =>
      tryDb(async () => {
        const existing = await db
          .select()
          .from(reactions)
          .where(
            and(
              eq(reactions.attendanceId, attendanceId),
              eq(reactions.userId, userId),
              eq(reactions.emoji, emoji)
            )
          )
          .limit(1);

        if (existing[0]) {
          await db.delete(reactions).where(eq(reactions.id, existing[0].id));
          return { added: false };
        }

        await db.insert(reactions).values({
          id: `r-${crypto.randomUUID().slice(0, 10)}`,
          attendanceId,
          userId,
          emoji,
          createdAt: new Date().toISOString(),
        });
        return { added: true };
      }, 'Failed to toggle reaction'),

    awardBadgeIfMissing: (userId, badgeCode, awardedAt) =>
      tryDb(async () => {
        await db
          .insert(userBadges)
          .values({
            id: `ub-${userId}-${badgeCode}`,
            userId,
            badgeCode,
            awardedAt,
          })
          .onConflictDoNothing();
      }, 'Failed to award badge'),
  };

  const notifier = {
    notifyFeedUpdated: (
      sessionDate: string,
      reason: 'checkin' | 'retrospective' | 'reaction' | 'session_changed',
      actorName?: string,
      emoji?: ReactionEmoji
    ) =>
      Effect.tryPromise({
        try: async () => {
          const id = env.SESSION_ROOM.idFromName(sessionDate);
          const stub = env.SESSION_ROOM.get(id);
          await stub.fetch('https://session-room/notify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'feed_updated', reason, actorName, emoji }),
          });
        },
        catch: () => undefined,
      }).pipe(Effect.ignore),
  };

  return Layer.mergeAll(
    Layer.succeed(ClockService, { now: () => new Date() }),
    Layer.succeed(AttendanceRepository, repo),
    Layer.succeed(SessionRoomNotifier, notifier)
  );
}

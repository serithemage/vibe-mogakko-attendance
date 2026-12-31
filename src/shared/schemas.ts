import { z } from 'zod';

export const reactionEmojiSchema = z.enum(['🔥', '👏', '🎉', '🚀', '💡']);

export const checkinInputSchema = z.object({
  goalText: z.string().trim().min(1, '오늘 작업할 내용을 입력해 주세요.').max(500),
});

export const retrospectiveInputSchema = z.object({
  retrospectiveText: z.string().trim().min(1, '회고 내용을 입력해 주세요.').max(1000),
  retrospectiveUrl: z
    .string()
    .trim()
    .url('올바른 URL 형식이 아닙니다.')
    .optional()
    .or(z.literal('')),
});

export const reactionToggleInputSchema = z.object({
  attendanceId: z.string().min(1),
  emoji: reactionEmojiSchema,
});

export const leaderboardPeriodSchema = z.enum(['week', 'month', 'all']).default('month');

export const adminExtraSessionSchema = z.object({
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD 형식이어야 합니다.'),
  note: z.string().trim().max(200).optional(),
});

export const adminManualAttendanceSchema = z.object({
  sessionId: z.string().min(1),
  userId: z.string().min(1),
  goalText: z.string().trim().max(500).optional(),
});

export const devLoginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1)
    .max(39)
    .regex(/^[a-zA-Z0-9-]+$/),
  displayName: z.string().trim().min(1).max(60).optional(),
  email: z.string().trim().email().optional(),
  inviteCode: z.string().trim().optional(),
});

// Durable Object WebSocket 실시간 이벤트 계약 (공유 스키마)
export const presenceUserSchema = z.object({
  id: z.string(),
  username: z.string(),
  displayName: z.string(),
  avatarUrl: z.string(),
});

export const wsServerEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('presence'),
    users: z.array(presenceUserSchema),
  }),
  z.object({
    type: z.literal('feed_updated'),
    reason: z.enum(['checkin', 'retrospective', 'reaction', 'session_changed']),
    actorName: z.string().optional(),
    emoji: reactionEmojiSchema.optional(),
  }),
]);

export type WsServerEvent = z.infer<typeof wsServerEventSchema>;
export type PresenceUser = z.infer<typeof presenceUserSchema>;

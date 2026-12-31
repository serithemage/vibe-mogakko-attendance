// 2단계(백엔드 연동)에서 Zod 스키마로 확장될 공통 도메인 타입입니다.

export type UserRole = 'member' | 'admin';

export interface User {
  id: string;
  githubId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  role: UserRole;
  createdAt: string;
}

export type SessionStatus = 'scheduled' | 'cancelled';

export interface Session {
  id: string;
  sessionDate: string; // YYYY-MM-DD (KST)
  startsAt: string; // e.g. '20:00'
  endsAt: string; // e.g. '22:00'
  checkinOpensAt: string; // e.g. '19:50'
  status: SessionStatus;
  isExtra: boolean;
  note?: string;
}

export type ReactionEmoji = '🔥' | '👏' | '🎉' | '🚀' | '💡';

export const REACTION_EMOJIS: ReactionEmoji[] = ['🔥', '👏', '🎉', '🚀', '💡'];

export interface Reaction {
  id: string;
  attendanceId: string;
  userId: string;
  emoji: ReactionEmoji;
  createdAt: string;
}

export interface Attendance {
  id: string;
  sessionId: string;
  userId: string;
  goalText: string;
  retrospectiveText?: string;
  retrospectiveUrl?: string;
  checkedInAt: string;
  checkedOutAt?: string;
}

export type BadgeCategory = '누적' | '스트릭' | '월간' | '회고' | '커뮤니티';

export interface BadgeDefinition {
  code: string;
  name: string;
  emoji: string;
  category: BadgeCategory;
  description: string;
}

export interface AppSettings {
  inviteCode: string;
  allowNewSignups: boolean;
}

export type Route =
  | { page: 'login' }
  | { page: 'home' }
  | { page: 'leaderboard' }
  | { page: 'profile'; username: string }
  | { page: 'admin' };

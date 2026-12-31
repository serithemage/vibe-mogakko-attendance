import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  githubId: text('github_id').notNull().unique(),
  username: text('username').notNull().unique(),
  displayName: text('display_name').notNull(),
  email: text('email'),
  avatarUrl: text('avatar_url').notNull(),
  role: text('role', { enum: ['member', 'admin'] }).notNull().default('member'),
  createdAt: text('created_at').notNull(),
});

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  sessionDate: text('session_date').notNull().unique(), // YYYY-MM-DD (KST)
  startsAt: text('starts_at').notNull().default('20:00'),
  endsAt: text('ends_at').notNull().default('22:00'),
  checkinOpensAt: text('checkin_opens_at').notNull().default('19:50'),
  status: text('status', { enum: ['scheduled', 'cancelled'] }).notNull().default('scheduled'),
  isExtra: integer('is_extra', { mode: 'boolean' }).notNull().default(false),
  note: text('note'),
});

export const attendances = sqliteTable(
  'attendances',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    goalText: text('goal_text').notNull(),
    retrospectiveText: text('retrospective_text'),
    retrospectiveUrl: text('retrospective_url'),
    checkedInAt: text('checked_in_at').notNull(),
    checkedOutAt: text('checked_out_at'),
  },
  (table) => [uniqueIndex('attendances_session_user_idx').on(table.sessionId, table.userId)]
);

export const reactions = sqliteTable(
  'reactions',
  {
    id: text('id').primaryKey(),
    attendanceId: text('attendance_id')
      .notNull()
      .references(() => attendances.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    emoji: text('emoji', { enum: ['🔥', '👏', '🎉', '🚀', '💡'] }).notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('reactions_attendance_user_emoji_idx').on(
      table.attendanceId,
      table.userId,
      table.emoji
    ),
  ]
);

export const userBadges = sqliteTable(
  'user_badges',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    badgeCode: text('badge_code').notNull(),
    awardedAt: text('awarded_at').notNull(),
    metaJson: text('meta_json'),
  },
  (table) => [uniqueIndex('user_badges_user_code_idx').on(table.userId, table.badgeCode)]
);

export const appSettings = sqliteTable('app_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: text('updated_at').notNull(),
});

import { getCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import { eq } from 'drizzle-orm';
import { createDb } from '../db';
import { users } from '../db/schema';
import type { Env } from '../env';
import { verifyJwt } from './jwt';

export const SESSION_COOKIE_NAME = 'vm_session';

export interface AuthUser {
  id: string;
  githubId: string;
  username: string;
  displayName: string;
  email: string | null;
  avatarUrl: string;
  role: 'member' | 'admin';
  createdAt: string;
}

export type AppVariables = {
  user: AuthUser;
};

export function getJwtSecret(env: Env): string {
  return env.JWT_SECRET || 'dev-local-jwt-secret-change-me-in-production-32chars';
}

export function isAdminAccount(
  env: Env,
  username: string,
  email?: string | null
): boolean {
  const adminUsernames = (env.ADMIN_GITHUB_USERNAMES || 'serithemage')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const adminEmails = (env.ADMIN_EMAILS || 'serithemage@gmail.com')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (adminUsernames.includes(username.toLowerCase())) return true;
  if (email && adminEmails.includes(email.toLowerCase())) return true;
  return false;
}

export async function resolveAuthUser(
  env: Env,
  token: string | undefined
): Promise<AuthUser | null> {
  if (!token) return null;
  const payload = await verifyJwt(token, getJwtSecret(env));
  if (!payload) return null;
  const db = createDb(env.DB);
  const rows = await db.select().from(users).where(eq(users.id, payload.sub)).limit(1);
  return rows[0] ?? null;
}

export const requireAuth = createMiddleware<{ Bindings: Env; Variables: AppVariables }>(
  async (c, next) => {
    const token = getCookie(c, SESSION_COOKIE_NAME);
    const user = await resolveAuthUser(c.env, token);
    if (!user) {
      return c.json({ error: '로그인이 필요합니다.' }, 401);
    }
    c.set('user', user);
    await next();
  }
);

export const requireAdmin = createMiddleware<{ Bindings: Env; Variables: AppVariables }>(
  async (c, next) => {
    const user = c.get('user');
    if (!user || user.role !== 'admin') {
      return c.json({ error: '운영자 권한이 필요합니다.' }, 403);
    }
    await next();
  }
);

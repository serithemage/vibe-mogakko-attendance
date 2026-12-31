import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { zValidator } from '@hono/zod-validator';
import { eq } from 'drizzle-orm';
import { devLoginSchema } from '../../shared/schemas';
import { createDb } from '../db';
import { appSettings, users } from '../db/schema';
import type { Env } from '../env';
import { signJwt } from './jwt';
import {
  getJwtSecret,
  isAdminAccount,
  resolveAuthUser,
  SESSION_COOKIE_NAME,
} from './middleware';

const OAUTH_STATE_COOKIE = 'vm_oauth_state';
const OAUTH_INVITE_COOKIE = 'vm_oauth_invite';

async function getAppInviteSettings(env: Env) {
  const db = createDb(env.DB);
  const rows = await db.select().from(appSettings);
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    inviteCode: map.get('invite_code') ?? 'VIBE2026',
    allowNewSignups: (map.get('allow_new_signups') ?? 'true') === 'true',
  };
}

function cookieOptions(url: string) {
  const isHttps = url.startsWith('https://');
  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'Lax' as const,
    path: '/',
  };
}

export const authRoutes = new Hono<{ Bindings: Env }>()
  .get('/me', async (c) => {
    const token = getCookie(c, SESSION_COOKIE_NAME);
    const user = await resolveAuthUser(c.env, token);
    const oauthConfigured = Boolean(c.env.GITHUB_CLIENT_ID && c.env.GITHUB_CLIENT_SECRET);
    return c.json({ user, oauthConfigured });
  })

  .post('/logout', (c) => {
    deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });
    return c.json({ ok: true });
  })

  .get('/github', (c) => {
    const clientId = c.env.GITHUB_CLIENT_ID;
    if (!clientId) {
      return c.redirect('/?auth_error=github_oauth_not_configured');
    }

    const state = crypto.randomUUID();
    const inviteCode = (c.req.query('code') ?? '').trim();
    const baseOpts = cookieOptions(c.req.url);

    setCookie(c, OAUTH_STATE_COOKIE, state, { ...baseOpts, maxAge: 600 });
    if (inviteCode) {
      setCookie(c, OAUTH_INVITE_COOKIE, inviteCode, { ...baseOpts, maxAge: 600 });
    } else {
      deleteCookie(c, OAUTH_INVITE_COOKIE, { path: '/' });
    }

    const origin = c.env.APP_URL || new URL(c.req.url).origin;
    const redirectUri = `${origin}/api/auth/github/callback`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: 'read:user user:email',
      state,
    });

    return c.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
  })

  .get('/github/callback', async (c) => {
    const code = c.req.query('code');
    const state = c.req.query('state');
    const savedState = getCookie(c, OAUTH_STATE_COOKIE);
    const inviteCode = getCookie(c, OAUTH_INVITE_COOKIE) ?? '';

    deleteCookie(c, OAUTH_STATE_COOKIE, { path: '/' });
    deleteCookie(c, OAUTH_INVITE_COOKIE, { path: '/' });

    if (!code || !state || !savedState || state !== savedState) {
      return c.redirect('/?auth_error=invalid_state');
    }

    const clientId = c.env.GITHUB_CLIENT_ID;
    const clientSecret = c.env.GITHUB_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      return c.redirect('/?auth_error=github_oauth_not_configured');
    }

    // 1. Access Token 교환
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
      }),
    });
    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return c.redirect('/?auth_error=token_exchange_failed');
    }

    // 2. GitHub 프로필 및 기본 이메일 조회
    const ghHeaders = {
      Authorization: `Bearer ${tokenJson.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'vibe-mogakko-attendance',
    };
    const [profileRes, emailsRes] = await Promise.all([
      fetch('https://api.github.com/user', { headers: ghHeaders }),
      fetch('https://api.github.com/user/emails', { headers: ghHeaders }),
    ]);

    if (!profileRes.ok) {
      return c.redirect('/?auth_error=github_profile_failed');
    }

    const profile = (await profileRes.json()) as {
      id: number;
      login: string;
      name: string | null;
      email: string | null;
      avatar_url: string;
    };

    let email = profile.email;
    if (emailsRes.ok) {
      const emails = (await emailsRes.json()) as Array<{
        email: string;
        primary: boolean;
        verified: boolean;
      }>;
      const primary = emails.find((e) => e.primary && e.verified) ?? emails.find((e) => e.verified);
      if (primary) email = primary.email;
    }

    const db = createDb(c.env.DB);
    const githubId = String(profile.id);
    const existingRows = await db.select().from(users).where(eq(users.githubId, githubId)).limit(1);
    const shouldBeAdmin = isAdminAccount(c.env, profile.login, email);
    let userRecord = existingRows[0];

    if (userRecord) {
      // 기존 멤버는 초대 코드 없이 즉시 로그인 (프로필 및 운영자 권한 동기화)
      const nextRole = shouldBeAdmin ? 'admin' : userRecord.role;
      await db
        .update(users)
        .set({
          username: profile.login,
          displayName: profile.name || profile.login,
          email,
          avatarUrl: profile.avatar_url,
          role: nextRole,
        })
        .where(eq(users.id, userRecord.id));
      userRecord = {
        ...userRecord,
        username: profile.login,
        displayName: profile.name || profile.login,
        email,
        avatarUrl: profile.avatar_url,
        role: nextRole,
      };
    } else {
      // 신규 멤버는 운영자 계정이거나 초대 코드 검증을 통과해야 가입 가능
      if (!shouldBeAdmin) {
        const inviteSettings = await getAppInviteSettings(c.env);
        if (!inviteSettings.allowNewSignups) {
          return c.redirect('/?auth_error=signups_disabled');
        }
        if (inviteCode.toUpperCase() !== inviteSettings.inviteCode.toUpperCase()) {
          return c.redirect('/?auth_error=invalid_invite_code');
        }
      }

      userRecord = {
        id: `u-${crypto.randomUUID().slice(0, 8)}`,
        githubId,
        username: profile.login,
        displayName: profile.name || profile.login,
        email,
        avatarUrl: profile.avatar_url,
        role: shouldBeAdmin ? 'admin' : 'member',
        createdAt: new Date().toISOString(),
      };
      await db.insert(users).values(userRecord);
    }

    const jwt = await signJwt(
      { sub: userRecord.id, username: userRecord.username, role: userRecord.role },
      getJwtSecret(c.env)
    );
    setCookie(c, SESSION_COOKIE_NAME, jwt, {
      ...cookieOptions(c.req.url),
      maxAge: 60 * 60 * 24 * 30,
    });

    return c.redirect('/');
  })

  // 로컬 개발 전용 로그인 (GITHUB_CLIENT_ID가 미설정된 로컬 환경에서만 활성화)
  .post('/dev-login', zValidator('json', devLoginSchema), async (c) => {
    if (c.env.GITHUB_CLIENT_ID && c.env.GITHUB_CLIENT_SECRET) {
      return c.json({ error: '운영 환경에서는 GitHub OAuth 로그인을 사용해 주세요.' }, 403);
    }

    const { username, displayName, email, inviteCode } = c.req.valid('json');
    const cleanUsername = username.toLowerCase();
    const db = createDb(c.env.DB);
    const existingRows = await db
      .select()
      .from(users)
      .where(eq(users.username, cleanUsername))
      .limit(1);

    const shouldBeAdmin = isAdminAccount(c.env, cleanUsername, email);
    let userRecord = existingRows[0];

    if (!userRecord) {
      if (!shouldBeAdmin) {
        const inviteSettings = await getAppInviteSettings(c.env);
        if (!inviteSettings.allowNewSignups) {
          return c.json({ error: '현재 신규 멤버 가입이 일시 중지되어 있습니다.' }, 403);
        }
        if ((inviteCode ?? '').trim().toUpperCase() !== inviteSettings.inviteCode.toUpperCase()) {
          return c.json(
            { error: `초대 코드가 올바르지 않습니다. (현재 코드: ${inviteSettings.inviteCode})` },
            403
          );
        }
      }

      userRecord = {
        id: `u-${crypto.randomUUID().slice(0, 8)}`,
        githubId: `dev-${cleanUsername}`,
        username: cleanUsername,
        displayName: displayName?.trim() || cleanUsername,
        email: email ?? (cleanUsername === 'serithemage' ? 'serithemage@gmail.com' : null),
        avatarUrl: `https://api.dicebear.com/9.x/notionists/svg?seed=${cleanUsername}&backgroundColor=d1fae5`,
        role: shouldBeAdmin ? 'admin' : 'member',
        createdAt: new Date().toISOString(),
      };
      await db.insert(users).values(userRecord);
    } else if (shouldBeAdmin && userRecord.role !== 'admin') {
      await db.update(users).set({ role: 'admin' }).where(eq(users.id, userRecord.id));
      userRecord = { ...userRecord, role: 'admin' };
    }

    const jwt = await signJwt(
      { sub: userRecord.id, username: userRecord.username, role: userRecord.role },
      getJwtSecret(c.env)
    );
    setCookie(c, SESSION_COOKIE_NAME, jwt, {
      ...cookieOptions(c.req.url),
      maxAge: 60 * 60 * 24 * 30,
    });

    return c.json({ user: userRecord });
  });

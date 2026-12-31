import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import { resolveAuthUser, SESSION_COOKIE_NAME } from './auth/middleware';
import { authRoutes } from './auth/routes';
import type { Env } from './env';
import { apiRoutes } from './routes/api';

const app = new Hono<{ Bindings: Env }>()
  .route('/api/auth', authRoutes)
  .route('/api', apiRoutes)
  .get('/ws/session/:sessionDate', async (c) => {
    const token = getCookie(c, SESSION_COOKIE_NAME);
    const user = await resolveAuthUser(c.env, token);
    if (!user) {
      return c.text('Unauthorized', 401);
    }

    const sessionDate = c.req.param('sessionDate');
    const id = c.env.SESSION_ROOM.idFromName(sessionDate);
    const stub = c.env.SESSION_ROOM.get(id);

    const headers = new Headers(c.req.raw.headers);
    headers.set(
      'X-Presence-User',
      encodeURIComponent(
        JSON.stringify({
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          avatarUrl: user.avatarUrl,
        })
      )
    );

    return stub.fetch(new Request(c.req.raw.url, { headers }));
  });

export type AppType = typeof app;
export { SessionRoom } from './durable/SessionRoom';
export default app;

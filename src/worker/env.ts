export interface Env {
  DB: D1Database;
  SESSION_ROOM: DurableObjectNamespace;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  JWT_SECRET?: string;
  ADMIN_GITHUB_USERNAMES?: string;
  ADMIN_EMAILS?: string;
  APP_URL?: string;
}

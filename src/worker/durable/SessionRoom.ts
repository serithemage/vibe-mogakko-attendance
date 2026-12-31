import { DurableObject } from 'cloudflare:workers';
import {
  presenceUserSchema,
  wsServerEventSchema,
  type PresenceUser,
  type WsServerEvent,
} from '../../shared/schemas';
import type { Env } from '../env';

// 세션별 실시간 피드 · 리액션 · Presence를 중계하는 Durable Object (WebSocket Hibernation API)
export class SessionRoom extends DurableObject<Env> {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // 내부 API로부터 변경 이벤트 수신 → 모든 WebSocket 클라이언트에 브로드캐스트
    if (request.method === 'POST' && url.pathname === '/notify') {
      const json = await request.json();
      const parsed = wsServerEventSchema.safeParse(json);
      if (!parsed.success) {
        return new Response('Invalid event payload', { status: 400 });
      }
      this.broadcast(parsed.data);
      return Response.json({ ok: true });
    }

    // WebSocket 연결 업그레이드
    if (request.headers.get('Upgrade') === 'websocket') {
      const userHeader = request.headers.get('X-Presence-User');
      if (!userHeader) {
        return new Response('Unauthorized', { status: 401 });
      }
      const parsedUser = presenceUserSchema.safeParse(JSON.parse(decodeURIComponent(userHeader)));
      if (!parsedUser.success) {
        return new Response('Invalid presence user', { status: 400 });
      }

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);

      this.ctx.acceptWebSocket(server);
      server.serializeAttachment(parsedUser.data);

      // 현재 접속자 목록 전체 브로드캐스트
      this.broadcastPresence();

      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response('Not Found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    if (message === 'ping') {
      ws.send('pong');
    }
  }

  async webSocketClose(ws: WebSocket, code: number, reason: string) {
    ws.close(code, reason);
    this.broadcastPresence();
  }

  async webSocketError(ws: WebSocket) {
    try {
      ws.close(1011, 'WebSocket error');
    } catch {
      // ignore
    }
    this.broadcastPresence();
  }

  private collectPresenceUsers(): PresenceUser[] {
    const map = new Map<string, PresenceUser>();
    for (const ws of this.ctx.getWebSockets()) {
      const attachment = ws.deserializeAttachment() as PresenceUser | null;
      if (attachment?.id) {
        map.set(attachment.id, attachment);
      }
    }
    return Array.from(map.values());
  }

  private broadcastPresence() {
    this.broadcast({
      type: 'presence',
      users: this.collectPresenceUsers(),
    });
  }

  private broadcast(event: WsServerEvent) {
    const payload = JSON.stringify(event);
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(payload);
      } catch {
        // 연결이 끊긴 소켓은 무시
      }
    }
  }
}

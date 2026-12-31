import { hc } from 'hono/client';
import { wsServerEventSchema, type WsServerEvent } from '../../shared/schemas';
import type { AppType } from '../../worker';

// End-to-End 타입 안전 Hono RPC 클라이언트
export const apiClient = hc<AppType>('/');

export class SessionWebSocket {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private attempt = 0;
  private closedManually = false;

  constructor(
    private sessionDate: string,
    private handlers: {
      onEvent: (event: WsServerEvent) => void;
      onStatusChange: (connected: boolean) => void;
      onReconnect: () => void;
    }
  ) {}

  connect() {
    this.closedManually = false;
    this.openSocket();
  }

  disconnect() {
    this.closedManually = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.ws?.close();
    this.ws = null;
    this.handlers.onStatusChange(false);
  }

  private openSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws/session/${this.sessionDate}`;
    const socket = new WebSocket(url);
    this.ws = socket;

    socket.addEventListener('open', () => {
      const wasReconnect = this.attempt > 0;
      this.attempt = 0;
      this.handlers.onStatusChange(true);
      if (wasReconnect) {
        this.handlers.onReconnect();
      }
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send('ping');
        }
      }, 25000);
    });

    socket.addEventListener('message', (event) => {
      if (event.data === 'pong') return;
      try {
        const parsed = wsServerEventSchema.safeParse(JSON.parse(String(event.data)));
        if (parsed.success) {
          this.handlers.onEvent(parsed.data);
        }
      } catch {
        // ignore malformed message
      }
    });

    socket.addEventListener('close', () => {
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.handlers.onStatusChange(false);
      if (this.closedManually) return;
      const delay = Math.min(1000 * 2 ** this.attempt, 15000);
      this.attempt += 1;
      this.reconnectTimer = setTimeout(() => this.openSocket(), delay);
    });
  }
}

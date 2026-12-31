import { BADGE_DEFINITIONS } from '../../shared/badges';
import type { PresenceUser } from '../../shared/schemas';
import type {
  AppSettings,
  Attendance,
  BadgeDefinition,
  Reaction,
  ReactionEmoji,
  Route,
  Session,
  User,
} from '../../shared/types';
import { apiClient, SessionWebSocket } from '../api/client';

function getTodayKstFallback(): string {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

class AppStore {
  users = $state<User[]>([]);
  sessions = $state<Session[]>([]);
  attendances = $state<Attendance[]>([]);
  reactions = $state<Reaction[]>([]);
  settings = $state<AppSettings>({
    inviteCode: 'VIBE2026',
    allowNewSignups: true,
  });

  todayDate = $state<string>(getTodayKstFallback());
  currentUser = $state<User | null>(null);
  oauthConfigured = $state<boolean>(false);
  loading = $state<boolean>(true);
  wsConnected = $state<boolean>(false);
  onlineUsers = $state<PresenceUser[]>([]);
  initialInviteCode = $state<string>('');
  authError = $state<string | null>(null);

  route = $state<Route>({ page: 'home' });
  theme = $state<'dark' | 'light'>('dark');
  toastMessage = $state<string | null>(null);

  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private socket: SessionWebSocket | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      const authErr = params.get('auth_error');
      if (code) this.initialInviteCode = code.trim();
      if (authErr) this.authError = this.mapAuthError(authErr);
      if (code || authErr) {
        window.history.replaceState({}, '', window.location.pathname);
      }
      void this.init();
    }
  }

  private mapAuthError(code: string): string {
    switch (code) {
      case 'invalid_invite_code':
        return '초대 코드가 올바르지 않습니다. 운영자에게 최신 초대 링크를 요청해 주세요.';
      case 'signups_disabled':
        return '현재 신규 멤버 가입이 일시 중지되어 있습니다.';
      case 'invalid_state':
        return '로그인 보안 검증(state)에 실패했습니다. 다시 시도해 주세요.';
      case 'github_oauth_not_configured':
        return 'GitHub OAuth 설정이 아직 완료되지 않았습니다.';
      default:
        return '로그인 중 오류가 발생했습니다. 다시 시도해 주세요.';
    }
  }

  get todaySession(): Session | undefined {
    return this.sessions.find((s) => s.sessionDate === this.todayDate);
  }

  showToast(message: string) {
    this.toastMessage = message;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastMessage = null;
    }, 3200);
  }

  navigate(next: Route) {
    if (!this.currentUser && next.page !== 'login') {
      this.route = { page: 'login' };
      return;
    }
    this.route = next;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  toggleTheme() {
    this.theme = this.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', this.theme === 'dark');
  }

  async init() {
    this.loading = true;
    try {
      const res = await apiClient.api.auth.me.$get();
      if (res.ok) {
        const data = await res.json();
        this.oauthConfigured = data.oauthConfigured;
        this.currentUser = data.user
          ? {
              id: data.user.id,
              githubId: data.user.githubId,
              username: data.user.username,
              displayName: data.user.displayName,
              avatarUrl: data.user.avatarUrl,
              role: data.user.role,
              createdAt: data.user.createdAt,
            }
          : null;
      }

      if (this.currentUser) {
        await this.refreshBootstrap();
        this.connectWebSocket();
        this.route = { page: 'home' };
      } else {
        this.route = { page: 'login' };
      }
    } catch {
      this.route = { page: 'login' };
    } finally {
      this.loading = false;
    }
  }

  async refreshBootstrap() {
    const res = await apiClient.api.bootstrap.$get();
    if (!res.ok) return;
    const data = await res.json();
    this.todayDate = data.todayDate;
    this.users = data.users;
    this.sessions = data.sessions;
    this.attendances = data.attendances;
    this.reactions = data.reactions;
    this.settings = data.settings;
  }

  private connectWebSocket() {
    this.socket?.disconnect();
    this.socket = new SessionWebSocket(this.todayDate, {
      onEvent: (event) => {
        if (event.type === 'presence') {
          this.onlineUsers = event.users;
        } else if (event.type === 'feed_updated') {
          void this.refreshBootstrap();
          if (event.actorName && event.actorName !== this.currentUser?.displayName) {
            if (event.reason === 'checkin') {
              this.showToast(`⚡ ${event.actorName}님이 방금 체크인했습니다!`);
            } else if (event.reason === 'retrospective') {
              this.showToast(`📝 ${event.actorName}님이 회고를 남겼습니다!`);
            } else if (event.reason === 'reaction' && event.emoji) {
              this.showToast(`${event.emoji} ${event.actorName}님이 응원을 보냈습니다!`);
            }
          }
        }
      },
      onStatusChange: (connected) => {
        this.wsConnected = connected;
      },
      onReconnect: () => {
        void this.refreshBootstrap();
      },
    });
    this.socket.connect();
  }

  // --- 인증 ---
  startGithubLogin(inviteCode?: string) {
    const query = inviteCode?.trim() ? `?code=${encodeURIComponent(inviteCode.trim())}` : '';
    window.location.href = `/api/auth/github${query}`;
  }

  async devLogin(params: {
    username: string;
    displayName?: string;
    email?: string;
    inviteCode?: string;
  }): Promise<string | null> {
    const res = await apiClient.api.auth['dev-login'].$post({
      json: params,
    });
    if (!res.ok) {
      const err = (await res.json()) as { error?: string };
      return err.error ?? '로그인에 실패했습니다.';
    }
    const data = await res.json();
    this.currentUser = {
      id: data.user.id,
      githubId: data.user.githubId,
      username: data.user.username,
      displayName: data.user.displayName,
      avatarUrl: data.user.avatarUrl,
      role: data.user.role,
      createdAt: data.user.createdAt,
    };
    this.authError = null;
    await this.refreshBootstrap();
    this.connectWebSocket();
    this.route = { page: 'home' };
    this.showToast(`${this.currentUser.displayName}님, 환영합니다!`);
    return null;
  }

  async logout() {
    await apiClient.api.auth.logout.$post();
    this.socket?.disconnect();
    this.currentUser = null;
    this.onlineUsers = [];
    this.route = { page: 'login' };
  }

  // --- 체크인 & 회고 ---
  async submitCheckin(goalText: string) {
    const res = await apiClient.api.checkins.$post({ json: { goalText } });
    if (!res.ok) {
      const err = (await res.json()) as { error?: string };
      this.showToast(err.error ?? '체크인에 실패했습니다.');
      return;
    }
    await this.refreshBootstrap();
    this.showToast('출석 체크 완료! 오늘도 바이브 모각코 화이팅 🔥');
  }

  async submitRetrospective(retrospectiveText: string, retrospectiveUrl: string) {
    const res = await apiClient.api.retrospectives.$post({
      json: { retrospectiveText, retrospectiveUrl },
    });
    if (!res.ok) {
      const err = (await res.json()) as { error?: string };
      this.showToast(err.error ?? '회고 저장에 실패했습니다.');
      return;
    }
    await this.refreshBootstrap();
    this.showToast('오늘 작업 회고가 저장되었습니다! 잔디가 더 진해졌어요 🌱');
  }

  // --- 이모지 리액션 (Optimistic UI + 실패 시 롤백) ---
  async toggleReaction(attendanceId: string, emoji: ReactionEmoji) {
    const user = this.currentUser;
    if (!user) return;

    const prev = this.reactions;
    const idx = prev.findIndex(
      (r) => r.attendanceId === attendanceId && r.userId === user.id && r.emoji === emoji
    );
    if (idx >= 0) {
      this.reactions = prev.filter((_, i) => i !== idx);
    } else {
      this.reactions = [
        ...prev,
        {
          id: `optimistic-${Date.now()}`,
          attendanceId,
          userId: user.id,
          emoji,
          createdAt: new Date().toISOString(),
        },
      ];
    }

    const res = await apiClient.api.reactions.toggle.$post({
      json: { attendanceId, emoji },
    });
    if (!res.ok) {
      this.reactions = prev;
      this.showToast('리액션 반영에 실패했습니다.');
      return;
    }
    await this.refreshBootstrap();
  }

  // --- 클라이언트 통계 계산 ---
  getUserStreaks(userId: string): { current: number; longest: number } {
    const validSessions = this.sessions
      .filter((s) => s.status === 'scheduled' && s.sessionDate <= this.todayDate)
      .sort((a, b) => a.sessionDate.localeCompare(b.sessionDate));

    const attendedSet = new Set(
      this.attendances.filter((a) => a.userId === userId).map((a) => a.sessionId)
    );

    let longest = 0;
    let running = 0;
    for (const s of validSessions) {
      if (attendedSet.has(s.id)) {
        running += 1;
        if (running > longest) longest = running;
      } else if (s.sessionDate !== this.todayDate) {
        running = 0;
      }
    }

    let current = 0;
    for (let i = validSessions.length - 1; i >= 0; i--) {
      const s = validSessions[i];
      if (attendedSet.has(s.id)) {
        current += 1;
      } else if (s.sessionDate === this.todayDate) {
        continue;
      } else {
        break;
      }
    }

    return { current, longest };
  }

  getUserBadges(userId: string): Array<BadgeDefinition & { earned: boolean }> {
    const userAttendances = this.attendances.filter((a) => a.userId === userId);
    const totalCount = userAttendances.length;
    const retroCount = userAttendances.filter((a) => Boolean(a.retrospectiveText)).length;
    const streaks = this.getUserStreaks(userId);
    const reactionsGiven = this.reactions.filter((r) => r.userId === userId).length;

    const scheduledByMonth = new Map<string, Session[]>();
    for (const s of this.sessions) {
      if (s.status !== 'scheduled' || s.sessionDate > this.todayDate) continue;
      const ym = s.sessionDate.slice(0, 7);
      const list = scheduledByMonth.get(ym) ?? [];
      list.push(s);
      scheduledByMonth.set(ym, list);
    }
    const attendedSet = new Set(userAttendances.map((a) => a.sessionId));
    let monthlyPerfect = false;
    for (const [, monthSessions] of scheduledByMonth) {
      if (monthSessions.length >= 4 && monthSessions.every((s) => attendedSet.has(s.id))) {
        monthlyPerfect = true;
        break;
      }
    }

    const checks: Record<string, boolean> = {
      first_step: totalCount >= 1,
      streak_3: streaks.longest >= 3,
      streak_6: streaks.longest >= 6,
      streak_12: streaks.longest >= 12,
      total_10: totalCount >= 10,
      total_30: totalCount >= 30,
      monthly_perfect: monthlyPerfect,
      retro_10: retroCount >= 10,
      cheer_30: reactionsGiven >= 30,
    };

    return BADGE_DEFINITIONS.map((b) => ({
      ...b,
      earned: Boolean(checks[b.code]),
    }));
  }

  getLeaderboard(period: 'week' | 'month' | 'all') {
    const todayUtc = new Date(`${this.todayDate}T00:00:00Z`);
    const weekStartUtc = new Date(todayUtc);
    weekStartUtc.setUTCDate(weekStartUtc.getUTCDate() - weekStartUtc.getUTCDay());
    const weekStartStr = weekStartUtc.toISOString().slice(0, 10);
    const monthPrefix = this.todayDate.slice(0, 7);

    const validSessions = this.sessions.filter((s) => {
      if (s.status !== 'scheduled' || s.sessionDate > this.todayDate) return false;
      if (period === 'week') return s.sessionDate >= weekStartStr;
      if (period === 'month') return s.sessionDate.startsWith(monthPrefix);
      return true;
    });

    const sessionIds = new Set(validSessions.map((s) => s.id));
    const totalSessions = validSessions.length;

    return this.users
      .map((user) => {
        const atts = this.attendances.filter(
          (a) => a.userId === user.id && sessionIds.has(a.sessionId)
        );
        const count = atts.length;
        const retroCount = atts.filter((a) => Boolean(a.retrospectiveText)).length;
        const rate = totalSessions > 0 ? Math.round((count / totalSessions) * 100) : 0;
        const streaks = this.getUserStreaks(user.id);
        return {
          user,
          count,
          retroCount,
          rate,
          currentStreak: streaks.current,
          longestStreak: streaks.longest,
          totalSessions,
        };
      })
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        if (b.retroCount !== a.retroCount) return b.retroCount - a.retroCount;
        return b.longestStreak - a.longestStreak;
      });
  }

  // --- 운영자 기능 ---
  async toggleSessionCancelled(sessionId: string) {
    const res = await apiClient.api.admin.sessions[':sessionId']['toggle-cancel'].$post({
      param: { sessionId },
    });
    if (!res.ok) {
      this.showToast('세션 상태 변경에 실패했습니다.');
      return;
    }
    await this.refreshBootstrap();
    this.showToast('세션 상태를 변경했습니다.');
  }

  async addExtraSession(sessionDate: string, note: string): Promise<string | null> {
    const res = await apiClient.api.admin.sessions.extra.$post({
      json: { sessionDate, note },
    });
    if (!res.ok) {
      const err = (await res.json()) as { error?: string };
      return err.error ?? '임시 세션 추가에 실패했습니다.';
    }
    await this.refreshBootstrap();
    this.showToast(`${sessionDate} 임시 세션이 추가되었습니다.`);
    return null;
  }

  async regenerateInviteCode() {
    const res = await apiClient.api.admin['invite-code'].regenerate.$post();
    if (!res.ok) return;
    const data = await res.json();
    this.settings = { ...this.settings, inviteCode: data.inviteCode };
    this.showToast(`새 초대 코드가 발급되었습니다: ${data.inviteCode}`);
  }

  async toggleAllowSignups() {
    const res = await apiClient.api.admin.signups.toggle.$post();
    if (!res.ok) return;
    const data = await res.json();
    this.settings = { ...this.settings, allowNewSignups: data.allowNewSignups };
    this.showToast(
      data.allowNewSignups ? '신규 멤버 가입을 허용했습니다.' : '신규 멤버 가입을 일시 중지했습니다.'
    );
  }

  async adminAddAttendance(sessionId: string, userId: string, goalText: string) {
    const res = await apiClient.api.admin.attendances.$post({
      json: { sessionId, userId, goalText },
    });
    if (!res.ok) {
      this.showToast('출석 수동 추가에 실패했습니다.');
      return;
    }
    await this.refreshBootstrap();
    this.showToast('출석 기록을 수동으로 추가했습니다.');
  }

  async adminRemoveAttendance(attendanceId: string) {
    const res = await apiClient.api.admin.attendances[':attendanceId'].$delete({
      param: { attendanceId },
    });
    if (!res.ok) return;
    await this.refreshBootstrap();
    this.showToast('출석 기록을 삭제했습니다.');
  }
}

export const appStore = new AppStore();

import { BADGE_DEFINITIONS } from '../../shared/badges';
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

// 기준일: 2026-12-31 (목요일, 바이브 모각코 정기 세션 당일)
export const TODAY_DATE = '2026-12-31';

function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createInitialUsers(): User[] {
  return [
    {
      id: 'u-1',
      githubId: '10001',
      username: 'dohyunjung',
      displayName: '정동현',
      avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=dohyunjung&backgroundColor=d1fae5',
      role: 'admin',
      createdAt: '2026-09-01T11:00:00+09:00',
    },
    {
      id: 'u-2',
      githubId: '10002',
      username: 'minji-dev',
      displayName: '김민지',
      avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=minji&backgroundColor=dbeafe',
      role: 'member',
      createdAt: '2026-09-03T11:00:00+09:00',
    },
    {
      id: 'u-3',
      githubId: '10003',
      username: 'junho-craft',
      displayName: '박준호',
      avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=junho&backgroundColor=fef3c7',
      role: 'member',
      createdAt: '2026-09-05T11:00:00+09:00',
    },
    {
      id: 'u-4',
      githubId: '10004',
      username: 'soyeon-ai',
      displayName: '이소연',
      avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=soyeon&backgroundColor=fce7f3',
      role: 'member',
      createdAt: '2026-09-10T11:00:00+09:00',
    },
    {
      id: 'u-5',
      githubId: '10005',
      username: 'taehyun-edge',
      displayName: '최태현',
      avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=taehyun&backgroundColor=ede9fe',
      role: 'member',
      createdAt: '2026-09-15T11:00:00+09:00',
    },
    {
      id: 'u-6',
      githubId: '10006',
      username: 'yuna-ux',
      displayName: '한유나',
      avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=yuna&backgroundColor=ffedd5',
      role: 'member',
      createdAt: '2026-10-01T11:00:00+09:00',
    },
    {
      id: 'u-7',
      githubId: '10007',
      username: 'seungwoo-rust',
      displayName: '강승우',
      avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=seungwoo&backgroundColor=cffafe',
      role: 'member',
      createdAt: '2026-10-12T11:00:00+09:00',
    },
    {
      id: 'u-8',
      githubId: '10008',
      username: 'jiwon-vibe',
      displayName: '윤지원',
      avatarUrl: 'https://api.dicebear.com/9.x/notionists/svg?seed=jiwon&backgroundColor=dcfce7',
      role: 'member',
      createdAt: '2026-11-01T11:00:00+09:00',
    },
  ];
}

// 2026-09-15 ~ 2027-01-10 화(2), 목(4), 토(6) 정기 세션 자동 생성
function createInitialSessions(): Session[] {
  const sessions: Session[] = [];
  const start = new Date('2026-09-15T00:00:00+09:00');
  const end = new Date('2027-01-10T00:00:00+09:00');

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dow = d.getDay(); // 2=화, 4=목, 6=토
    if (dow === 2 || dow === 4 || dow === 6) {
      const dateStr = formatDate(d);
      const isChristmasEve = dateStr === '2026-12-24';
      sessions.push({
        id: `s-${dateStr}`,
        sessionDate: dateStr,
        startsAt: '20:00',
        endsAt: '22:00',
        checkinOpensAt: '19:50',
        status: isChristmasEve ? 'cancelled' : 'scheduled',
        isExtra: false,
        note: isChristmasEve ? '크리스마스 이브 휴강 (스트릭 유지)' : undefined,
      });
    }
  }
  return sessions;
}

const SAMPLE_GOALS = [
  'Svelte 5 Runes로 실시간 피드 UI 프로토타입 완성하기',
  'Cloudflare D1 스키마 설계 및 Drizzle 마이그레이션 테스트',
  '개인 블로그에 MDX 코드 하이라이팅과 다크모드 적용',
  'Effect-TS로 도메인 에러 파이프라인 리팩토링',
  'AI 뉴스 요약 봇 프롬프트 튜닝 및 테스트 케이스 10개 작성',
  '포트폴리오 랜딩 페이지 인터랙션 애니메이션 다듬기',
  'GitHub Actions CI 워크플로우 캐싱 최적화로 빌드 50% 단축',
  '사이드 프로젝트 결제 플로우 E2E 테스트(Playwright) 추가',
];

const SAMPLE_RETROS = [
  '핵심 UI 뼈대 완성! 내일은 반응형 디테일만 다듬으면 끝날 듯',
  '예상보다 마이그레이션이 깔끔하게 붙어서 테스트 코드까지 작성 완료',
  '다크모드 컬러 대비 조정 완료. 생각보다 가독성이 확 좋아졌다',
  '에러 타입을 TaggedError로 분리하니 핸들링 누락이 사라져서 속이 시원함',
  '프롬프트 구조화 후 응답 일관성이 크게 올라감. 다음엔 배치 처리 도전',
  '애니메이션 프레임 드롭 잡느라 시간 좀 썼지만 결과물 만족!',
];

function createInitialAttendances(users: User[], sessions: Session[]): Attendance[] {
  const attendances: Attendance[] = [];
  const pastSessions = sessions.filter(
    (s) => s.status === 'scheduled' && s.sessionDate < TODAY_DATE
  );

  // 멤버별 참여 패턴 (결정론적 시드로 현실적인 잔디/스트릭/리더보드 생성)
  const attendanceRates: Record<string, number> = {
    'u-1': 0.92,
    'u-2': 0.88,
    'u-3': 0.78,
    'u-4': 0.82,
    'u-5': 0.65,
    'u-6': 0.72,
    'u-7': 0.55,
    'u-8': 0.48,
  };

  pastSessions.forEach((session, sIdx) => {
    users.forEach((user, uIdx) => {
      // 최근 6회차는 상위 멤버들 연속 스트릭이 예쁘게 나오도록 보정
      const isRecent = sIdx >= pastSessions.length - 6;
      const hash = ((sIdx * 31 + uIdx * 17 + 7) % 100) / 100;
      const attended =
        (isRecent && (user.id === 'u-1' || user.id === 'u-2')) ||
        (sIdx >= pastSessions.length - 3 && user.id === 'u-4') ||
        hash < (attendanceRates[user.id] ?? 0.6);

      if (!attended) return;

      const hasRetro = (sIdx + uIdx) % 3 !== 0;
      const goal = SAMPLE_GOALS[(sIdx + uIdx) % SAMPLE_GOALS.length];
      const retro = hasRetro
        ? SAMPLE_RETROS[(sIdx + uIdx * 2) % SAMPLE_RETROS.length]
        : undefined;

      attendances.push({
        id: `a-${session.sessionDate}-${user.id}`,
        sessionId: session.id,
        userId: user.id,
        goalText: goal,
        retrospectiveText: retro,
        retrospectiveUrl:
          hasRetro && (sIdx + uIdx) % 4 === 0
            ? `https://github.com/${user.username}/vibe-project/pull/${sIdx + 1}`
            : undefined,
        checkedInAt: `${session.sessionDate}T19:${52 + (uIdx % 8)}:00+09:00`,
        checkedOutAt: hasRetro ? `${session.sessionDate}T21:54:00+09:00` : undefined,
      });
    });
  });

  // 오늘(2026-12-31) 세션에 이미 체크인한 멤버 4명 (현재 로그인 유저 u-1은 직접 체크인 체험할 수 있도록 미체크인 상태!)
  const todaySessionId = `s-${TODAY_DATE}`;
  const todaySeed: Array<{
    userId: string;
    goalText: string;
    retrospectiveText?: string;
    retrospectiveUrl?: string;
    checkedInAt: string;
  }> = [
    {
      userId: 'u-2',
      goalText: 'Svelte 5로 GitHub 잔디 스타일 히트맵 컴포넌트와 툴팁 인터랙션 구현하기',
      checkedInAt: `${TODAY_DATE}T19:53:00+09:00`,
    },
    {
      userId: 'u-3',
      goalText: '개인 사이드 프로젝트 로그인 플로우 GitHub OAuth 연동 및 쿠키 보안 점검',
      retrospectiveText: 'OAuth state 검증까지 깔끔하게 붙였습니다! 22시 전에 배포까지 해볼 예정',
      retrospectiveUrl: 'https://github.com/junho-craft/mogakko-demo/pull/14',
      checkedInAt: `${TODAY_DATE}T19:56:00+09:00`,
    },
    {
      userId: 'u-4',
      goalText: '바이브 코딩으로 만든 2026 회고 리포트 생성기 다크모드 디자인 다듬기',
      checkedInAt: `${TODAY_DATE}T20:01:00+09:00`,
    },
    {
      userId: 'u-5',
      goalText: 'Cloudflare Durable Objects WebSocket Hibernation 예제 로컬 테스트',
      checkedInAt: `${TODAY_DATE}T20:04:00+09:00`,
    },
  ];

  todaySeed.forEach((item) => {
    attendances.push({
      id: `a-${TODAY_DATE}-${item.userId}`,
      sessionId: todaySessionId,
      userId: item.userId,
      goalText: item.goalText,
      retrospectiveText: item.retrospectiveText,
      retrospectiveUrl: item.retrospectiveUrl,
      checkedInAt: item.checkedInAt,
      checkedOutAt: item.retrospectiveText ? `${TODAY_DATE}T21:48:00+09:00` : undefined,
    });
  });

  return attendances;
}

function createInitialReactions(attendances: Attendance[]): Reaction[] {
  const reactions: Reaction[] = [];
  const todayAttendances = attendances.filter((a) => a.sessionId === `s-${TODAY_DATE}`);
  const seeds: Array<{ idx: number; userId: string; emoji: ReactionEmoji }> = [
    { idx: 0, userId: 'u-3', emoji: '🔥' },
    { idx: 0, userId: 'u-4', emoji: '🔥' },
    { idx: 0, userId: 'u-5', emoji: '🚀' },
    { idx: 1, userId: 'u-2', emoji: '👏' },
    { idx: 1, userId: 'u-4', emoji: '🎉' },
    { idx: 2, userId: 'u-2', emoji: '💡' },
    { idx: 3, userId: 'u-3', emoji: '🚀' },
  ];

  seeds.forEach((s, i) => {
    const att = todayAttendances[s.idx];
    if (!att) return;
    reactions.push({
      id: `r-init-${i}`,
      attendanceId: att.id,
      userId: s.userId,
      emoji: s.emoji,
      createdAt: `${TODAY_DATE}T20:08:00+09:00`,
    });
  });

  return reactions;
}

// Svelte 5 Runes 기반 앱 전역 상태 (2단계에서 Hono RPC + WebSocket으로 교체될 경계)
class AppStore {
  users = $state<User[]>([]);
  sessions = $state<Session[]>([]);
  attendances = $state<Attendance[]>([]);
  reactions = $state<Reaction[]>([]);
  settings = $state<AppSettings>({
    inviteCode: 'VIBE2026',
    allowNewSignups: true,
  });

  currentUserId = $state<string | null>('u-1');
  onlineUserIds = $state<string[]>(['u-1', 'u-2', 'u-3', 'u-4', 'u-5']);
  route = $state<Route>({ page: 'home' });
  theme = $state<'dark' | 'light'>('dark');
  toastMessage = $state<string | null>(null);
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private simCursor = 0;

  constructor() {
    const users = createInitialUsers();
    const sessions = createInitialSessions();
    const attendances = createInitialAttendances(users, sessions);
    const reactions = createInitialReactions(attendances);

    this.users = users;
    this.sessions = sessions;
    this.attendances = attendances;
    this.reactions = reactions;
  }

  get currentUser(): User | null {
    if (!this.currentUserId) return null;
    return this.users.find((u) => u.id === this.currentUserId) ?? null;
  }

  get todaySession(): Session | undefined {
    return this.sessions.find((s) => s.sessionDate === TODAY_DATE);
  }

  get onlineUsers(): User[] {
    return this.users.filter((u) => this.onlineUserIds.includes(u.id));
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
    const root = document.documentElement;
    if (this.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }

  // --- 인증 (Mock GitHub OAuth + 초대 코드) ---
  loginAsExisting(userId: string) {
    this.currentUserId = userId;
    if (!this.onlineUserIds.includes(userId)) {
      this.onlineUserIds = [...this.onlineUserIds, userId];
    }
    this.route = { page: 'home' };
    const u = this.users.find((x) => x.id === userId);
    this.showToast(`${u?.displayName ?? '멤버'}님으로 로그인했습니다.`);
  }

  signupWithInviteCode(inviteCode: string, username: string, displayName: string): string | null {
    if (!this.settings.allowNewSignups) {
      return '현재 신규 멤버 가입이 일시 중지되어 있습니다.';
    }
    if (inviteCode.trim().toUpperCase() !== this.settings.inviteCode.toUpperCase()) {
      return '초대 코드가 올바르지 않습니다. (힌트: VIBE2026)';
    }
    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!cleanUsername) return 'GitHub 아이디를 입력해 주세요.';

    const existing = this.users.find((u) => u.username === cleanUsername);
    if (existing) {
      this.loginAsExisting(existing.id);
      return null;
    }

    const newUser: User = {
      id: `u-${Date.now()}`,
      githubId: String(20000 + this.users.length),
      username: cleanUsername,
      displayName: displayName.trim() || cleanUsername,
      avatarUrl: `https://api.dicebear.com/9.x/notionists/svg?seed=${cleanUsername}&backgroundColor=d1fae5`,
      role: 'member',
      createdAt: new Date().toISOString(),
    };
    this.users = [...this.users, newUser];
    this.currentUserId = newUser.id;
    this.onlineUserIds = [...this.onlineUserIds, newUser.id];
    this.route = { page: 'home' };
    this.showToast(`환영합니다, ${newUser.displayName}님! 모각코 멤버로 등록되었습니다.`);
    return null;
  }

  logout() {
    this.currentUserId = null;
    this.route = { page: 'login' };
  }

  // --- 체크인 & 회고 ---
  submitCheckin(goalText: string) {
    const user = this.currentUser;
    const session = this.todaySession;
    if (!user || !session || session.status === 'cancelled') return;

    const existing = this.attendances.find(
      (a) => a.sessionId === session.id && a.userId === user.id
    );
    if (existing) {
      existing.goalText = goalText.trim();
      this.attendances = [...this.attendances];
      this.showToast('오늘 할 일을 수정했습니다.');
      return;
    }

    const next: Attendance = {
      id: `a-${session.sessionDate}-${user.id}`,
      sessionId: session.id,
      userId: user.id,
      goalText: goalText.trim(),
      checkedInAt: new Date().toISOString(),
    };
    this.attendances = [next, ...this.attendances];
    this.showToast('출석 체크 완료! 오늘도 바이브 모각코 화이팅 🔥');
  }

  submitRetrospective(retroText: string, retroUrl: string) {
    const user = this.currentUser;
    const session = this.todaySession;
    if (!user || !session) return;

    const existing = this.attendances.find(
      (a) => a.sessionId === session.id && a.userId === user.id
    );
    if (!existing) return;

    existing.retrospectiveText = retroText.trim();
    existing.retrospectiveUrl = retroUrl.trim() || undefined;
    existing.checkedOutAt = new Date().toISOString();
    this.attendances = [...this.attendances];
    this.showToast('오늘 작업 회고가 저장되었습니다! 잔디가 더 진해졌어요 🌱');
  }

  // --- 이모지 리액션 (Optimistic UI) ---
  toggleReaction(attendanceId: string, emoji: ReactionEmoji) {
    const user = this.currentUser;
    if (!user) return;

    const idx = this.reactions.findIndex(
      (r) => r.attendanceId === attendanceId && r.userId === user.id && r.emoji === emoji
    );
    if (idx >= 0) {
      this.reactions = this.reactions.filter((_, i) => i !== idx);
    } else {
      this.reactions = [
        ...this.reactions,
        {
          id: `r-${Date.now()}-${Math.random()}`,
          attendanceId,
          userId: user.id,
          emoji,
          createdAt: new Date().toISOString(),
        },
      ];
    }
  }

  // --- 실시간 Durable Object WebSocket 시뮬레이터 (교육/데모용) ---
  simulateLiveEvent() {
    const session = this.todaySession;
    if (!session) return;

    const candidates = [
      {
        userId: 'u-6',
        goal: 'Tailwind v4 디자인 토큰 정리하고 다크모드 색상 대비 검수하기',
      },
      {
        userId: 'u-7',
        goal: 'Rust + WASM으로 마크다운 파서 벤치마크 돌려보기',
      },
      {
        userId: 'u-8',
        goal: '바이브 코딩으로 첫 포트폴리오 사이트 배포까지 끝내기!',
      },
    ];

    const pick = candidates[this.simCursor % candidates.length];
    this.simCursor += 1;

    const already = this.attendances.find(
      (a) => a.sessionId === session.id && a.userId === pick.userId
    );
    const member = this.users.find((u) => u.id === pick.userId);
    if (!member) return;

    if (!already) {
      if (!this.onlineUserIds.includes(member.id)) {
        this.onlineUserIds = [...this.onlineUserIds, member.id];
      }
      this.attendances = [
        {
          id: `a-${session.sessionDate}-${member.id}`,
          sessionId: session.id,
          userId: member.id,
          goalText: pick.goal,
          checkedInAt: new Date().toISOString(),
        },
        ...this.attendances,
      ];
      this.showToast(`⚡ [실시간] ${member.displayName}님이 방금 체크인했습니다!`);
    } else {
      // 이미 체크인했으면 내 카드 또는 첫 카드에 응원 리액션 추가
      const target =
        this.attendances.find(
          (a) => a.sessionId === session.id && a.userId === this.currentUserId
        ) ?? this.attendances.find((a) => a.sessionId === session.id);

      if (target) {
        const emojis: ReactionEmoji[] = ['🔥', '👏', '🚀', '🎉', '💡'];
        const emoji = emojis[this.simCursor % emojis.length];
        const exists = this.reactions.some(
          (r) => r.attendanceId === target.id && r.userId === member.id && r.emoji === emoji
        );
        if (!exists) {
          this.reactions = [
            ...this.reactions,
            {
              id: `r-sim-${Date.now()}`,
              attendanceId: target.id,
              userId: member.id,
              emoji,
              createdAt: new Date().toISOString(),
            },
          ];
        }
        this.showToast(`⚡ [실시간] ${member.displayName}님이 ${emoji} 응원을 보냈습니다!`);
      }
    }
  }

  // --- 통계: 스트릭, 출석률, 배지 계산 ---
  getUserStreaks(userId: string): { current: number; longest: number } {
    // 오늘 이하의 '열린' 세션만 시간순 정렬 (휴강 세션은 자동 제외 → 스트릭 유지!)
    const validSessions = this.sessions
      .filter((s) => s.status === 'scheduled' && s.sessionDate <= TODAY_DATE)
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
      } else if (s.sessionDate !== TODAY_DATE) {
        // 오늘 세션은 아직 진행 중이므로 미체크인이어도 기존 스트릭을 끊지 않음
        running = 0;
      }
    }

    // 현재 스트릭 계산 (오늘 체크인했으면 오늘부터, 아직이면 직전 세션부터 역순 카운트)
    let current = 0;
    for (let i = validSessions.length - 1; i >= 0; i--) {
      const s = validSessions[i];
      if (attendedSet.has(s.id)) {
        current += 1;
      } else if (s.sessionDate === TODAY_DATE) {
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

    // 12월 개근 여부
    const decSessions = this.sessions.filter(
      (s) => s.status === 'scheduled' && s.sessionDate.startsWith('2026-12') && s.sessionDate <= TODAY_DATE
    );
    const decAttended = decSessions.filter((s) =>
      userAttendances.some((a) => a.sessionId === s.id)
    ).length;
    const monthlyPerfect = decSessions.length > 0 && decAttended === decSessions.length;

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
    const validSessions = this.sessions.filter((s) => {
      if (s.status !== 'scheduled' || s.sessionDate > TODAY_DATE) return false;
      if (period === 'week') return s.sessionDate >= '2026-12-27';
      if (period === 'month') return s.sessionDate.startsWith('2026-12');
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
  toggleSessionCancelled(sessionId: string) {
    const target = this.sessions.find((s) => s.id === sessionId);
    if (!target) return;
    target.status = target.status === 'scheduled' ? 'cancelled' : 'scheduled';
    target.note = target.status === 'cancelled' ? '운영자 휴강 처리 (스트릭 유지)' : undefined;
    this.sessions = [...this.sessions];
    this.showToast(
      `${target.sessionDate} 세션이 ${target.status === 'cancelled' ? '휴강' : '정상 진행'}으로 변경되었습니다.`
    );
  }

  addExtraSession(dateStr: string, note: string): string | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return '날짜 형식은 YYYY-MM-DD 여야 합니다.';
    }
    if (this.sessions.some((s) => s.sessionDate === dateStr)) {
      return '해당 날짜에 이미 세션이 등록되어 있습니다.';
    }
    const extra: Session = {
      id: `s-${dateStr}`,
      sessionDate: dateStr,
      startsAt: '20:00',
      endsAt: '22:00',
      checkinOpensAt: '19:50',
      status: 'scheduled',
      isExtra: true,
      note: note.trim() || '임시 보강 세션',
    };
    this.sessions = [...this.sessions, extra].sort((a, b) =>
      a.sessionDate.localeCompare(b.sessionDate)
    );
    this.showToast(`${dateStr} 임시 세션이 추가되었습니다.`);
    return null;
  }

  regenerateInviteCode() {
    const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.settings = {
      ...this.settings,
      inviteCode: `VIBE-${suffix}`,
    };
    this.showToast(`새 초대 코드가 발급되었습니다: ${this.settings.inviteCode}`);
  }

  toggleAllowSignups() {
    this.settings = {
      ...this.settings,
      allowNewSignups: !this.settings.allowNewSignups,
    };
    this.showToast(
      this.settings.allowNewSignups ? '신규 멤버 가입을 허용했습니다.' : '신규 멤버 가입을 일시 중지했습니다.'
    );
  }

  adminAddAttendance(sessionId: string, userId: string, goalText: string) {
    const exists = this.attendances.some((a) => a.sessionId === sessionId && a.userId === userId);
    if (exists) {
      this.showToast('이미 해당 세션에 출석 기록이 있습니다.');
      return;
    }
    const session = this.sessions.find((s) => s.id === sessionId);
    if (!session) return;
    this.attendances = [
      {
        id: `a-${session.sessionDate}-${userId}`,
        sessionId,
        userId,
        goalText: goalText.trim() || '(운영자 수동 출석 보정)',
        checkedInAt: `${session.sessionDate}T20:00:00+09:00`,
      },
      ...this.attendances,
    ];
    this.showToast('출석 기록을 수동으로 추가했습니다.');
  }

  adminRemoveAttendance(attendanceId: string) {
    this.attendances = this.attendances.filter((a) => a.id !== attendanceId);
    this.showToast('출석 기록을 삭제했습니다.');
  }
}

export const appStore = new AppStore();

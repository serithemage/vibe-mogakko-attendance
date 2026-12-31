<script lang="ts">
  import {
    Flame,
    CheckCircle2,
    Sparkles,
    ExternalLink,
    Clock,
    Users,
    Zap,
    Edit3,
  } from 'lucide-svelte';
  import { REACTION_EMOJIS } from '../../shared/types';
  import { appStore, TODAY_DATE } from '../store/appState.svelte';

  const user = $derived(appStore.currentUser!);
  const todaySession = $derived(appStore.todaySession);

  const todayFeed = $derived.by(() => {
    if (!todaySession) return [];
    return appStore.attendances
      .filter((a) => a.sessionId === todaySession.id)
      .flatMap((a) => {
        const author = appStore.users.find((u) => u.id === a.userId);
        if (!author) return [];
        const streak = appStore.getUserStreaks(a.userId).current;
        const attReactions = appStore.reactions.filter((r) => r.attendanceId === a.id);
        const emojiStats = REACTION_EMOJIS.map((emoji) => ({
          emoji,
          count: attReactions.filter((r) => r.emoji === emoji).length,
          reacted: attReactions.some((r) => r.emoji === emoji && r.userId === user.id),
        }));
        return [{ attendance: a, author, streak, emojiStats }];
      });
  });

  const myTodayAttendance = $derived.by(() => {
    if (!todaySession) return undefined;
    return appStore.attendances.find(
      (a) => a.sessionId === todaySession.id && a.userId === user.id
    );
  });

  const myStreaks = $derived(appStore.getUserStreaks(user.id));
  const myEarnedBadgesCount = $derived(
    appStore.getUserBadges(user.id).filter((b) => b.earned).length
  );

  let goalInput = $state('');
  let editingGoal = $state(false);
  let retroInput = $state('');
  let retroUrlInput = $state('');
  let showRetroForm = $state(false);

  $effect(() => {
    if (myTodayAttendance && !editingGoal) {
      goalInput = myTodayAttendance.goalText;
    }
    if (myTodayAttendance?.retrospectiveText && !showRetroForm) {
      retroInput = myTodayAttendance.retrospectiveText;
      retroUrlInput = myTodayAttendance.retrospectiveUrl ?? '';
    }
  });

  function handleCheckinSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (!goalInput.trim()) return;
    appStore.submitCheckin(goalInput);
    editingGoal = false;
  }

  function handleRetroSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (!retroInput.trim()) return;
    appStore.submitRetrospective(retroInput, retroUrlInput);
    showRetroForm = false;
  }

  function formatTime(iso: string): string {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
</script>

<div class="mx-auto max-w-5xl space-y-6 px-4 py-6">
  <!-- Session Status Banner -->
  <section
    class="relative overflow-hidden rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/10 via-white to-white p-5 dark:from-emerald-500/15 dark:via-zinc-900 dark:to-zinc-950"
  >
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <div class="mb-2 flex items-center gap-2">
          <span class="relative flex h-2.5 w-2.5">
            <span
              class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"
            ></span>
            <span class="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
          </span>
          <span class="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            LIVE · 오늘의 바이브 모각코 진행 중
          </span>
        </div>
        <h1 class="text-xl font-bold tracking-tight text-zinc-900 sm:text-2xl dark:text-white">
          {TODAY_DATE} (목) 정기 모각코
        </h1>
        <p class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
          <span class="inline-flex items-center gap-1">
            <Clock class="h-3.5 w-3.5" /> 20:00–22:00 (체크인 허용 19:50–22:00)
          </span>
          <span>·</span>
          <span>앞 10분 목표 소개 · 뒤 10분 결과 공유</span>
        </p>
      </div>

      <!-- Presence (Durable Object WebSocket) -->
      <div
        class="flex items-center gap-3 rounded-xl border border-zinc-200/80 bg-white/80 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/70"
      >
        <div class="flex -space-x-2">
          {#each appStore.onlineUsers.slice(0, 5) as online}
            <button
              type="button"
              onclick={() => appStore.navigate({ page: 'profile', username: online.username })}
              title="{online.displayName} (접속 중)"
              class="relative rounded-full ring-2 ring-white transition hover:z-10 hover:scale-110 dark:ring-zinc-950"
            >
              <img src={online.avatarUrl} alt={online.displayName} class="h-7 w-7 rounded-full" />
              <span
                class="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-500 ring-1 ring-white dark:ring-zinc-950"
              ></span>
            </button>
          {/each}
        </div>
        <div class="text-xs">
          <div class="flex items-center gap-1 font-semibold text-zinc-900 dark:text-zinc-100">
            <Users class="h-3.5 w-3.5 text-emerald-500" />
            {appStore.onlineUsers.length}명 접속 중
          </div>
          <div class="text-[11px] text-zinc-500">출석 {todayFeed.length}명 완료</div>
        </div>
      </div>
    </div>
  </section>

  <!-- Main Grid: Check-in + My Stats -->
  <div class="grid gap-6 lg:grid-cols-3">
    <!-- Check-in & Retro Column -->
    <div class="space-y-4 lg:col-span-2">
      <div
        class="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/70"
      >
        {#if !myTodayAttendance || editingGoal}
          <div class="mb-3 flex items-center justify-between">
            <h2 class="flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-zinc-100">
              <Sparkles class="h-4 w-4 text-emerald-500" />
              {myTodayAttendance ? '오늘 할 일 수정하기' : '오늘의 출석 체크인'}
            </h2>
            <span class="text-xs text-zinc-500">등록 즉시 출석 인정</span>
          </div>
          <form onsubmit={handleCheckinSubmit} class="space-y-3">
            <textarea
              bind:value={goalInput}
              rows="2"
              placeholder="오늘 2시간 동안 어떤 작업을 진행할 예정인가요? (예: Svelte 5 출석 체크 UI 목업 완성하기)"
              class="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            ></textarea>
            <div class="flex items-center justify-end gap-2">
              {#if editingGoal}
                <button
                  type="button"
                  onclick={() => (editingGoal = false)}
                  class="rounded-xl px-3.5 py-2 text-xs font-medium text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  취소
                </button>
              {/if}
              <button
                type="submit"
                disabled={!goalInput.trim()}
                class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-40 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
              >
                <CheckCircle2 class="h-4 w-4" />
                {myTodayAttendance ? '수정 저장' : '체크인하고 출석하기'}
              </button>
            </div>
          </form>
        {:else}
          <!-- Checked-in state -->
          <div class="flex items-start justify-between gap-3">
            <div>
              <div class="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 class="h-4 w-4" />
                오늘 출석 완료! ({formatTime(myTodayAttendance.checkedInAt)})
              </div>
              <p class="mt-2 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {myTodayAttendance.goalText}
              </p>
            </div>
            <button
              type="button"
              onclick={() => (editingGoal = true)}
              class="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              <Edit3 class="h-3 w-3" /> 수정
            </button>
          </div>

          <!-- Optional Retrospective Section -->
          <div class="mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            {#if !showRetroForm && !myTodayAttendance.retrospectiveText}
              <div class="flex items-center justify-between gap-2">
                <p class="text-xs text-zinc-500 dark:text-zinc-400">
                  작업이 끝났나요? 선택 회고를 남기면 잔디가 더 진해집니다 🌱 (당일 23:59까지)
                </p>
                <button
                  type="button"
                  onclick={() => (showRetroForm = true)}
                  class="shrink-0 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
                >
                  회고 작성 (선택)
                </button>
              </div>
            {:else if !showRetroForm && myTodayAttendance.retrospectiveText}
              <div class="rounded-xl bg-emerald-500/10 p-3">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    📝 오늘의 작업 회고
                  </span>
                  <button
                    type="button"
                    onclick={() => (showRetroForm = true)}
                    class="text-xs text-zinc-500 hover:underline dark:text-zinc-400"
                  >
                    수정
                  </button>
                </div>
                <p class="mt-1 text-sm text-zinc-800 dark:text-zinc-200">
                  {myTodayAttendance.retrospectiveText}
                </p>
                {#if myTodayAttendance.retrospectiveUrl}
                  <a
                    href={myTodayAttendance.retrospectiveUrl}
                    target="_blank"
                    rel="noreferrer"
                    class="mt-1.5 inline-flex items-center gap-1 text-xs text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    <ExternalLink class="h-3 w-3" /> 결과 링크 보기
                  </a>
                {/if}
              </div>
            {:else}
              <form onsubmit={handleRetroSubmit} class="space-y-2.5">
                <div class="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  오늘 완료한 내용 / 회고 남기기 (선택)
                </div>
                <textarea
                  bind:value={retroInput}
                  rows="2"
                  placeholder="오늘 작업한 결과나 배운 점을 짧게 공유해 주세요!"
                  class="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                ></textarea>
                <input
                  type="url"
                  bind:value={retroUrlInput}
                  placeholder="결과 링크 (선택 · GitHub PR, 커밋, 데모 URL 등)"
                  class="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                />
                <div class="flex justify-end gap-2">
                  <button
                    type="button"
                    onclick={() => (showRetroForm = false)}
                    class="rounded-lg px-3 py-1.5 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={!retroInput.trim()}
                    class="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40 dark:bg-emerald-500 dark:text-zinc-950"
                  >
                    회고 저장
                  </button>
                </div>
              </form>
            {/if}
          </div>
        {/if}
      </div>

      <!-- Live Feed -->
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-bold text-zinc-900 dark:text-zinc-100">
            실시간 작업 피드 <span class="text-emerald-500">({todayFeed.length})</span>
          </h2>
          <button
            type="button"
            onclick={() => appStore.simulateLiveEvent()}
            class="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-600 transition hover:border-emerald-500/40 hover:text-emerald-600 sm:hidden dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-emerald-400"
          >
            <Zap class="h-3.5 w-3.5" /> 실시간 시뮬
          </button>
        </div>

        {#each todayFeed as item (item.attendance.id)}
          <article
            class="rounded-2xl border border-zinc-200 bg-white p-4 transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700"
          >
            <div class="flex items-start justify-between gap-3">
              <button
                type="button"
                onclick={() => appStore.navigate({ page: 'profile', username: item.author.username })}
                class="flex items-center gap-2.5 text-left"
              >
                <img src={item.author.avatarUrl} alt={item.author.displayName} class="h-9 w-9 rounded-full" />
                <div>
                  <div class="flex items-center gap-1.5">
                    <span class="text-sm font-semibold text-zinc-900 hover:underline dark:text-zinc-100">
                      {item.author.displayName}
                    </span>
                    <span class="text-xs text-zinc-500">@{item.author.username}</span>
                    {#if item.streak >= 3}
                      <span
                        class="inline-flex items-center gap-0.5 rounded-full bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-orange-600 dark:text-orange-400"
                      >
                        🔥 {item.streak}연속
                      </span>
                    {/if}
                  </div>
                  <div class="text-[11px] text-zinc-500">
                    체크인 {formatTime(item.attendance.checkedInAt)}
                  </div>
                </div>
              </button>
            </div>

            <p class="mt-3 text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
              {item.attendance.goalText}
            </p>

            {#if item.attendance.retrospectiveText}
              <div
                class="mt-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2.5 text-xs text-zinc-700 dark:text-zinc-300"
              >
                <div class="font-semibold text-emerald-700 dark:text-emerald-400">
                  ✅ 작업 회고
                </div>
                <p class="mt-1 leading-relaxed">{item.attendance.retrospectiveText}</p>
                {#if item.attendance.retrospectiveUrl}
                  <a
                    href={item.attendance.retrospectiveUrl}
                    target="_blank"
                    rel="noreferrer"
                    class="mt-1 inline-flex items-center gap-1 text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    <ExternalLink class="h-3 w-3" /> {item.attendance.retrospectiveUrl}
                  </a>
                {/if}
              </div>
            {/if}

            <!-- Emoji Reactions -->
            <div class="mt-3 flex flex-wrap items-center gap-1.5">
              {#each item.emojiStats as stat (stat.emoji)}
                <button
                  type="button"
                  onclick={() => appStore.toggleReaction(item.attendance.id, stat.emoji)}
                  class="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition active:scale-95 {stat.reacted
                    ? 'border-emerald-500/50 bg-emerald-500/15 font-semibold text-emerald-700 dark:text-emerald-300'
                    : stat.count > 0
                      ? 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300'
                      : 'border-transparent bg-zinc-100/60 text-zinc-500 hover:bg-zinc-200/70 dark:bg-zinc-800/50 dark:text-zinc-400 dark:hover:bg-zinc-800'}"
                >
                  <span>{stat.emoji}</span>
                  {#if stat.count > 0}
                    <span>{stat.count}</span>
                  {/if}
                </button>
              {/each}
            </div>
          </article>
        {/each}
      </div>
    </div>

    <!-- Right Sidebar: My Summary -->
    <aside class="space-y-4">
      <div
        class="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
      >
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold text-zinc-900 dark:text-zinc-100">나의 모각코 현황</h3>
          <button
            type="button"
            onclick={() => appStore.navigate({ page: 'profile', username: user.username })}
            class="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
          >
            전체 잔디 →
          </button>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-3">
          <div class="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950">
            <div class="text-[11px] text-zinc-500">현재 스트릭</div>
            <div class="mt-1 flex items-center gap-1 text-xl font-bold text-orange-500">
              <Flame class="h-5 w-5" /> {myStreaks.current}회
            </div>
          </div>
          <div class="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950">
            <div class="text-[11px] text-zinc-500">최장 스트릭</div>
            <div class="mt-1 text-xl font-bold text-zinc-900 dark:text-zinc-100">
              {myStreaks.longest}회
            </div>
          </div>
        </div>

        <div class="mt-3 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950">
          <div class="flex items-center justify-between text-xs">
            <span class="text-zinc-500">획득한 배지</span>
            <span class="font-semibold text-emerald-600 dark:text-emerald-400">
              {myEarnedBadgesCount} / 9개
            </span>
          </div>
          <div class="mt-2 flex flex-wrap gap-1.5">
            {#each appStore.getUserBadges(user.id).filter((b) => b.earned) as badge}
              <span
                title="{badge.name}: {badge.description}"
                class="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              >
                {badge.emoji} {badge.name}
              </span>
            {/each}
          </div>
        </div>
      </div>

      <!-- Mini Leaderboard Preview -->
      <div
        class="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
      >
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold text-zinc-900 dark:text-zinc-100">12월 리더보드 TOP 3</h3>
          <button
            type="button"
            onclick={() => appStore.navigate({ page: 'leaderboard' })}
            class="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
          >
            전체 보기 →
          </button>
        </div>
        <div class="mt-3 space-y-2.5">
          {#each appStore.getLeaderboard('month').slice(0, 3) as row, i}
            <button
              type="button"
              onclick={() => appStore.navigate({ page: 'profile', username: row.user.username })}
              class="flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-left transition hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
            >
              <div class="flex items-center gap-2.5">
                <span class="w-5 text-center text-sm font-bold">
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}
                </span>
                <img src={row.user.avatarUrl} alt={row.user.displayName} class="h-7 w-7 rounded-full" />
                <div>
                  <div class="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {row.user.displayName}
                  </div>
                  <div class="text-[11px] text-zinc-500">출석률 {row.rate}%</div>
                </div>
              </div>
              <span class="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                {row.count}회
              </span>
            </button>
          {/each}
        </div>
      </div>
    </aside>
  </div>
</div>

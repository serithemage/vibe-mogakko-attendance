<script lang="ts">
  import { Trophy, Flame, FileText } from 'lucide-svelte';
  import { appStore } from '../store/appState.svelte';

  let period = $state<'week' | 'month' | 'all'>('month');
  const rows = $derived(appStore.getLeaderboard(period));
  const periodLabel = $derived(
    period === 'week' ? '이번 주 (12/27–12/31)' : period === 'month' ? '2026년 12월' : '전체 누적'
  );
</script>

<div class="mx-auto max-w-5xl space-y-6 px-4 py-6">
  <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
    <div>
      <h1 class="flex items-center gap-2 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
        <Trophy class="h-6 w-6 text-amber-500" />
        출석 리더보드
      </h1>
      <p class="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
        {periodLabel} · 열린 세션 {rows[0]?.totalSessions ?? 0}회 기준 (동점 시 회고 수 → 최장 스트릭 순)
      </p>
    </div>

    <div class="inline-flex rounded-xl border border-zinc-200 bg-zinc-100 p-1 text-xs font-semibold dark:border-zinc-800 dark:bg-zinc-900">
      {#each [
        { id: 'week', label: '이번 주' },
        { id: 'month', label: '이번 달' },
        { id: 'all', label: '전체 누적' },
      ] as tab}
        <button
          type="button"
          onclick={() => (period = tab.id as 'week' | 'month' | 'all')}
          class="rounded-lg px-3.5 py-1.5 transition {period === tab.id
            ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-white'
            : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'}"
        >
          {tab.label}
        </button>
      {/each}
    </div>
  </div>

  <!-- Top 3 Podium -->
  <div class="grid gap-4 sm:grid-cols-3">
    {#each rows.slice(0, 3) as row, idx}
      <button
        type="button"
        onclick={() => appStore.navigate({ page: 'profile', username: row.user.username })}
        class="rounded-2xl border p-5 text-left transition hover:-translate-y-0.5 {idx === 0
          ? 'border-amber-500/40 bg-gradient-to-b from-amber-500/10 to-white dark:from-amber-500/10 dark:to-zinc-900/70'
          : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70'}"
      >
        <div class="flex items-center justify-between">
          <span class="text-2xl">{idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}</span>
          <span
            class="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"
          >
            출석률 {row.rate}%
          </span>
        </div>
        <div class="mt-3 flex items-center gap-3">
          <img src={row.user.avatarUrl} alt={row.user.displayName} class="h-11 w-11 rounded-full" />
          <div>
            <div class="text-base font-bold text-zinc-900 dark:text-zinc-100">
              {row.user.displayName}
            </div>
            <div class="text-xs text-zinc-500">@{row.user.username}</div>
          </div>
        </div>
        <div class="mt-4 flex items-center justify-between border-t border-zinc-200/70 pt-3 text-xs dark:border-zinc-800">
          <span class="font-semibold text-zinc-900 dark:text-zinc-100">{row.count}회 출석</span>
          <span class="text-orange-500">🔥 {row.currentStreak}연속</span>
          <span class="text-zinc-500">회고 {row.retroCount}회</span>
        </div>
      </button>
    {/each}
  </div>

  <!-- Full Table -->
  <div class="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70">
    <div class="overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead class="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
          <tr>
            <th class="px-4 py-3 font-medium">순위</th>
            <th class="px-4 py-3 font-medium">멤버</th>
            <th class="px-4 py-3 font-medium">출석 횟수</th>
            <th class="px-4 py-3 font-medium">출석률</th>
            <th class="px-4 py-3 font-medium">현재 스트릭</th>
            <th class="px-4 py-3 font-medium">회고</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
          {#each rows as row, idx}
            <tr
              onclick={() => appStore.navigate({ page: 'profile', username: row.user.username })}
              class="cursor-pointer transition hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
            >
              <td class="px-4 py-3.5 font-bold text-zinc-500 dark:text-zinc-400">
                #{idx + 1}
              </td>
              <td class="px-4 py-3.5">
                <div class="flex items-center gap-2.5">
                  <img src={row.user.avatarUrl} alt={row.user.displayName} class="h-8 w-8 rounded-full" />
                  <div>
                    <div class="font-semibold text-zinc-900 dark:text-zinc-100">
                      {row.user.displayName}
                    </div>
                    <div class="text-xs text-zinc-500">@{row.user.username}</div>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3.5 font-semibold text-zinc-900 dark:text-zinc-100">
                {row.count} / {row.totalSessions}회
              </td>
              <td class="px-4 py-3.5">
                <div class="flex items-center gap-2">
                  <div class="h-2 w-24 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <div
                      class="h-full rounded-full bg-emerald-500"
                      style="width: {row.rate}%"
                    ></div>
                  </div>
                  <span class="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {row.rate}%
                  </span>
                </div>
              </td>
              <td class="px-4 py-3.5">
                <span class="inline-flex items-center gap-1 text-xs font-semibold text-orange-500">
                  <Flame class="h-3.5 w-3.5" /> {row.currentStreak}연속
                </span>
              </td>
              <td class="px-4 py-3.5">
                <span class="inline-flex items-center gap-1 text-xs text-zinc-600 dark:text-zinc-400">
                  <FileText class="h-3.5 w-3.5" /> {row.retroCount}회
                </span>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</div>

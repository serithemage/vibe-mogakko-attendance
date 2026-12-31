<script lang="ts">
  import { Flame, CalendarCheck, FileText, Award, ExternalLink } from 'lucide-svelte';
  import AttendanceHeatmap from '../components/AttendanceHeatmap.svelte';
  import { appStore } from '../store/appState.svelte';

  let { username }: { username: string } = $props();

  const member = $derived(
    appStore.users.find((u) => u.username === username) ?? appStore.currentUser!
  );
  const streaks = $derived(appStore.getUserStreaks(member.id));
  const badges = $derived(appStore.getUserBadges(member.id));
  const earnedCount = $derived(badges.filter((b) => b.earned).length);

  const memberAttendances = $derived.by(() => {
    const sessionMap = new Map(appStore.sessions.map((s) => [s.id, s]));
    return appStore.attendances
      .filter((a) => a.userId === member.id)
      .map((a) => ({
        attendance: a,
        session: sessionMap.get(a.sessionId),
      }))
      .sort((a, b) =>
        (b.session?.sessionDate ?? '').localeCompare(a.session?.sessionDate ?? '')
      );
  });

  const retroCount = $derived(
    memberAttendances.filter((x) => Boolean(x.attendance.retrospectiveText)).length
  );
</script>

<div class="mx-auto max-w-5xl space-y-6 px-4 py-6">
  <!-- Member Profile Header -->
  <section
    class="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/70"
  >
    <div class="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
      <div class="flex items-center gap-4">
        <img
          src={member.avatarUrl}
          alt={member.displayName}
          class="h-16 w-16 rounded-2xl ring-2 ring-emerald-500/30"
        />
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {member.displayName}
            </h1>
            {#if member.role === 'admin'}
              <span
                class="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400"
              >
                운영자
              </span>
            {/if}
          </div>
          <p class="text-sm text-zinc-500">@{member.username}</p>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div class="rounded-xl bg-zinc-50 px-3.5 py-2.5 dark:bg-zinc-950">
          <div class="text-[11px] text-zinc-500">현재 스트릭</div>
          <div class="mt-0.5 flex items-center gap-1 text-lg font-bold text-orange-500">
            <Flame class="h-4 w-4" /> {streaks.current}회
          </div>
        </div>
        <div class="rounded-xl bg-zinc-50 px-3.5 py-2.5 dark:bg-zinc-950">
          <div class="text-[11px] text-zinc-500">최장 스트릭</div>
          <div class="mt-0.5 text-lg font-bold text-zinc-900 dark:text-zinc-100">
            {streaks.longest}회
          </div>
        </div>
        <div class="rounded-xl bg-zinc-50 px-3.5 py-2.5 dark:bg-zinc-950">
          <div class="text-[11px] text-zinc-500">누적 출석</div>
          <div class="mt-0.5 flex items-center gap-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">
            <CalendarCheck class="h-4 w-4" /> {memberAttendances.length}회
          </div>
        </div>
        <div class="rounded-xl bg-zinc-50 px-3.5 py-2.5 dark:bg-zinc-950">
          <div class="text-[11px] text-zinc-500">작성 회고</div>
          <div class="mt-0.5 flex items-center gap-1 text-lg font-bold text-zinc-900 dark:text-zinc-100">
            <FileText class="h-4 w-4" /> {retroCount}회
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- GitHub-style Contribution Heatmap -->
  <section
    class="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/70"
  >
    <div class="mb-4 flex items-center justify-between">
      <h2 class="text-base font-bold text-zinc-900 dark:text-zinc-100">
        출석 잔디 히트맵 (최근 16주)
      </h2>
      <span class="text-xs text-zinc-500">화·목·토 정기 세션 기준</span>
    </div>
    <AttendanceHeatmap userId={member.id} />
  </section>

  <!-- Badges -->
  <section
    class="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/70"
  >
    <div class="mb-4 flex items-center justify-between">
      <h2 class="flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-zinc-100">
        <Award class="h-5 w-5 text-emerald-500" />
        출석 마일스톤 배지
      </h2>
      <span class="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
        {earnedCount} / {badges.length} 획득
      </span>
    </div>

    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {#each badges as badge}
        <div
          class="flex items-start gap-3 rounded-xl border p-3.5 transition {badge.earned
            ? 'border-emerald-500/30 bg-emerald-500/5'
            : 'border-zinc-200 bg-zinc-50/50 opacity-50 grayscale dark:border-zinc-800 dark:bg-zinc-950/50'}"
        >
          <div class="text-2xl">{badge.emoji}</div>
          <div>
            <div class="flex items-center gap-1.5 text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {badge.name}
              <span class="rounded bg-zinc-200/80 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                {badge.category}
              </span>
            </div>
            <p class="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{badge.description}</p>
          </div>
        </div>
      {/each}
    </div>
  </section>

  <!-- Past Logs Archive -->
  <section
    class="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/70"
  >
    <h2 class="mb-4 text-base font-bold text-zinc-900 dark:text-zinc-100">
      최근 모각코 작업 아카이브
    </h2>
    <div class="space-y-3">
      {#each memberAttendances.slice(0, 8) as entry}
        <div class="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
          <div class="flex items-center justify-between text-xs text-zinc-500">
            <span class="font-semibold text-zinc-700 dark:text-zinc-300">
              {entry.session?.sessionDate ?? '-'}
            </span>
            {#if entry.attendance.retrospectiveText}
              <span class="text-emerald-600 dark:text-emerald-400">체크인 + 회고</span>
            {:else}
              <span>체크인 완료</span>
            {/if}
          </div>
          <p class="mt-1.5 text-sm font-medium text-zinc-900 dark:text-zinc-100">
            {entry.attendance.goalText}
          </p>
          {#if entry.attendance.retrospectiveText}
            <p class="mt-2 rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-600 dark:bg-zinc-950 dark:text-zinc-400">
              📝 {entry.attendance.retrospectiveText}
              {#if entry.attendance.retrospectiveUrl}
                <a
                  href={entry.attendance.retrospectiveUrl}
                  target="_blank"
                  rel="noreferrer"
                  class="ml-2 inline-flex items-center gap-0.5 text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  <ExternalLink class="h-3 w-3" /> 링크
                </a>
              {/if}
            </p>
          {/if}
        </div>
      {/each}
    </div>
  </section>
</div>

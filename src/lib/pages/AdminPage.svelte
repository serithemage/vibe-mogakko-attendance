<script lang="ts">
  import { ShieldCheck, KeyRound, RefreshCw, Copy, Link2, CalendarPlus, Trash2, UserPlus } from 'lucide-svelte';
  import { appStore } from '../store/appState.svelte';

  let extraDate = $state(appStore.todayDate);
  let extraNote = $state('임시 보강 모각코');
  let extraError = $state<string | null>(null);

  let manualSessionId = $state(`s-${appStore.todayDate}`);
  let manualUserId = $state('');
  let manualGoal = $state('');

  $effect(() => {
    if (!manualUserId && appStore.users[0]) {
      manualUserId = appStore.users[0].id;
    }
  });

  const recentSessions = $derived(
    [...appStore.sessions]
      .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate))
      .slice(0, 20)
  );

  const selectedSessionAttendances = $derived(
    appStore.attendances
      .filter((a) => a.sessionId === manualSessionId)
      .map((a) => ({
        attendance: a,
        user: appStore.users.find((u) => u.id === a.userId),
      }))
  );

  async function copyInviteCode() {
    try {
      await navigator.clipboard.writeText(appStore.settings.inviteCode);
      appStore.showToast(`초대 코드(${appStore.settings.inviteCode})를 복사했습니다.`);
    } catch {
      appStore.showToast(`초대 코드: ${appStore.settings.inviteCode}`);
    }
  }

  async function copyInviteLink() {
    const link = `${window.location.origin}/?code=${encodeURIComponent(appStore.settings.inviteCode)}`;
    try {
      await navigator.clipboard.writeText(link);
      appStore.showToast('초대 링크를 복사했습니다! 모임 채널에 공유해 주세요.');
    } catch {
      appStore.showToast(`초대 링크: ${link}`);
    }
  }

  async function handleAddExtraSession(e: SubmitEvent) {
    e.preventDefault();
    extraError = await appStore.addExtraSession(extraDate, extraNote);
  }

  async function handleManualAdd(e: SubmitEvent) {
    e.preventDefault();
    if (!manualUserId) return;
    await appStore.adminAddAttendance(manualSessionId, manualUserId, manualGoal);
    manualGoal = '';
  }
</script>

<div class="mx-auto max-w-5xl space-y-6 px-4 py-6">
  <div>
    <h1 class="flex items-center gap-2 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
      <ShieldCheck class="h-6 w-6 text-amber-500" />
      운영자 콘솔
    </h1>
    <p class="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
      운영자 계정 (<code>serithemage@gmail.com</code>) 전용 관리 화면입니다.
    </p>
  </div>

  <!-- Invite Code Management -->
  <section
    class="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
  >
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h2 class="flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-zinc-100">
          <KeyRound class="h-4 w-4 text-emerald-500" />
          초대 코드 & 신규 가입 제어
        </h2>
        <p class="mt-1 text-xs text-zinc-500">
          현재 등록된 멤버: {appStore.users.length} / 20명 (권장 규모)
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <code
          class="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2 text-sm font-bold tracking-widest text-emerald-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-emerald-400"
        >
          {appStore.settings.inviteCode}
        </code>
        <button
          type="button"
          onclick={copyInviteLink}
          class="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950"
        >
          <Link2 class="h-3.5 w-3.5" /> 초대 링크 복사
        </button>
        <button
          type="button"
          onclick={copyInviteCode}
          class="inline-flex items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <Copy class="h-3.5 w-3.5" /> 코드 복사
        </button>
        <button
          type="button"
          onclick={() => appStore.regenerateInviteCode()}
          class="inline-flex items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <RefreshCw class="h-3.5 w-3.5" /> 재발급
        </button>
        <button
          type="button"
          onclick={() => appStore.toggleAllowSignups()}
          class="rounded-xl px-3 py-2 text-xs font-semibold transition {appStore.settings.allowNewSignups
            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
            : 'bg-red-500/15 text-red-600 dark:text-red-400'}"
        >
          {appStore.settings.allowNewSignups ? '신규 가입: 허용 중' : '신규 가입: 중지됨'}
        </button>
      </div>
    </div>
  </section>

  <div class="grid gap-6 lg:grid-cols-2">
    <!-- Session Schedule Management -->
    <section
      class="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
    >
      <h2 class="flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-zinc-100">
        <CalendarPlus class="h-4 w-4 text-emerald-500" />
        세션 일정 관리 (휴강 · 임시 보강)
      </h2>

      <form onsubmit={handleAddExtraSession} class="mt-4 flex flex-wrap gap-2">
        <input
          type="date"
          bind:value={extraDate}
          class="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
        />
        <input
          type="text"
          bind:value={extraNote}
          placeholder="메모 (예: 연말 번개 모각코)"
          class="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
        />
        <button
          type="submit"
          class="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950"
        >
          임시 추가
        </button>
      </form>
      {#if extraError}
        <p class="mt-2 text-xs text-red-500">{extraError}</p>
      {/if}

      <div class="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
        {#each recentSessions as s}
          <div
            class="flex items-center justify-between rounded-xl border border-zinc-200 px-3 py-2.5 text-xs dark:border-zinc-800"
          >
            <div>
              <div class="flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                {s.sessionDate}
                {#if s.isExtra}
                  <span class="rounded bg-blue-500/15 px-1.5 py-0.5 text-[10px] text-blue-600 dark:text-blue-400">
                    임시
                  </span>
                {/if}
                {#if s.status === 'cancelled'}
                  <span class="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-600 dark:text-amber-400">
                    휴강
                  </span>
                {/if}
              </div>
              {#if s.note}
                <div class="text-[11px] text-zinc-500">{s.note}</div>
              {/if}
            </div>
            <button
              type="button"
              onclick={() => appStore.toggleSessionCancelled(s.id)}
              class="rounded-lg border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {s.status === 'cancelled' ? '휴강 해제' : '휴강 처리'}
            </button>
          </div>
        {/each}
      </div>
    </section>

    <!-- Manual Attendance Correction -->
    <section
      class="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
    >
      <h2 class="flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-zinc-100">
        <UserPlus class="h-4 w-4 text-emerald-500" />
        출석 기록 수동 보정
      </h2>

      <form onsubmit={handleManualAdd} class="mt-4 space-y-2.5">
        <div class="grid grid-cols-2 gap-2">
          <select
            bind:value={manualSessionId}
            class="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
          >
            {#each recentSessions as s}
              <option value={s.id}>{s.sessionDate} {s.status === 'cancelled' ? '(휴강)' : ''}</option>
            {/each}
          </select>
          <select
            bind:value={manualUserId}
            class="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
          >
            {#each appStore.users as u}
              <option value={u.id}>{u.displayName} (@{u.username})</option>
            {/each}
          </select>
        </div>
        <div class="flex gap-2">
          <input
            type="text"
            bind:value={manualGoal}
            placeholder="보정 사유 또는 작업 내용 (선택)"
            class="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
          />
          <button
            type="submit"
            class="rounded-xl bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950"
          >
            출석 추가
          </button>
        </div>
      </form>

      <div class="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
        <div class="text-[11px] font-semibold text-zinc-500">
          선택된 세션 출석자 ({selectedSessionAttendances.length}명)
        </div>
        {#each selectedSessionAttendances as item}
          <div
            class="flex items-center justify-between rounded-xl border border-zinc-200 px-3 py-2 text-xs dark:border-zinc-800"
          >
            <div class="min-w-0 pr-2">
              <div class="font-semibold text-zinc-900 dark:text-zinc-100">
                {item.user?.displayName ?? item.attendance.userId}
              </div>
              <div class="truncate text-[11px] text-zinc-500">{item.attendance.goalText}</div>
            </div>
            <button
              type="button"
              onclick={() => appStore.adminRemoveAttendance(item.attendance.id)}
              title="출석 기록 삭제"
              class="rounded-lg p-1.5 text-zinc-400 hover:bg-red-500/10 hover:text-red-500"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
        {/each}
      </div>
    </section>
  </div>
</div>

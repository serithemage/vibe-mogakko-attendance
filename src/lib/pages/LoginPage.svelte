<script lang="ts">
  import { Flame, Github, KeyRound, ArrowRight } from 'lucide-svelte';
  import { appStore } from '../store/appState.svelte';

  let mode = $state<'invite' | 'existing'>('invite');
  let inviteCode = $state('VIBE2026');
  let username = $state('');
  let displayName = $state('');
  let errorMsg = $state<string | null>(null);

  function handleSignup(e: SubmitEvent) {
    e.preventDefault();
    errorMsg = appStore.signupWithInviteCode(inviteCode, username, displayName);
  }
</script>

<div class="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center px-4 py-12">
  <div class="mb-8 text-center">
    <div
      class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500 ring-1 ring-emerald-500/30"
    >
      <Flame class="h-7 w-7" />
    </div>
    <h1 class="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
      바이브 모각코 출석 체크
    </h1>
    <p class="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
      매주 화·목·토 20:00–22:00 · 함께 몰입하고 잔디를 채워보세요
    </p>
  </div>

  <div
    class="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70"
  >
    <!-- Mode Tabs -->
    <div class="mb-5 grid grid-cols-2 rounded-xl bg-zinc-100 p-1 text-xs font-semibold dark:bg-zinc-950">
      <button
        type="button"
        onclick={() => {
          mode = 'invite';
          errorMsg = null;
        }}
        class="rounded-lg py-2 transition {mode === 'invite'
          ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-white'
          : 'text-zinc-500 dark:text-zinc-400'}"
      >
        신규 멤버 (초대 코드)
      </button>
      <button
        type="button"
        onclick={() => {
          mode = 'existing';
          errorMsg = null;
        }}
        class="rounded-lg py-2 transition {mode === 'existing'
          ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-white'
          : 'text-zinc-500 dark:text-zinc-400'}"
      >
        기존 멤버 (빠른 체험)
      </button>
    </div>

    {#if mode === 'invite'}
      <form onsubmit={handleSignup} class="space-y-4">
        <div>
          <label for="invite-code" class="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            초대 코드 <span class="text-zinc-400">(Mock 기본값: {appStore.settings.inviteCode})</span>
          </label>
          <div class="relative">
            <KeyRound class="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <input
              id="invite-code"
              type="text"
              bind:value={inviteCode}
              placeholder="초대 코드 입력"
              class="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="gh-user" class="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              GitHub 아이디
            </label>
            <input
              id="gh-user"
              type="text"
              bind:value={username}
              placeholder="예: vibe-coder"
              required
              class="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>
          <div>
            <label for="display-name" class="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              이름 (표시명)
            </label>
            <input
              id="display-name"
              type="text"
              bind:value={displayName}
              placeholder="예: 홍길동"
              class="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>
        </div>

        {#if errorMsg}
          <p class="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
            {errorMsg}
          </p>
        {/if}

        <button
          type="submit"
          class="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
        >
          <Github class="h-4 w-4" />
          GitHub로 멤버 등록 & 시작하기
        </button>
      </form>
    {:else}
      <div class="space-y-2">
        <p class="mb-3 text-xs text-zinc-500 dark:text-zinc-400">
          목업 체험을 위해 기존 멤버 계정으로 바로 로그인할 수 있습니다.
        </p>
        {#each appStore.users.slice(0, 4) as m}
          <button
            type="button"
            onclick={() => appStore.loginAsExisting(m.id)}
            class="flex w-full items-center justify-between rounded-xl border border-zinc-200 px-3.5 py-2.5 text-left transition hover:border-emerald-500/50 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50"
          >
            <div class="flex items-center gap-2.5">
              <img src={m.avatarUrl} alt={m.displayName} class="h-8 w-8 rounded-full" />
              <div>
                <div class="flex items-center gap-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {m.displayName}
                  {#if m.role === 'admin'}
                    <span class="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                      운영자
                    </span>
                  {/if}
                </div>
                <div class="text-xs text-zinc-500">@{m.username}</div>
              </div>
            </div>
            <ArrowRight class="h-4 w-4 text-zinc-400" />
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>

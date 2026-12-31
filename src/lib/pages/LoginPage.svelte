<script lang="ts">
  import { Flame, Github, KeyRound, ShieldCheck } from 'lucide-svelte';
  import { appStore } from '../store/appState.svelte';

  let inviteCode = $state('');
  let devUsername = $state('');
  let devDisplayName = $state('');
  let errorMsg = $state<string | null>(null);
  let submitting = $state(false);

  $effect(() => {
    if (appStore.initialInviteCode && !inviteCode) {
      inviteCode = appStore.initialInviteCode;
    }
    if (appStore.authError) {
      errorMsg = appStore.authError;
    }
  });

  function handleGithubAuth(e: SubmitEvent) {
    e.preventDefault();
    appStore.startGithubLogin(inviteCode);
  }

  async function handleDevLogin(e: SubmitEvent) {
    e.preventDefault();
    if (!devUsername.trim()) return;
    submitting = true;
    errorMsg = await appStore.devLogin({
      username: devUsername.trim(),
      displayName: devDisplayName.trim() || undefined,
      inviteCode: inviteCode.trim() || undefined,
    });
    submitting = false;
  }

  async function handleAdminQuickLogin() {
    submitting = true;
    errorMsg = await appStore.devLogin({
      username: 'serithemage',
      displayName: '운영자 (serithemage)',
      email: 'serithemage@gmail.com',
    });
    submitting = false;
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
    {#if appStore.oauthConfigured}
      <form onsubmit={handleGithubAuth} class="space-y-4">
        <div>
          <label for="invite-code" class="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            초대 코드 <span class="text-zinc-400">(신규 멤버만 입력 · 기존 멤버는 비워두세요)</span>
          </label>
          <div class="relative">
            <KeyRound class="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <input
              id="invite-code"
              type="text"
              bind:value={inviteCode}
              placeholder="초대 링크로 접속하면 자동 입력됩니다"
              class="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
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
          GitHub로 계속하기
        </button>
      </form>
    {:else}
      <!-- 로컬 개발 환경 (GITHUB_CLIENT_ID 미설정 시 D1 연동 테스트용 로그인) -->
      <div class="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
        로컬 개발 모드입니다. <code>.dev.vars</code>에 GitHub OAuth 키를 넣으면 실제 GitHub OAuth 버튼이 활성화됩니다.
      </div>

      <button
        type="button"
        disabled={submitting}
        onclick={handleAdminQuickLogin}
        class="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
      >
        <ShieldCheck class="h-4 w-4" />
        운영자 (serithemage@gmail.com)로 로그인
      </button>

      <div class="my-4 flex items-center gap-2 text-[11px] text-zinc-400">
        <div class="h-px flex-1 bg-zinc-200 dark:bg-zinc-800"></div>
        <span>또는 일반 멤버 초대 가입 테스트</span>
        <div class="h-px flex-1 bg-zinc-200 dark:bg-zinc-800"></div>
      </div>

      <form onsubmit={handleDevLogin} class="space-y-3">
        <div>
          <label for="dev-invite" class="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            초대 코드 <span class="text-zinc-400">(기본: VIBE2026)</span>
          </label>
          <input
            id="dev-invite"
            type="text"
            bind:value={inviteCode}
            placeholder="VIBE2026"
            class="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <input
            type="text"
            bind:value={devUsername}
            placeholder="GitHub 아이디"
            required
            class="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
          />
          <input
            type="text"
            bind:value={devDisplayName}
            placeholder="표시 이름"
            class="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        {#if errorMsg}
          <p class="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
            {errorMsg}
          </p>
        {/if}

        <button
          type="submit"
          disabled={submitting}
          class="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-300 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          <Github class="h-4 w-4" />
          로컬 테스트 멤버로 입장
        </button>
      </form>
    {/if}
  </div>
</div>

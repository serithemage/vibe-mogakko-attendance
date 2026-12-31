<script lang="ts">
  import {
    Flame,
    Trophy,
    User as UserIcon,
    ShieldCheck,
    Sun,
    Moon,
    LogOut,
    Zap,
  } from 'lucide-svelte';
  import { appStore } from '../store/appState.svelte';

  const user = $derived(appStore.currentUser);
  const route = $derived(appStore.route);
</script>

{#if user}
  <header
    class="sticky top-0 z-30 border-b border-zinc-200 bg-white/85 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85"
  >
    <div class="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
      <!-- Brand -->
      <button
        type="button"
        onclick={() => appStore.navigate({ page: 'home' })}
        class="flex items-center gap-2.5 text-left transition hover:opacity-85"
      >
        <div
          class="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-500/30 dark:text-emerald-400"
        >
          <Flame class="h-5 w-5" />
        </div>
        <div>
          <div class="flex items-center gap-1.5 text-sm font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            바이브 모각코
            <span
              class="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400"
            >
              MOCK
            </span>
          </div>
          <div class="text-[11px] text-zinc-500 dark:text-zinc-400">화·목·토 20:00–22:00</div>
        </div>
      </button>

      <!-- Nav Tabs -->
      <nav class="hidden items-center gap-1 md:flex">
        <button
          type="button"
          onclick={() => appStore.navigate({ page: 'home' })}
          class="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition {route.page === 'home'
            ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-white'
            : 'text-zinc-600 hover:bg-zinc-100/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'}"
        >
          <Flame class="h-4 w-4" />
          오늘의 모각코
        </button>

        <button
          type="button"
          onclick={() => appStore.navigate({ page: 'leaderboard' })}
          class="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition {route.page === 'leaderboard'
            ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-white'
            : 'text-zinc-600 hover:bg-zinc-100/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'}"
        >
          <Trophy class="h-4 w-4" />
          리더보드
        </button>

        <button
          type="button"
          onclick={() => appStore.navigate({ page: 'profile', username: user.username })}
          class="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition {route.page === 'profile' &&
          route.username === user.username
            ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-white'
            : 'text-zinc-600 hover:bg-zinc-100/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'}"
        >
          <UserIcon class="h-4 w-4" />
          내 잔디
        </button>

        {#if user.role === 'admin'}
          <button
            type="button"
            onclick={() => appStore.navigate({ page: 'admin' })}
            class="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition {route.page === 'admin'
              ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-white'
              : 'text-zinc-600 hover:bg-zinc-100/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'}"
          >
            <ShieldCheck class="h-4 w-4" />
            운영자
          </button>
        {/if}
      </nav>

      <!-- Right Controls -->
      <div class="flex items-center gap-2">
        <button
          type="button"
          onclick={() => appStore.simulateLiveEvent()}
          title="Durable Object 실시간 WebSocket 이벤트 시뮬레이션"
          class="hidden items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-500/20 sm:flex dark:text-emerald-300"
        >
          <Zap class="h-3.5 w-3.5" />
          실시간 시뮬
        </button>

        <button
          type="button"
          onclick={() => appStore.toggleTheme()}
          aria-label="테마 전환"
          class="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900"
        >
          {#if appStore.theme === 'dark'}
            <Sun class="h-4 w-4" />
          {:else}
            <Moon class="h-4 w-4" />
          {/if}
        </button>

        <button
          type="button"
          onclick={() => appStore.navigate({ page: 'profile', username: user.username })}
          class="flex items-center gap-2 rounded-lg border border-zinc-200 py-1 pl-1.5 pr-2.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          <img
            src={user.avatarUrl}
            alt={user.displayName}
            class="h-6 w-6 rounded-full bg-zinc-200 dark:bg-zinc-800"
          />
          <span class="hidden sm:inline">{user.displayName}</span>
        </button>

        <button
          type="button"
          onclick={() => appStore.logout()}
          aria-label="로그아웃"
          title="로그아웃 (로그인 화면 체험)"
          class="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
        >
          <LogOut class="h-4 w-4" />
        </button>
      </div>
    </div>

    <!-- Mobile Bottom Nav Row -->
    <div class="flex items-center justify-around border-t border-zinc-200 px-2 py-1.5 md:hidden dark:border-zinc-800">
      <button
        type="button"
        onclick={() => appStore.navigate({ page: 'home' })}
        class="flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium {route.page === 'home'
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-zinc-500 dark:text-zinc-400'}"
      >
        <Flame class="h-3.5 w-3.5" /> 오늘
      </button>
      <button
        type="button"
        onclick={() => appStore.navigate({ page: 'leaderboard' })}
        class="flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium {route.page === 'leaderboard'
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-zinc-500 dark:text-zinc-400'}"
      >
        <Trophy class="h-3.5 w-3.5" /> 리더보드
      </button>
      <button
        type="button"
        onclick={() => appStore.navigate({ page: 'profile', username: user.username })}
        class="flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium {route.page === 'profile'
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-zinc-500 dark:text-zinc-400'}"
      >
        <UserIcon class="h-3.5 w-3.5" /> 내 잔디
      </button>
      {#if user.role === 'admin'}
        <button
          type="button"
          onclick={() => appStore.navigate({ page: 'admin' })}
          class="flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium {route.page === 'admin'
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-zinc-500 dark:text-zinc-400'}"
        >
          <ShieldCheck class="h-3.5 w-3.5" /> 운영자
        </button>
      {/if}
    </div>
  </header>
{/if}

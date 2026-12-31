<script lang="ts">
  import Navbar from './lib/components/Navbar.svelte';
  import LoginPage from './lib/pages/LoginPage.svelte';
  import HomePage from './lib/pages/HomePage.svelte';
  import LeaderboardPage from './lib/pages/LeaderboardPage.svelte';
  import ProfilePage from './lib/pages/ProfilePage.svelte';
  import AdminPage from './lib/pages/AdminPage.svelte';
  import { appStore } from './lib/store/appState.svelte';

  const route = $derived(appStore.route);
</script>

<div class="min-h-screen bg-zinc-50 text-zinc-900 transition-colors dark:bg-zinc-950 dark:text-zinc-100">
  <Navbar />

  <main class="pb-16">
    {#if appStore.loading}
      <div class="flex min-h-[60vh] items-center justify-center text-sm text-zinc-500">
        바이브 모각코 불러오는 중...
      </div>
    {:else if !appStore.currentUser || route.page === 'login'}
      <LoginPage />
    {:else if route.page === 'home'}
      <HomePage />
    {:else if route.page === 'leaderboard'}
      <LeaderboardPage />
    {:else if route.page === 'profile'}
      <ProfilePage username={route.username} />
    {:else if route.page === 'admin'}
      <AdminPage />
    {/if}
  </main>

  <!-- Toast Notification -->
  {#if appStore.toastMessage}
    <div
      class="fixed bottom-5 right-5 z-50 rounded-xl border border-emerald-500/30 bg-zinc-900/95 px-4 py-3 text-xs font-medium text-white shadow-lg backdrop-blur dark:bg-zinc-800"
    >
      {appStore.toastMessage}
    </div>
  {/if}
</div>

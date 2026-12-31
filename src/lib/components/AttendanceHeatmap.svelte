<script lang="ts">
  import { appStore } from '../store/appState.svelte';

  let { userId }: { userId: string } = $props();

  type CellStatus = 'non_session' | 'missed' | 'cancelled' | 'checked_in' | 'retro';

  interface HeatmapCell {
    date: string;
    status: CellStatus;
    label: string;
  }

  // 최근 16주(112일) 캘린더 그리드 생성 (일~토)
  const weeks = $derived.by(() => {
    const todayDate = appStore.todayDate;
    const endDate = new Date(`${todayDate}T00:00:00+09:00`);
    const endDow = endDate.getDay();
    const gridEnd = new Date(endDate);
    gridEnd.setDate(gridEnd.getDate() + (6 - endDow));

    const gridStart = new Date(gridEnd);
    gridStart.setDate(gridStart.getDate() - 16 * 7 + 1);

    const sessionMap = new Map(appStore.sessions.map((s) => [s.sessionDate, s]));
    const userAttMap = new Map(
      appStore.attendances
        .filter((a) => a.userId === userId)
        .map((a) => [a.sessionId, a])
    );

    const cols: HeatmapCell[][] = [];
    let currentCol: HeatmapCell[] = [];

    for (let d = new Date(gridStart); d <= gridEnd; d.setDate(d.getDate() + 1)) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateStr = `${y}-${m}-${day}`;

      const session = sessionMap.get(dateStr);
      let status: CellStatus = 'non_session';
      let label = `${dateStr} · 비모임일`;

      if (session && dateStr <= todayDate) {
        if (session.status === 'cancelled') {
          status = 'cancelled';
          label = `${dateStr} · 휴강 (${session.note ?? '스트릭 유지'})`;
        } else {
          const att = userAttMap.get(session.id);
          if (att?.retrospectiveText) {
            status = 'retro';
            label = `${dateStr} · 출석 + 회고 완료`;
          } else if (att) {
            status = 'checked_in';
            label = `${dateStr} · 출석 완료 (체크인)`;
          } else {
            status = 'missed';
            label = dateStr === todayDate ? `${dateStr} · 오늘 세션 진행 중` : `${dateStr} · 미참여`;
          }
        }
      }

      currentCol.push({ date: dateStr, status, label });
      if (currentCol.length === 7) {
        cols.push(currentCol);
        currentCol = [];
      }
    }
    return cols;
  });

  function cellClass(status: CellStatus): string {
    switch (status) {
      case 'retro':
        return 'bg-emerald-400 dark:bg-emerald-400 ring-1 ring-emerald-300/60';
      case 'checked_in':
        return 'bg-emerald-600/80 dark:bg-emerald-600/80';
      case 'cancelled':
        return 'bg-amber-400/35 dark:bg-amber-500/30 ring-1 ring-amber-400/50';
      case 'missed':
        return 'bg-zinc-200 dark:bg-zinc-800 ring-1 ring-zinc-300 dark:ring-zinc-700';
      default:
        return 'bg-zinc-100 dark:bg-zinc-900/70';
    }
  }
</script>

<div class="overflow-x-auto pb-1">
  <div class="inline-flex gap-1.5">
    <div class="mr-1 flex flex-col justify-between py-0.5 text-[10px] text-zinc-400">
      <span>일</span>
      <span>화</span>
      <span>목</span>
      <span>토</span>
    </div>
    {#each weeks as week}
      <div class="flex flex-col gap-1.5">
        {#each week as cell}
          <div
            title={cell.label}
            class="h-3.5 w-3.5 rounded-[3px] transition-transform hover:scale-125 {cellClass(cell.status)}"
          ></div>
        {/each}
      </div>
    {/each}
  </div>

  <!-- Legend -->
  <div class="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
    <span class="flex items-center gap-1.5">
      <span class="h-3 w-3 rounded-[3px] bg-zinc-200 ring-1 ring-zinc-300 dark:bg-zinc-800 dark:ring-zinc-700"></span>
      미참여
    </span>
    <span class="flex items-center gap-1.5">
      <span class="h-3 w-3 rounded-[3px] bg-amber-400/35 ring-1 ring-amber-400/50 dark:bg-amber-500/30"></span>
      휴강 (스트릭 유지)
    </span>
    <span class="flex items-center gap-1.5">
      <span class="h-3 w-3 rounded-[3px] bg-emerald-600/80"></span>
      체크인 (출석)
    </span>
    <span class="flex items-center gap-1.5">
      <span class="h-3 w-3 rounded-[3px] bg-emerald-400 ring-1 ring-emerald-300/60"></span>
      체크인 + 회고 완료
    </span>
  </div>
</div>

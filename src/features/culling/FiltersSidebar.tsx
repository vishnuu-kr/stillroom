import {
  ArrowCounterClockwise,
  EyeSlash,
  MagnifyingGlass,
  SlidersHorizontal,
  Stack,
  Warning,
  X,
} from '@phosphor-icons/react';
import type { BurstSummary } from '@/lib/cullingEngine';
import type {
  DefectFlag,
  ShootTelemetry,
  VerdictFilter,
} from '@/types/culling';

interface FiltersSidebarProps {
  telemetry: ShootTelemetry;
  verdictFilter: VerdictFilter;
  defectFilters: DefectFlag[];
  burstGroups: BurstSummary[];
  activeBurstGroupId: string | null;
  collapseBursts: boolean;
  searchQuery: string;
  strictness: number;
  onChangeVerdictFilter: (v: VerdictFilter) => void;
  onToggleDefectFilter: (d: DefectFlag) => void;
  onSelectBurstGroup: (id: string | null) => void;
  onToggleCollapseBursts: () => void;
  onChangeSearchQuery: (q: string) => void;
  onChangeStrictness: (val: number) => void;
  onResetOverrides: () => void;
}

export function FiltersSidebar({
  telemetry,
  verdictFilter,
  defectFilters,
  burstGroups,
  activeBurstGroupId,
  collapseBursts,
  searchQuery,
  strictness,
  onChangeVerdictFilter,
  onToggleDefectFilter,
  onSelectBurstGroup,
  onToggleCollapseBursts,
  onChangeSearchQuery,
  onChangeStrictness,
  onResetOverrides,
}: FiltersSidebarProps) {
  const verdictRows: Array<{
    id: VerdictFilter;
    label: string;
    count: number;
    dotClass: string;
  }> = [
    { id: 'all', label: 'All Frames', count: telemetry.total, dotClass: 'bg-zinc-400' },
    { id: 'pick', label: 'Picked', count: telemetry.kept, dotClass: 'bg-emerald-500' },
    { id: 'review', label: 'Review', count: telemetry.review, dotClass: 'bg-amber-400' },
    { id: 'reject', label: 'Rejected', count: telemetry.rejected, dotClass: 'bg-rose-500' },
  ];

  const defectRows: Array<{
    id: DefectFlag;
    label: string;
    count: number;
    icon: typeof EyeSlash;
  }> = [
    { id: 'blink', label: 'Closed Eyes', count: telemetry.blinks, icon: EyeSlash },
    { id: 'blur', label: 'Soft Focus', count: telemetry.blurs, icon: Warning },
    { id: 'duplicate', label: 'Burst Dupes', count: telemetry.stackedDuplicates, icon: Stack },
    { id: 'exposure', label: 'Exposure', count: telemetry.exposures, icon: SlidersHorizontal },
  ];

  return (
    <aside
      aria-label="AI culling filters and bursts"
      className="w-[244px] shrink-0 border-r border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#111317] flex flex-col overflow-y-auto still-scrollbar"
    >
      {/* Search */}
      <div className="p-3 border-b border-black/[0.05] dark:border-white/[0.06]">
        <div className="relative">
          <MagnifyingGlass
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#787C86]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onChangeSearchQuery(e.target.value)}
            placeholder="Filter filename, lens…"
            className="w-full rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-[#F8F8F6] dark:bg-white/[0.04] pl-8.5 pr-3 py-1.5 text-[12px] placeholder:text-[#787C86] outline-none focus:ring-2 focus:ring-[#0284C7]/30"
          />
        </div>
      </div>

      {/* Selection */}
      <div className="p-3 border-b border-black/[0.05] dark:border-white/[0.06]">
        <p className="px-2 text-[10.5px] font-semibold uppercase tracking-wider text-[#787C86] mb-1.5">
          Selection
        </p>
        <div className="space-y-0.5">
          {verdictRows.map((row) => {
            const active = verdictFilter === row.id;
            return (
              <button
                key={row.id}
                type="button"
                onClick={() => onChangeVerdictFilter(row.id)}
                className={`w-full flex items-center justify-between rounded-xl px-2.5 py-1.5 text-[12.5px] transition-colors ${
                  active
                    ? 'bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] font-semibold'
                    : 'text-[#555860] dark:text-zinc-300 hover:bg-[#F1F1EE] dark:hover:bg-white/[0.05]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${row.dotClass}`} />
                  <span>{row.label}</span>
                </span>
                <span className="font-mono text-[11px] tabular-nums opacity-75">{row.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* AI Flags */}
      <div className="p-3 border-b border-black/[0.05] dark:border-white/[0.06]">
        <div className="flex items-center justify-between px-2 mb-1.5">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#787C86]">
            AI Flags
          </p>
          {defectFilters.length > 0 && (
            <button
              type="button"
              onClick={() => defectFilters.forEach((d) => onToggleDefectFilter(d))}
              className="text-[10.5px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline"
            >
              Clear
            </button>
          )}
        </div>
        <div className="space-y-0.5">
          {defectRows.map((row) => {
            const Icon = row.icon;
            const active = defectFilters.includes(row.id);
            return (
              <button
                key={row.id}
                type="button"
                onClick={() => onToggleDefectFilter(row.id)}
                className={`w-full flex items-center justify-between rounded-xl px-2.5 py-1.5 text-[12px] transition-colors ${
                  active
                    ? 'bg-[#EFF7FE] dark:bg-sky-500/15 text-[#0284C7] dark:text-sky-300 font-semibold'
                    : 'text-[#555860] dark:text-zinc-300 hover:bg-[#F1F1EE] dark:hover:bg-white/[0.05]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                  <span>{row.label}</span>
                </span>
                <span className="font-mono text-[11px] tabular-nums opacity-70">{row.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bursts */}
      <div className="p-3 border-b border-black/[0.05] dark:border-white/[0.06]">
        <div className="flex items-center justify-between px-2 mb-2">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#787C86]">
            Bursts ({burstGroups.length})
          </p>
          <button
            type="button"
            onClick={onToggleCollapseBursts}
            className="font-mono text-[10.5px] font-semibold text-[#555860] dark:text-zinc-300 hover:underline"
          >
            {collapseBursts ? 'Stacked' : 'All'}
          </button>
        </div>

        {burstGroups.length === 0 ? (
          <p className="px-2 text-[11.5px] text-[#787C86]">
            No multi-frame bursts detected.
          </p>
        ) : (
          <div className="space-y-1">
            {burstGroups.map((group) => {
              const selected = activeBurstGroupId === group.burstGroupId;
              return (
                <button
                  key={group.burstGroupId}
                  type="button"
                  onClick={() =>
                    onSelectBurstGroup(selected ? null : group.burstGroupId)
                  }
                  className={`w-full flex items-center gap-2.5 rounded-xl p-1.5 text-left transition-colors ${
                    selected
                      ? 'bg-[#EFF7FE] dark:bg-sky-500/15 text-[#111214] dark:text-white ring-1 ring-[#0284C7]/40'
                      : 'hover:bg-[#F1F1EE] dark:hover:bg-white/[0.05]'
                  }`}
                >
                  <img
                    src={group.leadFrame.thumbSrc}
                    alt={group.label}
                    className="h-8 w-8 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold truncate">{group.label}</span>
                      <span className="font-mono text-[10px] opacity-65">
                        {group.frames.length}×
                      </span>
                    </div>
                    <p className="font-mono text-[10px] opacity-65 truncate">
                      {group.keeperCount} picked · {group.leadFrame.aiScore}%
                    </p>
                  </div>
                </button>
              );
            })}
            {activeBurstGroupId && (
              <button
                type="button"
                onClick={() => onSelectBurstGroup(null)}
                className="w-full inline-flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-medium text-[#555860] dark:text-zinc-400 hover:underline"
              >
                <X className="h-3 w-3" />
                <span>Show all frames</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Strictness */}
      <div className="p-3.5 mt-auto space-y-3">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#787C86]">
              Strictness
            </span>
            <span className="font-mono text-[11.5px] font-bold tabular-nums text-[#111214] dark:text-[#F5F5F4]">
              {strictness}%
            </span>
          </div>
          <input
            type="range"
            min={25}
            max={95}
            step={5}
            value={strictness}
            onChange={(e) => onChangeStrictness(Number(e.target.value))}
            aria-label="Live AI strictness threshold"
            className="still-range w-full mt-2"
          />
          <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-[#787C86]">
            <span>Relaxed</span>
            <span>Strict</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetOverrides}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-full border border-black/[0.08] dark:border-white/[0.1] py-1.5 text-[11.5px] font-semibold text-[#555860] dark:text-zinc-300 hover:bg-[#F1F1EE] dark:hover:bg-white/[0.06] transition-colors"
        >
          <ArrowCounterClockwise className="h-3 w-3" aria-hidden="true" />
          <span>Reset Overrides</span>
        </button>
      </div>
    </aside>
  );
}

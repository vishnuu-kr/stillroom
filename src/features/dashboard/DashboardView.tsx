import { useMemo, useRef, useState, type DragEvent } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle,
  FolderPlus,
  MagnifyingGlass,
  ShieldCheck,
  Stack,
  Trash,
  X,
} from '@phosphor-icons/react';
import { GlassTabs } from '@/components/liquid-glass';
import type { DashboardFilter } from '@/components/layout/TopNavChrome';
import { computeShootTelemetry } from '@/lib/cullingEngine';
import type { LocalAnalyzeProgress } from '@/lib/localAnalyzer';
import type { CullingGenre, ShootProject } from '@/types/culling';
import type { StudioPillar } from '@/types/studio';

interface DashboardViewProps {
  shoots: ShootProject[];
  filter: DashboardFilter;
  defaultGenre: CullingGenre;
  defaultStrictness: number;
  analyzingProgress: LocalAnalyzeProgress | null;
  studioPulse?: {
    proofingCount: number;
    upcomingBookingsCount: number;
    openQuotesCount: number;
    onJumpPillar: (pillar: StudioPillar) => void;
  };
  onChangeFilter: (filter: DashboardFilter) => void;
  onOpenShoot: (shootId: string) => void;
  onRunDemoSort?: (shootId: string) => void;
  onDeleteShoot: (shootId: string) => void;
  onImportFiles: (files: File[], shootName: string, genre: CullingGenre, strictness: number) => void;
  onCancelImport?: () => void;
  onOpenExport: (shootId: string) => void;
  onReplayOnboarding: () => void;
}

const GENRES: Array<{ id: CullingGenre; label: string }> = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'portrait', label: 'Portrait' },
  { id: 'wedding', label: 'Wedding' },
  { id: 'street', label: 'Street' },
];

function describePresetAndStrictness(genre: CullingGenre, value: number): string {
  const genreNote =
    genre === 'portrait'
      ? 'Portrait prioritizes iris sharpness'
      : genre === 'wedding'
        ? 'Wedding prioritizes expressions & smiles'
        : genre === 'street'
          ? 'Street preserves moody shadows'
          : 'Balanced weights focus & exposure';

  const strictNote =
    value <= 45
      ? 'keeps safety frames'
      : value <= 75
        ? 'culls blinks & blur, keeps burst lead'
        : 'keeps only peak selects';

  return `${genreNote} · ${strictNote}.`;
}

export function DashboardView({
  shoots,
  filter,
  defaultGenre,
  defaultStrictness,
  analyzingProgress,
  studioPulse,
  onChangeFilter,
  onOpenShoot,
  onRunDemoSort,
  onDeleteShoot,
  onImportFiles,
  onCancelImport,
  onOpenExport,
  onReplayOnboarding,
}: DashboardViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<CullingGenre>(defaultGenre);
  const [strictness, setStrictness] = useState<number>(defaultStrictness);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hasUserImportedShoot = useMemo(
    () => shoots.some((s) => !s.isSample),
    [shoots],
  );

  const aggregateStats = useMemo(() => {
    let totalFrames = 0;
    let totalKept = 0;
    for (const shoot of shoots) {
      const t = computeShootTelemetry(shoot);
      totalFrames += t.total;
      totalKept += t.kept;
    }
    return { totalFrames, totalKept };
  }, [shoots]);

  const visibleShoots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shoots.filter((shoot) => {
      if (filter !== 'all' && shoot.status !== filter) return false;
      if (!q) return true;
      return (
        shoot.name.toLowerCase().includes(q) ||
        shoot.cameraSummary.toLowerCase().includes(q) ||
        shoot.genre.toLowerCase().includes(q)
      );
    });
  }, [shoots, filter, searchQuery]);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const label = `Local Roll · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    onImportFiles(files, label, selectedGenre, strictness);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <main className="mx-auto max-w-[1140px] px-4 sm:px-6 pt-4 pb-28">
      <section className="workspace-home-hero flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="workspace-page-title">Shoot library</h1>
          <p className="workspace-page-description">Import a shoot, review your picks, and export your selections.</p>
        </div>
        {hasUserImportedShoot && (
          <p className="studio-caption">{aggregateStats.totalKept} picks · {aggregateStats.totalFrames} frames</p>
        )}
      </section>

      <section aria-label="Import and culling preferences">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`relative z-10 soft-card rounded-[24px] p-4 sm:p-5 transition-[box-shadow,border-color] ${
            isDragging ? 'ring-2 ring-[#4DA6EB] bg-[#F4F9FE]' : ''
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp,.avif"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.currentTarget.value = '';
            }}
            className="hidden"
          />

          <div
            className="workspace-import-tray flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-dashed px-5 py-5"
          >
            <div>
              <h2 className="text-[16.5px] font-bold tracking-[-0.02em] text-[#111315] dark:text-white">
                Add photos to review
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#525866] dark:text-zinc-400">
                Drop a shoot here or choose JPEG, PNG, WebP, or AVIF files.
              </p>
            </div>

            {/* Sole Primary CTA */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="workspace-primary self-start shrink-0 sm:self-center"
            >
              <FolderPlus className="h-4 w-4" weight="duotone" />
              <span>Import Shoot</span>
            </button>
          </div>

          {/* Pre-Cull Controls (clean single row) + Full-Width Explanation */}
          <div className="mt-3.5 pt-3 border-t border-black/[0.05] dark:border-white/[0.08]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {GENRES.map((g) => {
                  const active = selectedGenre === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGenre(g.id)}
                      className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[#111315] dark:bg-white text-white dark:text-[#111315]'
                          : 'bg-[#F3F5F8] dark:bg-white/[0.06] text-[#525866] dark:text-zinc-300 hover:bg-[#E7EBF1]'
                      }`}
                    >
                      {g.label}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() =>
                    onRunDemoSort
                      ? onRunDemoSort('shoot-portrait-burst')
                      : onOpenShoot('shoot-portrait-burst')
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-black/[0.12] dark:border-white/[0.14] bg-white dark:bg-white/[0.06] px-2.5 py-1 text-[11.5px] font-semibold text-[#111315] dark:text-white shadow-xs hover:bg-[#F3F5F8] whitespace-nowrap transition-colors"
                >
                  <span>Try Demo</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" weight="fill" />
                  100% On-Device
                </span>
                <span className="font-mono text-[11.5px] text-[#525866] dark:text-zinc-400">
                  Strictness{' '}
                  <strong className="text-[#111315] dark:text-white tabular-nums">
                    {strictness}%
                  </strong>
                </span>
                <input
                  type="range"
                  min={25}
                  max={95}
                  step={5}
                  value={strictness}
                  onChange={(e) => setStrictness(Number(e.target.value))}
                  aria-label="Pre-cull strictness"
                  className="still-range w-24"
                />
              </div>
            </div>
          </div>

          {analyzingProgress && (
            <div className="mt-3.5 rounded-2xl bg-[#F4F8FC] dark:bg-white/[0.05] p-3.5 border border-[#4DA6EB]/30">
              <div className="flex items-center justify-between gap-3 text-[12.5px]">
                <div className="min-w-0">
                  <p className="font-semibold text-[#111315] dark:text-white truncate">
                    Analyzing {analyzingProgress.currentFilename}
                  </p>
                  <p className="font-mono text-[11px] text-[#525866] dark:text-zinc-400 tabular-nums">
                    {analyzingProgress.processed} of {analyzingProgress.total} processed · {analyzingProgress.remaining} remaining
                  </p>
                </div>

                {onCancelImport && (
                  <button
                    type="button"
                    onClick={onCancelImport}
                    className="shrink-0 inline-flex items-center gap-1 rounded-full border border-black/[0.12] dark:border-white/[0.15] bg-white dark:bg-white/10 px-3 py-1 text-[11.5px] font-semibold text-[#111315] dark:text-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors"
                  >
                    <X className="h-3 w-3" />
                    <span>Cancel</span>
                  </button>
                )}
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/[0.1]">
                <div
                  className="h-full bg-[#4DA6EB] transition-all duration-150"
                  style={{
                    width: `${Math.round((analyzingProgress.processed / Math.max(1, analyzingProgress.total)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Recent Shoots Section */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2" aria-label="Shoot library controls">
        <GlassTabs
          aria-label="Filter shoots"
          size="sm"
          value={filter}
          onValueChange={(value) => onChangeFilter(value as DashboardFilter)}
          options={[
            { value: 'all', label: 'All shoots' },
            { value: 'needs_review', label: 'Needs review' },
            { value: 'ready_to_export', label: 'Ready' },
            { value: 'exported', label: 'Exported' },
          ]}
        />
        <button type="button" onClick={onReplayOnboarding} className="workspace-tour-link">
          Setup tour
        </button>
      </div>

      <section className="mt-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[#111315] dark:text-white">
              Recent shoots
            </h2>
            <span className="font-mono text-[12px] text-[#7C8494]">
              {visibleShoots.length}
            </span>
          </div>

          <div className="relative w-full sm:w-[260px]">
            <MagnifyingGlass
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#7C8494]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search shoots, cameras…"
              className="w-full rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#14161D] pl-9 pr-4 py-1.5 text-[12.5px] placeholder:text-[#7C8494] outline-none focus:ring-2 focus:ring-[#4DA6EB]/30 shadow-xs"
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {visibleShoots.map((shoot) => {
            const stats = computeShootTelemetry(shoot);
            const keptPct = stats.total > 0 ? (stats.kept / stats.total) * 100 : 0;
            const reviewPct = stats.total > 0 ? (stats.review / stats.total) * 100 : 0;
            const seenBursts = new Set<string>();
            const distinctFrames = shoot.frames.filter((frame) => {
              if (frame.burstGroupId) {
                if (seenBursts.has(frame.burstGroupId)) return false;
                seenBursts.add(frame.burstGroupId);
              }
              return true;
            });
            const previewFrames = (distinctFrames.length >= 3 ? distinctFrames : shoot.frames).slice(0, 3);

            return (
              <motion.article
                key={shoot.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="group soft-card rounded-[22px] p-3.5 flex flex-col justify-between gap-2.5 hover:border-black/[0.14] dark:hover:border-white/[0.16] transition-colors"
              >
                <div>
                  {/* Larger 3-Frame Photo Strip */}
                  <button
                    type="button"
                    onClick={() => onOpenShoot(shoot.id)}
                    className="w-full grid grid-cols-3 gap-1.5 rounded-[14px] bg-[#F2F5F9] dark:bg-[#0D0F14] p-1 overflow-hidden text-left"
                  >
                    {previewFrames.map((frame, fIdx) => (
                      <div
                        key={frame.id}
                        className="relative aspect-[16/10] overflow-hidden rounded-[10px] bg-black/5"
                      >
                        <img
                          src={frame.thumbSrc}
                          alt={frame.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        {fIdx === 0 && shoot.frames.some((f) => f.burstGroupId) && (
                          <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-white/92 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#111315] shadow-xs">
                            <Stack className="h-2.5 w-2.5" weight="duotone" />
                            <span>Bursts</span>
                          </span>
                        )}
                      </div>
                    ))}
                  </button>

                  {/* Status + Genre */}
                  <div className="mt-3.5 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        shoot.status === 'ready_to_export' || shoot.status === 'exported'
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                          : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {shoot.status === 'ready_to_export' || shoot.status === 'exported' ? (
                        <CheckCircle className="h-3.5 w-3.5" weight="fill" />
                      ) : null}
                      <span>
                        {shoot.status === 'exported'
                          ? 'Exported'
                          : shoot.status === 'ready_to_export'
                            ? 'Ready to Export'
                            : 'Needs Review'}
                      </span>
                    </span>

                    <span className="font-mono text-[11px] text-[#7C8494]">
                      {stats.total} frames
                    </span>
                  </div>

                  {/* Title & Readable Metadata */}
                  <h3
                    onClick={() => onOpenShoot(shoot.id)}
                    className="mt-1.5 min-h-[2.3rem] line-clamp-2 text-[15px] font-bold tracking-[-0.015em] leading-[1.3] text-[#111315] dark:text-white cursor-pointer hover:underline underline-offset-4"
                  >
                    {shoot.name}
                  </h3>
                  <p className="mt-1 text-[12px] font-medium text-[#525866] dark:text-zinc-400 truncate">
                    {shoot.cameraSummary}
                  </p>

                  {/* Keeper-First Hierarchy + Tri-Tone Ratio Bar */}
                  <div className="mt-2.5">
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <span className="text-[15px] font-bold tabular-nums text-[#111315] dark:text-white">
                        {stats.kept} keepers
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-[#7C8494]">
                        {stats.review} review · {stats.rejected} culled
                      </span>
                    </div>
                    <div
                      className="h-[4px] w-full overflow-hidden rounded-full bg-[#E5E9F0] dark:bg-white/[0.08] flex"
                      title={`${stats.kept} keepers, ${stats.review} review, ${stats.rejected} culled`}
                    >
                      <div
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${keptPct}%` }}
                      />
                      <div
                        className="h-full bg-amber-400 transition-all duration-300"
                        style={{ width: `${reviewPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Secondary Action ("Open Room") + Tertiary ("Export XMP") */}
                <div className="pt-2.5 border-t border-black/[0.05] dark:border-white/[0.07] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenShoot(shoot.id)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.12] dark:border-white/[0.15] bg-[#F7F9FC] dark:bg-white/[0.06] text-[#111315] dark:text-white px-4 py-1.5 text-[12px] font-semibold hover:bg-[#111315] hover:text-white dark:hover:bg-white dark:hover:text-[#111315] transition-colors"
                  >
                    <span>Open Room</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenExport(shoot.id)}
                      className="rounded-full px-3 py-1.5 text-[12px] font-medium text-[#64748B] dark:text-zinc-400 hover:text-[#111315] dark:hover:text-white transition-colors"
                    >
                      Export XMP
                    </button>
                    {!shoot.isSample && (
                      <button
                        type="button"
                        onClick={() => onDeleteShoot(shoot.id)}
                        aria-label={`Remove ${shoot.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#7C8494] hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

    </main>
  );
}

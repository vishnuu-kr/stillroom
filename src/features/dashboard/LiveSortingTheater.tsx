import { WorkspaceModal } from '@/components/layout/WorkspaceModal';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle,
  Eye,
  FolderOpen,
  Sparkle,
  Stack,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { EASE_EDITORIAL, SPRING_LIQUID } from '@/components/effects/MotionPrimitives';
import { resolveEffectiveVerdict } from '@/lib/cullingEngine';
import type { PhotoFrame } from '@/types/culling';

export interface LiveSortState {
  shootName: string;
  total: number;
  processed: number;
  currentFilename: string;
  incomingFrames: PhotoFrame[];
  sortedFrames: PhotoFrame[];
  strictness: number;
  isComplete: boolean;
}

interface LiveSortingTheaterProps {
  state: LiveSortState | null;
  onCancel: () => void;
  onEnterRoom: () => void;
}

export function LiveSortingTheater({
  state,
  onCancel,
  onEnterRoom,
}: LiveSortingTheaterProps) {
  if (!state) return null;

  const keepers = state.sortedFrames.filter(
    (f) => resolveEffectiveVerdict(f, state.strictness) === 'pick',
  );
  const review = state.sortedFrames.filter(
    (f) => resolveEffectiveVerdict(f, state.strictness) === 'review',
  );
  const culled = state.sortedFrames.filter(
    (f) => resolveEffectiveVerdict(f, state.strictness) === 'reject',
  );

  const pct = Math.round((state.processed / Math.max(1, state.total)) * 100);
  const remaining = Math.max(0, state.total - state.processed);

  const buckets = [
    {
      id: 'keepers',
      title: 'Picked',
      subtitle: 'Sharpest eye focus and exposure',
      frames: keepers,
      icon: CheckCircle,
      badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
      ringClass: 'border-emerald-500/25',
    },
    {
      id: 'review',
      title: 'Review',
      subtitle: 'Borderline framing or expression',
      frames: review,
      icon: Eye,
      badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
      ringClass: 'border-amber-500/25',
    },
    {
      id: 'culled',
      title: 'Rejected & Stacked',
      subtitle: 'Blinks, motion blur, and duplicates',
      frames: culled,
      icon: Stack,
      badgeClass: 'bg-black/[0.06] text-[#555860] dark:bg-white/10 dark:text-zinc-300',
      ringClass: 'border-black/[0.08] dark:border-white/[0.1]',
    },
  ] as const;

  return (
    <AnimatePresence>
      <WorkspaceModal label="Sample photo sorting" onClose={onCancel} dismissOutside={false}>
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 8 }}
          transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
          className="w-full max-w-[960px] max-h-[90vh] flex flex-col overflow-hidden rounded-[26px] border border-black/[0.08] dark:border-white/[0.12] bg-white dark:bg-[#131519] shadow-[0_32px_90px_rgba(0,0,0,0.34)]"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] shrink-0">
                <Sparkle className="h-4.5 w-4.5" weight="duotone" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[#111214] dark:text-[#F5F5F4] truncate">
                    {state.isComplete ? `Sorted · ${state.shootName}` : `Culling · ${state.shootName}`}
                  </h2>
                  <span className="font-mono text-[11px] font-semibold text-[#0284C7] dark:text-sky-400 tabular-nums">
                    {pct}%
                  </span>
                </div>
                <p className="font-mono text-[11px] text-[#555860] dark:text-zinc-400 truncate tabular-nums">
                  {state.isComplete
                    ? `${keepers.length} picked · ${review.length} review · ${culled.length} rejected`
                    : `Inspecting ${state.currentFilename} · ${state.processed}/${state.total} processed (${remaining} remaining)`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!state.isComplete ? (
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/[0.12] dark:border-white/[0.15] px-3.5 text-[12px] font-semibold text-[#111214] dark:text-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Cancel</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onEnterRoom}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-4 text-[12.5px] font-semibold hover:opacity-90 transition-opacity"
                >
                  <span>Open Culling Room</span>
                  <ArrowRight className="h-3.5 w-3.5" weight="bold" />
                </button>
              )}
            </div>
          </div>

          <div className="h-1 w-full bg-[#EFEFEA] dark:bg-white/[0.06] overflow-hidden">
            <motion.div
              className="h-full bg-[#0284C7]"
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.2 }}
            />
          </div>

          {state.incomingFrames.length > 0 && (
            <div className="px-6 py-3 bg-[#F8F8F6] dark:bg-[#0B0C0E] border-b border-black/[0.05] dark:border-white/[0.06]">
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#555860] dark:text-zinc-400">
                  <FolderOpen className="h-3.5 w-3.5" weight="duotone" />
                  <span>Incoming Roll ({state.incomingFrames.length} queued)</span>
                </span>
                <span className="font-mono text-[10.5px] text-[#787C86]">
                  Optical sharpness and blink pass
                </span>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                {state.incomingFrames.slice(0, 12).map((frame, i) => (
                  <motion.div
                    key={frame.id}
                    layoutId={`sort-frame-${frame.id}`}
                    transition={SPRING_LIQUID}
                    className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border ${
                      i === 0
                        ? 'border-[#0284C7] ring-2 ring-[#0284C7]/35'
                        : 'border-black/[0.08] opacity-70'
                    }`}
                  >
                    <img src={frame.thumbSrc} alt="" className="h-full w-full object-cover" />
                    {i === 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-sky-300/60 to-transparent animate-pulse"
                      />
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto still-scrollbar p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-4 bg-[#F8F8F6] dark:bg-[#0B0C0E]">
            {buckets.map((bucket) => {
              const Icon = bucket.icon;
              return (
                <div
                  key={bucket.id}
                  className={`rounded-2xl border ${bucket.ringClass} bg-white dark:bg-[#131519] p-3.5 flex flex-col min-h-[260px]`}
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-black/[0.05] dark:border-white/[0.06]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`inline-flex h-7 w-7 items-center justify-center rounded-xl ${bucket.badgeClass} shrink-0`}>
                        <Icon className="h-4 w-4" weight="duotone" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-[#111214] dark:text-[#F5F5F4] truncate">
                          {bucket.title}
                        </p>
                        <p className="text-[10.5px] text-[#787C86] truncate">{bucket.subtitle}</p>
                      </div>
                    </div>

                    <span className="font-mono text-[12px] font-bold tabular-nums text-[#111214] dark:text-[#F5F5F4]">
                      {bucket.frames.length}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 content-start flex-1">
                    {bucket.frames.map((frame) => (
                      <motion.div
                        key={frame.id}
                        layoutId={`sort-frame-${frame.id}`}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={SPRING_LIQUID}
                        className="group relative aspect-[4/3] overflow-hidden rounded-[10px] bg-[#EFEFEA] border border-black/[0.06] dark:border-white/[0.08]"
                      >
                        <img
                          src={frame.thumbSrc}
                          alt={frame.title}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-1 left-1 rounded-md bg-[#111214]/85 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-white">
                          {frame.sharpnessScore}%
                        </span>
                        {frame.defects.length > 0 && (
                          <span className="absolute top-1 right-1 inline-flex items-center gap-0.5 rounded-md bg-[#111214]/85 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold text-white">
                            <WarningCircle className="h-2.5 w-2.5 text-amber-400" weight="fill" />
                            <span>{frame.defects[0] === 'duplicate' ? 'dupe' : frame.defects[0]}</span>
                          </span>
                        )}
                      </motion.div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </WorkspaceModal>
    </AnimatePresence>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowCounterClockwise, SidebarSimple } from "@phosphor-icons/react";
import { AiInspectorPanel } from "@/features/culling/AiInspectorPanel";
import { CompareStage } from "@/features/culling/CompareStage";
import { FilmstripBar } from "@/features/culling/FilmstripBar";
import { FiltersSidebar } from "@/features/culling/FiltersSidebar";
import { GridStage } from "@/features/culling/GridStage";
import { LoupeStage } from "@/features/culling/LoupeStage";
import {
  computeShootTelemetry,
  resolveEffectiveVerdict,
  filterFrames,
  groupBurstClusters,
  ratingPatch,
} from "@/lib/cullingEngine";
import { playShutterClick } from "@/lib/shutterAudio";
import type {
  AiVerdict,
  AppSettings,
  DefectFlag,
  PhotoFrame,
  ShootProject,
  VerdictFilter,
  ViewerMode,
} from "@/types/culling";

interface CullingWorkspaceProps {
  shoot: ShootProject;
  settings: AppSettings;
  viewerMode: ViewerMode;
  verdictFilter: VerdictFilter;
  undoCount: number;
  onChangeViewerMode: (mode: ViewerMode) => void;
  onChangeVerdictFilter: (v: VerdictFilter) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateShootStrictness: (strictness: number) => void;
  onResetShootOverrides: () => void;
  onUpdateFrame: (
    frameId: string,
    patch: Partial<Pick<PhotoFrame, "manualVerdict" | "rating">>,
  ) => void;
  onUndo: () => void;
  onPrepareGallery?: () => void;
}

export function CullingWorkspace({
  shoot,
  settings,
  viewerMode,
  verdictFilter,
  undoCount,
  onChangeViewerMode,
  onChangeVerdictFilter,
  onUpdateSettings,
  onUpdateShootStrictness,
  onResetShootOverrides,
  onUpdateFrame,
  onUndo,
  onPrepareGallery,
}: CullingWorkspaceProps) {
  const [defectFilters, setDefectFilters] = useState<DefectFlag[]>([]);
  const [activeBurstGroupId, setActiveBurstGroupId] = useState<string | null>(
    null,
  );
  const [collapseBursts, setCollapseBursts] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeFrameId, setActiveFrameId] = useState<string | null>(
    () => shoot.frames[0]?.id ?? null,
  );
  const [zoomed, setZoomed] = useState(false);
  const [showLeftRail, setShowLeftRail] = useState(
    () => !window.matchMedia("(max-width: 820px)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 820px)");
    const resize = () => setShowLeftRail(!mq.matches);
    mq.addEventListener("change", resize);
    return () => mq.removeEventListener("change", resize);
  }, []);
  const [showRightRail, setShowRightRail] = useState(true);
  const [showFilmstrip, setShowFilmstrip] = useState(true);
  const [hudToast, setHudToast] = useState<string | null>(null);
  const hudTimerRef = useRef<number | null>(null);

  const flashHud = useCallback((label: string) => {
    setHudToast(label);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => setHudToast(null), 900);
  }, []);

  const telemetry = useMemo(() => computeShootTelemetry(shoot), [shoot]);
  const burstGroups = useMemo(
    () => groupBurstClusters(shoot.frames, shoot.strictness),
    [shoot.frames, shoot.strictness],
  );

  const visibleFrames = useMemo(
    () =>
      filterFrames(shoot.frames, {
        verdictFilter,
        defectFilters,
        burstGroupId: activeBurstGroupId,
        collapseBursts,
        searchQuery,
        minRating: 0,
        strictness: shoot.strictness,
      }),
    [
      shoot.frames,
      shoot.strictness,
      verdictFilter,
      defectFilters,
      activeBurstGroupId,
      collapseBursts,
      searchQuery,
    ],
  );

  const activeFrame = useMemo(() => {
    const found = visibleFrames.find((f) => f.id === activeFrameId);
    return found ?? visibleFrames[0] ?? null;
  }, [visibleFrames, activeFrameId]);

  const activeIndex = activeFrame
    ? visibleFrames.findIndex((f) => f.id === activeFrame.id)
    : -1;

  const [pin, setPin] = useState("");
  const pinned = visibleFrames.find((f) => f.id === pin);
  const comparePartner = useMemo(() => {
    if (!activeFrame || visibleFrames.length < 2) return null;
    if (activeFrame.burstGroupId) {
      const sibling = visibleFrames.find(
        (f) =>
          f.burstGroupId === activeFrame.burstGroupId &&
          f.id !== activeFrame.id,
      );
      if (sibling) return sibling;
    }
    return visibleFrames[(activeIndex + 1) % visibleFrames.length] ?? null;
  }, [activeFrame, activeIndex, visibleFrames]);

  const stepFrame = useCallback(
    (delta: number) => {
      if (visibleFrames.length === 0) return;
      const baseIdx = activeIndex >= 0 ? activeIndex : 0;
      const nextIdx =
        (baseIdx + delta + visibleFrames.length) % visibleFrames.length;
      setActiveFrameId(visibleFrames[nextIdx].id);
    },
    [visibleFrames, activeIndex],
  );

  const applyVerdictAndAdvance = useCallback(
    (frameId: string, verdict: AiVerdict, allowAutoAdvance = true) => {
      if (settings.shutterSound) {
        playShutterClick(verdict === "pick" ? "shutter" : "soft");
      }
      onUpdateFrame(frameId, { manualVerdict: verdict });
      flashHud(
        verdict === "pick"
          ? "Picked · P"
          : verdict === "reject"
            ? "Rejected · X"
            : "Review · U",
      );
      if (
        allowAutoAdvance &&
        settings.autoAdvance &&
        visibleFrames.length > 1
      ) {
        const idx = visibleFrames.findIndex((f) => f.id === frameId);
        if (idx >= 0 && idx + 1 < visibleFrames.length) {
          setActiveFrameId(visibleFrames[idx + 1].id);
        }
      }
    },
    [
      settings.shutterSound,
      settings.autoAdvance,
      visibleFrames,
      onUpdateFrame,
      flashHud,
    ],
  );

  const applyRatingAndAdvance = useCallback(
    (frameId: string, rating: 0 | 1 | 2 | 3 | 4 | 5) => {
      if (settings.shutterSound) {
        playShutterClick("soft");
      }
      onUpdateFrame(frameId, ratingPatch(rating));
      flashHud(rating > 0 ? `${rating} ★` : "Cleared ★");
      if (settings.autoAdvance && rating > 0 && visibleFrames.length > 1) {
        const idx = visibleFrames.findIndex((f) => f.id === frameId);
        if (idx >= 0 && idx + 1 < visibleFrames.length) {
          setActiveFrameId(visibleFrames[idx + 1].id);
        }
      }
    },
    [
      settings.shutterSound,
      settings.autoAdvance,
      visibleFrames,
      onUpdateFrame,
      flashHud,
    ],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        document.querySelector('[aria-modal="true"], dialog[open]')
      )
        return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          (target.tagName === "BUTTON" && e.key === " ") ||
          target.isContentEditable)
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        onUndo();
        flashHud("Undone · ⌘Z");
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();

      if (e.key === "[") {
        setShowLeftRail((v) => !v);
      } else if (e.key === "]") {
        setShowRightRail((v) => !v);
      } else if (key === "t") {
        setShowFilmstrip((v) => !v);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepFrame(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepFrame(-1);
      } else if (key === "g") {
        onChangeViewerMode("grid");
      } else if (key === "e") {
        onChangeViewerMode("loupe");
      } else if (key === "c") {
        onChangeViewerMode("compare");
      } else if (key === "z") {
        setZoomed((z) => !z);
      } else if (e.key === " ") {
        e.preventDefault();
        setCollapseBursts((prev) => !prev);
      } else if (activeFrame) {
        if (key === "r") {
          applyVerdictAndAdvance(activeFrame.id, "review");
        } else if (key === "p" || key === "k") {
          applyVerdictAndAdvance(activeFrame.id, "pick");
        } else if (key === "x" || (settings.keymap === "fast" && key === "q")) {
          applyVerdictAndAdvance(activeFrame.id, "reject");
        } else if (key === "u") {
          applyVerdictAndAdvance(activeFrame.id, "unflagged", false);
        } else if (["1", "2", "3", "4", "5"].includes(key)) {
          applyRatingAndAdvance(
            activeFrame.id,
            Number(key) as 1 | 2 | 3 | 4 | 5,
          );
        } else if (key === "0") {
          applyRatingAndAdvance(activeFrame.id, 0);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeFrame,
    settings.keymap,
    stepFrame,
    applyVerdictAndAdvance,
    applyRatingAndAdvance,
    onChangeViewerMode,
    onUndo,
    flashHud,
  ]);

  const pending = telemetry.review + telemetry.unflagged;
  const finished =
    !pending && (verdictFilter === "review" || verdictFilter === "unflagged");
  const nextFilter = telemetry.review ? "review" : "unflagged";
  const isolate = (v: VerdictFilter) => {
    setSearchQuery("");
    setDefectFilters([]);
    setActiveBurstGroupId(null);
    setCollapseBursts(false);
    onChangeVerdictFilter(v);
    if (window.innerWidth <= 820) setShowLeftRail(false);
  };
  const toggleDefectFilter = (d: DefectFlag) => {
    setDefectFilters((prev) =>
      prev.includes(d) ? prev.filter((item) => item !== d) : [...prev, d],
    );
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="relative flex-1 flex min-h-0 overflow-hidden">
        <AnimatePresence>
          {hudToast && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.96 }}
              transition={{ duration: 0.14 }}
              className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-40 rounded-full bg-[#111214]/92 text-white px-4 py-1.5 font-mono text-[11.5px] font-semibold shadow-lg backdrop-blur-md"
            >
              {hudToast}
            </motion.div>
          )}
        </AnimatePresence>

        {showLeftRail && (
          <FiltersSidebar
            telemetry={telemetry}
            verdictFilter={verdictFilter}
            defectFilters={defectFilters}
            burstGroups={burstGroups}
            activeBurstGroupId={activeBurstGroupId}
            collapseBursts={collapseBursts}
            searchQuery={searchQuery}
            strictness={shoot.strictness}
            onChangeVerdictFilter={onChangeVerdictFilter}
            onToggleDefectFilter={toggleDefectFilter}
            onSelectBurstGroup={setActiveBurstGroupId}
            onToggleCollapseBursts={() => setCollapseBursts((p) => !p)}
            onChangeSearchQuery={setSearchQuery}
            onChangeStrictness={onUpdateShootStrictness}
            onResetOverrides={onResetShootOverrides}
          />
        )}

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {onPrepareGallery && !visibleFrames.length ? (
            <section className="review-summary">
              {finished && telemetry.kept > 0 && (
                <div>
                  {shoot.frames
                    .filter(
                      (f) =>
                        resolveEffectiveVerdict(f, shoot.strictness) === "pick",
                    )
                    .slice(0, 3)
                    .map((f) => (
                      <img key={f.id} src={f.thumbSrc} alt="" />
                    ))}
                </div>
              )}
              <small>{shoot.name}</small>
              <h2>{finished ? "Review complete" : "No frames match"}</h2>
              <p>
                {finished
                  ? telemetry.kept +
                    " kept · " +
                    telemetry.rejected +
                    " culled · " +
                    telemetry.total +
                    " originals untouched"
                  : "Clear your filters to return to the full shoot."}
              </p>
              {finished && telemetry.kept > 0 && (
                <button onClick={onPrepareGallery}>Prepare gallery →</button>
              )}
              {pending > 0 && (
                <button onClick={() => isolate(nextFilter)}>
                  Review {pending} remaining
                </button>
              )}
              <button onClick={() => isolate("all")}>Show all frames</button>
            </section>
          ) : (
            <>
              {viewerMode === "grid" && (
                <GridStage
                  frames={visibleFrames}
                  activeFrameId={activeFrame?.id ?? null}
                  strictness={shoot.strictness}
                  onSelectFrame={(id) => setActiveFrameId(id)}
                  onOpenLoupe={(id) => {
                    setActiveFrameId(id);
                    onChangeViewerMode("loupe");
                  }}
                />
              )}

              {viewerMode === "loupe" && (
                <LoupeStage
                  frame={activeFrame}
                  burstSibling={
                    activeFrame?.burstGroupId
                      ? (shoot.frames.find(
                          (f) =>
                            f.burstGroupId === activeFrame.burstGroupId &&
                            f.id !== activeFrame.id,
                        ) ?? null)
                      : null
                  }
                  strictness={shoot.strictness}
                  showFocusBoxes={settings.showFocusBoxes}
                  zoomed={zoomed}
                  onToggleZoom={() => setZoomed((z) => !z)}
                  onStep={stepFrame}
                  onSetVerdict={(v) => {
                    if (activeFrame && v)
                      applyVerdictAndAdvance(activeFrame.id, v);
                  }}
                  onSetRating={(r) => {
                    if (activeFrame) applyRatingAndAdvance(activeFrame.id, r);
                  }}
                />
              )}

              {viewerMode === "compare" && (
                <CompareStage
                  leftFrame={pinned || activeFrame}
                  pinned={!!pinned}
                  onPin={() => setPin(pinned ? "" : activeFrame?.id || "")}
                  rightFrame={
                    pinned && activeFrame?.id !== pin
                      ? activeFrame
                      : comparePartner
                  }
                  strictness={shoot.strictness}
                  onSetFrameVerdict={(fid, v) =>
                    applyVerdictAndAdvance(fid, v, false)
                  }
                  onSelectActiveFrame={(fid) => setActiveFrameId(fid)}
                />
              )}

              {showFilmstrip && viewerMode !== "grid" && (
                <FilmstripBar
                  frames={visibleFrames}
                  activeFrameId={activeFrame?.id ?? null}
                  strictness={shoot.strictness}
                  autoAdvance={settings.autoAdvance}
                  onSelectFrame={(id) => setActiveFrameId(id)}
                  onToggleAutoAdvance={() =>
                    onUpdateSettings({ autoAdvance: !settings.autoAdvance })
                  }
                />
              )}
            </>
          )}
        </div>

        {showRightRail && (!onPrepareGallery || visibleFrames.length > 0) && (
          <AiInspectorPanel
            frame={activeFrame}
            strictness={shoot.strictness}
            showFocusBoxes={settings.showFocusBoxes}
            onToggleFocusBoxes={() =>
              onUpdateSettings({ showFocusBoxes: !settings.showFocusBoxes })
            }
            onSetVerdict={(v) => {
              if (activeFrame) applyVerdictAndAdvance(activeFrame.id, v);
            }}
          />
        )}
      </div>

      {/* Bottom Telemetry Bar */}
      <footer className="h-8 border-t border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#111317] px-4 flex items-center justify-between font-mono text-[11px] text-[#555860] dark:text-zinc-400">
        <div className="flex items-center gap-3 tabular-nums">
          <button
            type="button"
            onClick={() => setShowLeftRail((v) => !v)}
            title="Toggle Filters Rail ([)"
            aria-label="Toggle filters rail"
            className="inline-flex items-center gap-1 hover:text-[#111214] dark:hover:text-white"
          >
            <SidebarSimple className="h-3.5 w-3.5" />
          </button>
          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
            {telemetry.kept} Picked
          </span>
          {onPrepareGallery ? (
            <button
              className="review-count"
              title="Review remaining frames"
              onClick={() => isolate(pending ? nextFilter : "review")}
            >
              {pending} Review
            </button>
          ) : (
            <span>{telemetry.review} Review</span>
          )}
          <span>{telemetry.rejected} Rejected</span>
          <span className="hidden sm:inline">
            {telemetry.stackedDuplicates} Stacked Duplicates
          </span>
        </div>

        <div className="flex items-center gap-3">
          {undoCount > 0 && (
            <button
              type="button"
              onClick={onUndo}
              className="inline-flex items-center gap-1 hover:text-[#111214] dark:hover:text-white"
            >
              <ArrowCounterClockwise className="h-3 w-3" />
              <span>
                Undo ({/Mac/.test(navigator.platform) ? "⌘" : "Ctrl+"}Z)
              </span>
            </button>
          )}
          {onPrepareGallery && !pending && telemetry.kept > 0 ? (
            <button className="review-finished" onClick={onPrepareGallery}>
              Prepare gallery →
            </button>
          ) : (
            <span className="hidden md:inline">
              On device · Originals untouched
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowRightRail((v) => !v)}
            title="Toggle Inspector Rail (])"
            aria-label="Toggle inspector rail"
            className="hidden lg:inline-flex items-center gap-1 hover:text-[#111214] dark:hover:text-white"
          >
            <SidebarSimple className="h-3.5 w-3.5 scale-x-[-1]" />
          </button>
        </div>
      </footer>
    </div>
  );
}

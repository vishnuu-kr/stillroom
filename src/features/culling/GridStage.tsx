import { useState } from "react";
import { motion } from "motion/react";
import { Check, Stack, Star, X } from "@phosphor-icons/react";
import { SPRING_TACTILE } from "@/components/effects/MotionPrimitives";
import { resolveEffectiveVerdict } from "@/lib/cullingEngine";
import type { PhotoFrame } from "@/types/culling";

interface GridStageProps {
  frames: PhotoFrame[];
  activeFrameId: string | null;
  strictness: number;
  onSelectFrame: (frameId: string) => void;
  onOpenLoupe: (frameId: string) => void;
}

type GridDensity = "sm" | "md" | "lg";

const DENSITY_CLASSES: Record<GridDensity, string> = {
  sm: "grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6",
  md: "grid-cols-2 sm:grid-cols-3 md:grid-cols-3 xl:grid-cols-4",
  lg: "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-3",
};

export function GridStage({
  frames,
  activeFrameId,
  strictness,
  onSelectFrame,
  onOpenLoupe,
}: GridStageProps) {
  const [density, setDensity] = useState<GridDensity>("md");

  if (frames.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[#F1F1EE] dark:bg-[#0B0C0E]">
        <p className="text-[15px] font-semibold">
          No frames match these filters.
        </p>
        <p className="mt-1 text-[13px] text-[#787C86]">
          Adjust your selection or AI flag filters in the left rail.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#F1F1EE] dark:bg-[#0B0C0E] overflow-y-auto still-scrollbar p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4">
        <span className="font-mono text-[11.5px] text-[#555860] dark:text-zinc-400">
          {frames.length} {frames.length === 1 ? "frame" : "frames"} ·
          Double-click any photo for Loupe
        </span>

        <div className="inline-flex items-center rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#17191F] p-0.5">
          {(["sm", "md", "lg"] as GridDensity[]).map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setDensity(size)}
              className={`rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase transition-colors ${
                density === size
                  ? "bg-[#111214] dark:bg-white text-white dark:text-[#111214]"
                  : "text-[#787C86]"
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      <div className={`grid ${DENSITY_CLASSES[density]} gap-3.5`}>
        {frames.map((frame) => {
          const active = frame.id === activeFrameId;
          const verdict = resolveEffectiveVerdict(frame, strictness);

          return (
            <motion.button
              key={frame.id}
              aria-pressed={active}
              aria-label={frame.filename + " · " + verdict}
              data-frame={verdict}
              type="button"
              layout
              transition={SPRING_TACTILE}
              onClick={() => onSelectFrame(frame.id)}
              onDoubleClick={() => onOpenLoupe(frame.id)}
              className={`group text-left rounded-2xl overflow-hidden border p-1.5 transition-all bg-white dark:bg-[#131519] ${
                active
                  ? "ring-2 ring-[#111214] dark:ring-white border-transparent shadow-sm"
                  : "border-black/[0.06] dark:border-white/[0.08] hover:border-black/20"
              } ${verdict === "reject" ? "opacity-65 hover:opacity-100" : ""}`}
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#EFEFEA] dark:bg-black/20">
                <img
                  src={frame.thumbSrc}
                  alt={frame.title}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />

                {frame.burstSize && frame.burstSize > 1 && (
                  <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-[#111214]/82 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-white">
                    <Stack
                      className="h-2.5 w-2.5"
                      weight="bold"
                      aria-hidden="true"
                    />
                    <span>{frame.burstSize}×</span>
                  </span>
                )}

                <span
                  className={`absolute top-1.5 right-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full text-white shadow-xs ${
                    verdict === "pick"
                      ? "bg-emerald-600"
                      : verdict === "reject"
                        ? "bg-rose-600"
                        : "bg-amber-500"
                  }`}
                >
                  {verdict === "pick" ? (
                    <Check className="h-3 w-3" weight="bold" />
                  ) : verdict === "reject" ? (
                    <X className="h-3 w-3" weight="bold" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  )}
                </span>
              </div>

              {/* Clean Footer Telemetry (no cluttered bottom image badges) */}
              <div className="px-1 pt-2 pb-1 flex items-center justify-between gap-1">
                <span className="font-mono text-[10px] font-semibold text-[#111214] dark:text-[#F5F5F4] truncate">
                  {frame.filename}
                </span>
                <div className="flex items-center gap-1 shrink-0 font-mono text-[9.5px] tabular-nums">
                  <span className="text-[#555860] dark:text-zinc-400">
                    AI {frame.aiScore}
                  </span>
                  {frame.rating > 0 && (
                    <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600 dark:text-amber-400">
                      <Star className="h-2.5 w-2.5" weight="fill" />
                      {frame.rating}
                    </span>
                  )}
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

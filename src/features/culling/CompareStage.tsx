import { useState, type PointerEvent as ReactPointerEvent } from "react";
import { Check, Scan, X } from "@phosphor-icons/react";
import { resolveEffectiveVerdict } from "@/lib/cullingEngine";
import type { AiVerdict, PhotoFrame } from "@/types/culling";

interface CompareStageProps {
  pinned?: boolean;
  onPin?: () => void;
  leftFrame: PhotoFrame | null;
  rightFrame: PhotoFrame | null;
  strictness: number;
  onSetFrameVerdict: (frameId: string, verdict: AiVerdict) => void;
  onSelectActiveFrame: (frameId: string) => void;
}

export function CompareStage({
  leftFrame,
  pinned,
  onPin,
  rightFrame,
  strictness,
  onSetFrameVerdict,
  onSelectActiveFrame,
}: CompareStageProps) {
  const [eyes, toggle] = useState(true);
  const [syncZoom, setSyncZoom] = useState(false);
  const [panPoint, setPanPoint] = useState<{ x: number; y: number }>({
    x: 50,
    y: 38,
  });

  if (!leftFrame) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-center bg-[#F1F1EE] dark:bg-[#0B0C0E]">
        <p className="text-[13.5px] text-[#787C86]">
          Select a frame to compare side-by-side.
        </p>
      </div>
    );
  }

  const candidateRight = rightFrame ?? leftFrame;
  const sharpDelta = leftFrame.sharpnessScore - candidateRight.sharpnessScore;

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!syncZoom) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    setPanPoint({
      x: Math.max(
        0,
        Math.min(100, ((e.clientX - rect.left) / rect.width) * 100),
      ),
      y: Math.max(
        0,
        Math.min(100, ((e.clientY - rect.top) / rect.height) * 100),
      ),
    });
  };

  const renderSlot = (
    frame: PhotoFrame,
    slotLabel: string,
    deltaText?: string,
  ) => {
    const verdict = resolveEffectiveVerdict(frame, strictness);
    return (
      <div className="soft-card flex flex-col min-w-0 min-h-0 flex-1 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-black/[0.06] dark:border-white/[0.07]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#F1F1EE] dark:bg-white/10 font-mono text-[10px] font-bold text-[#111214] dark:text-white shrink-0">
              {slotLabel}
            </span>
            <button
              type="button"
              onClick={() => onSelectActiveFrame(frame.id)}
              className="font-mono text-[12px] font-semibold truncate text-[#111214] dark:text-white hover:underline"
            >
              {frame.filename}
            </button>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {deltaText && (
              <span
                title={`${deltaText} sharper`}
                className="rounded-full bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400"
              >
                {deltaText}
              </span>
            )}
            <span className="font-mono text-[10.5px] tabular-nums text-[#555860] dark:text-zinc-300">
              Sharp {frame.sharpnessScore}% · AI {frame.aiScore}
            </span>
          </div>
        </div>

        {/* Full-Height Photo Mat */}
        <div
          onPointerMove={handlePointerMove}
          onClick={() => setSyncZoom((z) => !z)}
          className={`relative flex-1 min-h-0 bg-[#F4F4F1] dark:bg-[#0D0F13] flex items-center justify-center p-2.5 overflow-hidden ${
            syncZoom ? "cursor-zoom-out" : "cursor-zoom-in"
          }`}
        >
          <img
            src={frame.src}
            alt={frame.title}
            style={
              syncZoom
                ? {
                    transformOrigin: `${panPoint.x}% ${panPoint.y}%`,
                    transform: "scale(2.1)",
                  }
                : undefined
            }
            className="max-h-full max-w-full w-auto h-auto object-contain rounded-lg transition-transform duration-100 ease-out"
          />
          {eyes && frame.faceCrop && !syncZoom && (
            <div className="absolute bottom-3 left-3 rounded-lg border border-white overflow-hidden shadow-md w-32 h-16">
              <img
                src={frame.src}
                alt="Eye detail"
                className="object-cover w-full h-full"
                style={{
                  objectPosition:
                    frame.faceCrop.x + "% " + frame.faceCrop.y + "%",
                  transformOrigin:
                    frame.faceCrop.x + "% " + frame.faceCrop.y + "%",
                  transform: "scale(" + frame.faceCrop.scale + ")",
                }}
              />
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between gap-2">
          <span className="font-mono text-[10.5px] text-[#787C86] whitespace-nowrap">
            {frame.defects.length > 0
              ? frame.defects
                  .map((d) => (d === "duplicate" ? "dupe" : d))
                  .join(" · ")
              : "No flags"}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onSetFrameVerdict(frame.id, "pick")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                verdict === "pick"
                  ? "bg-emerald-600 text-white"
                  : "border border-black/[0.1] dark:border-white/[0.12] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
              }`}
            >
              <Check className="h-3 w-3" weight="bold" />
              <span>Pick</span>
            </button>
            <button
              type="button"
              onClick={() => onSetFrameVerdict(frame.id, "reject")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                verdict === "reject"
                  ? "bg-rose-600 text-white"
                  : "border border-black/[0.1] dark:border-white/[0.12] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
              }`}
            >
              <X className="h-3 w-3" weight="bold" />
              <span>Reject</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 p-3.5 sm:p-4 bg-[#F1F1EE] dark:bg-[#0B0C0E] overflow-hidden">
      <div className="flex items-center justify-between gap-3 mb-2.5 shrink-0">
        <span className="font-mono text-[11px] text-[#555860] dark:text-zinc-400 truncate">
          Compare · Click a frame to zoom
        </span>
        {onPin && (
          <button
            className="text-xs whitespace-nowrap"
            aria-pressed={pinned}
            onClick={onPin}
          >
            {pinned ? "Unpin A" : "Pin A"}
          </button>
        )}
        {(leftFrame.faceCrop || rightFrame?.faceCrop) && (
          <button
            className="text-xs whitespace-nowrap"
            aria-pressed={eyes}
            onClick={() => toggle(!eyes)}
          >
            Eye crops
          </button>
        )}
        <button
          type="button"
          onClick={() => setSyncZoom((z) => !z)}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold whitespace-nowrap shrink-0 border transition-colors ${
            syncZoom
              ? "bg-[#111214] border-transparent text-white dark:bg-white dark:text-[#111214]"
              : "border-black/[0.08] dark:border-white/[0.12] bg-white dark:bg-[#17191F] text-[#111214] dark:text-white"
          }`}
        >
          <Scan className="h-3.5 w-3.5" weight="bold" />
          <span>{syncZoom ? "Synced 2× On" : "Synced 2× Off"}</span>
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 min-h-0">
        {renderSlot(
          leftFrame,
          "A",
          sharpDelta > 0 ? `+${sharpDelta}%` : undefined,
        )}
        {!rightFrame ? (
          <div className="m-auto text-xs">Show more frames to compare.</div>
        ) : (
          renderSlot(
            candidateRight,
            "B",
            sharpDelta < 0 ? `+${Math.abs(sharpDelta)}%` : undefined,
          )
        )}
      </div>
    </div>
  );
}

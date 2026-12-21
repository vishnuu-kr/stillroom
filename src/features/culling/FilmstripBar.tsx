import { useEffect, useRef } from "react";
import { Lightning, Stack, Star } from "@phosphor-icons/react";
import { resolveEffectiveVerdict } from "@/lib/cullingEngine";
import type { PhotoFrame } from "@/types/culling";

interface FilmstripBarProps {
  frames: PhotoFrame[];
  activeFrameId: string | null;
  strictness: number;
  autoAdvance: boolean;
  onSelectFrame: (frameId: string) => void;
  onToggleAutoAdvance: () => void;
}

export function FilmstripBar({
  frames,
  activeFrameId,
  strictness,
  autoAdvance,
  onSelectFrame,
  onToggleAutoAdvance,
}: FilmstripBarProps) {
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [activeFrameId]);

  return (
    <div className="border-t border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#111317] px-3 py-2 flex items-center gap-3">
      <div className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 pr-6 filmstrip-fade">
        {frames.map((frame) => {
          const active = frame.id === activeFrameId;
          const verdict = resolveEffectiveVerdict(frame, strictness);

          const pipColor =
            verdict === "pick"
              ? "bg-emerald-500"
              : verdict === "reject"
                ? "bg-rose-500"
                : "bg-amber-400";

          return (
            <button
              key={frame.id}
              aria-pressed={active}
              aria-label={frame.filename + " · " + verdict}
              title={frame.filename + " · " + verdict}
              ref={active ? activeRef : null}
              type="button"
              onClick={() => onSelectFrame(frame.id)}
              className={`relative shrink-0 w-[82px] rounded-xl p-1 transition-all ${
                active
                  ? "bg-[#111214] dark:bg-[#F5F5F4] ring-2 ring-[#111214] dark:ring-white"
                  : "bg-[#F1F1EE] dark:bg-white/[0.04] hover:bg-black/[0.08]"
              } ${verdict === "reject" && !active ? "opacity-55 hover:opacity-90" : ""}`}
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-black/10">
                <img
                  src={frame.thumbSrc}
                  alt={frame.title}
                  className="h-full w-full object-cover"
                />
                {frame.burstSize && frame.burstSize > 1 && (
                  <span className="absolute top-1 left-1 inline-flex items-center gap-0.5 rounded bg-white/92 px-1 py-0.2 font-mono text-[8.5px] font-bold text-[#111214]">
                    <Stack className="h-2 w-2" weight="bold" />
                    {frame.burstSize}
                  </span>
                )}
                {frame.rating > 0 && (
                  <span className="absolute bottom-1 right-1 inline-flex items-center gap-0.5 rounded bg-black/75 px-1 py-0.2 font-mono text-[8.5px] text-amber-400">
                    <Star className="h-2 w-2 text-amber-400" weight="fill" />
                    {frame.rating}
                  </span>
                )}
              </div>
              <div className={`mt-1 h-1 w-full rounded-full ${pipColor}`} />
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onToggleAutoAdvance}
        title="Automatically advance to the next frame after picking or rejecting"
        className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10.5px] font-semibold transition-colors ${
          autoAdvance
            ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
            : "border-black/[0.08] dark:border-white/[0.1] text-[#555860] dark:text-zinc-400"
        }`}
      >
        <Lightning
          className="h-3 w-3"
          weight={autoAdvance ? "fill" : "regular"}
          aria-hidden="true"
        />
        <span className="hidden sm:inline">Auto-Adv</span>
        <span>{autoAdvance ? "ON" : "OFF"}</span>
      </button>
    </div>
  );
}

import { useEffect, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CaretLeft,
  CaretRight,
  Check,
  MagnifyingGlassPlus,
  Minus,
  Stack,
  Star,
  X,
} from '@phosphor-icons/react';
import { EASE_EDITORIAL } from '@/components/effects/MotionPrimitives';
import { resolveEffectiveVerdict } from '@/lib/cullingEngine';
import type { AiVerdict, PhotoFrame } from '@/types/culling';

interface LoupeStageProps {
  frame: PhotoFrame | null;
  burstSibling?: PhotoFrame | null;
  strictness: number;
  showFocusBoxes: boolean;
  zoomed: boolean;
  onToggleZoom: () => void;
  onStep: (delta: number) => void;
  onSetVerdict: (verdict: AiVerdict | null) => void;
  onSetRating: (rating: 0 | 1 | 2 | 3 | 4 | 5) => void;
}

export function LoupeStage({
  frame,
  burstSibling = null,
  strictness,
  showFocusBoxes,
  zoomed,
  onToggleZoom,
  onStep,
  onSetVerdict,
  onSetRating,
}: LoupeStageProps) {
  const [loupePoint, setLoupePoint] = useState<{ x: number; y: number } | null>(null);
  const [peekSibling, setPeekSibling] = useState(false);

  useEffect(() => {
    setPeekSibling(false);
  }, [frame?.id]);

  useEffect(() => {
    if (!burstSibling) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '\\') {
        e.preventDefault();
        setPeekSibling((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [burstSibling]);

  if (!frame) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[#F1F1EE] dark:bg-[#0B0C0E]">
        <p className="text-[14px] font-semibold">No frames match the current filters.</p>
        <p className="mt-1 text-[12.5px] text-[#787C86]">
          Clear a filter in the left rail to view frames.
        </p>
      </div>
    );
  }

  const verdict = resolveEffectiveVerdict(frame, strictness);

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setLoupePoint({ x, y });
  };

  return (
    <div className="relative flex-1 flex flex-col items-center justify-center overflow-hidden bg-[#F1F1EE] dark:bg-[#0B0C0E] p-4 sm:p-6 select-none">
      {/* Top Stage Header Bar */}
      <div className="absolute top-3 left-3.5 right-3.5 z-20 flex items-center justify-between gap-3 pointer-events-none">
        <div className="pointer-events-auto inline-flex items-center gap-2 min-w-0 rounded-full bg-white/94 dark:bg-[#17191F]/92 backdrop-blur-md border border-black/[0.08] dark:border-white/10 px-3.5 py-1 text-[11.5px] text-[#111214] dark:text-[#F5F5F4] shadow-xs">
          <span className="font-mono font-semibold shrink-0">{frame.filename}</span>
          <span className="opacity-35 shrink-0">·</span>
          <span className="truncate max-w-[180px] sm:max-w-[320px] text-[#555860] dark:text-zinc-300">
            {frame.title}
          </span>
          {frame.burstSize && frame.burstSize > 1 && (
            <span className="rounded-full bg-black/[0.06] dark:bg-white/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#111214] dark:text-zinc-200 whitespace-nowrap shrink-0">
              {frame.burstIndex}/{frame.burstSize}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {burstSibling && (
            <button
              type="button"
              onClick={() => setPeekSibling((p) => !p)}
              className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full backdrop-blur-md border px-3 py-1 font-mono text-[11px] font-semibold whitespace-nowrap shrink-0 shadow-xs transition-colors ${
                peekSibling
                  ? 'bg-amber-500 border-transparent text-white'
                  : 'bg-white/94 dark:bg-[#17191F]/92 border-black/[0.08] dark:border-white/10 text-[#111214] dark:text-white hover:bg-white'
              }`}
            >
              <Stack className="h-3.5 w-3.5" weight="duotone" aria-hidden="true" />
              <span>{peekSibling ? `Peeking ${burstSibling.filename}` : 'Peek Sibling (\\)'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleZoom}
            className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full backdrop-blur-md border px-3 py-1 font-mono text-[11px] font-semibold whitespace-nowrap shrink-0 shadow-xs transition-colors ${
              zoomed
                ? 'bg-[#111214] border-transparent text-white'
                : 'bg-white/94 dark:bg-[#17191F]/92 border-black/[0.08] dark:border-white/10 text-[#111214] dark:text-white hover:bg-white'
            }`}
          >
            <MagnifyingGlassPlus className="h-3.5 w-3.5" weight={zoomed ? 'fill' : 'regular'} aria-hidden="true" />
            <span>2× Loupe (Z)</span>
          </button>
        </div>
      </div>

      {/* Left / Right Nav Arrows */}
      <button
        type="button"
        onClick={() => onStep(-1)}
        aria-label="Previous frame"
        className="absolute left-3.5 top-1/2 -translate-y-1/2 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/92 dark:bg-[#17191F]/92 backdrop-blur-md border border-black/[0.08] dark:border-white/10 text-[#111214] dark:text-white shadow-xs hover:bg-white transition-colors"
      >
        <CaretLeft className="h-4.5 w-4.5" weight="bold" />
      </button>

      <button
        type="button"
        onClick={() => onStep(1)}
        aria-label="Next frame"
        className="absolute right-3.5 top-1/2 -translate-y-1/2 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/92 dark:bg-[#17191F]/92 backdrop-blur-md border border-black/[0.08] dark:border-white/10 text-[#111214] dark:text-white shadow-xs hover:bg-white transition-colors"
      >
        <CaretRight className="h-4.5 w-4.5" weight="bold" />
      </button>

      {/* Optical Stage */}
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setLoupePoint(null)}
        onClick={onToggleZoom}
        className={`relative max-h-[calc(100vh-232px)] max-w-full overflow-hidden rounded-[16px] shadow-[0_20px_50px_rgba(17,18,20,0.16)] ring-1 ring-black/[0.06] ${
          zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
        }`}
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={peekSibling && burstSibling ? burstSibling.id : frame.id}
            src={peekSibling && burstSibling ? burstSibling.src : frame.src}
            alt={peekSibling && burstSibling ? burstSibling.title : frame.title}
            initial={{ opacity: 0.55, scale: 0.995 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.45 }}
            transition={{ duration: 0.14, ease: EASE_EDITORIAL }}
            style={
              zoomed && loupePoint
                ? {
                    transformOrigin: `${loupePoint.x}% ${loupePoint.y}%`,
                    transform: 'scale(2.1)',
                  }
                : zoomed
                  ? { transform: 'scale(2.0)', transformOrigin: '50% 38%' }
                  : undefined
            }
            className="max-h-[calc(100vh-232px)] w-auto max-w-full object-contain transition-transform duration-100 ease-out"
          />
        </AnimatePresence>

        {showFocusBoxes && !zoomed && frame.faceCrop && (
          <div
            style={{
              left: `${frame.faceCrop.x}%`,
              top: `${frame.faceCrop.y}%`,
            }}
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-24 h-20 rounded-xl border transition-colors ${
              frame.faceCrop.eyesOpen && frame.sharpnessScore >= 75
                ? 'border-emerald-400/90 shadow-[0_0_0_1px_rgba(0,0,0,0.25)]'
                : 'border-rose-400/90 shadow-[0_0_0_1px_rgba(0,0,0,0.25)]'
            }`}
          >
            <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white/94 backdrop-blur-sm px-2 py-0.5 font-mono text-[9.5px] font-semibold text-[#111214] whitespace-nowrap shadow-xs">
              {frame.faceCrop.eyesOpen ? `Sharp ${frame.sharpnessScore}%` : 'Blink detected'}
            </span>
          </div>
        )}
      </div>

      {/* Single Floating Capsule Dock */}
      <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 dock-capsule rounded-full px-2 py-1 flex items-center gap-1 text-white">
        <button
          type="button"
          onClick={() => onSetVerdict('pick')}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
            verdict === 'pick'
              ? 'bg-emerald-600 text-white'
              : 'hover:bg-white/10 text-zinc-200'
          }`}
        >
          <Check className="h-3.5 w-3.5" weight="bold" aria-hidden="true" />
          <span>Pick</span>
          <span className="font-mono text-[10px] opacity-65">P</span>
        </button>

        <button
          type="button"
          onClick={() => onSetVerdict('unflagged')}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
            verdict === 'unflagged' || verdict === 'review'
              ? 'bg-amber-500 text-white'
              : 'hover:bg-white/10 text-zinc-300'
          }`}
        >
          <Minus className="h-3.5 w-3.5" weight="bold" aria-hidden="true" />
          <span>Review</span>
          <span className="font-mono text-[10px] opacity-65">U</span>
        </button>

        <button
          type="button"
          onClick={() => onSetVerdict('reject')}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
            verdict === 'reject'
              ? 'bg-rose-600 text-white'
              : 'hover:bg-white/10 text-zinc-200'
          }`}
        >
          <X className="h-3.5 w-3.5" weight="bold" aria-hidden="true" />
          <span>Reject</span>
          <span className="font-mono text-[10px] opacity-65">X</span>
        </button>

        <span className="h-3.5 w-px bg-white/15 mx-1" aria-hidden="true" />

        <div className="flex items-center gap-0.5 pr-1" role="group" aria-label="Star rating">
          {([1, 2, 3, 4, 5] as const).map((star) => {
            const filled = frame.rating >= star;
            return (
              <button
                key={star}
                type="button"
                onClick={() => onSetRating(frame.rating === star ? 0 : star)}
                aria-label={`${star} star`}
                className="p-1 opacity-85 hover:opacity-100 transition-opacity"
              >
                <Star
                  className={`h-3 w-3 ${
                    filled ? 'text-amber-400' : 'text-zinc-500'
                  }`}
                  weight={filled ? 'fill' : 'regular'}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

import { Check, Eye, EyeSlash, Minus, X } from '@phosphor-icons/react';
import { resolveEffectiveVerdict } from '@/lib/cullingEngine';
import type { AiVerdict, PhotoFrame } from '@/types/culling';

interface AiInspectorPanelProps {
  frame: PhotoFrame | null;
  strictness: number;
  showFocusBoxes: boolean;
  onToggleFocusBoxes: () => void;
  onSetVerdict: (verdict: AiVerdict) => void;
}

export function AiInspectorPanel({
  frame,
  strictness,
  showFocusBoxes,
  onToggleFocusBoxes,
  onSetVerdict,
}: AiInspectorPanelProps) {
  if (!frame) {
    return (
      <aside className="hidden lg:flex w-[284px] shrink-0 border-l border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#111317] items-center justify-center p-6 text-center">
        <p className="text-[12.5px] text-[#787C86]">
          Select a frame to inspect focus and EXIF.
        </p>
      </aside>
    );
  }

  const verdict = resolveEffectiveVerdict(frame, strictness);

  const metrics = [
    { label: 'Sharp', value: frame.sharpnessScore },
    { label: 'Exposure', value: frame.exposureScore },
    { label: 'Subject', value: frame.expressionScore },
  ];

  return (
    <aside
      aria-label="AI inspector and EXIF"
      className="hidden lg:flex w-[284px] shrink-0 border-l border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#111317] flex-col overflow-y-auto still-scrollbar"
    >
      {/* Eye Focus Crop */}
      <div className="p-3.5 border-b border-black/[0.05] dark:border-white/[0.06]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#787C86]">
            {frame.faceCrop ? 'Eye Focus Crop' : 'Focus Center'}
          </span>
          <button
            type="button"
            onClick={onToggleFocusBoxes}
            className="text-[11px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline"
          >
            {showFocusBoxes ? 'Reticle On' : 'Reticle Off'}
          </button>
        </div>

        <div className="relative h-36 w-full overflow-hidden rounded-xl bg-[#F1F1EE] dark:bg-black ring-1 ring-black/[0.06] dark:ring-white/10">
          <img
            src={frame.src}
            alt="Focus close-up"
            style={
              frame.faceCrop
                ? {
                    transformOrigin: `${frame.faceCrop.x}% ${frame.faceCrop.y}%`,
                    transform: `scale(${frame.faceCrop.scale})`,
                  }
                : {
                    transformOrigin: '50% 45%',
                    transform: 'scale(1.65)',
                  }
            }
            className="h-full w-full object-cover"
          />

          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1.5">
            {frame.faceCrop ? (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold backdrop-blur-md shadow-xs ${
                  frame.faceCrop.eyesOpen
                    ? 'bg-white/94 text-[#111214]'
                    : 'bg-rose-600 text-white'
                }`}
              >
                {frame.faceCrop.eyesOpen ? (
                  <Eye className="h-2.5 w-2.5 text-emerald-600" weight="bold" />
                ) : (
                  <EyeSlash className="h-2.5 w-2.5" weight="bold" />
                )}
                {frame.faceCrop.expressionLabel}
              </span>
            ) : (
              <span className="rounded-full bg-white/94 backdrop-blur-md px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#111214]">
                1:1 Center
              </span>
            )}

            <span className="rounded-full bg-[#111214]/88 backdrop-blur-md px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white tabular-nums">
              {frame.sharpnessScore}%
            </span>
          </div>
        </div>
      </div>

      {/* Assessment */}
      <div className="p-3.5 border-b border-black/[0.05] dark:border-white/[0.06] space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#787C86]">
            Assessment
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase ${
              verdict === 'pick'
                ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                : verdict === 'reject'
                  ? 'bg-rose-500/12 text-rose-700 dark:text-rose-400'
                  : 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
            }`}
          >
            {verdict === 'pick' ? 'Pick' : verdict === 'reject' ? 'Reject' : 'Review'} · {frame.aiScore}
          </span>
        </div>

        <p className="text-[12.5px] leading-[1.52] text-[#374151] dark:text-zinc-300">
          {frame.aiReason}
        </p>

        {/* 3-Column Telemetry with visual score bars */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          {metrics.map((m) => (
            <div key={m.label} className="rounded-xl bg-[#F8F8F6] dark:bg-white/[0.04] p-2.5">
              <p className="text-[10px] font-medium text-[#787C86]">{m.label}</p>
              <p className="mt-0.5 font-mono text-[13px] font-bold tabular-nums text-[#111214] dark:text-[#F5F5F4]">
                {m.value}
              </p>
              <div className="mt-1.5 h-1 w-full rounded-full bg-black/[0.08] dark:bg-white/[0.08] overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    m.value >= 80
                      ? 'bg-emerald-500'
                      : m.value >= 60
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                  }`}
                  style={{ width: `${m.value}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Unified 3-state verdict rail */}
        <div className="grid grid-cols-3 gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => onSetVerdict('pick')}
            className={`inline-flex items-center justify-center gap-1 rounded-full py-1.5 text-[11.5px] font-semibold transition-colors ${
              verdict === 'pick'
                ? 'bg-emerald-600 text-white'
                : 'border border-black/[0.1] dark:border-white/[0.12] hover:bg-[#F1F1EE] dark:hover:bg-white/[0.06]'
            }`}
          >
            <Check className="h-3 w-3" weight="bold" />
            <span>Pick</span>
          </button>
          <button
            type="button"
            onClick={() => onSetVerdict('unflagged')}
            className={`inline-flex items-center justify-center gap-1 rounded-full py-1.5 text-[11.5px] font-semibold transition-colors ${
              verdict === 'review' || verdict === 'unflagged'
                ? 'bg-amber-500 text-white'
                : 'border border-black/[0.1] dark:border-white/[0.12] hover:bg-[#F1F1EE] dark:hover:bg-white/[0.06]'
            }`}
          >
            <Minus className="h-3 w-3" weight="bold" />
            <span>Review</span>
          </button>
          <button
            type="button"
            onClick={() => onSetVerdict('reject')}
            className={`inline-flex items-center justify-center gap-1 rounded-full py-1.5 text-[11.5px] font-semibold transition-colors ${
              verdict === 'reject'
                ? 'bg-rose-600 text-white'
                : 'border border-black/[0.1] dark:border-white/[0.12] hover:bg-[#F1F1EE] dark:hover:bg-white/[0.06]'
            }`}
          >
            <X className="h-3 w-3" weight="bold" />
            <span>Reject</span>
          </button>
        </div>
      </div>

      {/* Metadata */}
      <div className="p-3.5 space-y-3">
        <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#787C86]">
          Metadata
        </p>

        <dl className="space-y-2 text-[11.5px]">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-[#787C86]">Camera</dt>
            <dd className="font-semibold text-[#111214] dark:text-[#F5F5F4] truncate">{frame.exif.camera}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-[#787C86]">Lens</dt>
            <dd className="font-semibold text-[#111214] dark:text-[#F5F5F4] truncate">{frame.exif.lens}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-[#787C86]">Exposure</dt>
            <dd className="font-mono text-[11px] tabular-nums">
              {frame.exif.aperture} · {frame.exif.shutterSpeed}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-[#787C86]">ISO / Focal</dt>
            <dd className="font-mono text-[11px] tabular-nums">
              {frame.exif.iso || 'ISO unknown'} · {frame.exif.focalLength}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-[#787C86]">Resolution</dt>
            <dd className="font-mono text-[11px] tabular-nums">{frame.exif.dimensions}</dd>
          </div>
        </dl>

        <div className="pt-2.5 border-t border-black/[0.05] dark:border-white/[0.06] flex items-center justify-between">
          <span className="text-[11px] font-medium text-[#787C86]">Palette</span>
          <div className="flex items-center gap-1.5">
            {frame.swatches.map((hex) => (
              <span
                key={hex}
                title={hex}
                className="h-3.5 w-3.5 rounded-full border border-black/15 dark:border-white/20"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}

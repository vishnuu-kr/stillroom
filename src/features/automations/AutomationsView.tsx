import { usePreview } from "@/prototype/preview";
import { useRef, useState, type PointerEvent } from "react";
import {
  Pulse,
  ArrowRight,
  ArrowsLeftRight,
  Check,
  HardDrive,
  Lightning,
  Palette,
  Sparkle,
} from "@phosphor-icons/react";
import type { PhotoFrame } from "@/types/culling";
import type { ClientGallery, ColorPreset, WorkflowRule } from "@/types/studio";

interface AutomationsViewProps {
  workflows: WorkflowRule[];
  colorPresets: ColorPreset[];
  galleries: ClientGallery[];
  sampleFrames?: PhotoFrame[];
  onToggleWorkflow: (ruleId: string) => void;
}

export function AutomationsView({
  workflows,
  colorPresets,
  galleries,
  sampleFrames = [],
  onToggleWorkflow,
}: AutomationsViewProps) {
  const preview = usePreview();
  const [color, showColor] = useState(preview?.tab === "color");
  const [rules, modify] = useState<Record<string, string[]>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [editing, edit] = useState("");
  const [activePresetId, setActivePresetId] = useState(
    colorPresets[0]?.id ?? "",
  );
  const [appliedPresetId, setAppliedPresetId] = useState<string | null>(null);
  const [sampleIndex, setSampleIndex] = useState(0);
  const [splitPct, setSplitPct] = useState(52);
  const draggingSplitRef = useRef(false);

  const activePreset =
    colorPresets.find((p) => p.id === activePresetId) ?? colorPresets[0];
  const sceneChoices = sampleFrames.slice(0, 3);
  const currentFrame = sceneChoices[sampleIndex] ?? sampleFrames[0];

  const totalViews = galleries.reduce((s, g) => s + g.viewsCount, 0);
  const totalDownloads = galleries.reduce((s, g) => s + g.downloadsCount, 0);

  const updateSplit = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const pct = Math.max(
      6,
      Math.min(94, ((e.clientX - rect.left) / rect.width) * 100),
    );
    setSplitPct(Math.round(pct));
  };

  return (
    <main className="legacy-module-page mx-auto max-w-[1140px] px-4 sm:px-6 pt-7 pb-16 space-y-6">
      <div className="workspace-home-hero">
        <h1 className="workspace-page-title">Automations &amp; Color Lab</h1>
        <p className="workspace-page-description">
          Preview follow-ups and compare color presets. No messages are sent.
        </p>
      </div>

      <div className="os-tabs">
        <button aria-pressed={!color} onClick={() => showColor(false)}>
          Workflows
        </button>
        <button aria-pressed={color} onClick={() => showColor(true)}>
          Color Lab
        </button>
      </div>
      {!color && (
        <>
          {" "}
          {/* Quiet 1-line Telemetry Summary */}
          <p className="font-mono text-[12px] text-[#555860] dark:text-zinc-400 tabular-nums">
            <strong className="text-[#111214] dark:text-[#F5F5F4]">
              {totalViews}
            </strong>{" "}
            gallery views ·{" "}
            <strong className="text-emerald-700 dark:text-emerald-400">
              {totalDownloads}
            </strong>{" "}
            client downloads ·{" "}
            <strong className="text-[#111214] dark:text-[#F5F5F4]">
              142 / 500 GB
            </strong>{" "}
            sample vault usage
          </p>
          {/* Client Drip Workflows */}
          <div className="soft-card rounded-[22px] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
              <div className="flex items-center gap-2 text-[14.5px] font-bold">
                <Lightning
                  className="h-4.5 w-4.5 text-[#0284C7]"
                  weight="duotone"
                />
                Automated Client Triggers
              </div>
              <span className="rounded-full bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                {workflows.reduce((s, w) => s + w.runsCount, 0)} sample sends
              </span>
            </div>

            {workflows.map((wf) => (
              <div
                key={wf.id}
                className="rounded-2xl studio-well p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        wf.enabled ? "bg-emerald-500" : "bg-zinc-400"
                      }`}
                    />
                    <p className="text-[14px] font-bold text-[#111214] dark:text-[#F5F5F4]">
                      {wf.name}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                    <span className="rounded-lg bg-white dark:bg-[#131519] border border-black/[0.06] dark:border-white/[0.08] px-2.5 py-1 font-medium">
                      {rules[wf.id]?.[0] || wf.trigger} →{" "}
                      {rules[wf.id]?.[1] || "All clients"}
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 text-[#787C86] shrink-0"
                      weight="bold"
                    />
                    <span className="rounded-lg bg-[#EFF7FE] dark:bg-sky-500/15 border border-sky-200 dark:border-sky-500/30 px-2.5 py-1 font-mono font-semibold text-[#0284C7] dark:text-sky-300">
                      {rules[wf.id]?.[2] || wf.channel}
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 text-[#787C86] shrink-0"
                      weight="bold"
                    />
                    <span className="rounded-lg bg-white dark:bg-[#131519] border border-black/[0.06] dark:border-white/[0.08] px-2.5 py-1 font-mono font-semibold tabular-nums">
                      {wf.runsCount} sample sends
                    </span>
                  </div>
                  <p className="text-[12px] text-[#555860] dark:text-zinc-400 italic">
                    &ldquo;{drafts[wf.id] ?? wf.templatePreview}&rdquo;
                  </p>
                  {editing === wf.id && (
                    <div className="flex flex-wrap gap-3">
                      {[
                        [
                          wf.trigger,
                          "Booking confirmed",
                          "Gallery ready",
                          "Album approved",
                        ],
                        ["All clients", "Deposit paid", "Selections pending"],
                        [wf.channel, "Email", "WhatsApp", "Create task"],
                      ].map((options, i) => (
                        <label key={i} className="text-xs">
                          {["When", "If", "Then"][i]}
                          <select
                            className="block p-2 studio-well"
                            value={rules[wf.id]?.[i] || options[0]}
                            onChange={(e) => {
                              const row = [...(rules[wf.id] || [])];
                              row[i] = e.target.value;
                              modify({ ...rules, [wf.id]: row });
                            }}
                          >
                            {[...new Set(options)].map((v) => (
                              <option key={v}>{v}</option>
                            ))}
                          </select>
                        </label>
                      ))}
                    </div>
                  )}
                  {editing === wf.id && (
                    <textarea
                      className="block w-full border border-current/15 rounded-xl p-3 text-sm"
                      aria-label="Message template"
                      value={drafts[wf.id] ?? wf.templatePreview}
                      onChange={(e) =>
                        setDrafts({ ...drafts, [wf.id]: e.target.value })
                      }
                    />
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    className="studio-secondary"
                    onClick={() => edit(editing === wf.id ? "" : wf.id)}
                  >
                    {editing === wf.id ? "Done" : "Edit workflow"}
                  </button>
                  <span className="text-[12px] font-semibold text-[#555860] dark:text-zinc-300">
                    {wf.enabled ? "Active" : "Paused"}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={wf.enabled}
                    aria-label={`Toggle ${wf.name}`}
                    onClick={() => onToggleWorkflow(wf.id)}
                    className={`h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors ${
                      wf.enabled
                        ? "bg-emerald-600"
                        : "bg-black/20 dark:bg-white/20"
                    }`}
                  >
                    <span
                      className={`block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                        wf.enabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      {color && (
        <>
          <div className="soft-card rounded-[22px] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {preview ? (
                <h1>
                  Color <em>lab</em>
                </h1>
              ) : (
                <div className="flex items-center gap-2 text-[14.5px] font-bold">
                  <Palette
                    className="h-4.5 w-4.5 text-[#0284C7]"
                    weight="duotone"
                  />
                  Color Preset &amp; LUT Lab
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {sceneChoices.length > 1 && (
                  <div className="inline-flex rounded-full studio-well p-0.5">
                    {sceneChoices.map((sc, idx) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => setSampleIndex(idx)}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                          sampleIndex === idx
                            ? "bg-white dark:bg-[#232732] text-[#111214] dark:text-white shadow-xs"
                            : "text-[#555860] dark:text-zinc-400"
                        }`}
                      >
                        {idx === 0
                          ? "Portrait"
                          : idx === 1
                            ? "Neon Street"
                            : "Botanical"}
                      </button>
                    ))}
                  </div>
                )}

                {activePreset && (
                  <button
                    type="button"
                    onClick={() => setAppliedPresetId(activePreset.id)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[11.5px] font-semibold transition-colors ${
                      appliedPresetId === activePreset.id
                        ? "bg-emerald-600 text-white"
                        : "bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214]"
                    }`}
                  >
                    {appliedPresetId === activePreset.id && (
                      <Check className="h-3.5 w-3.5" weight="bold" />
                    )}
                    <span>
                      {appliedPresetId === activePreset.id
                        ? "Studio Default Applied"
                        : "Set as Studio Default"}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-5 space-y-2">
                {colorPresets.map((preset) => {
                  const active = preset.id === activePreset?.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setActivePresetId(preset.id)}
                      className={`w-full text-left rounded-2xl border p-3.5 transition-all text-[#111214] dark:text-[#F5F5F4] ${
                        active
                          ? "border-[#111214] dark:border-white/75 bg-[#F8F8F6] dark:bg-[#1E2129]"
                          : "border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#131519] hover:border-black/20 dark:hover:border-white/25"
                      }`}
                    >
                      {preview && currentFrame && (
                        <img
                          alt=""
                          className="look-thumb"
                          src={currentFrame.thumbSrc}
                          style={{ filter: preset.cssFilter }}
                        />
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-bold text-[#111214] dark:text-[#F5F5F4]">
                          {preset.name}
                        </span>
                        <span className="rounded-full studio-well px-2.5 py-0.5 text-[10px] font-semibold text-[#555860] dark:text-zinc-300">
                          {preset.category}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#555860] dark:text-zinc-400">
                        {preset.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7 space-y-2.5">
                {currentFrame && activePreset && (
                  <>
                    <div
                      onPointerDown={(e) => {
                        draggingSplitRef.current = true;
                        updateSplit(e);
                      }}
                      onPointerMove={(e) => {
                        if (draggingSplitRef.current) updateSplit(e);
                      }}
                      onPointerUp={() => {
                        draggingSplitRef.current = false;
                      }}
                      onPointerLeave={() => {
                        draggingSplitRef.current = false;
                      }}
                      className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-black/[0.08] dark:border-white/[0.1] select-none cursor-ew-resize touch-none"
                    >
                      <img
                        src={currentFrame.thumbSrc}
                        alt={`${currentFrame.title} graded`}
                        style={{ filter: activePreset.cssFilter }}
                        className="absolute inset-0 h-full w-full object-cover transition-all duration-300"
                      />
                      <div
                        className="absolute inset-0 overflow-hidden"
                        style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                      >
                        <img
                          src={currentFrame.thumbSrc}
                          alt={`${currentFrame.title} original`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div
                        className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow"
                        style={{ left: `${splitPct}%` }}
                      >
                        <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white text-[#111214] shadow-md flex items-center justify-center border border-black/10">
                          <ArrowsLeftRight
                            className="h-3.5 w-3.5"
                            weight="bold"
                          />
                        </span>
                      </div>
                      <span className="absolute top-3 left-3 rounded-full bg-[#111214]/75 backdrop-blur-sm px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                        ORIGINAL
                      </span>
                      <span className="absolute top-3 right-3 rounded-full bg-[#111214]/75 backdrop-blur-sm px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                        {activePreset.name.toUpperCase()}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={94}
                      value={splitPct}
                      onChange={(e) => setSplitPct(Number(e.target.value))}
                      className="still-range w-full"
                      aria-label="Color preset before and after split"
                    />
                  </>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </main>
  );
}

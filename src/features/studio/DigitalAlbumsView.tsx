import { EmptyState } from "@/prototype/EmptyState";
import { usePhotos, treatment } from "@/prototype/Photography";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen,
  CaretLeft,
  CaretRight,
  CheckCircle,
  Lock,
} from "@phosphor-icons/react";
import { EASE_EDITORIAL } from "@/components/effects/MotionPrimitives";
import type { PhotoFrame } from "@/types/culling";
import type { AlbumSpread, DigitalAlbum } from "@/types/studio";

interface DigitalAlbumsViewProps {
  albums: DigitalAlbum[];
  allFrames: PhotoFrame[];
  onUpdateAlbum: (albumId: string, patch: Partial<DigitalAlbum>) => void;
}

const LAYOUT_LABELS: Record<AlbumSpread["layout"], string> = {
  "full-bleed": "Single photo",
  "split-2": "Two photos",
  "editorial-3": "Three photos",
};

export function DigitalAlbumsView({
  albums,
  allFrames,
  onUpdateAlbum,
}: DigitalAlbumsViewProps) {
  const album = albums[0];
  const photos = usePhotos();
  const [previous, remember] = useState<{ spreads: AlbumSpread[]; index: number }>();
  const [spreadIndex, setSpreadIndex] = useState(0);

  const frameMap = useMemo(() => {
    const map = new Map<string, PhotoFrame>();
    for (const f of allFrames) map.set(f.id, f);
    return map;
  }, [allFrames]);

  if (!album) return <EmptyState title="No album yet" hint="Choose a shoot with keepers to start a spread." />;

  const activeSpread = album.spreads[spreadIndex] ?? album.spreads[0];
  function arrange(ids: string[]) {
    const frameIds = [...new Set(ids)]
      .filter((id) => frameMap.has(id))
      .slice(0, 3);
    if (!frameIds.length) return;
    const layout = (["full-bleed", "split-2", "editorial-3"] as const)[
      frameIds.length - 1
    ];
    if (frameIds.join() === activeSpread.frameIds.join()) return;
    remember({spreads: album.spreads, index: spreadIndex});
    onUpdateAlbum(album.id, {
      spreads: album.spreads.map((sp) =>
        sp.id === activeSpread.id ? { ...sp, layout, frameIds } : sp,
      ),
    });
  }
  const spreadFrames = (activeSpread?.frameIds ?? [])
    .map((id) => frameMap.get(id))
    .filter((f): f is PhotoFrame => Boolean(f));

  const coverBg =
    album.coverStyle === "linen"
      ? "bg-[#EFECE6] text-[#1C1917] border-[#DCD6CA]"
      : album.coverStyle === "editorial"
        ? "bg-[#14161B] text-white border-white/10"
        : "bg-[#F8FAFC] text-[#111214] border-black/[0.08]";

  return (
    <div className="space-y-5">
      <header className="tool-heading">
        <h1>Digital <em>album</em></h1>
        <span role="status">{new Set(album.spreads.flatMap(sp => sp.frameIds).filter(id => frameMap.has(id))).size} of {allFrames.length} photos placed</span>
        {previous && <button className="tool-action" onClick={() => {
          onUpdateAlbum(album.id, { spreads: previous.spreads });
          setSpreadIndex(previous.index);
          remember(undefined);
        }}>Undo spread change</button>}
      </header>
      <div className="soft-card rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-[16px] font-bold text-[#111214] dark:text-[#F5F5F4]">
            {album.title}
          </h2>
          <p className="text-[12.5px] text-[#555860] dark:text-zinc-400">
            {album.spreads.length} spreads · Local print preview
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdateAlbum(album.id, {
                isPasswordProtected: !album.isPasswordProtected,
              })
            }
            className="inline-flex h-8.5 items-center gap-1.5 rounded-full border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-white/[0.06] px-3.5 text-[12px] font-semibold"
          >
            <Lock className="h-3.5 w-3.5" weight="bold" />
            {album.isPasswordProtected ? "PIN Protected" : "Public Flipbook"}
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateAlbum(album.id, {
                approvedByClient: !album.approvedByClient,
              })
            }
            className={`inline-flex h-8.5 items-center gap-1.5 rounded-full px-4 text-[12px] font-semibold transition-colors ${
              album.approvedByClient
                ? "bg-emerald-600 text-white"
                : "bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214]"
            }`}
          >
            <CheckCircle className="h-3.5 w-3.5" weight="fill" />
            {album.approvedByClient ? "Approved for Print" : "Mark Print-Ready"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Controls */}
        <div className="lg:col-span-4 soft-card rounded-[22px] p-5 space-y-4 flex flex-col">
          <div className="flex items-center gap-2 text-[13.5px] font-bold">
            <BookOpen className="h-4 w-4 text-[#0284C7]" weight="duotone" />
            Album Configuration
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#787C86]">
              Cover Material
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(["linen", "editorial", "glass"] as const).map((style) => (
                <button
                  key={style} aria-pressed={album.coverStyle === style}
                  type="button"
                  onClick={() => onUpdateAlbum(album.id, { coverStyle: style })}
                  className={`h-8 rounded-full text-[11.5px] font-semibold border capitalize ${
                    album.coverStyle === style
                      ? "bg-[#111214] text-white border-transparent dark:bg-[#F5F5F4] dark:text-[#111214]"
                      : "border-black/[0.1] dark:border-white/[0.12]"
                  }`}
                >
                  {style === "glass" ? "Gallery" : style}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#787C86]">
                Spreads ({album.spreads.length})
              </label>
              <button
                type="button"
                onClick={() => {
                  remember({spreads: album.spreads, index: spreadIndex});
                  const nextIdx = album.spreads.length + 1;
                  const samplePair = allFrames.slice(0, 2).map((f) => f.id);
                  onUpdateAlbum(album.id, {
                    spreads: [
                      ...album.spreads,
                      {
                        id: `sp-${Date.now().toString(36)}`,
                        title: `Spread ${nextIdx}`,
                        layout:
                          samplePair.length > 1 ? "split-2" : "full-bleed",
                        frameIds: samplePair,
                        caption: `Chapter ${nextIdx} — Curated Sequence`,
                      },
                    ],
                  });
                  setSpreadIndex(album.spreads.length);
                }}
                className="text-[11.5px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline"
              >
                + Add Spread
              </button>
            </div>
            <div className="space-y-2">
              {album.spreads.map((sp, idx) => (
                <button
                  key={sp.id} aria-pressed={spreadIndex === idx}
                  type="button"
                  onClick={() => setSpreadIndex(idx)}
                  className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition-all ${
                    idx === spreadIndex
                      ? "border-[#111214] dark:border-white bg-[#F8F8F6] dark:bg-white/[0.06]"
                      : "border-black/[0.06] dark:border-white/[0.08] hover:border-black/20"
                  }`}
                >
                  <p className="text-[12.5px] font-bold">
                    Spread {idx + 1} · {sp.title}
                  </p>
                  <p className="text-[11px] text-[#787C86] dark:text-zinc-400">
                    {LAYOUT_LABELS[sp.layout]} · {sp.frameIds.length}{" "}
                    {sp.frameIds.length === 1 ? "photo" : "photos"}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right True 2-Page Layflat Flipbook Stage */}
        <div className="lg:col-span-8 soft-card rounded-[22px] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-bold text-[#111214] dark:text-[#F5F5F4]">
                {activeSpread?.caption}
              </h3>
              <p className="text-[11.5px] text-[#787C86]">
                {LAYOUT_LABELS[activeSpread?.layout ?? "full-bleed"]}
              </p>
            </div>
            <span className="rounded-full studio-well px-3 py-1 font-mono text-[11px] font-semibold tabular-nums">
              Spread {spreadIndex + 1} / {album.spreads.length}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              className="text-xs p-2 studio-well"
              aria-label="Spread layout"
              value={activeSpread?.layout}
              onChange={(e) =>
                arrange(
                  [
                    ...new Set([
                      ...activeSpread.frameIds,
                      ...allFrames.map((f) => f.id),
                    ]),
                  ].slice(0, e.target.selectedIndex + 1),
                )
              }
            >
              {Object.entries(LAYOUT_LABELS).map(([v, label], i) => (
                <option key={v} value={v} disabled={allFrames.length <= i}>
                  {label}
                </option>
              ))}
            </select>
            {allFrames.map((f) => (
              <button
                key={f.id} className="place-frame" aria-pressed={activeSpread.frameIds.includes(f.id)}
                title={"Place first · " + f.filename}
                onClick={() =>
                  arrange(
                    [f.id, ...activeSpread.frameIds].slice(
                      0,
                      activeSpread.frameIds.length +
                        (activeSpread.frameIds.includes(f.id) ? 1 : 0),
                    ),
                  )
                }
              >
                <img
                  draggable
                  onDragStart={(e) =>
                    e.dataTransfer.setData("text/plain", f.id)
                  }
                  src={f.src}
                  style={photos ? treatment(photos.looks[f.id]) : undefined}
                  alt={f.filename}
                  className="w-12 h-14 object-cover rounded"
                />
              </button>
            ))}
          </div>
          <small>
            Select a photo to place it first. The last photo moves off the spread when it’s full.
          </small>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSpread?.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain");
                if (frameMap.has(id))
                  arrange(
                    [
                      id,
                      ...activeSpread.frameIds.filter((f) => f !== id),
                    ].slice(0, activeSpread.frameIds.length),
                  );
              }}
              initial={{ opacity: 0, rotateY: -3, scale: 0.985 }}
              animate={{ opacity: 1, rotateY: 0, scale: 1 }}
              exit={{ opacity: 0, rotateY: 3, scale: 0.985 }}
              transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
              className={`relative rounded-2xl p-4 sm:p-5 shadow-lg border ${coverBg}`}
            >
              {/* Center Layflat Spine Crease sits BETWEEN left & right pages — never cutting across a portrait */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2 left-1/2 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-black/25 to-transparent shadow-[0_0_12px_rgba(0,0,0,0.22)]"
              />

              {spreadFrames.length === 1 ? (
                <div className="grid grid-cols-2 gap-5 items-center">
                  {/* Left Chapter Plate */}
                  <div className="album-caption aspect-[4/3] flex flex-col items-center justify-center p-5 text-center">
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-55">
                      {album.clientName}
                    </span>
                    <p className="mt-2 font-editorial-italic text-[20px] sm:text-[22px] leading-snug">
                      {activeSpread?.caption}
                    </p>
                  </div>
                  {/* Right Hero Photo Plate */}
                  <div className="aspect-[4/3] overflow-hidden rounded-lg bg-black/10 shadow-sm">
                    <img
                      src={spreadFrames[0].thumbSrc}
                      style={
                        photos
                          ? treatment(photos.looks[spreadFrames[0].id])
                          : undefined
                      }
                      alt={spreadFrames[0].title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              ) : spreadFrames.length === 2 ? (
                <div className="grid grid-cols-2 gap-5">
                  {spreadFrames.map((frame) => (
                    <div
                      key={frame.id}
                      className="aspect-[4/3] overflow-hidden rounded-lg bg-black/10 shadow-sm"
                    >
                      <img
                        src={frame.thumbSrc}
                        style={
                          photos ? treatment(photos.looks[frame.id]) : undefined
                        }
                        alt={frame.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-5 items-stretch">
                  {spreadFrames[0] && (
                    <div className="aspect-[4/3] overflow-hidden rounded-lg bg-black/10 shadow-sm">
                      <img
                        src={spreadFrames[0].thumbSrc}
                        style={
                          photos
                            ? treatment(photos.looks[spreadFrames[0].id])
                            : undefined
                        }
                        alt={spreadFrames[0].title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2.5">
                    {spreadFrames.slice(1, 3).map((frame) => (
                      <div
                        key={frame.id}
                        className="overflow-hidden rounded-lg bg-black/10 shadow-sm"
                      >
                        <img
                          src={frame.thumbSrc}
                          style={
                            photos
                              ? treatment(photos.looks[frame.id])
                              : undefined
                          }
                          alt={frame.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              disabled={spreadIndex === 0}
              onClick={() => setSpreadIndex((i) => Math.max(0, i - 1))}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-white/[0.04] px-4 text-[12px] font-semibold text-[#111214] dark:text-[#F5F5F4] disabled:opacity-50 disabled:text-[#787C86] dark:disabled:text-zinc-500 hover:bg-black/[0.04] transition-colors"
            >
              <CaretLeft className="h-3.5 w-3.5" weight="bold" />
              Previous Spread
            </button>
            <button
              type="button"
              disabled={spreadIndex >= album.spreads.length - 1}
              onClick={() =>
                setSpreadIndex((i) => Math.min(album.spreads.length - 1, i + 1))
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-4 text-[12px] font-semibold disabled:opacity-35 hover:opacity-90 transition-opacity"
            >
              Next Spread
              <CaretRight className="h-3.5 w-3.5" weight="bold" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { EmptyState } from "@/prototype/EmptyState";
import { useWorkspaceState } from "../../prototype/workspace";
import { ChevronLeft, ChevronRight, BookOpen } from "lucide-react";
import { PrintCover, usePhotos, treatment } from "@/prototype/Photography";
import { usePreview } from "@/prototype/preview";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ChatCircleText,
  Check,
  DownloadSimple,
  Heart,
  Lock,
  ShoppingBag,
  X,
} from "@phosphor-icons/react";
import { EASE_EDITORIAL } from "@/components/effects/MotionPrimitives";
import { BrandMark } from "@/components/layout/BrandMark";
import { useProofSelection } from "./useProofSelection";
import { DiscardRevision } from "./DiscardRevision";
import { useInspectionHints } from "./useInspectionHints";
import { formatInr } from "@/lib/studioMath";
import type { PhotoFrame } from "@/types/culling";
import type { ClientGallery, PrintProduct } from "@/types/studio";

interface ClientPortalPreviewProps {
  studioName?: string;
  makeAlbum?: () => void;
  typography?: string;
  onDraft?: (gallery: ClientGallery) => void;
  gallery: ClientGallery;
  frames: PhotoFrame[];
  printProducts: PrintProduct[];
  onClose: () => void;
  onApprove?: (gallery: ClientGallery) => void;
}

export function ClientPortalPreview({
  studioName = "StillRoom",
  gallery: initialGallery,
  frames,
  printProducts,
  onClose,
  onApprove,
  makeAlbum,
  onDraft,
  typography,
}: ClientPortalPreviewProps) {
  const preview = usePreview();
  const photos = usePhotos();
  const [gallery, setGallery] = useState(initialGallery);
  const dismiss = () => {
    onDraft?.(gallery);
    onClose();
  };
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  const [unlocked, setUnlocked] = useState(gallery.accessMode === "public");
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);
  const proof = useProofSelection(gallery, (next) => {
    setGallery(next);
    if (next.status === "approved") onApprove?.(next);
  });
  const { selected, locked, toggle: handleHeart } = proof;
  const [activeCommentFrameId, setActiveCommentFrameId] = useState<
    string | null
  >(null);
  const [commentText, setCommentText] = useState("");
  const [showPrintDrawer, setShowPrintDrawer] = useState(false);
  const [cartQuantities, setCartQuantities] = useWorkspaceState<Record<string, number>>(preview?gallery.id+".cart":null,
    {},
  );
  const [portalFilter, setPortalFilter] = useState<
    "all" | "selected" | "commented"
  >("all");
  const [lightboxFrameId, setLightboxFrameId] = useState<string | null>(null);
  const hints = useInspectionHints();

  const galleryFrames = useMemo(
    () => frames.filter((f) => gallery.frameIds.includes(f.id)),
    [frames, gallery.frameIds],
  );

  const visibleFrames = useMemo(() => {
    if (portalFilter === "selected") {
      return galleryFrames.filter((f) =>
        selected.includes(f.id),
      );
    }
    if (portalFilter === "commented") {
      const commentedIds = new Set(gallery.comments.map((c) => c.frameId));
      return galleryFrames.filter((f) => commentedIds.has(f.id));
    }
    return galleryFrames;
  }, [galleryFrames, portalFilter, selected, gallery.comments]);

  const lightboxFrame = useMemo(
    () => galleryFrames.find((f) => f.id === lightboxFrameId) ?? null,
    [galleryFrames, lightboxFrameId],
  );

  // A second native dialog keeps focus in the active layer and restores the trigger on close.
  const layer = useRef<HTMLDialogElement>(null);
  const overlay = lightboxFrame ? "photo" : showPrintDrawer ? "store" : null;
  useLayoutEffect(() => {
    const node = layer.current;
    if (!node) return;
    node.showModal();
    return () => node.close();
  }, [overlay]);

  const sequence = visibleFrames.some((f) => f.id === lightboxFrameId)
    ? visibleFrames
    : galleryFrames;
  const index = sequence.findIndex((f) => f.id === lightboxFrameId);
  const advance = (n: number) => {
    if (sequence.length)
      setLightboxFrameId(
        sequence[(index + n + sequence.length) % sequence.length].id,
      );
  };
  const activeProducts = useMemo(
    () => printProducts.filter((p) => p.active),
    [printProducts],
  );

  const cartTotal = useMemo(
    () =>
      activeProducts.reduce(
        (sum, p) => sum + (cartQuantities[p.id] ?? 0) * p.priceInr,
        0,
      ),
    [activeProducts, cartQuantities],
  );

  const handleUnlock = () => {
    if (!gallery.pinCode || pinInput.trim() === gallery.pinCode) {
      setUnlocked(true);
      setPinError(false);
    } else {
      setPinError(true);
    }
  };

  const limitNotice = proof.limit && (
    <div role="alert" className="selection-limit">
      {proof.limit}
      <button onClick={() => {
        setLightboxFrameId(null);
        setPortalFilter("selected");
        proof.clearLimit();
      }}>View shortlist</button>
    </div>
  );

  const watermarkLabel = `${(studioName || "StillRoom").trim().toUpperCase()} PROOF`;

  return (
    <dialog
      ref={dialog}
      aria-label="Local client gallery preview"
      {...hints.handlers}
      onKeyDown={(e) => {
        if (!lightboxFrame || e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          advance(e.key === "ArrowRight" ? 1 : -1);
        }
        if (e.key.toLowerCase() === "f" && !e.repeat)
          handleHeart(lightboxFrame.id);
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (lightboxFrameId) setLightboxFrameId(null);
        else if (showPrintDrawer) setShowPrintDrawer(false);
        else proof.requestExit(dismiss);
      }}
      className="workspace-modal overflow-y-auto bg-[#F8F8F6]! dark:bg-[#0B0C0E]! text-[#111214] dark:text-[#F5F5F4]"
    >
      {/* Client Portal Banner */}
      <div className="sticky top-0 z-30 border-b border-black/[0.06] dark:border-white/[0.08] bg-white/92 dark:bg-[#111317]/92 backdrop-blur-xl px-4 sm:px-8 min-h-14 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <BrandMark size="xs" />
          <span className="text-[12.5px] font-semibold text-[#555860] dark:text-zinc-400 shrink-0">
            Local client preview
          </span>
          <span className="opacity-30">·</span>
          <h2 className="truncate text-[14px] font-bold">{gallery.title}</h2>
        </div>

        <div className="flex flex-wrap justify-center items-center gap-2">
          {unlocked && (
            <>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full studio-well px-3 py-1 font-mono text-[11.5px] font-semibold">
                <Heart className="h-3.5 w-3.5 text-rose-500" weight="fill" />
                {selected.length} / {gallery.selectionLimit}
              </span>
              <button
                type="button"
                onClick={() => setShowPrintDrawer(true)}
                className="inline-flex h-8.5 items-center gap-1.5 rounded-full border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-white/[0.06] px-3 text-[12px] font-semibold hover:bg-black/[0.03]"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Print Store{cartTotal > 0 ? ` (${formatInr(cartTotal)})` : ""}
              </button>
              {proof.editing && <button className="text-xs font-semibold" onClick={proof.cancel}>Cancel</button>}
              <button
                type="button"
                disabled={!locked && !selected.length}
                title={!selected.length ? "Shortlist a frame first" : undefined}
                onClick={locked ? proof.edit : proof.submit}
                className="inline-flex h-8.5 items-center gap-1.5 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-3.5 text-[12px] font-semibold disabled:opacity-50"
              >
                {locked ? "Edit selection" : "Submit Selection"}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => proof.requestExit(dismiss)}
            className="inline-flex h-8.5 items-center gap-1 rounded-full studio-well px-3 text-[12px] font-semibold"
          >
            <X className="h-3.5 w-3.5" />
            Exit
          </button>
        </div>
        {unlocked && !lightboxFrame && limitNotice}
        {unlocked && <div role="status" className="w-full text-center text-xs font-medium empty:hidden">{proof.message}</div>}
      </div>

      {proof.confirmExit && <DiscardRevision resume={proof.resume} discard={dismiss} />}
      {!unlocked ? (
        <div className="mx-auto max-w-md px-4 py-24 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl studio-well">
            <Lock className="h-5 w-5" weight="duotone" />
          </div>
          <h1 className="mt-4 text-[22px] font-bold tracking-tight">
            {gallery.title}
          </h1>
          <p className="mt-1 text-[13px] text-[#555860] dark:text-zinc-400">
            Enter the gallery PIN to view photos and choose favorites.
          </p>
          <div className="mt-6 flex items-center gap-2">
            <input
              type="password"
              inputMode="numeric"
              aria-label="Gallery PIN"
              aria-invalid={pinError}
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError(false);
              }}
              onKeyDown={(e) => e.key === "Enter" && handleUnlock()}
              placeholder={
                preview ? "Demo PIN · " + gallery.pinCode : "Enter PIN"
              }
              className="flex-1 h-11 rounded-full border border-black/[0.12] dark:border-white/[0.15] bg-white dark:bg-[#131519] px-4 text-center font-mono text-[14px] tracking-widest outline-none"
            />
            <button
              type="button"
              onClick={handleUnlock}
              className="h-11 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-6 text-[13px] font-semibold"
            >
              Unlock
            </button>
          </div>
          {pinError && (
            <p role="alert" className="mt-2 text-[12px] font-medium text-rose-500">
              {preview ? "Incorrect PIN. Try the demo PIN " + gallery.pinCode + "." : "Incorrect PIN. Please try again."}
            </p>
          )}
        </div>
      ) : (
        <div className="mx-auto max-w-[1160px] px-4 sm:px-8 py-8">
          {typography && photos ? (
            <PrintCover
              id={gallery.shootId}
              frames={galleryFrames}
              title={gallery.title}
              date={gallery.eventDate}
              font={typography}
              brand={studioName}
            />
          ) : (
            <div className="soft-card rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <p
                  style={typography ? { color: "white" } : {}}
                  className="font-mono text-[11px] uppercase tracking-wider text-[#787C86]"
                >
                  Prepared by {studioName} for {gallery.clientName} ·{" "}
                  {gallery.eventDate}
                </p>
                <h1
                  style={
                    typography === "Editorial"
                      ? { font: "italic 44px var(--font-serif)" }
                      : {}
                  }
                  className="mt-1 text-[26px] font-bold tracking-tight"
                >
                  {gallery.title}
                </h1>
                <p
                  style={typography ? { color: "white" } : {}}
                  className="mt-1.5 text-[13px] text-[#555860] dark:text-zinc-400"
                >
                  {galleryFrames.length} curated frames ·{" "}
                  {gallery.allowRawSelection
                    ? "RAW + JPEG Selection Enabled"
                    : "JPEG Proofing"}{" "}
                  ·{" "}
                  {gallery.allowDownloads
                    ? "Full-res downloads enabled"
                    : "Proofing only"}
                </p>
              </div>
              {gallery.videoReelTitle && (
                <div className="rounded-2xl studio-well px-4 py-3 text-[12px]">
                  <span className="font-mono text-[10px] uppercase text-[#0284C7] dark:text-sky-400">
                    Included Reel
                  </span>
                  <p className="mt-0.5 font-semibold">
                    {gallery.videoReelTitle}
                  </p>
                </div>
              )}
            </div>
          )}

          {locked && makeAlbum && (
            <div className="album-ready">
              <Check weight="bold" size={17} />
              <strong>Selection approved</strong>
              <button onClick={makeAlbum}>
                <BookOpen size={16} /> Open client album
              </button>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#131519] p-1">
              {(
                [
                  { id: "all", label: `All (${galleryFrames.length})` },
                  {
                    id: "selected",
                    label: `Shortlisted (${selected.length})`,
                  },
                  {
                    id: "commented",
                    label: `With Notes (${new Set(gallery.comments.map((c) => c.frameId)).size})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={portalFilter === tab.id}
                  onClick={() => setPortalFilter(tab.id)}
                  className={`h-7.5 rounded-full px-3.5 text-[12px] font-semibold transition-colors ${
                    portalFilter === tab.id
                      ? "bg-[#111214] text-white dark:bg-[#F5F5F4] dark:text-[#111214]"
                      : "text-[#555860] dark:text-zinc-400 hover:text-[#111214]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="text-[12px] text-[#787C86]">
              {visibleFrames.length > 0 && "Open a photo to see the full image and camera details."}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {!visibleFrames.length && (
              <EmptyState
                kind={portalFilter === "selected" ? "shortlist" : "photos"}
                title={!galleryFrames.length ? "No photos in this gallery" :
                  portalFilter === "selected" ? "Your shortlist is empty" : "No photos with notes"}
                hint={!galleryFrames.length ? "Exit the preview to choose a different gallery." :
                  portalFilter === "selected" ? "Use the heart on a photo to save it here." : "Photos with comments will appear here."}
              >
                {!!galleryFrames.length && <button className="sr-reset" onClick={() => setPortalFilter("all")}>Show all photos</button>}
              </EmptyState>
            )}
            {visibleFrames.map((frame) => {
              const isSelected = selected.includes(frame.id);
              const frameComments = gallery.comments.filter(
                (c) => c.frameId === frame.id,
              );
              return (
                <motion.div
                  key={frame.id}
                  layout
                  transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
                  className={`group relative overflow-hidden rounded-2xl border transition-all bg-white dark:bg-[#131519] ${
                    isSelected
                      ? "border-rose-500/60 ring-2 ring-rose-500/20"
                      : "border-black/[0.07] dark:border-white/[0.08]"
                  }`}
                >
                  <div
                    role="button"
                    aria-label={"Inspect " + frame.filename}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (
                        e.target === e.currentTarget &&
                        (e.key === "Enter" || e.key === " ")
                      ) {
                        e.preventDefault();
                        setLightboxFrameId(frame.id);
                      }
                    }}
                    onClick={() => setLightboxFrameId(frame.id)}
                    className="relative aspect-[4/3] overflow-hidden bg-black/5 cursor-zoom-in"
                  >
                    <img
                      src={frame.thumbSrc}
                      style={
                        photos ? treatment(photos.looks[frame.id]) : undefined
                      }
                      alt={frame.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    {gallery.watermarkEnabled && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <span className="rotate-[-18deg] font-mono text-[13px] font-bold tracking-widest text-white/45 drop-shadow">
                          {watermarkLabel}
                        </span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleHeart(frame.id);
                      }}
                      className={`absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-colors ${
                        isSelected
                          ? "bg-rose-500 text-white"
                          : "bg-black/45 text-white hover:bg-black/65"
                      }`}
                      disabled={locked}
                      aria-label="Shortlist frame"
                      aria-pressed={isSelected}
                    >
                      <Heart
                        className="h-4 w-4"
                        weight={isSelected ? "fill" : "regular"}
                      />
                    </button>
                  </div>

                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[11.5px] font-semibold">
                        {frame.filename}
                      </p>
                      <p className="truncate text-[11.5px] text-[#787C86]">
                        {frameComments.length > 0
                          ? `${frameComments.length} ${frameComments.length === 1 ? "note" : "notes"}`
                          : frame.exif.lens}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveCommentFrameId(
                            activeCommentFrameId === frame.id ? null : frame.id,
                          )
                        }
                        className="inline-flex h-7.5 w-7.5 items-center justify-center rounded-full border border-black/[0.08] dark:border-white/[0.1] hover:bg-black/[0.04]"
                        title="Add retouch or album note"
                      >
                        <ChatCircleText className="h-3.5 w-3.5" />
                      </button>
                      {gallery.allowDownloads && (
                        <a
                          href={preview ? undefined : frame.src}
                          onClick={
                            preview
                              ? () => setLightboxFrameId(frame.id)
                              : undefined
                          }
                          download={preview ? undefined : frame.filename}
                          className="inline-flex h-7.5 w-7.5 items-center justify-center rounded-full border border-black/[0.08] dark:border-white/[0.1] hover:bg-black/[0.04]"
                          title={
                            preview ? "Preview full frame" : "Download frame"
                          }
                        >
                          <DownloadSimple className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {activeCommentFrameId === frame.id && (
                    <div className="border-t border-black/[0.06] dark:border-white/[0.08] p-3 bg-[#F8F8F6] dark:bg-white/[0.02]">
                      {frameComments.map((c) => (
                        <p
                          key={c.id}
                          className="mb-2 text-[11.5px] text-[#334155] dark:text-zinc-300"
                        >
                          <span className="font-semibold">{c.author}:</span>{" "}
                          {c.text}
                        </p>
                      ))}
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Add retouch or album note..."
                          className="flex-1 h-8 rounded-full border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-[#131519] px-3 text-[11.5px] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const text = commentText.trim();
                            if (!text) return;
                            const comment = {
                              id: crypto.randomUUID(),
                              frameId: frame.id,
                              author: "Preview guest",
                              text,
                              createdAt: new Date().toISOString(),
                            };
                            setGallery((current) => ({
                              ...current,
                              comments: [...current.comments, comment],
                            }));
                            setCommentText("");
                          }}
                          className="h-8 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-3 text-[11px] font-semibold"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {lightboxFrame && (
        <dialog
          ref={layer}
          aria-label="Inspect client photo"
          onCancel={event => { event.stopPropagation(); event.preventDefault(); setLightboxFrameId(null); }}
          onClick={() => setLightboxFrameId(null)}
          className="sr-layer viewer-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-[#12141A] text-white shadow-2xl"
          >
            <div className="relative aspect-[16/10] max-h-[68vh] overflow-hidden bg-black">
              <img
                key={lightboxFrame.id}
                src={lightboxFrame.src}
                style={
                  photos ? treatment(photos.looks[lightboxFrame.id]) : undefined
                }
                alt={lightboxFrame.title}
                className="h-full w-full object-contain"
              />
              {sequence.length > 1 && (
                <>
                  <button
                    aria-label="Previous proof"
                    className="proof-step"
                    onClick={() => advance(-1)}
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    aria-label="Next proof"
                    className="proof-step forward"
                    onClick={() => advance(1)}
                  >
                    <ChevronRight />
                  </button>
                  <span className="proof-counter">
                    {index + 1} / {sequence.length}
                    {hints.visible && <> · ← → Browse{!locked && " · F to favorite"}</>}
                  </span>
                </>
              )}
              <button
                type="button"
                onClick={() => setLightboxFrameId(null)}
                className="absolute top-4 right-4 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
                aria-label="Close lightbox"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/10">
              <div>
                <p className="font-mono text-[12px] font-semibold text-white">
                  {lightboxFrame.filename} · {lightboxFrame.exif.camera}
                </p>
                <p className="text-[12px] text-zinc-400">
                  {lightboxFrame.exif.lens} · {lightboxFrame.exif.aperture} ·{" "}
                  {lightboxFrame.exif.shutterSpeed} · ISO{" "}
                  {lightboxFrame.exif.iso}
                </p>
              </div>
              <button
                type="button"
                disabled={locked}
                aria-keyshortcuts={locked ? undefined : "F"}
                onClick={() => handleHeart(lightboxFrame.id)}
                className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-[12.5px] font-semibold ${
                  selected.includes(lightboxFrame.id)
                    ? "bg-rose-500 text-white"
                    : "bg-white text-[#111214]"
                }`}
              >
                <Heart
                  className="h-3.5 w-3.5"
                  weight={
                    selected.includes(lightboxFrame.id)
                      ? "fill"
                      : "regular"
                  }
                />
                {selected.includes(lightboxFrame.id)
                  ? "Shortlisted"
                  : "Add to Shortlist"}
              </button>
              {limitNotice}
            </div>
          </div>
        </dialog>
      )}

      {showPrintDrawer && (
        <dialog ref={layer} aria-label="Print store preview"
          onCancel={event => { event.stopPropagation(); event.preventDefault(); setShowPrintDrawer(false); }}
          onClick={event => { if (event.target === event.currentTarget) setShowPrintDrawer(false); }}
          className="sr-layer fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-[#131519] h-full p-6 overflow-y-auto shadow-2xl border-l border-black/[0.08] dark:border-white/[0.1] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-bold">
                  {studioName} Print Store
                </h3>
                <button
                  type="button"
                  aria-label="Close print store"
                  onClick={() => setShowPrintDrawer(false)}
                  className="rounded-full p-1.5 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {activeProducts.length ? (
                <p className="mt-1 text-[12.5px] text-[#555860] dark:text-zinc-400">
                  Preview quantities and prices. No order will be placed.
                </p>
              ) : <EmptyState title="No products available" hint="Close the store to return to the gallery." />}

              <div className="mt-5 space-y-3">
                {activeProducts.map((product) => {
                  const qty = cartQuantities[product.id] ?? 0;
                  return (
                    <div
                      key={product.id}
                      className="rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-4 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-[13px] font-semibold">
                          {product.name}
                        </p>
                        <p className="text-[11.5px] text-[#787C86] dark:text-zinc-400">
                          {product.dimensions}
                        </p>
                        <p className="mt-1 font-mono text-[12px] font-bold">
                          {formatInr(product.priceInr)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={"Remove one " + product.name}
                          disabled={!qty}
                          onClick={() =>
                            setCartQuantities((prev) => ({
                              ...prev,
                              [product.id]: Math.max(
                                0,
                                (prev[product.id] ?? 0) - 1,
                              ),
                            }))
                          }
                          className="h-7 w-7 rounded-full border border-black/[0.1] dark:border-white/[0.12] text-[13px] font-bold"
                        >
                          -
                        </button>
                        <span className="w-5 text-center font-mono text-[12px] font-semibold">
                          {qty}
                        </span>
                        <button
                          type="button"
                          aria-label={"Add one " + product.name}
                          onClick={() =>
                            setCartQuantities((prev) => ({
                              ...prev,
                              [product.id]: (prev[product.id] ?? 0) + 1,
                            }))
                          }
                          className="h-7 w-7 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] text-[13px] font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 border-t border-black/[0.08] dark:border-white/[0.1] pt-4">
              <div className="flex items-center justify-between text-[14px] font-bold">
                <span>Order Total</span>
                <span className="font-mono">{formatInr(cartTotal)}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowPrintDrawer(false)}
                className="mt-3 w-full h-10 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] text-[13px] font-semibold disabled:opacity-40"
              >
                Return to gallery
              </button>
            </div>
          </div>
        </dialog>
      )}
    </dialog>
  );
}

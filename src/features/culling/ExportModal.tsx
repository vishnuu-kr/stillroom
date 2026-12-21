import { WorkspaceModal } from '@/components/layout/WorkspaceModal';
import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, DownloadSimple, FileCode, FileCsv, X } from '@phosphor-icons/react';
import { EASE_EDITORIAL } from '@/components/effects/MotionPrimitives';
import { computeShootTelemetry, resolveEffectiveVerdict } from '@/lib/cullingEngine';
import { buildJpegArchive, buildSidecarArchive, canExportJpegCopy, generateFrameXmp, generateShootCsvManifest, SidecarNameCollision } from '@/lib/xmpExport';
import type { ShootProject } from '@/types/culling';

interface ExportModalProps {
  shoot: ShootProject | null;
  onClose: () => void;
  onMarkExported: (shootId: string) => void;
  onPublishToGallery?: (shoot: ShootProject, frameIds: string[]) => void;
}

type ExportScope = 'picks' | 'four_plus' | 'all';

function triggerDownload(filename: string, content: BlobPart, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function ExportModal({ shoot, onClose, onMarkExported, onPublishToGallery }: ExportModalProps) {
  const [scope, setScope] = useState<ExportScope>('picks');
  const [copiedXmp, setCopiedXmp] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [preparingJpegs, setPreparingJpegs] = useState(false);

  const stats = useMemo(() => (shoot ? computeShootTelemetry(shoot) : null), [shoot]);

  const targetFrames = useMemo(() => {
    if (!shoot) return [];
    return shoot.frames.filter((frame) => {
      const verdict = resolveEffectiveVerdict(frame, shoot.strictness);
      if (scope === 'picks') return verdict === 'pick';
      if (scope === 'four_plus') return frame.rating >= 4;
      return true;
    });
  }, [shoot, scope]);

  const previewXmp = useMemo(() => {
    if (!shoot) return '';
    const sample = targetFrames[0];
    return sample ? generateFrameXmp(sample, shoot.strictness) : '';
  }, [shoot, targetFrames]);

  if (!shoot || !stats) return null;

  const handleCopyXmp = async () => {
    if (!previewXmp) return;
    try {
      await navigator.clipboard.writeText(previewXmp);
      setCopiedXmp(true);
      setTimeout(() => setCopiedXmp(false), 1800);
    } catch {
      setFeedback('Clipboard unavailable. Download the sidecars to save the metadata.');
    }
  };

  const safeName = shoot.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'stillroom';
  const jpegCount = targetFrames.filter(canExportJpegCopy).length;
  const handleDownloadJpegs = async () => {
    setPreparingJpegs(true);
    setFeedback('Preparing JPEG copies…');
    try {
      const { count, skipped, archive } = await buildJpegArchive(targetFrames, shoot.strictness);
      if (archive) {
        triggerDownload(`${safeName}-lightroom-jpegs.zip`, new Uint8Array(archive).buffer, 'application/zip');
        if (count === targetFrames.length) onMarkExported(shoot.id);
      }
      const excluded = targetFrames.length - jpegCount;
      const details = [
        count ? `Download started for ${count} JPEG ${count === 1 ? 'copy' : 'copies'}.` : 'No JPEG copies were created.',
        excluded ? `${excluded} selected frames are not imported JPEGs.` : '',
        skipped.length ? `Skipped ${skipped.length}: ${skipped.slice(0, 3).join(', ')}${skipped.length > 3 ? ', …' : ''}.` : '',
      ];
      setFeedback(details.filter(Boolean).join(' '));
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Could not prepare JPEG copies.');
    } finally {
      setPreparingJpegs(false);
    }
  };
  const handleDownloadXmp = () => {
    if (!targetFrames.length) return;
    try {
      const archive = buildSidecarArchive(targetFrames, shoot.strictness);
      triggerDownload(`${safeName}-sidecars.zip`, new Uint8Array(archive).buffer, 'application/zip');
      if (targetFrames.every((frame) => /\.(arw|cr2|cr3|nef|raf|orf|rw2|pef)$/i.test(frame.filename))) onMarkExported(shoot.id);
      setFeedback(`Download started for ${targetFrames.length} XMP sidecars.`);
    } catch (error) {
      setFeedback(error instanceof SidecarNameCollision
        ? 'Two selected photos share a sidecar filename. Rename the source files or export a CSV.'
        : 'Could not create the ZIP. Try a smaller export scope.');
    }
  };

  const handleDownloadCsv = () => {
    const csv = generateShootCsvManifest({ ...shoot, frames: targetFrames }, false);
    triggerDownload(`${safeName}-cull-manifest.csv`, csv, 'text/csv;charset=utf-8');
    setFeedback(`CSV download started for ${targetFrames.length} frames.`);
  };

  return (
    <AnimatePresence>
      <WorkspaceModal label="Export picks and XMP sidecars" onClose={onClose}>
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 8 }}
          transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[660px] overflow-hidden rounded-[26px] border border-black/[0.08] dark:border-white/[0.12] bg-white dark:bg-[#131519] shadow-[0_32px_90px_rgba(0,0,0,0.3)]"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#787C86]">
                Non-Destructive Handoff
              </p>
              <h2 className="text-[18px] font-bold tracking-[-0.02em]">
                Export Culling Selections
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close export modal"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black/[0.08] dark:border-white/[0.12] hover:bg-black/[0.04]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#787C86] mb-2">
                Select Frames
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'picks', label: 'Picked Only', count: stats.kept },
                    {
                      id: 'four_plus',
                      label: '4–5★ Selects',
                      count: shoot.frames.filter((f) => f.rating >= 4).length,
                    },
                    { id: 'all', label: 'Full Report', count: stats.total },
                  ] as Array<{ id: ExportScope; label: string; count: number }>
                ).map((item) => {
                  const active = scope === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => { setScope(item.id); setFeedback(''); }}
                      className={`rounded-2xl border p-3 text-left transition-all ${
                        active
                          ? 'bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] border-transparent'
                          : 'border-black/[0.08] dark:border-white/[0.1] hover:border-black/20'
                      }`}
                    >
                      <p className="text-[13px] font-bold">{item.label}</p>
                      <p className="mt-0.5 font-mono text-[11px] opacity-70 tabular-nums">
                        {item.count} {item.count === 1 ? 'frame' : 'frames'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#787C86]">
                  <FileCode className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Lightroom Classic .XMP Preview</span>
                </span>
                <button
                  type="button"
                  onClick={handleCopyXmp}
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline"
                >
                  {copiedXmp ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedXmp ? 'Copied XML' : 'Copy XML'}</span>
                </button>
              </div>
              <pre className="max-h-40 overflow-auto still-scrollbar rounded-2xl border border-black/[0.06] dark:border-white/[0.09] bg-[#F8F8F6] dark:bg-[#0B0C0E] p-3.5 font-mono text-[11px] leading-[1.5] text-[#334155] dark:text-zinc-300">
                {previewXmp}
              </pre>
            </div>

            {targetFrames.length === 0 && <p role="status" className="text-sm text-ink-secondary dark:text-zinc-300">No frames match this selection. Choose another scope or mark more picks.</p>}
            {feedback && (
              <div className="rounded-2xl bg-emerald-500/10 px-4 py-3 flex items-center justify-between text-[13px]">
                <span className="inline-flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
                  <Check className="h-4 w-4" weight="bold" />
                  <span role="status">{feedback}</span>
                </span>
              </div>
            )}

            <p className="text-sm text-ink-secondary dark:text-zinc-300">For Lightroom, use JPEG copies with embedded metadata. Standalone XMP sidecars are intended for matching camera RAW files. Original photos stay untouched.</p>
            <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
              {jpegCount > 0 && (
                <button type="button" disabled={preparingJpegs} onClick={() => void handleDownloadJpegs()} className="workspace-primary text-sm">
                  {preparingJpegs ? 'Preparing JPEG copies…' : `Download Lightroom JPEG copies (${jpegCount})`}
                </button>
              )}
              {onPublishToGallery && (
                <button
                  type="button"
                  disabled={targetFrames.length === 0}
                  onClick={() => {
                    onPublishToGallery(
                      shoot,
                      targetFrames.map((f) => f.id),
                    );
                    onClose();
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#0284C7]/25 bg-[#EFF7FE] dark:bg-sky-500/15 text-[#0284C7] dark:text-sky-300 px-4 text-[12.5px] font-semibold hover:opacity-90"
                >
                  <span>Create local gallery preview ({targetFrames.length})</span>
                </button>
              )}
              <button
                type="button"
                disabled={targetFrames.length === 0}
                onClick={handleDownloadCsv}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-black/[0.1] dark:border-white/[0.14] px-4 text-[12.5px] font-semibold hover:bg-black/[0.03]"
              >
                <FileCsv className="h-4 w-4" />
                <span>Download CSV ({targetFrames.length})</span>
              </button>

              <button
                type="button"
                disabled={targetFrames.length === 0}
                onClick={handleDownloadXmp}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-5 text-[12.5px] font-semibold hover:opacity-90"
              >
                <DownloadSimple className="h-4 w-4" weight="bold" />
                <span>Download XMP ZIP ({targetFrames.length})</span>
              </button>
            </div>
          </div>
        </motion.div>
      </WorkspaceModal>
    </AnimatePresence>
  );
}

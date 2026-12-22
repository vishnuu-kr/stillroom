import { EmptyState } from "@/prototype/EmptyState";
import { useMemo, useState } from 'react';
import { Eye, Globe, Lock, Plus, QrCode, ShieldCheck } from '@phosphor-icons/react';
import { resolveEffectiveVerdict } from '@/lib/cullingEngine';
import type { ShootProject } from '@/types/culling';
import type { ClientGallery } from '@/types/studio';

interface GalleriesHubProps {
  galleries: ClientGallery[];
  shoots: ShootProject[];
  onCreateGallery: (
    shoot: ShootProject,
    options: {
      title: string;
      clientName: string;
      pinCode: string;
      selectionLimit: number;
      allowRawSelection: boolean;
      frameIds: string[];
    },
  ) => void;
  onUpdateGallery: (galleryId: string, patch: Partial<ClientGallery>) => void;
  onOpenPreview: (gallery: ClientGallery) => void;
  onOpenQr: (gallery: ClientGallery) => void;
}

export function GalleriesHub({
  galleries,
  shoots,
  onCreateGallery,
  onUpdateGallery,
  onOpenPreview,
  onOpenQr,
}: GalleriesHubProps) {
  const [query, search] = useState("");
  const [proofingOnly, filter] = useState(false);
  const [created, announce] = useState("");
  const matches = galleries.filter(g =>
    (!proofingOnly || g.status === 'proofing') &&
    [g.title, g.clientName].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedShootId, setSelectedShootId] = useState(shoots[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [selectionLimit, setSelectionLimit] = useState(25);
  const [allowRaw, setAllowRaw] = useState(true);
  const [galleryError, setGalleryError] = useState('');

  const selectedShoot = useMemo(
    () => shoots.find((s) => s.id === selectedShootId) ?? shoots[0],
    [shoots, selectedShootId],
  );

  const handleCreate = () => {
    if (!selectedShoot) return;
    const picks = selectedShoot.frames.filter(
      (f) => resolveEffectiveVerdict(f, selectedShoot.strictness) === 'pick',
    );
    if (!picks.length) {
      setGalleryError('Pick at least one frame in the culling room before creating this preview.');
      return;
    }
    if (pinCode.trim() && !/^\d{4}$/.test(pinCode.trim())) {
      setGalleryError('Use four digits for the preview PIN, or leave it blank.');
      return;
    }
    if (!Number.isInteger(selectionLimit) || selectionLimit < 1 || selectionLimit > 500) {
      setGalleryError('Enter a selection limit between 1 and 500.');
      return;
    }
    const frameIds = picks.map((f) => f.id);

    onCreateGallery(selectedShoot, {
      title: title.trim() || `${selectedShoot.name} · Gallery`,
      clientName: clientName.trim() || 'Studio Client',
      pinCode: pinCode.trim(),
      selectionLimit,
      allowRawSelection: allowRaw,
      frameIds,
    });
    announce('Local preview created for ' + (title.trim() || selectedShoot.name) + '.');
    search("");
    filter(false);
    setPinCode("");
    setSelectionLimit(25);
    setCreateOpen(false);
    setGalleryError('');
    setTitle('');
    setClientName('');
  };

  const totalViews = useMemo(() => galleries.reduce((s, g) => s + g.viewsCount, 0), [galleries]);
  const totalSelected = useMemo(
    () => galleries.reduce((s, g) => s + g.selectedFrameIds.length, 0),
    [galleries],
  );
  const proofingCount = useMemo(
    () => galleries.filter((g) => g.status === 'proofing').length,
    [galleries],
  );

  return (
    <div className="space-y-5">
      <header className="tool-heading">
        <h1>Gallery <em>sharing</em></h1>
        <span>{totalSelected} shortlisted · {totalViews} views</span>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="tool-filter" role="group" aria-label="Gallery status">
          <button aria-pressed={!proofingOnly} onClick={() => filter(false)}>All {galleries.length}</button>
          <button aria-pressed={proofingOnly} onClick={() => filter(true)}>Proofing {proofingCount}</button>
        </div>
        <input className="tool-search" type="search" aria-label="Search galleries" placeholder="Gallery or client" value={query} onChange={e => search(e.target.value)} />
        <button
          type="button"
          aria-expanded={createOpen} onClick={() => { announce(""); setGalleryError(""); setCreateOpen(v => !v); }}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-4 text-[12.5px] font-semibold hover:opacity-90 transition-opacity"
        >
          <Plus className="h-3.5 w-3.5" weight="bold" />
          <span>{createOpen ? "Close form" : "New gallery"}</span>
        </button>
      </div>

      {created && <p className="tool-feedback" role="status">{created}</p>}
      {createOpen && selectedShoot && (
        <div className="soft-card rounded-[22px] p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11.5px] font-semibold text-[#555860] dark:text-zinc-400">
                Source shoot
              </label>
              <select
                aria-label="Source shoot" value={selectedShoot.id}
                onChange={(e) => setSelectedShootId(e.target.value)}
                className="mt-1.5 w-full h-10 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3 text-[13px]"
              >
                {shoots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.frames.filter(f => resolveEffectiveVerdict(f, s.strictness) === 'pick').length} keepers)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[#555860] dark:text-zinc-400">
                Gallery Title
              </label>
              <input
                type="text"
                aria-label="Gallery title" value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Priya & Dev Reception"
                className="mt-1.5 w-full h-10 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[#555860] dark:text-zinc-400">
                Client Name
              </label>
              <input
                type="text"
                aria-label="Client name" value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="mt-1.5 w-full h-10 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[#555860] dark:text-zinc-400">
                Access PIN (blank = Public)
              </label>
              <input
                type="text"
                aria-label="Access PIN" value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="2026"
                className="mt-1.5 w-full h-10 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3 font-mono text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[#555860] dark:text-zinc-400">
                Selection Limit
              </label>
              <input
                type="number"
                min={1}
                max={500}
                aria-label="Selection limit" value={Number.isNaN(selectionLimit) ? "" : selectionLimit}
                onChange={(e) => setSelectionLimit(e.target.valueAsNumber)}
                className="mt-1.5 w-full h-10 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3 font-mono text-[13px]"
              />
            </div>
            <div className="flex items-end gap-3">
              <label className="inline-flex items-center gap-2 text-[12.5px] font-medium cursor-pointer pb-2">
                <input
                  type="checkbox"
                  checked={allowRaw}
                  onChange={(e) => setAllowRaw(e.target.checked)}
                  className="rounded accent-[#111214]"
                />
                Allow RAW shortlisting
              </label>
            </div>
          </div>
          {galleryError && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">{galleryError}</p>}
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="h-9 rounded-full px-4 text-[12.5px] font-semibold text-[#555860] hover:bg-black/[0.04]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreate}
              className="h-9 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-5 text-[12.5px] font-semibold"
            >
              Create local preview
            </button>
          </div>
        </div>
      )}

      {!!galleries.length && !matches.length && <EmptyState title="No matching galleries">
        <button className="tool-action" onClick={() => {search(""); filter(false);}}>Clear filters</button>
      </EmptyState>}
      {/* Gallery Grid — fits cleanly above the fold */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {!galleries.length && <EmptyState kind="photos" title="No galleries yet"
          hint="Choose New Gallery to create one from your keepers." />}
        {matches.map((gal) => {
          const pct = Math.min(
            100,
            Math.round((gal.selectedFrameIds.length / Math.max(1, gal.selectionLimit)) * 100),
          );
          return (
            <div
              key={gal.id}
              className="group soft-card overflow-hidden rounded-[22px] flex flex-col hover:border-black/[0.15] dark:hover:border-white/[0.18] transition-colors"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-black/5">
                <img
                  src={gal.coverSrc}
                  alt={gal.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111214]/75 backdrop-blur-md px-2.5 py-1 font-mono text-[10.5px] font-semibold text-white">
                    {gal.accessMode === 'public' ? (
                      <Globe className="h-3 w-3 text-sky-300" weight="bold" />
                    ) : (
                      <Lock className="h-3 w-3 text-amber-300" weight="bold" />
                    )}
                    {gal.accessMode === 'public' ? 'Public' : `PIN protected`}
                  </span>
                </div>
                <span className="absolute top-3 right-3 rounded-full bg-white/94 dark:bg-[#131519]/92 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-[#111214] dark:text-white">
                  {gal.status}
                </span>
              </div>

              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="text-[15.5px] font-bold text-[#111214] dark:text-[#F5F5F4] truncate">
                    {gal.title}
                  </h3>
                  <p className="mt-0.5 text-[12.5px] text-[#555860] dark:text-zinc-400 truncate">
                    {gal.clientName} · {gal.frameIds.length} photos · {gal.viewsCount} views
                  </p>

                  <div className="mt-3.5">
                    <div className="flex items-center justify-between text-[11.5px] font-medium">
                      <span className="text-[#555860] dark:text-zinc-400">
                        Shortlist ({pct}%)
                      </span>
                      <span className="font-mono font-semibold text-[#111214] dark:text-white tabular-nums">
                        {gal.selectedFrameIds.length} / {gal.selectionLimit}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/[0.08]">
                      <div
                        className="h-full rounded-full bg-[#111214] dark:bg-sky-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-3 text-[11.5px]">
                    <button
                      type="button"
                      aria-pressed={gal.watermarkEnabled}
                      onClick={() =>
                        onUpdateGallery(gal.id, { watermarkEnabled: !gal.watermarkEnabled })
                      }
                      className={`inline-flex items-center gap-1 font-medium transition-colors ${
                        gal.watermarkEnabled
                          ? 'text-[#0284C7] dark:text-sky-400'
                          : 'text-[#787C86] dark:text-zinc-500 hover:text-[#111214]'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" weight="bold" />
                      Watermark {gal.watermarkEnabled ? 'On' : 'Off'}
                    </button>
                    <span className="text-black/15 dark:text-white/15">·</span>
                    <button
                      type="button"
                      aria-pressed={gal.allowDownloads}
                      onClick={() =>
                        onUpdateGallery(gal.id, { allowDownloads: !gal.allowDownloads })
                      }
                      className={`font-medium transition-colors ${
                        gal.allowDownloads
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-[#787C86] dark:text-zinc-500 hover:text-[#111214]'
                      }`}
                    >
                      Downloads {gal.allowDownloads ? 'On' : 'Locked'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-black/[0.05] dark:border-white/[0.07]">
                  <button
                    type="button"
                    onClick={() => onOpenPreview(gal)}
                    className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] text-[12px] font-semibold hover:opacity-90 transition-opacity"
                  >
                    <Eye className="h-3.5 w-3.5" weight="bold" />
                    Client Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenQr(gal)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.1] dark:border-white/[0.12] hover:bg-black/[0.04]"
                    title="Preview gallery QR"
                    aria-label="Preview gallery QR"
                  >
                    <QrCode className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

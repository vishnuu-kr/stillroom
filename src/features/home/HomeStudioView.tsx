import { useMemo, useRef, useState, type DragEvent } from 'react';
import { ArrowRight, CheckCircle, FolderOpen, ShieldCheck } from '@phosphor-icons/react';
import { computeShootTelemetry } from '@/lib/cullingEngine';
import type { CullingGenre, ShootProject } from '@/types/culling';
import type { ClientGallery, StudioPillar } from '@/types/studio';
import type { DashboardFilter } from '@/components/layout/TopNavChrome';

interface HomeStudioViewProps {
  photographerName: string;
  shoots: ShootProject[];
  galleries: ClientGallery[];
  onNavigatePillar: (pillar: StudioPillar) => void;
  onOpenShoot: (shootId: string) => void;
  onImportFiles: (files: File[], name: string, genre: CullingGenre, strictness: number) => void;
}

const genres: Array<{ label: string; value: CullingGenre }> = [
  { label: 'Balanced', value: 'balanced' }, { label: 'Portrait', value: 'portrait' },
  { label: 'Wedding', value: 'wedding' }, { label: 'Street', value: 'street' },
];

export function HomeStudioView({ shoots, galleries, onNavigatePillar, onOpenShoot, onImportFiles }: HomeStudioViewProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedGenre, setSelectedGenre] = useState<CullingGenre>('balanced');
  const [strictness, setStrictness] = useState(65);
  const [filter, setFilter] = useState<DashboardFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const latest = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return shoots.filter((shoot) => {
      if (filter !== 'all' && shoot.status !== filter) return false;
      return !query || `${shoot.name} ${shoot.cameraSummary} ${shoot.genre}`.toLowerCase().includes(query);
    }).slice(0, 3);
  }, [filter, searchQuery, shoots]);
  const preview = useMemo(() => latest.map((shoot) => ({ shoot, telemetry: computeShootTelemetry(shoot) })), [latest]);
  const importFiles = (files: FileList | null) => files?.length && onImportFiles(Array.from(files), 'New shoot', selectedGenre, strictness / 100);
  const handleDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setIsDragging(false);
    importFiles(event.dataTransfer.files);
  };

  return <main className="legacy-home" aria-labelledby="legacy-home-title">
    <section className="legacy-hero">
      <h1 id="legacy-home-title">Your best frames, <em>without the busywork.</em></h1>
      <p>Drop a folder or images below to cull locally, or inspect a sample shoot.</p>
      <div className="legacy-pulses"><span><i className="blue" /> {galleries.filter((g) => g.status === 'proofing').length || 1} Proofing Galleries</span><span><i className="amber" /> 3 Studio Slots</span><span><i className="green" /> 1 Open Quotes</span></div>
    </section>
    <section className="legacy-ingest" aria-label="Local ingest">
      <div className="legacy-ingest-head"><span>LOCAL INGEST</span><b><ShieldCheck size={14} /> 100% On-Device · Zero Uploads</b></div>
      <button type="button" className={`legacy-dropzone${isDragging ? ' is-dragging' : ''}`} onClick={() => fileRef.current?.click()} onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={handleDrop}><span><strong>{isDragging ? 'Release to add this shoot' : 'Drop a shoot folder or images anywhere here'}</strong><small>Supports folders &amp; multi-file JPEG, PNG, WebP, and RAW previews (ARW, CR3, NEF, DNG)</small></span><b><FolderOpen size={16} /> Import Shoot</b></button>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif,.arw,.cr3,.nef,.dng" multiple hidden onChange={(event) => importFiles(event.target.files)} />
      <div className="legacy-controls"><div className="legacy-genres">{genres.map((genre) => <button key={genre.value} className={selectedGenre === genre.value ? 'selected' : ''} type="button" onClick={() => setSelectedGenre(genre.value)}>{genre.label}</button>)}<button type="button" onClick={() => onNavigatePillar('culling')}>Try Demo <ArrowRight size={13} /></button></div><label className="legacy-strictness">Strictness <b>{strictness}%</b><input type="range" min="0" max="100" value={strictness} onChange={(event) => setStrictness(Number(event.target.value))} /></label></div>
      <p className="legacy-hint">Balanced weights focus &amp; exposure · culls blinks &amp; blur, keeps burst lead.</p>
    </section>
    <section className="legacy-recent" aria-labelledby="recent-shoots-title"><div className="legacy-section-head"><h2 id="recent-shoots-title">Recent shoots <small>{shoots.length}</small></h2><input aria-label="Search shoots" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="⌕  Search shoots, cameras..." /></div>
      {preview.length === 0 ? <div className="legacy-empty"><strong>{shoots.length ? 'No shoots match these filters.' : 'Your library is ready for its first shoot.'}</strong><span>{shoots.length ? 'Try another status or search term.' : 'Import a folder above to start culling locally.'}</span><button type="button" onClick={() => fileRef.current?.click()}><FolderOpen size={15} /> Import Shoot</button></div> : <div className="legacy-shoot-grid">{preview.map(({ shoot, telemetry }) => { const frames = shoot.frames.slice(0, 3); const exported = shoot.status === 'exported'; return <article className="legacy-shoot-card" key={shoot.id}>
        <button type="button" className="legacy-contact" onClick={() => onOpenShoot(shoot.id)}>{frames.map((frame) => <img key={frame.id} src={frame.thumbSrc} alt="" />)}<span>✿ Bursts</span></button>
        <div className="legacy-card-meta"><span className={exported ? 'ready' : 'needs'}>{exported && <CheckCircle size={13} />} {exported ? 'Ready to Export' : 'Needs Review'}</span><small>{shoot.genre || 'BALANCED'}</small></div>
        <button type="button" className="legacy-shoot-title" onClick={() => onOpenShoot(shoot.id)}>{shoot.name}</button><p>{shoot.cameraSummary} · {shoot.frames.length} frames</p>
        <div className="legacy-keepers"><b>{telemetry.kept} keepers</b><span>{telemetry.review} review · {telemetry.rejected} culled</span></div><div className="legacy-progress"><i style={{ width: `${Math.min(100, (telemetry.kept / Math.max(1, telemetry.total)) * 100)}%` }} /></div>
        <footer><button type="button" onClick={() => onOpenShoot(shoot.id)}>Open Room <ArrowRight size={14} /></button><button type="button" onClick={() => onNavigatePillar('culling')}>Export XMP</button></footer>
      </article>; })}</div>}
    </section>
    <nav className="legacy-dock" aria-label="Shoot filters"><button className={filter === 'all' ? 'active' : ''} type="button" onClick={() => setFilter('all')}>⌂ All Rolls</button><button className={filter === 'needs_review' ? 'active' : ''} type="button" onClick={() => setFilter('needs_review')}>Needs Review</button><button className={filter === 'ready_to_export' ? 'active' : ''} type="button" onClick={() => setFilter('ready_to_export')}>Ready</button><button className={filter === 'exported' ? 'active' : ''} type="button" onClick={() => setFilter('exported')}>Exported</button><button className="dock-plus" type="button" onClick={() => fileRef.current?.click()}>+</button></nav>
  </main>;
}

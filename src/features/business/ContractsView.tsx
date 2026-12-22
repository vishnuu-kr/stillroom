import { EmptyState } from "@/prototype/EmptyState";
import { useMemo, useRef, useState, type PointerEvent } from 'react';
import { ArrowCounterClockwise, CheckCircle, Signature } from '@phosphor-icons/react';
import { formatInr } from '@/lib/studioMath';
import type { Contract } from '@/types/studio';

interface ContractsViewProps {
  studioName?: string;
  contracts: Contract[];
  onSignContract: (contractId: string, signatureDataUrl: string) => void;
}

export function ContractsView({
  studioName = 'StillRoom',
  contracts,
  onSignContract,
}: ContractsViewProps) {
  const [selectedId, setSelectedId] = useState(contracts[0]?.id ?? '');
  const [pendingId, setPendingId] = useState("");
  const [hasStroke, setHasStroke] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const active = useMemo(
    () => contracts.find((c) => c.id === selectedId) ?? contracts[0],
    [contracts, selectedId],
  );

  if (!active) return <EmptyState title="No agreements yet" hint="Client agreements will appear here for review and signing." />;

  const getCoords = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#111214';
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasStroke(true);
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const clearPad = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  };

  function chooseAgreement(id: string) {
    if (id === active.id) return;
    if (hasStroke) {
      setPendingId(id);
      return;
    }
    setSelectedId(id);
  }

  const submitSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onSignContract(active.id, canvas.toDataURL('image/png'));
    setHasStroke(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {pendingId && <div className="discard-sketch lg:col-span-12" role="alert">
        <strong>Discard the unsaved sketch for {active.clientName}?</strong>
        <button className="tool-action" onClick={() => setPendingId("")}>Keep editing</button>
        <button className="tool-link" onClick={() => {
          clearPad();
          setSelectedId(pendingId);
          setPendingId("");
        }}>Discard and switch</button>
      </div>}
      <label className="record-picker">Choose an agreement
        <select value={active.id} onChange={e => chooseAgreement(e.target.value)}>
          {contracts.map(c => <option key={c.id} value={c.id}>{c.clientName} · {c.eventDate} · {c.status}</option>)}
        </select>
      </label>
      <div className="record-list lg:col-span-4 space-y-2.5">
        {contracts.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={active.id === c.id} onClick={() => chooseAgreement(c.id)}
            className={`w-full text-left soft-card rounded-2xl p-4 transition-all ${
              c.id === active.id
                ? 'ring-2 ring-[#111214] dark:ring-white'
                : 'opacity-80 hover:opacity-100'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-[#787C86]">
                {c.eventDate}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                  c.status === 'signed'
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                }`}
              >
                {c.status}
              </span>
            </div>
            <p className="mt-1 text-[14px] font-bold">{c.clientName}</p>
            <p className="text-[12px] text-[#555860] dark:text-zinc-400 truncate">{c.title}</p>
            <p className="mt-2 font-mono text-[12.5px] font-bold tabular-nums">{formatInr(c.totalValueInr)}</p>
          </button>
        ))}
      </div>

      <div inert={!!pendingId} className="lg:col-span-8 soft-card rounded-[22px] p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
          <div>
            <div className="flex items-center gap-2 text-[#0284C7] dark:text-sky-400">
              <Signature className="h-4 w-4" weight="duotone" />
              <span className="font-mono text-[11px] font-semibold uppercase">{studioName} Agreement</span>
            </div>
            <h3 className="mt-1 text-[18px] font-bold">{active.title}</h3>
            <p className="text-[12.5px] text-[#787C86]">
              Client: {active.clientName} · Event: {active.eventDate} · Value:{' '}
              {formatInr(active.totalValueInr)}
            </p>
          </div>
          <span className="rounded-full bg-emerald-500/10 px-3 py-1 font-mono text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">
            Plain-English Terms
          </span>
        </div>

        <div className="space-y-2 text-[13px] leading-relaxed text-[#334155] dark:text-zinc-300">
          {active.clauses.map((clause, i) => (
            <p key={i} className="rounded-xl studio-well px-3.5 py-2.5">
              {clause}
            </p>
          ))}
        </div>

        {active.status === 'signed' ? (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-center justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle className="h-4 w-4" weight="fill" />
                Signature recorded in local preview
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                Timestamp: {active.signedAt}
              </p>
            </div>
            {active.signatureDataUrl && (
              <img
                src={active.signatureDataUrl}
                alt="Client signature"
                className="h-12 rounded-lg bg-white px-2 py-1 border border-black/10"
              />
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#555860] dark:text-zinc-400">
                Sketch a sample signature
              </span>
              <button
                type="button"
                disabled={!hasStroke} onClick={clearPad}
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#787C86] hover:text-[#111214]"
              >
                <ArrowCounterClockwise className="h-3 w-3" />
                Clear
              </button>
            </div>
            <p className="tool-hint">Local preview for {active.clientName}. Nothing is sent.</p>
            <canvas key={active.id} aria-label="Sample signature pad"
              ref={canvasRef}
              width={560}
              height={140}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onLostPointerCapture={handlePointerUp}
              className="w-full h-32 rounded-2xl border border-dashed border-black/20 dark:border-white/20 bg-white cursor-crosshair touch-none"
            />
            <button
              type="button"
              disabled={!hasStroke}
              onClick={submitSignature}
              className="h-9.5 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-5 text-[12.5px] font-semibold disabled:opacity-40"
            >
              Save sample signature
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  ArrowsLeftRight,
  CheckCircle,
  CloudArrowUp,
  Sliders,
  Stack,
} from "@phosphor-icons/react";
import type { PhotoFrame } from "@/types/culling";
import type { TransferJob, WatermarkPreset } from "@/types/studio";

interface ImageFtpLabViewProps {
  studioName?: string;
  sampleFrame?: PhotoFrame;
  watermarkPresets: WatermarkPreset[];
  transferJobs: TransferJob[];
  onAddTransferJob: (
    job: Omit<TransferJob, "id" | "progress" | "status">,
  ) => void;
}

export function ImageFtpLabView({
  studioName = "StillRoom",
  sampleFrame,
  watermarkPresets,
  transferJobs,
  onAddTransferJob,
}: ImageFtpLabViewProps) {
  const defaultWatermark = `${studioName.trim().toUpperCase() || "STILLROOM"} © 2026`;
  const [wmText, setWmText] = useState(
    watermarkPresets[0]?.text === "STILLROOM © 2026"
      ? defaultWatermark
      : (watermarkPresets[0]?.text ?? defaultWatermark),
  );
  const [wmOpacity, setWmOpacity] = useState(
    watermarkPresets[0]?.opacity ?? 45,
  );
  const [wmPosition, setWmPosition] = useState<
    "bottom-right" | "center" | "tiled"
  >(watermarkPresets[0]?.position ?? "bottom-right");
  const [wmScale, setWmScale] = useState(watermarkPresets[0]?.scale ?? 18);

  const [transfers, showTransfers] = useState(false);
  const [jpeg, setJpeg] = useState(false);
  const [maxWidthPx, setMaxWidthPx] = useState(2400);
  const [jpegQuality, setJpegQuality] = useState(86);

  const [ftpHost, setFtpHost] = useState("ftp.client-vault.in:21");
  const [ftpTarget, setFtpTarget] = useState("Client RAW + Web Delivery");
  const [compareSplit, setCompareSplit] = useState(50);
  const draggingSplitRef = useRef(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sampleFrame) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const scale = Math.min(720 / img.naturalWidth, 540 / img.naturalHeight);
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.globalAlpha = wmOpacity / 100;
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 6;
      ctx.font = `700 ${wmScale}px ui-monospace, SFMono-Regular, monospace`;

      if (wmPosition === "bottom-right") {
        ctx.textAlign = "right";
        ctx.fillText(wmText, canvas.width - 24, canvas.height - 22);
      } else if (wmPosition === "center") {
        ctx.textAlign = "center";
        ctx.fillText(wmText, canvas.width / 2, canvas.height / 2);
      } else {
        ctx.textAlign = "center";
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(-0.35);
        for (let y = -240; y <= 240; y += 110) {
          for (let x = -360; x <= 360; x += 260) {
            ctx.fillText(wmText, x, y);
          }
        }
      }
      ctx.restore();
    };
    img.src = sampleFrame.thumbSrc;
    return () => { img.onload = null; };
  }, [transfers, sampleFrame, wmText, wmOpacity, wmPosition, wmScale]);

  const estimatedMbPerFile = (
    (maxWidthPx / 6000) *
    (jpegQuality / 100) *
    14.5
  ).toFixed(1);

  const updateSplitFromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const pct = Math.max(
      8,
      Math.min(92, ((e.clientX - rect.left) / rect.width) * 100),
    );
    setCompareSplit(Math.round(pct));
  };

  return (
    <div className="space-y-6">
      <header className="tool-heading">
        <h1>Watermark <em>&amp; FTP</em></h1>
        <div className="tool-filter" role="group" aria-label="Lab tools">
          <button aria-pressed={!transfers} onClick={() => showTransfers(false)}>Image settings</button>
          <button aria-pressed={transfers} onClick={() => showTransfers(true)}>Transfers ({transferJobs.length})</button>
        </div>
      </header>
      {!transfers && <div className="lab-grid grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Live Canvas Watermark + Interactive Before/After Grade Split */}
        <div className="lg:col-span-7 space-y-5">
          <div className="soft-card rounded-[22px] p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 text-[13.5px] font-bold">
                <Stack className="h-4 w-4 text-[#0284C7]" weight="duotone" />
                Watermark preview
              </span>
              <span className="font-mono text-[11px] text-[#787C86]">
                {sampleFrame?.filename ?? "Sample Frame"}
              </span>
            </div>
            <div className="overflow-hidden rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-black/5">
              <canvas ref={canvasRef} className="w-full h-auto block" />
            </div>
          </div>

          {sampleFrame && (
            <div className="soft-card rounded-[22px] p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[13.5px] font-bold">
                  Before / After Grade Comparison
                </span>
                <span className="font-mono text-[11px] text-[#787C86]">
                  Drag divider across frame
                </span>
              </div>
              <div
                onPointerDown={(e) => {
                  draggingSplitRef.current = true;
                  updateSplitFromPointer(e);
                }}
                onPointerMove={(e) => {
                  if (draggingSplitRef.current) updateSplitFromPointer(e);
                }}
                onPointerUp={() => {
                  draggingSplitRef.current = false;
                }}
                onPointerLeave={() => {
                  draggingSplitRef.current = false;
                }}
                className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-black/[0.06] dark:border-white/[0.08] select-none cursor-ew-resize touch-none"
              >
                <img
                  src={sampleFrame.thumbSrc}
                  alt="After grade"
                  style={{
                    filter:
                      "contrast(1.08) saturate(1.18) sepia(0.12) brightness(1.04)",
                  }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
                >
                  <img
                    src={sampleFrame.thumbSrc}
                    alt="Before RAW"
                    style={{ filter: "contrast(0.92) saturate(0.86)" }}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div
                  className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow"
                  style={{ left: `${compareSplit}%` }}
                >
                  <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white text-[#111214] shadow-md flex items-center justify-center border border-black/10">
                    <ArrowsLeftRight className="h-3.5 w-3.5" weight="bold" />
                  </span>
                </div>
                <span className="absolute top-3 left-3 rounded-full bg-[#111214]/70 backdrop-blur-sm px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                  RAW
                </span>
                <span className="absolute top-3 right-3 rounded-full bg-[#111214]/70 backdrop-blur-sm px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                  GRADED
                </span>
              </div>
              <input
                type="range"
                min={8}
                max={92}
                value={compareSplit}
                onChange={(e) => setCompareSplit(Number(e.target.value))}
                className="still-range mt-3 w-full"
                aria-label="Before and after comparison slider"
              />
            </div>
          )}
        </div>

        {/* Watermark & Compression Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="soft-card rounded-[22px] p-5 space-y-4">
            <div className="flex items-center gap-2 text-[13.5px] font-bold">
              <Sliders className="h-4 w-4 text-[#0284C7]" weight="duotone" />
              Watermark &amp; Compression
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#555860] dark:text-zinc-400">
                Watermark Text
              </label>
              <input
                type="text"
                aria-label="Watermark text"
                value={wmText}
                onChange={(e) => setWmText(e.target.value)}
                className="mt-1.5 w-full h-9.5 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3 font-mono text-[12px]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(["bottom-right", "center", "tiled"] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  aria-pressed={wmPosition === pos} onClick={() => setWmPosition(pos)}
                  className={`h-8 rounded-full text-[11.5px] font-semibold border capitalize ${
                    wmPosition === pos
                      ? "bg-[#111214] text-white border-transparent dark:bg-[#F5F5F4] dark:text-[#111214]"
                      : "border-black/[0.1] dark:border-white/[0.12] text-[#555860] dark:text-zinc-300"
                  }`}
                >
                  {pos.replace("-", " ")}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[11.5px] font-medium">
                  <span>Opacity</span>
                  <span className="font-mono">{wmOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={95}
                  aria-label="Opacity"
                  value={wmOpacity}
                  onChange={(e) => setWmOpacity(Number(e.target.value))}
                  className="still-range mt-2 w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11.5px] font-medium">
                  <span>Text Size</span>
                  <span className="font-mono">{wmScale}px</span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={36}
                  aria-label="Text size"
                  value={wmScale}
                  onChange={(e) => setWmScale(Number(e.target.value))}
                  className="still-range mt-2 w-full"
                />
              </div>
            </div>

            <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-3 grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[11.5px] font-medium">
                  <span>Max Width</span>
                  <span className="font-mono">{maxWidthPx}px</span>
                </div>
                <input
                  type="range"
                  min={1200}
                  max={6000}
                  step={200}
                  aria-label="Maximum width"
                  value={maxWidthPx}
                  onChange={(e) => setMaxWidthPx(Number(e.target.value))}
                  className="still-range mt-2 w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11.5px] font-medium">
                  <span>JPEG Quality</span>
                  <span className="font-mono">{jpegQuality}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={100}
                  aria-label="JPEG quality"
                  value={jpegQuality}
                  onChange={(e) => setJpegQuality(Number(e.target.value))}
                  className="still-range mt-2 w-full"
                />
              </div>
            </div>
            <p className="rounded-xl studio-well px-3 py-2 font-mono text-[11.5px] text-[#0284C7] dark:text-sky-300">
              Estimated JPEG · ~{estimatedMbPerFile} MB / photo (saves ~
              {Math.max(12, Math.round(100 - Number(estimatedMbPerFile) * 4))}%
              bandwidth)
            </p>
            <button
              className="studio-secondary mt-3"
              aria-expanded={jpeg} onClick={() => setJpeg(!jpeg)}
            >
              {jpeg ? "Hide JPEG preview" : "Preview RAW to JPEG"}
            </button>
            {jpeg && (
              <div className="flex gap-3 items-center text-xs mt-3">
                <img
                  className="w-16 h-12 object-cover rounded-lg"
                  src={sampleFrame?.thumbSrc}
                  alt="Sample JPEG"
                />
                <span>
                  {sampleFrame?.filename.replace(/\.[^.]+$/, ".jpg")} ·{" "}
                  {maxWidthPx}px · {jpegQuality}% quality
                  <br />
                  Preview only · No files created
                </span>
              </div>
            )}
          </div>
        </div>
      </div>}

      {transfers && <>
      <div className="soft-card rounded-[22px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[14px] font-bold">
            <CloudArrowUp
              className="h-4.5 w-4.5 text-[#0284C7]"
              weight="duotone"
            />
            Sample transfer queue
          </div>
          <div className="transfer-inputs">
            <label>Batch name
            <input
              type="text"
              aria-label="Sample batch name"
              value={ftpTarget}
              onChange={(e) => setFtpTarget(e.target.value)}
              className="h-8.5 rounded-full border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3 text-[12px]"
            /></label>
            <label>Destination host
            <input
              type="text"
              aria-label="Sample destination host"
              value={ftpHost}
              onChange={(e) => setFtpHost(e.target.value)}
              className="h-8.5 rounded-full border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3 font-mono text-[11.5px]"
            /></label>
            <button
              type="button"
              disabled={!ftpHost.trim() || !ftpTarget.trim()}
              onClick={() =>
                onAddTransferJob({
                  targetName: ftpTarget || "Custom FTP Batch",
                  protocol: "SFTP",
                  host: ftpHost || "ftp.stillroom.local:22",
                  filesCount: 48,
                  totalMb: 420,
                })
              }
              className="h-8.5 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-4 text-[12px] font-semibold"
            >
              Add sample transfer
            </button>
          </div>
        </div>

        <p className="mt-3 text-sm text-ink-secondary dark:text-zinc-300">
          Sample jobs only. Stillroom does not connect to these hosts or upload
          files.
        </p>
        <div className="mt-4 space-y-2.5">
          {transferJobs.map((job) => (
            <div
              key={job.id}
              className="rounded-2xl studio-well px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-white dark:bg-white/[0.1] px-2 py-0.5 font-mono text-[10px] font-bold">
                    {job.protocol}
                  </span>
                  <span className="text-[13px] font-semibold">
                    {job.targetName}
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-[11px] text-[#555860] dark:text-zinc-400">
                  {job.host} · {job.filesCount} files · {job.totalMb} MB
                </p>
              </div>
              <div className="flex items-center gap-3 min-w-[180px]">
                <div className="flex-1 h-1.5 rounded-full bg-black/[0.08] dark:bg-white/[0.1] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${job.progress}%` }}
                  />
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-[11.5px] font-semibold text-emerald-700 dark:text-emerald-400">
                  {job.progress === 100 && (
                    <CheckCircle className="h-3.5 w-3.5" weight="fill" />
                  )}
                  {job.progress}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
      </>}
    </div>
  );
}

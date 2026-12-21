import { usePreview } from "@/prototype/preview";
import { useMemo, useState } from "react";
import {
  Camera,
  Check,
  QrCode,
  ScanSmiley,
  Sparkle,
  UserCheck,
} from "@phosphor-icons/react";
import type { PhotoFrame } from "@/types/culling";
import type { FaceCluster } from "@/types/studio";

interface FaceMatchViewProps {
  clusters: FaceCluster[];
  allFrames: PhotoFrame[];
  onRenameCluster: (clusterId: string, label: string) => void;
  onOpenQr: (title: string, url: string) => void;
}

export function FaceMatchView({
  clusters,
  allFrames,
  onRenameCluster,
  onOpenQr,
}: FaceMatchViewProps) {
  const preview = usePreview();
  const [activeClusterId, setActiveClusterId] = useState<string>(
    clusters[0]?.id ?? "",
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftLabel, setDraftLabel] = useState("");
  const [scanning, setScanning] = useState(false);
  const [selfieMatchedClusterId, setSelfieMatchedClusterId] = useState<
    string | null
  >(null);

  const activeCluster = useMemo(
    () => clusters.find((c) => c.id === activeClusterId) ?? clusters[0],
    [clusters, activeClusterId],
  );

  const matchedFrames = useMemo(() => {
    if (!activeCluster) return [];
    return allFrames.filter((f) => activeCluster.frameIds.includes(f.id));
  }, [activeCluster, allFrames]);

  const runSelfieSimulation = (targetClusterId: string) => {
    setScanning(true);
    setSelfieMatchedClusterId(null);
    window.setTimeout(() => {
      setScanning(false);
      setSelfieMatchedClusterId(targetClusterId);
      setActiveClusterId(targetClusterId);
    }, 800);
  };

  return (
    <div className="space-y-5">
      {/* Guest Selfie Match Simulator */}
      <div className="soft-card rounded-[22px] p-5 sm:p-6">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F1F1EE] dark:bg-white/[0.08] text-[#0284C7] dark:text-sky-400">
              <ScanSmiley className="h-5.5 w-5.5" weight="duotone" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-[#111214] dark:text-[#F5F5F4]">
                Guest matching
              </h2>
              <p className="text-[12.5px] text-[#555860] dark:text-zinc-400">
                Explore a sample set of guest portraits.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {clusters.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={activeClusterId === c.id}
                disabled={scanning}
                onClick={() => runSelfieSimulation(c.id)}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-white/[0.04] pl-1.5 pr-3.5 text-[12px] font-semibold hover:bg-black/[0.03] transition-colors"
              >
                <img
                  src={c.avatarSrc}
                  alt={c.personLabel}
                  className="h-6 w-6 rounded-full object-cover"
                />
                <span>Match {c.personLabel.split(" ")[0]}</span>
              </button>
            ))}

            {preview ? (
              <button
                className="workspace-primary"
                disabled={scanning || !activeCluster}
                onClick={() => runSelfieSimulation(activeCluster.id)}
              >
                <Camera />
                Try sample selfie
              </button>
            ) : (
              <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-4 text-[12px] font-semibold">
                <Camera className="h-3.5 w-3.5" weight="bold" />
                <span>Upload Selfie</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={() => {
                    if (clusters[0]) runSelfieSimulation(clusters[0].id);
                  }}
                />
              </label>
            )}

            <button
              type="button"
              onClick={() =>
                onOpenQr(
                  "Event Guest Selfie Finder QR",
                  "stillroom.studio/selfie/ananya-kabir-2026",
                )
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/[0.1] dark:border-white/[0.12] px-3.5 text-[12px] font-semibold hover:bg-black/[0.03]"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>Event QR</span>
            </button>
          </div>
        </div>

        {scanning && (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-[#EFF7FE] dark:bg-sky-500/15 px-4 py-3 text-[12.5px] font-semibold text-[#0284C7] dark:text-sky-300">
            <Sparkle className="h-4 w-4 animate-spin" />
            Opening sample matches…
          </div>
        )}

        {selfieMatchedClusterId && !scanning && activeCluster && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-4 py-3 text-[12.5px] font-semibold text-emerald-700 dark:text-emerald-300">
            <span className="inline-flex items-center gap-2">
              <UserCheck className="h-4 w-4" weight="bold" />
              Matched {matchedFrames.length} photos for{" "}
              {activeCluster.personLabel} ({activeCluster.confidence}% match)
            </span>
            <span className="font-mono text-[11px]">Guest preview</span>
          </div>
        )}
      </div>

      {/* Detected People Clusters */}
      <div>
        <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#787C86] mb-3">
          Sample guests · Click a name to edit
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {clusters.map((cluster) => {
            const isActive = cluster.id === activeCluster?.id;
            return (
              <div
                key={cluster.id}
                onClick={() => {
                  if (!scanning) {
                    setActiveClusterId(cluster.id);
                    setSelfieMatchedClusterId(null);
                  }
                }}
                className={`cursor-pointer soft-card rounded-2xl p-3.5 flex items-center justify-between gap-3 transition-all ${
                  isActive
                    ? "ring-2 ring-[#111214] dark:ring-white"
                    : "opacity-80 hover:opacity-100"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={cluster.avatarSrc}
                    alt={cluster.personLabel}
                    className="h-11 w-11 rounded-full object-cover border border-black/10"
                  />
                  <div className="min-w-0">
                    {editingId === cluster.id ? (
                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="text"
                          aria-label="Guest name"
                          onKeyDown={(e) => {
                            if (e.key === "Escape") setEditingId(null);
                            if (e.key === "Enter" && draftLabel.trim()) {
                              onRenameCluster(cluster.id, draftLabel.trim());
                              setEditingId(null);
                            }
                          }}
                          value={draftLabel}
                          onChange={(e) => setDraftLabel(e.target.value)}
                          className="w-32 h-7 rounded-lg border border-black/15 dark:border-white/20 bg-white dark:bg-[#131519] px-2 text-[12px]"
                          autoFocus
                        />
                        <button
                          type="button"
                          aria-label="Save guest name"
                          disabled={!draftLabel.trim()}
                          onClick={() => {
                            onRenameCluster(cluster.id, draftLabel.trim());
                            setEditingId(null);
                          }}
                          className="h-7 w-7 inline-flex items-center justify-center rounded-lg bg-[#111214] text-white"
                        >
                          <Check className="h-3.5 w-3.5" weight="bold" />
                        </button>
                      </div>
                    ) : (
                      <button
                        className="truncate text-[13.5px] font-bold text-[#111214] dark:text-[#F5F5F4]"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(cluster.id);
                          setDraftLabel(cluster.personLabel);
                        }}
                        title="Rename guest"
                      >
                        {cluster.personLabel}
                      </button>
                    )}
                    <p className="font-mono text-[11px] text-[#555860] dark:text-zinc-400">
                      {cluster.frameIds.length} photos · {cluster.confidence}%
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#F1F1EE] dark:bg-white/[0.08] px-2.5 py-0.5 text-[10.5px] font-semibold">
                  {cluster.roleTag}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Matched Frames Grid */}
      {activeCluster && (
        <div
          key={activeCluster.id}
          className="guest-matches grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5"
        >
          {matchedFrames.map((frame) => (
            <div
              key={frame.id}
              className="soft-card overflow-hidden rounded-2xl"
            >
              <div className="aspect-[4/3] overflow-hidden bg-black/5">
                <img
                  src={frame.thumbSrc}
                  alt={frame.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="px-3 py-2 flex items-center justify-between text-[11px]">
                <span className="font-mono font-semibold truncate">
                  {frame.filename}
                </span>
                <span className="text-emerald-700 dark:text-emerald-400 font-mono font-semibold">
                  {activeCluster.confidence}%
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { usePreview } from "@/prototype/preview";
import { useMemo, useState } from "react";
import {
  Camera,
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
      <header className="tool-heading"><h1>Guest <em>matching</em></h1>
        <span role="status">{activeCluster?.personLabel} · {matchedFrames.length} sample photos</span>
      </header>
      <div className="soft-card rounded-[22px] p-5 sm:p-6">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F1F1EE] dark:bg-white/[0.08] text-[#0284C7] dark:text-sky-400">
              <ScanSmiley className="h-5.5 w-5.5" weight="duotone" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-[#111214] dark:text-[#F5F5F4]">
                Sample selfie
              </h2>
              <p className="text-[12.5px] text-[#555860] dark:text-zinc-400">
                Try the selected guest’s sample portrait. No camera or upload needed.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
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
          <div role="status" className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-4 py-3 text-[12.5px] font-semibold text-emerald-700 dark:text-emerald-300">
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
          Choose a guest
        </h3>
        <div className="guest-options">
          {clusters.map(cluster => (
            <div key={cluster.id} className="soft-card">
              <button className="choose-guest" disabled={scanning} aria-pressed={cluster.id === activeCluster?.id}
                onClick={() => {
                  setActiveClusterId(cluster.id);
                  setSelfieMatchedClusterId(null);
                  setEditingId(null);
                }}>
                <img src={cluster.avatarSrc} alt="" />
                <span><strong>{cluster.personLabel}</strong>
                  <small>{cluster.frameIds.length} photos · {cluster.roleTag}</small>
                </span>
              </button>
              <button className="rename-guest" aria-label={"Rename " + cluster.personLabel}
                onClick={() => {setEditingId(cluster.id); setDraftLabel(cluster.personLabel);}}>Rename</button>
              {editingId === cluster.id && (
                <form onSubmit={e => {
                  e.preventDefault();
                  if (!draftLabel.trim()) return;
                  onRenameCluster(cluster.id, draftLabel.trim());
                  setEditingId(null);
                }}>
                  <input className="tool-search" autoFocus aria-label="Guest name" value={draftLabel}
                    onChange={e => setDraftLabel(e.target.value)}
                    onKeyDown={e => {if (e.key === "Escape") setEditingId(null);}} />
                  <button disabled={!draftLabel.trim()}>Save</button>
                  <button type="button" onClick={() => setEditingId(null)}>Cancel</button>
                </form>
              )}
            </div>
          ))}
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

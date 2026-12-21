import { EventBooth } from "@/prototype/Extras";
import { usePreview } from "@/prototype/preview";
import { useMemo, useState } from "react";
import { GlassTabs } from "@/components/liquid-glass";
import { ClientPortalPreview } from "@/features/delivery/ClientPortalPreview";
import { FaceMatchView } from "@/features/delivery/FaceMatchView";
import { GalleriesHub } from "@/features/delivery/GalleriesHub";
import { ImageFtpLabView } from "@/features/delivery/ImageFtpLabView";
import { PrintStoreView } from "@/features/delivery/PrintStoreView";
import { QrShareModal } from "@/features/delivery/QrShareModal";
import type { ShootProject } from "@/types/culling";
import type {
  ClientGallery,
  DeliverySubTab,
  FaceCluster,
  PrintProduct,
  TransferJob,
  WatermarkPreset,
} from "@/types/studio";

interface DeliveryPillarViewProps {
  studioName?: string;
  shoots: ShootProject[];
  galleries: ClientGallery[];
  faceClusters: FaceCluster[];
  printProducts: PrintProduct[];
  watermarkPresets: WatermarkPreset[];
  transferJobs: TransferJob[];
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
  onRenameFaceCluster: (clusterId: string, label: string) => void;
  onTogglePrintProduct: (productId: string) => void;
  onUpdatePrintPrice: (productId: string, priceInr: number) => void;
  onAddTransferJob: (
    job: Omit<TransferJob, "id" | "progress" | "status">,
  ) => void;
}

export function DeliveryPillarView({
  studioName = "StillRoom",
  shoots,
  galleries,
  faceClusters,
  printProducts,
  watermarkPresets,
  transferJobs,
  onCreateGallery,
  onUpdateGallery,
  onRenameFaceCluster,
  onTogglePrintProduct,
  onUpdatePrintPrice,
  onAddTransferJob,
}: DeliveryPillarViewProps) {
  const preview = usePreview();
  const [subTab, setSubTab] = useState<DeliverySubTab | "event">(
    (preview?.tab as DeliverySubTab) || "galleries",
  );
  const [previewGalleryId, setPreviewGalleryId] = useState<string | null>(null);
  const [qrModal, setQrModal] = useState<{
    open: boolean;
    title: string;
    subtitle?: string;
    url: string;
    pinCode?: string;
  }>({ open: false, title: "", url: "" });

  const allFrames = useMemo(() => shoots.flatMap((s) => s.frames), [shoots]);
  const previewGallery = useMemo(
    () => galleries.find((g) => g.id === previewGalleryId) ?? null,
    [galleries, previewGalleryId],
  );

  return (
    <main className="legacy-module-page mx-auto max-w-[1140px] px-4 sm:px-6 pt-7 pb-16 space-y-6">
      <div className="workspace-home-hero flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="legacy-module-title text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-[#111214] dark:text-[#F5F5F4] leading-tight">
            Client Delivery
          </h1>
          <p className="mt-1 text-[13.5px] text-[#555860] dark:text-zinc-400">
            Curate a gallery, collect favorites and prepare prints.
          </p>
        </div>

        <GlassTabs
          aria-label="Delivery modules"
          size="sm"
          value={subTab}
          onValueChange={(v) => setSubTab(v as DeliverySubTab)}
          highlightClassName="bg-white dark:bg-[#232732] shadow-xs"
          className="bg-[#EFEFEA] dark:bg-white/[0.06] border border-black/[0.04] dark:border-white/[0.08] self-start md:self-auto"
          options={[
            { value: "galleries", label: `Galleries (${galleries.length})` },
            { value: "facematch", label: "AI Face Match" },
            { value: "store", label: "Print Store" },
            { value: "lab", label: "Watermark & FTP" },
            ...(preview ? [{ value: "event", label: "Event Booth" }] : []),
          ]}
        />
      </div>

      {preview && (
        <div hidden={subTab !== "event"}>
          <EventBooth />
        </div>
      )}
      {subTab === "galleries" && (
        <GalleriesHub
          galleries={galleries}
          shoots={shoots}
          onCreateGallery={onCreateGallery}
          onUpdateGallery={onUpdateGallery}
          onOpenPreview={(g) => setPreviewGalleryId(g.id)}
          onOpenQr={(g) =>
            setQrModal({
              open: true,
              title: g.title,
              subtitle: `Client: ${g.clientName}`,
              url: g.qrSlug,
              pinCode: g.accessMode === "pin" ? g.pinCode : undefined,
            })
          }
        />
      )}

      {subTab === "facematch" && (
        <FaceMatchView
          clusters={faceClusters}
          allFrames={allFrames}
          onRenameCluster={onRenameFaceCluster}
          onOpenQr={(title, url) =>
            setQrModal({
              open: true,
              title,
              subtitle: "Scan and snap a selfie to unlock your personal photos",
              url,
            })
          }
        />
      )}

      {subTab === "store" && (
        <PrintStoreView
          products={printProducts}
          onToggleActive={onTogglePrintProduct}
          onUpdatePrice={onUpdatePrintPrice}
        />
      )}

      {subTab === "lab" && (
        <ImageFtpLabView
          studioName={studioName}
          sampleFrame={
            allFrames.find((f) =>
              preview ? f.src === preview.photos[0] : f.id === "fw-01",
            ) ?? allFrames[0]
          }
          watermarkPresets={watermarkPresets}
          transferJobs={transferJobs}
          onAddTransferJob={onAddTransferJob}
        />
      )}

      {previewGallery && (
        <ClientPortalPreview
          studioName={studioName}
          gallery={previewGallery}
          frames={allFrames}
          printProducts={printProducts}
          onApprove={preview ? (g) => onUpdateGallery(g.id, g) : undefined}
          onClose={() => setPreviewGalleryId(null)}
        />
      )}

      <QrShareModal
        open={qrModal.open}
        title={qrModal.title}
        subtitle={qrModal.subtitle}
        url={qrModal.url}
        pinCode={qrModal.pinCode}
        onClose={() => setQrModal((prev) => ({ ...prev, open: false }))}
      />
    </main>
  );
}

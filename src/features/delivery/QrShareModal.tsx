import { usePreview, SampleCode } from "@/prototype/preview";
import { useEffect, useRef } from "react";
import { LockSimple, X } from "@phosphor-icons/react";

interface QrShareModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  url: string;
  pinCode?: string;
  onClose: () => void;
}

export function QrShareModal({
  open,
  title,
  subtitle,
  url,
  pinCode,
  onClose,
}: QrShareModalProps) {
  const preview = usePreview();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const node = dialog.current;
    if (open && node && !node.open) node.showModal();
    if (!open && node?.open) node.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      aria-labelledby="delivery-availability-title"
      className="workspace-dialog soft-card"
    >
      <button
        type="button"
        className="workspace-dialog-close"
        aria-label="Close sharing information"
        onClick={onClose}
      >
        <X size={20} />
      </button>
      {preview ? (
        <>
          <h2 id="delivery-availability-title">{title}</h2>
          <p>{subtitle}</p>
          <SampleCode />
          <strong>{url}</strong>
          <p>{pinCode && "PIN " + pinCode + " · "}Sample only · No live link</p>
        </>
      ) : (
        <>
          <LockSimple size={26} weight="duotone" aria-hidden="true" />
          <h2 id="delivery-availability-title">
            Sharing is unavailable in the local beta
          </h2>
          <p>
            {title}
            {subtitle ? ` · ${subtitle}` : ""}
          </p>
          <p>
            Use the local preview to check this layout. Public links and QR
            codes require hosted delivery.
          </p>
        </>
      )}
      <button type="button" className="workspace-primary" onClick={onClose}>
        Done
      </button>
    </dialog>
  );
}

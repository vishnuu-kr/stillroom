import { useState } from "react";
import { toggleProofingSelection } from "@/lib/studioMath";
import type { ClientGallery } from "@/types/studio";

// Unsubmitted changes to an approved set belong only to the current preview.
export function useProofSelection(gallery: ClientGallery, save: (g: ClientGallery) => void) {
  const [revision, setRevision] = useState<string[] | null>(null);
  const [atLimit, setAtLimit] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const selected = revision ?? gallery.selectedFrameIds;
  const editing = revision !== null;
  const locked = !editing && gallery.status === "approved" && selected.length > 0;
  const dirty = editing && (selected.length !== gallery.selectedFrameIds.length ||
    selected.some(id => !gallery.selectedFrameIds.includes(id)));

  function cancel() {
    setRevision(null);
    setConfirmExit(false);
    setAtLimit(false);
  }

  function toggle(id: string) {
    if (locked) return;
    const { nextSelected, limitReached } = toggleProofingSelection(selected, id, gallery.selectionLimit);
    setAtLimit(limitReached);
    if (limitReached) return;
    if (editing) setRevision(nextSelected);
    else save({ ...gallery, status: "proofing", selectedFrameIds: nextSelected });
  }

  function submit() {
    if (locked || !selected.length) return;
    save({ ...gallery, status: "approved", selectedFrameIds: selected });
    cancel();
  }

  const message = locked
    ? `${selected.length} ${selected.length === 1 ? "photo" : "photos"} approved in this preview. Nothing was sent.`
    : editing ? "Editing a draft. Your approved selection stays saved until you submit." : "";
  return {
    selected, editing, locked, message, toggle, submit, cancel,
    confirmExit,
    requestExit: (exit: () => void) => dirty ? setConfirmExit(true) : exit(),
    resume: () => setConfirmExit(false),
    edit: () => setRevision(gallery.selectedFrameIds),
    limit: atLimit ? `Limit reached (${gallery.selectionLimit}). Remove a favorite to add another.` : "",
    clearLimit: () => setAtLimit(false),
  };
}

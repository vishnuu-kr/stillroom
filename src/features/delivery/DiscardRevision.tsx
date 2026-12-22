import { useLayoutEffect, useRef } from "react";

export function DiscardRevision({ resume, discard }: {
  resume: () => void;
  discard: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} className="discard-revision" aria-label="Discard changes?"
      onCancel={event => {
        event.preventDefault();
        event.stopPropagation();
        resume();
      }}>
      <h2>Discard changes?</h2>
      <p>Your last approved selection will stay saved.</p>
      <div>
        <button onClick={resume}>Keep editing</button>
        <button onClick={discard}>Discard changes</button>
      </div>
    </dialog>
  );
}

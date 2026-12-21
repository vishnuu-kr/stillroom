import { useLayoutEffect, useRef, type ReactNode } from 'react';

export function WorkspaceModal({ label, onClose, children, top = false, dismissOutside = true }: {
  label: string;
  onClose: () => void;
  children: ReactNode;
  top?: boolean;
  dismissOutside?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      className="workspace-modal"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
    >
      <div
        className={`flex min-h-full justify-center p-4 ${top ? 'items-start pt-[12vh]' : 'items-center'}`}
        onClick={(event) => {
          if (dismissOutside && event.target === event.currentTarget) onClose();
        }}
      >
        {children}
      </div>
    </dialog>
  );
}

import { useState, type PointerEvent } from "react";

// Prefer the input that opened the photo, then follow changes on hybrid devices.
export function useInspectionHints() {
  const [visible, setVisible] = useState(() => !matchMedia("(pointer: coarse)").matches);
  return {
    visible,
    handlers: {
      onKeyDownCapture: () => setVisible(true),
      onPointerDownCapture: (event: PointerEvent) => setVisible(event.pointerType === "mouse"),
    },
  };
}

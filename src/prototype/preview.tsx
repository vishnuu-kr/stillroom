import { createContext, useContext } from "react";
type Expense = [string, number];
export const PreviewContext = createContext<null | {
  tab: string;
  expenseLog: [Expense[], React.Dispatch<React.SetStateAction<Expense[]>>];
  brand: string;
  project: string;
  photos: string[];
  notice: (message: string) => void;
}>(null);
export const usePreview = () => useContext(PreviewContext);
// A hidden Activity may mount or remount while another tool is on screen.
export function ToolPreview({ tab, children }: { tab: string; children: React.ReactNode }) {
  const preview = usePreview()!;
  return (
    <PreviewContext.Provider value={{ ...preview, tab: tab === "manage" ? "galleries" : tab }}>
      {children}
    </PreviewContext.Provider>
  );
}

export function SampleCode() {
  return (
    <svg
      aria-label="Decorative QR preview"
      viewBox="-2 -2 29 29"
      width="168"
      style={{ margin: "18px auto", background: "white", borderRadius: 12 }}
      fill="#101828"
    >
      {[
        [0, 0],
        [18, 0],
        [0, 18],
      ].map(([x, y]) => (
        <g key={x + "-" + y} transform={"translate(" + x + " " + y + ")"}>
          <rect width="7" height="7" rx="1" />
          <rect x="1" y="1" width="5" height="5" fill="white" />
          <rect x="2" y="2" width="3" height="3" />
        </g>
      ))}
      {Array.from({ length: 625 }, (_, i) => {
        const x = i % 25,
          y = Math.floor(i / 25);
        return (x < 8 && (y < 8 || y > 16)) ||
          (x > 16 && y < 8) ||
          Math.sin(i * 63 + i * i) < 0 ? null : (
          <rect key={i} x={x} y={y} width="1" height="1" rx=".16" />
        );
      })}
    </svg>
  );
}

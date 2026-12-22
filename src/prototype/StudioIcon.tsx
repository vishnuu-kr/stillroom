import { motion } from "motion/react";

// Each drawing has an ink outline and a second plate for the selected state.
const plates: Record<string, [string, string]> = {
  Home: ["M3 10 12 3l9 7v9q0 2-2 2H5q-2 0-2-2Z", "M9 21v-7q3-2 6 0v7"],
  Culling: [
    "M8 3H4q-1 0-1 1v4m13-5h4q1 0 1 1v4M3 16v4q0 1 1 1h4m13-5v4q0 1-1 1h-4",
    "m7 12 3.5 3.5L17 8.5",
  ],
  Delivery: [
    "M3 7h18v12q0 2-2 2H5q-2 0-2-2ZM6 3h12",
    "m4 17 5-5 5 5 3-3 4 4M16 10h.2",
  ],
  Studio: [
    "M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3Z",
    "M12 6q1 5 6 6-5 1-6 6-1-5-6-6 5-1 6-6Z",
  ],
  Business: [
    "M5 5h15v16H5q-2 0-2-2V7q0-2 2-2ZM8 5V2h7v3M3 10h17",
    "M8 14h7m-7 3h4",
  ],
  Automations: [
    "M6 8v8m12-8v8M6 12h9q3 0 3-3M3 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0ZM15 19a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z",
    "M3 16h6v6H3ZM15 2h6v6h-6Z",
  ],
  galleries: ["M2 5h16v13H2ZM6 21h15V9", "m3 16 5-5 4 4 2-2 4 4M13 9h.3"],
  manage: [
    "M9 15l6-6M8 10l-3 3a4 4 0 0 0 6 6l3-3",
    "M10 8l3-3a4 4 0 0 1 6 6l-3 3",
  ],
  facematch: [
    "M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5",
    "M8 10v1m8-1v1M9 15q3 3 6 0",
  ],
  event: [
    "M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4ZM15 6v2m0 3v2m0 3v2",
    "M9 9v6m-3-3h6",
  ],
  store: ["M4 8h16l1 13H3ZM8 10V6a4 4 0 0 1 8 0v4", "M9 14q3 4 6 0"],
  lab: [
    "M3 6h9m5 0h4M3 18h9m5 0h4M3 12h3m5 0h10",
    "M12 4h5v4h-5ZM6 10h5v4H6Zm6 6h5v4h-5Z",
  ],
  albums: [
    "M2 4q6-1 10 2 4-3 10-2v15q-6-1-10 2-4-3-10-2ZM12 6v15",
    "M5 8h4v5H5Z",
  ],
  booking: ["M3 5h18v16H3ZM3 10h18M8 3v4m8-4v4", "M7 14h4v3H7Z"],
  invitations: ["M2 9l10-6 10 6v11H2Zm0 0 10 7 10-7", "m3 19 6-5m6 0 6 5"],
  shotlist: ["M8 5H4v16h16V5h-4M8 3h8v4H8Z", "m8 14 3 3 5-6"],
  portfolio: ["M3 4h18v16H3Z", "M3 9h18m-11 0v11M6 6.5h.1"],
  pipeline: [
    "M4 3h16v18H4ZM2 8h4m-4 8h4",
    "M10 10a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0ZM8 17q4-6 9 0",
  ],
  quotes: ["M5 3h14v18l-3-2-4 2-4-2-3 2Z", "M9 8h6m-6 4h6m-6 4h2"],
  contracts: ["M4 4h10M4 9h6M3 20q4-6 5-2t6 1h7", "m10 13 9-10 3 3-10 9-3 1Z"],
  crew: [
    "M3 19q0-6 6-6t6 6M6 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z",
    "M16 5q5 3 0 6m1 3q4 1 4 5",
  ],
  tasks: ["M11 6h10m-10 6h10m-10 6h10", "M3 5l2 2 3-4M3 12h3m-3 6h3"],
  color: ["M3 4h6v14a3 3 0 0 1-6 0ZM9 12l7-7 4 4L9 20", "M15 15h6v6H6m0-4v1"],
  xmp: ["M5 3h10l4 4v14H5ZM14 3v5h5", "m10 12-2 2 2 2m4-4 2 2-2 2"],
  copy: ["M3 15V3h12", "M8 8h13v13H8Z"],
  csv: ["M3 4h18v16H3ZM3 10h18", "M10 10v10m-7-5h18"],
};
export function StudioIcon({ name }: { name: string }) {
  const [ink, detail] = plates[name] || plates.Automations;
  return (
    <svg
      className="studio-icon"
      aria-hidden
      width="17"
      height="17"
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.75"
    >
      <path d={ink} />
      <path d={detail} />
    </svg>
  );
}
export function CursorPill({ group }: { group: string }) {
  return (
    <motion.span
      className="cursor-pill"
      aria-hidden
      layoutId={group}
      transition={{ type: "spring", stiffness: 490, damping: 39, mass: 0.75 }}
    />
  );
}

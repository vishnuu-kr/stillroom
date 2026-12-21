import type { ShootProject, CullingGenre } from "@/types/culling";
import { SAMPLE_SHOOTS } from "@/data/sampleShoots";
import { resolveEffectiveVerdict } from "@/lib/cullingEngine";
export const paths = [
  "M3 10 12 3l9 7v10H3ZM9 20v-7h6v7",
  "M2 6h8l2 3h10l-2 11H4ZM4 5V3h7l2 2h6v2",
  "M3 4h18v16H3ZM3 15l5-5 5 5 3-3 5 5M15 8h1",
  "M3 3h7v8H3ZM14 3h7v5h-7ZM3 15h7v6H3ZM14 12h7v9h-7Z",
  "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6m5-3 3 3 5-6",
  "M4 4h16v16H4ZM8 10c0-2 3-3 4 0 1-3 4-2 4 0 0 2-4 5-4 5s-4-3-4-5Z",
  "M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5m5-6h.1m7.9 0h.1M9 15q3 3 6 0",
  "M2 4q6-1 10 2 4-3 10-2v15q-6-1-10 2-4-3-10-2ZM12 6v15",
  "M3 5h18v16H3ZM3 10h18M8 3v4m8-4v4m-9 7h2m4 0h2",
  "M12 2 22 8l-10 6L2 8ZM2 13l10 6 10-6M2 17l10 6 10-6",
  "M8 7a6 6 0 1 0 .001 12A6 6 0 0 0 8 7Zm8 0a6 6 0 1 0 .001 12A6 6 0 0 0 16 7ZM10 3l2 2 2-2",
  "M12 4a4 4 0 1 0 .001 8A4 4 0 0 0 12 4ZM4 21q0-6 8-6t8 6",
  "M3 8 12 3l9 5v13H3ZM8 10q4 7 8 0",
  "M2 19 9 7l4 7 3-4 6 9ZM17 5h1",
  "M14 2 5 14h6l-1 8 9-13h-6Z",
  "M3 4h18v16H3ZM8 4v16m8-16v16M3 9h5m8 6h5",
];
export function Glyph({ i, size = 20 }: { i: number; size?: number }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={paths[i]} />
    </svg>
  );
}
export function Mark({ size = 32 }: { size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 40 40" width={size} height={size}>
      <rect width="40" height="40" rx="12" fill="#17191c" />
      <g>
        {Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            transform={"rotate(" + i * 60 + " 20 20)"}
            d="M19 6.8Q25 6 30.5 12L23 12 15.5 19Z"
            fill={i === 0 ? "#ffbc57" : "white"}
          />
        ))}
      </g>
    </svg>
  );
}
export const genres = [
  "Weddings & events",
  "Portraits",
  "Commercial & fashion",
  "Travel & street",
  "Sports & action",
  "A little of everything",
];
export const goals = [
  "Going through thousands of photos",
  "Collecting client selections",
  "Delivering event photos",
  "Designing albums",
  "Managing clients and bookings",
  "Running my entire studio",
];
export const verbs = [
  "Review bursts",
  "Prepare a gallery",
  "Open event booth",
  "Design an album",
  "Check bookings",
  "Explore project",
];
export const benefits = [
  "Cull bursts in batches",
  "Prepare full-resolution client copies",
  "Organize private guest collections",
  "Build complete album spreads",
  "Coordinate bookings and crew",
  "Manage unlimited projects",
];
export const preset: CullingGenre[] = [
  "wedding",
  "portrait",
  "portrait",
  "street",
  "balanced",
  "balanced",
];
export const art = (n: number) =>
  n < 0
    ? "/gallery/koma_" + String(-n).padStart(2, "0") + ".webp"
    : "/shoots/" + n + ".jpg";
export const covers = [0, -10, -34, 7, -17, 14];
export const defaults = {
  styles: [] as number[],
  goals: [] as number[],
  brand: "",
  initials: "",
  look: 0,
};
export type Profile = typeof defaults;
export const starter = (style: number): ShootProject => {
  const a = SAMPLE_SHOOTS[0];
  const ids = [
    [0, 22, 1, 2, 3, 5, 4, 23],
    [],
    [-34, -49, -69, -46, -45, -22],
    [7, 6, 8, 10, 9, 11],
    [-17, -9, -19, -58, -71, -62],
    [14, 16, 13, 15, 12, 18],
  ][style];
  const name = [
    "Ananya & Kabir",
    "Portrait study",
    "After hours campaign",
    "Alpine summer",
    "Field day",
    "Tokyo after dark",
  ][style];
  if (style === 1)
    return {
      ...a,
      name,
      frames: a.frames,
      cameraSummary: "Sony A7RV · 85mm GM",
    };
  const id = "collection-" + style;
  const frames = ids.map((n, j) => ({
    ...a.frames[j],
    id: id + "-" + j,
    shootId: id,
    src: art(n),
    thumbSrc: art(n),
    filename: "DSC_0" + (231 + j) + ".JPG",
    title: name + " · " + (j + 1),
    burstGroupId: j < 3 ? id + "-burst" : null,
    burstIndex: j < 3 ? j + 1 : undefined,
    burstSize: j < 3 ? 3 : undefined,
    faceCrop: undefined,
    defects: [],
    aiScore: [96, 65, 44, 89, 58, 90, 83, 38][j],
    aiReason: [
      "Strong detail and balanced light",
      "Check the composition",
      "Soft detail",
      "Even exposure",
      "Review highlights",
      "Clean detail",
      "Good contrast",
      "Low sharpness",
    ][j],
  }));
  return {
    ...a,
    id,
    name,
    genre: preset[style],
    sourceLabel: name,
    frames,
    cameraSummary: "Sony A7RV · 35mm GM",
    createdAt: "2027-01-24T19:00:00+05:30",
  };
};
export const keepers = (a: ShootProject) =>
  a.frames.filter((f) => resolveEffectiveVerdict(f, a.strictness) === "pick");

const paths = {
  plus: "M12 5v14M5 12h14",
  pencil: "M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4",
  check: "M4 12l5 5L20 6",
  play: "M6 4 20 12 6 20Z",
  More: "M4 12h1m6 0h1m6 0h1",
  iris: "M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0M9 2.5l6 10.3M19 5H8M21 14l-5-9M15 21.5 9 11M5 19h11M3 10l5 9",
  Home: "M3 10 12 3l9 7v9q0 2-2 2H5q-2 0-2-2zM9 21v-6a3 3 0 0 1 6 0v6",
  Culling:
    "M8 3H4q-1 0-1 1v4m13-5h4q1 0 1 1v4M3 16v4q0 1 1 1h4m13-5v4q0 1-1 1h-4M7 12l3 3 7-7",
  Delivery: "M3 8h18v11q0 2-2 2H5q-2 0-2-2zM3 9l9 6 9-6M6 8V4h12v4",
  Studio: "M3 6h4l2-3h6l2 3h4v14H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  Business: "M3 7h18v13H3zM8 7V4h8v3M3 12q9 4 18 0M12 13v3",
  Automations: "M3 3h7v7H3zM14 14h7v7h-7zM10 6h5q3 0 3 3v2M14 18H9q-3 0-3-3v-2",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  next: "m9 6 6 6-6 6",
  close: "M6 6l12 12M6 18 18 6",
  bell: "M5 11a7 7 0 0 1 14 0q0 4 2 6H3q2-2 2-6M10 20q2 3 4 0",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  stack: "M4 7h16v14H4zM7 3h10M4 17l5-5 4 4 3-3 4 4",
};
export function icon(name: keyof typeof paths) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d={paths[name]} />
    </svg>
  );
}
export const workspaces = [
  "Home",
  "Culling",
  "Delivery",
  "Studio",
  "Business",
  "Automations",
  "More",
] as const;

import {
  createContext,
  useContext,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Image,
  LayoutPanelLeft,
  PanelsTopLeft,
  Square,
} from "lucide-react";
import { resolveEffectiveVerdict } from "@/lib/cullingEngine";
import type { PhotoFrame, ShootProject } from "@/types/culling";
import { keepers } from "./Identity";
import { usePreview } from "./preview";

export const original = [0, 0, 0, 0, 0];
export function treatment(v = original): CSSProperties {
  const [e, c, w, s, crop] = v;
  return {
    filter:
      "brightness(" +
      (1 + e / 120) +
      ") contrast(" +
      (1 + c / 100) +
      ") sepia(" +
      Math.max(0, w / 110) +
      ") hue-rotate(" +
      Math.min(0, w / 2) +
      "deg) saturate(" +
      (1 + s / 100) +
      ")",
    scale: crop ? String(1 + crop / 100) : undefined,
  };
}
const layouts = ["Panorama", "Folio", "Diptych"];
type Cover = { layout: number; focus: number };
type State = {
  looks: Record<string, number[]>;
  apply: (ids: string[], v: number[]) => void;
  positions: Record<string, number>;
  pick: (project: string, i: number) => void;
  designs: Record<string, Cover>;
  design: (id: string, cover: Cover) => void;
};
const Context = createContext<State | null>(null);
export const usePhotos = () => useContext(Context);
export function PhotoSession({ children }: { children: ReactNode }) {
  const [looks, change] = useState<State["looks"]>({});
  const [positions, move] = useState<State["positions"]>({});
  const [designs, update] = useState<State["designs"]>({});
  return (
    <Context.Provider
      value={{
        looks,
        positions,
        designs,
        apply: (ids, v) =>
          change((prev) => ({
            ...prev,
            ...Object.fromEntries(ids.map((id) => [id, v])),
          })),
        pick: (id, i) => move((prev) => ({ ...prev, [id]: i })),
        design: (id, cover) => update((prev) => ({ ...prev, [id]: cover })),
      }}
    >
      {children}
    </Context.Provider>
  );
}
const empty = { layout: 0, focus: 50 };
export function PrintCover({
  id,
  frames,
  title,
  brand,
  font,
  date,
}: {
  id: string;
  frames: PhotoFrame[];
  title: string;
  brand: string;
  font: string;
  date: string;
}) {
  const { looks, designs } = usePhotos()!;
  const { layout, focus } = designs[id] || empty;
  const type = layout === 2 && frames.length < 2 ? 0 : layout;
  return (
    <section
      className={"print-cover composition-" + type + " " + font.toLowerCase()}
    >
      {frames.slice(0, type === 2 ? 2 : 1).map((f) => (
        <figure key={f.id}>
          <img
            style={{
              ...treatment(looks[f.id]),
              objectPosition: "50% " + focus + "%",
            }}
            src={f.src}
            alt={f.filename}
          />
        </figure>
      ))}
      <div>
        <small>{brand}</small>
        <h2>{title}</h2>
        <span>
          {new Date(date.slice(0, 10) + "T12:00:00").toLocaleDateString(
            "en-GB",
            { day: "numeric", month: "long", year: "numeric" },
          )}
          　·　{frames.length} {frames.length === 1 ? "frame" : "frames"}
        </span>
      </div>
    </section>
  );
}
export function CoverStudio({
  a,
  cover,
  setCover,
  client,
  font,
  typography,
  brand,
  shortlist,
}: {
  a: ShootProject;
  cover: string;
  setCover: (src: string) => void;
  client: () => void;
  font: string;
  typography: (v: string) => void;
  brand: string;
  shortlist: string;
}) {
  const { designs, design, looks } = usePhotos()!;
  const cfg = designs[a.id] || empty;
  const frames = keepers(a),
    ordered = [...frames].sort(
      (x, y) => Number(y.src === cover) - Number(x.src === cover),
    );
  const layout = cfg.layout === 2 && frames.length < 2 ? 0 : cfg.layout;
  return (
    <section className="coverdesigner bookcase">
      <PrintCover
        id={a.id}
        title={a.name}
        frames={ordered}
        date={a.createdAt}
        font={font}
        brand={brand}
      />
      <aside>
        <header>
          <h3>Gallery cover</h3>
          <small>{shortlist}</small>
        </header>
        <div className="cover-options">
          {layouts.map((name, i) => {
            const Icon = [Square, LayoutPanelLeft, PanelsTopLeft][i];
            return (
              <button
                key={name}
                title={
                  i === 2 && frames.length < 2
                    ? "Keep two frames to use this layout"
                    : name
                }
                disabled={i === 2 && frames.length < 2}
                aria-pressed={layout === i}
                onClick={() => design(a.id, { ...cfg, layout: i })}
              >
                <Icon size={17} />
                {name}
              </button>
            );
          })}
        </div>
        <div className="photo-choices">
          {frames.map((f) => (
            <button
              key={f.id}
              aria-pressed={cover === f.src}
              title={f.filename}
              aria-label={"Use " + f.filename}
              onClick={() => setCover(f.src)}
            >
              <img src={f.src} style={treatment(looks[f.id])} alt="" />
            </button>
          ))}
        </div>
        <label>
          Vertical focus
          <input
            type="range"
            aria-label="Vertical focus"
            value={cfg.focus}
            onChange={(e) => design(a.id, { ...cfg, focus: +e.target.value })}
            onDoubleClick={() => design(a.id, { ...cfg, focus: 50 })}
          />
        </label>
        <label>
          Typography
          <select
            aria-label="Cover typography"
            value={font}
            onChange={(e) => typography(e.target.value)}
          >
            <option>Editorial</option>
            <option>Modern</option>
          </select>
        </label>
        <button className="solid" onClick={client}>
          Client preview <ArrowRight size={15} />
        </button>
      </aside>
    </section>
  );
}
export function ContactSheet({
  a,
  cover,
  setCover,
  edit,
  showProof,
}: {
  a: ShootProject;
  cover: string;
  setCover: (s: string) => void;
  edit: () => void;
  showProof: () => void;
}) {
  const { looks, positions, pick } = usePhotos()!;
  const preview = usePreview();
  const [filter, set] = useState("all");
  const options = ["all", "pick", "review", "reject"];
  const verdict = (f: PhotoFrame) => resolveEffectiveVerdict(f, a.strictness);
  const group = (f: PhotoFrame) =>
    verdict(f) === "unflagged" ? "review" : verdict(f);
  const items = a.frames.filter((f) => filter === "all" || group(f) === filter);
  const selected = a.frames[positions[a.id] ?? 0];
  const frame = items.includes(selected) ? selected : items[0];
  const select = (f: PhotoFrame) => pick(a.id, a.frames.indexOf(f));
  const step = (n: number) =>
    select(items[(items.indexOf(frame) + n + items.length) % items.length]);
  const isCover = frame && frame.src === cover;
  return (
    <section
      className="contact-work"
      aria-label="Project contact sheet"
      onKeyDown={(e) => {
        if (frame && ["ArrowRight", "ArrowLeft"].includes(e.key)) {
          e.preventDefault();
          step(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
    >
      <header>
        {options.map((v, i) => {
          const pool = a.frames.filter((f) => !i || group(f) === v);
          return (
            <button
              key={v}
              disabled={!pool.length}
              aria-pressed={filter === v}
              onClick={() => {
                set(v);
                if (!pool.includes(frame)) select(pool[0]);
              }}
            >
              {["All", "Keepers", "Review", "Culled"][i]} <b>{pool.length}</b>
            </button>
          );
        })}
      </header>
      {frame ? (
        <>
          <div className="proof-photo">
            <img
              key={frame.id}
              alt={frame.filename}
              src={frame.src}
              style={treatment(looks[frame.id])}
            />
            <div className="proof-meta">
              <span>{frame.filename}</span>
              <span>
                {items.indexOf(frame) + 1} / {items.length}
              </span>
            </div>
            <footer>
              <button
                onClick={() => {
                  select(frame);
                  edit();
                }}
              >
                Edit frame <ArrowRight size={14} />
              </button>
              {group(frame) === "pick" && (
                <button
                  onClick={() => {
                    if (isCover) showProof();
                    else {
                      setCover(frame.src);
                      preview?.notice("Cover selected · Ready in Delivery");
                    }
                  }}
                >
                  {isCover ? <Check size={15} /> : <Image size={15} />}
                  {isCover ? "Preview gallery" : "Set as cover"}
                </button>
              )}
            </footer>
            {items.length > 1 && (
              <>
                <button aria-label="Previous photo" onClick={() => step(-1)}>
                  <ChevronLeft />
                </button>
                <button aria-label="Next photo" onClick={() => step(1)}>
                  <ChevronRight />
                </button>
              </>
            )}
          </div>
          <div className="proof-strip">
            {items.map((f) => (
              <button
                key={f.id}
                title={f.filename}
                aria-label={"Select " + f.filename}
                aria-pressed={frame === f}
                ref={(el) => {
                  if (el && frame === f && el.parentElement) {
                    const strip = el.parentElement;
                    strip.scrollLeft =
                      el.offsetLeft - (strip.clientWidth - el.clientWidth) / 2;
                  }
                }}
                onClick={() => select(f)}
              >
                <img alt="" src={f.src} style={treatment(looks[f.id])} />
                <i className={group(f)} />
              </button>
            ))}
          </div>
        </>
      ) : (
        <button onClick={() => set("all")}>Show all frames</button>
      )}
    </section>
  );
}

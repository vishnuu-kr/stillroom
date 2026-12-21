import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  FolderPlus,
  Home,
  Layers,
  Plus,
  Search,
  ShieldCheck,
} from "lucide-react";
import { computeShootTelemetry, contactFrames } from "@/lib/cullingEngine";
import type { ShootProject, CullingGenre } from "@/types/culling";
import { SAMPLE_SHOOTS } from "@/data/sampleShoots";
import { verbs, type Profile } from "./Identity";

export type RollControls = {
  genre: CullingGenre;
  strict: number;
  hint: string;
  setGenre: (v: CullingGenre) => void;
  setStrict: (v: number) => void;
  proofing: number;
  quotes: number;
  tour: () => void;
  trySample: () => void;
};
export function Rolls({
  controls: c,
  shoots,
  project,
  review,
  exporter,
  show,
  go,
  slots,
  p,
  launch,
}: {
  controls: RollControls;
  shoots: ShootProject[];
  project: (a: ShootProject) => void;
  review: (a: ShootProject) => void;
  exporter: (a: ShootProject) => void;
  show: (s: string) => void;
  go: (page: string, tab?: string) => void;
  slots: number;
  p: Profile;
  launch: (i: number) => void;
}) {
  const [term, search] = useState(""),
    [filter, set] = useState(0),
    [drag, over] = useState(false);
  const list = shoots.filter(
    (x) =>
      [x.name, x.cameraSummary, x.genre]
        .join(" ")
        .toLowerCase()
        .includes(term.trim().toLowerCase()) &&
      (!filter ||
        x.status ===
          ["", "needs_review", "ready_to_export", "exported"][filter]),
  );
  const add = () => show("Import shoot");
  const goal = p.goals[0];
  return (
    <main className="legacy-home">
      <section className="legacy-hero">
        <h1>
          Your best frames, <em>without the busywork.</em>
        </h1>
        <p>Review a burst, choose your keepers and prepare a gallery.</p>
        <div className="legacy-pulses">
          {goal !== undefined && (
            <button onClick={() => launch(goal)}>
              <ArrowRight size={13} />
              {verbs[goal]}
            </button>
          )}
          <button onClick={() => go("Delivery", "galleries")}>
            <i className="blue" />
            {c.proofing} Proofing {c.proofing === 1 ? "Gallery" : "Galleries"}
          </button>
          <button onClick={() => go("Studio", "booking")}>
            <i className="amber" />
            {slots} Studio Slots
          </button>
          <button onClick={() => go("Business", "quotes")}>
            <i className="green" />
            {c.quotes} Open {c.quotes === 1 ? "Quote" : "Quotes"}
          </button>
        </div>
      </section>
      <section className="legacy-ingest">
        <div className="legacy-ingest-head">
          <span>FIRST PASS</span>
          <b>
            <ShieldCheck size={14} />
            100% On-Device · Zero Uploads
          </b>
        </div>
        <div className="sample-start">
          <button className="sample-launch" onClick={c.trySample}>
            <span aria-hidden="true">
              {SAMPLE_SHOOTS[0].frames.slice(0, 2).map((frame) => (
                <img key={frame.id} src={frame.thumbSrc} alt="" />
              ))}
            </span>
            Try a sample shoot <ArrowRight size={17} />
          </button>
          <button
            className={"legacy-dropzone" + (drag ? " is-dragging" : "")}
            onClick={add}
            onDragOver={(e) => {
              e.preventDefault();
              over(true);
            }}
            onDragLeave={() => over(false)}
            onDrop={(e) => {
              e.preventDefault();
              over(false);
              add();
            }}
          >
            <FolderPlus size={17} />
            {drag ? "Release to preview an import" : "Choose a sample shoot"}
          </button>
        </div>
        <div className="legacy-controls">
          <div className="legacy-genres">
            {(["balanced", "portrait", "wedding", "street"] as const).map(
              (g) => (
                <button
                  aria-pressed={g === c.genre}
                  className={g === c.genre ? "selected" : ""}
                  key={g}
                  onClick={() => c.setGenre(g)}
                >
                  {g}
                </button>
              ),
            )}
          </div>
          <label className="legacy-strictness">
            Strictness <b>{c.strict}%</b>
            <input
              type="range"
              aria-label="Strictness"
              value={c.strict}
              onChange={(e) => c.setStrict(+e.target.value)}
            />
          </label>
        </div>
        <p className="legacy-hint">{c.hint}</p>
      </section>
      <section className="legacy-recent">
        <div className="legacy-section-head">
          <h2>
            Recent shoots <small>{list.length}</small>
          </h2>
          <label>
            <Search size={14} />
            <input
              aria-label="Search shoots"
              value={term}
              onChange={(e) => search(e.target.value)}
              placeholder="Search shoots, cameras..."
            />
          </label>
        </div>
        {!list.length && (
          <div className="noitems">
            <svg
              aria-hidden="true"
              width="92"
              viewBox="0 0 100 74"
              fill="var(--panel)"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            >
              <rect
                x="12"
                y="16"
                width="52"
                height="42"
                rx="5"
                transform="rotate(-12 38 37)"
                fill="var(--blue)"
              />
              <rect x="29" y="10" width="55" height="46" rx="5" />
              <path d="m35 45 13-16 11 11 5-5 13 12H35Z" fill="var(--blue)" />
              <circle cx="68" cy="23" r="5" fill="#ffc165" stroke="none" />
              <circle cx="76" cy="51" r="12" />
              <path d="m85 60 9 9" strokeLinecap="round" strokeWidth="4" />
            </svg>
            <strong>
              {term.trim()
                ? "No shoots match your search."
                : "No shoots in this view yet."}
            </strong>
            <button
              onClick={() => {
                search("");
                set(0);
              }}
            >
              Clear filters
            </button>
          </div>
        )}
        <div className="legacy-shoot-grid">
          {list.map((x) => {
            const t = computeShootTelemetry(x),
              ready = x.status !== "needs_review";
            const photos = contactFrames(x.frames);
            return (
              <article className="legacy-shoot-card" key={x.id}>
                <button
                  className="legacy-contact"
                  aria-label={"View project " + x.name}
                  onClick={() => project(x)}
                >
                  {photos.map((f) => (
                    <img key={f.id} src={f.thumbSrc} alt="" />
                  ))}
                  {x.frames.some((f) => f.burstGroupId) && (
                    <span>
                      <Layers size={11} />
                      Bursts
                    </span>
                  )}
                </button>
                <div className="legacy-card-meta">
                  <span className={ready ? "ready" : "needs"}>
                    {ready && <CheckCircle2 size={12} />}
                    {x.status === "exported"
                      ? "Exported"
                      : ready
                        ? "Ready to Export"
                        : "Needs Review"}
                  </span>
                  <small>{x.genre}</small>
                </div>
                <button
                  className="legacy-shoot-title"
                  onClick={() => project(x)}
                >
                  {x.name}
                </button>
                <p>
                  {x.cameraSummary.replace(/ · \d+ frames$/, "")} · {t.total}{" "}
                  frames
                </p>
                <div className="legacy-keepers">
                  <b>
                    {t.kept} {t.kept === 1 ? "keeper" : "keepers"}
                  </b>
                  <span>
                    {t.review + t.unflagged} review · {t.rejected} culled
                  </span>
                </div>
                <div className="legacy-progress" aria-hidden="true">
                  <i style={{ width: (t.kept / t.total) * 100 + "%" }} />
                  <i
                    style={{
                      width: ((t.review + t.unflagged) / t.total) * 100 + "%",
                    }}
                  />
                </div>
                <footer>
                  <button onClick={() => review(x)}>
                    Open Room <ArrowRight size={14} />
                  </button>
                  <button onClick={() => exporter(x)}>Export XMP</button>
                </footer>
              </article>
            );
          })}
        </div>
      </section>
      <nav className="legacy-dock" aria-label="Shoot filters">
        {["All Rolls", "Needs Review", "Ready", "Exported"].map((v, i) => (
          <button
            key={v}
            className={filter === i ? "active" : ""}
            aria-pressed={i === filter}
            onClick={() => set(i)}
          >
            {!i && <Home size={13} fill="currentColor" />}
            {v}
          </button>
        ))}
        <button onClick={c.tour}>Tour</button>
        <button
          aria-label="Choose a sample shoot"
          title="Preview import"
          className="dock-plus"
          onClick={add}
        >
          <Plus size={17} />
        </button>
      </nav>
    </main>
  );
}

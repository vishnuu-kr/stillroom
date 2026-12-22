import { WorkspaceHeading } from "./WorkspaceHeading";
import { Mark as StudioMark } from "./Identity";
import { MoreMenu } from "./MoreMenu";
import { EmptyState } from "./EmptyState";
import {Label} from "./Pilot";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  computeShootTelemetry,
  contactFrames,
  resolveEffectiveVerdict,
} from "@/lib/cullingEngine";
import type { ShootProject, CullingGenre, AiVerdict } from "@/types/culling";
import type { Profile } from "./Identity";
import "./culling-v2.css";

const paths = {
  play: "M5 3l15 9L5 21Z",
  folder: "M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2zM9 13h6m-3-3v6",
  filter:
    "M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2",
  check: "M4 12l5 5L20 6",
  back: "M20 12H4m7-7-7 7 7 7",
  undo: "M8 4 2 10l6 6M3 10h11q7 0 7 8",
  More: "M4 12h1m6 0h1m6 0h1",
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
function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d={paths[name]} />
    </svg>
  );
}
function Panel({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="head">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function shootTitle(s: ShootProject) {
  return s.name
    .replace(" · Blink & Focus Check", "")
    .replace(/ Street Walk$| Archive Roll$/, "");
}
function covers(s: ShootProject) {
  const frames = s.frames;
  if (frames[0]?.src.includes("/burst/") && frames.length >= 4)
    return [frames[0], frames[3], frames[1]];
  if (frames[0]?.src.endsWith("koma_05.webp") && frames.length >= 4)
    return [frames[0], frames[3], frames[2]];
  if (frames[0]?.src.endsWith("koma_01.webp") && frames.length >= 4)
    return [frames[0], frames[3], frames[1]];
  return contactFrames(frames);
}
const workspaces = [
  "Home",
  "Culling",
  "Delivery",
  "Studio",
  "Business",
  "Automations",
  "More",
] as const;
const filters = [
  "All shoots",
  "Needs review",
  "Ready to export",
  "Exported",
] as const;
const compactFilters = {
  "All shoots": "All",
  "Needs review": "Review",
  "Ready to export": "Ready",
  Exported: "Exported",
};
const labels = {
  pick: "Keeper",
  reject: "Culled",
  review: "To review",
  unflagged: "To review",
};
const codes = { pick: "K", reject: "X", review: "R", unflagged: "R" };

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
  review,
  show,
  go,
  slots,
  p,
}: {
  controls: RollControls;
  shoots: ShootProject[];
  review: (s: ShootProject) => void;
  show: (s: string) => void;
  go: (page: string, tab?: string) => void;
  slots: number;
  p: Profile;
}) {
  const [term, search] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All shoots");
  const [panel, setPanel] = useState("");
  const [genre, setGenre] = useState(c.genre);
  const [strict, setStrict] = useState(c.strict);
  const input = useRef<HTMLInputElement>(null);
  const telemetry = useMemo(
    () => new Map(shoots.map((s) => [s, computeShootTelemetry(s)])),
    [shoots],
  );
  function pending(s: ShootProject) {
    const stats = telemetry.get(s)!;
    return stats.review + stats.unflagged;
  }
  const query = term.trim().toLowerCase();
  const matches = shoots.filter((s) =>
    [s.name, s.cameraSummary, s.genre].join(" ").toLowerCase().includes(query),
  );
  const groups = {
    "All shoots": matches,
    "Needs review": matches.filter((s) => pending(s) > 0),
    "Ready to export": matches.filter((s) => !pending(s) && s.status !== "exported"),
    Exported: matches.filter((s) => s.status === "exported"),
  };
  const list = groups[filter];
  const shoot = shoots.find((s) => pending(s)) || shoots[0];
  const stats = telemetry.get(shoot)!;
  const left = stats.review + stats.unflagged;
  const progressWidth = ((stats.total - left) / Math.max(stats.total, 1)) * 100 + "%";
  const add = () => show("Import shoot");
  const close = () => setPanel("");
  const openSettings = () => {
    setGenre(c.genre);
    setStrict(c.strict);
    setPanel("First pass settings");
  };
  return (
    <div
      className="cull-v2"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (!panel) add();
      }}
    >
      <header>
        <button className="logo" onClick={() => go("Today")}>
          <StudioMark />
          StillRoom
        </button>
        <nav aria-label="Workspaces">
          {workspaces.map((name) => (
            <button
              key={name}
              aria-current={name === "Culling" ? "page" : undefined}
              onClick={() => {
                if (name === "More") setPanel("More");
                else if (name === "Culling") window.scrollTo(0, 0);
                else if (name === "Home") go("Today");
                else if (name === "Delivery" && p.goals[0] === 2)
                  go(name, "event");
                else if (name === "Studio" && p.goals[0] === 3)
                  go(name, "albums");
                else go(name);
              }}
            >
              <Icon name={name} />
              <Label name={name}/>
            </button>
          ))}
        </nav>
        <div className="tools">
          <button aria-label="Search" onClick={() => input.current?.focus()}>
            <Icon name="search" />
          </button>
          <button
            aria-label="Notifications"
            onClick={() => setPanel("Notifications")}
          >
            <Icon name="bell" />
          </button>
          <button
            className="avatar"
            aria-label="Settings"
            onClick={() => show("Settings")}
          >
            {(p.initials || p.brand.trim()[0] || "S").slice(0, 2).toUpperCase()}
          </button>
        </div>
      </header>
      <div className="sky" />
      <main>
        <WorkspaceHeading
          title={<>Find your <em>keepers.</em></>}
          detail={shoots.length + (shoots.length === 1 ? " shoot" : " shoots") + " · " +
            shoots.reduce((sum, item) => sum + item.frames.length, 0) + " frames"}
          art="/culling/inspector.png"
        />
        <section className="resume-shoot">
          <button
            className="fan"
            aria-label={"Review " + shoot.name}
            onClick={() => review(shoot)}
          >
            {covers(shoot)
              .reverse()
              .map((f) => (
                <img key={f.id} src={f.thumbSrc} alt="" />
              ))}
          </button>
          <div className="info">
            <span>
              <Icon name={left ? "clock" : "check"} />
              {left ? "Continue review" : "Review complete"}
            </span>
            <h2>{shootTitle(shoot)}</h2>
            <p>
              {stats.total} {stats.total === 1 ? "frame" : "frames"} · {stats.kept} {stats.kept === 1 ? "keeper" : "keepers"}
            </p>
            <div className="compact-progress" role="progressbar" aria-label="Frames reviewed"
              aria-valuenow={stats.total - left} aria-valuemax={stats.total}>
              <i style={{ width: progressWidth }} />
            </div>
          </div>
          <div className="progress">
            <small>
              <b>
                {stats.total - left} of {stats.total}
              </b>{" "}
              reviewed
            </small>
            <div className="track" role="progressbar" aria-label="Frames reviewed"
              aria-valuenow={stats.total - left} aria-valuemax={stats.total}>
              <i style={{ width: progressWidth }} />
            </div>
          </div>
          <button className="primary" onClick={() => review(shoot)}>
            {left
              ? "Review " + left + " frame" + (left === 1 ? "" : "s")
              : "View selection"}
            <Icon name="arrow" />
          </button>
        </section>
        <div className="bar">
          <h2>Shoot library</h2>
          <label>
            <Icon name="search" />
            <input
              ref={input}
              type="search"
              value={term}
              onChange={(e) => search(e.target.value)}
              placeholder="Search shoots"
              aria-label="Search shoots"
            />
          </label>
          <button className="primary" onClick={add}>
            <Icon name="folder" /> New shoot
          </button>
        </div>
        <div className="shoot-filters" role="group" aria-label="Filter shoots">
          {filters.map((name) => (
            <button key={name} aria-pressed={filter === name}
              aria-label={name + ", " + groups[name].length}
              onClick={() => setFilter(name)}>
              <span>{name}</span>
              <span className="compact">{compactFilters[name]}</span>
              <b>{groups[name].length}</b>
            </button>
          ))}
        </div>
        <div className="sr-only" role="status">{list.length} matching shoots</div>
        <div className="shoot-list">
          {list.map((s) => {
            const t = telemetry.get(s)!,
              count = t.review + t.unflagged;
            return (
              <button
                className="shoot-tile"
                key={s.id}
                title={s.name}
                onClick={() => review(s)}
              >
                <span className="mosaic">
                  {covers(s).map((f) => (
                    <img key={f.id} src={f.thumbSrc} alt="" />
                  ))}
                  <span className="badge">
                    <Icon name="stack" />
                    {t.total} frames
                  </span>
                </span>
                <span className="meta">
                  <span>
                    <strong>{shootTitle(s)}</strong>
                    <small>
                      {t.kept} {t.kept === 1 ? "keeper" : "keepers"} ·{" "}
                      <span className={count ? "" : "ready"}>
                        {count
                          ? count + " to review"
                          : s.status === "exported"
                            ? "Exported"
                            : "Ready to export"}
                      </span>
                    </small>
                  </span>
                  <Icon name="arrow" />
                </span>
              </button>
            );
          })}
          {!list.length && (
            <EmptyState kind="photos" title={query ? "No matching shoots" : "No shoots in “" + filter + "”"}
              hint="Clear the search and filters to see the whole library.">
              <button
                className="white"
                onClick={() => {
                  input.current?.focus();
                  search("");
                  setFilter("All shoots");
                }}
              >
                Clear filters
              </button>
            </EmptyState>
          )}
        </div>
        <div className="links">
          <button className="sample-launch" onClick={c.trySample}>
            <Icon name="stack" />
            Try a sample shoot
          </button>
          <button onClick={openSettings}>
            <Icon name="filter" />
            First pass settings
          </button>
          <button onClick={c.tour}>
            <Icon name="play" />
            Tour
          </button>
        </div>
      </main>
      {panel && (
        <Panel title={panel} close={close}>
          {panel === "More" &&
            <MoreMenu go={go} />}
          {panel === "Notifications" && (
            <>
              {shoots
                .filter((s) => pending(s))
                .map((s) => (
                  <button
                    key={s.id}
                    className="choice"
                    onClick={() => {
                      close();
                      review(s);
                    }}
                  >
                    {shootTitle(s)} · {pending(s)} to review
                    <Icon name="next" />
                  </button>
                ))}
              <button
                className="choice"
                onClick={() => go("Delivery", "galleries")}
              >
                Proofing galleries · {c.proofing}
                <Icon name="next" />
              </button>
              <button
                className="choice"
                onClick={() => go("Studio", "booking")}
              >
                Studio slots · {slots}
                <Icon name="next" />
              </button>
              <button
                className="choice"
                onClick={() => go("Business", "quotes")}
              >
                Open quotes · {c.quotes}
                <Icon name="next" />
              </button>
            </>
          )}
          {panel === "First pass settings" && (
            <>
              <p>Defaults for your next sample shoot.</p>
              <label>
                Style
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value as CullingGenre)}
                >
                  {["balanced", "portrait", "street", "wedding"].map((g) => (
                    <option key={g} value={g}>
                      {g[0].toUpperCase() + g.slice(1)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Strictness · {strict}%
                <input
                  aria-label="Strictness"
                  type="range"
                  value={strict}
                  onChange={(e) => setStrict(+e.target.value)}
                />
              </label>
              <button
                className="primary"
                onClick={() => {
                  c.setGenre(genre);
                  c.setStrict(strict);
                  close();
                }}
              >
                Save settings
              </button>
            </>
          )}
        </Panel>
      )}
    </div>
  );
}
export function FrameReview({
  autoAdvance,
  shoot,
  previous,
  undo,
  decide,
  exit,
  project,
  advanced,
  exportShoot,
  deliver,
}: {
  shoot: ShootProject;
  autoAdvance: boolean;
  previous?: ShootProject;
  undo: () => void;
  decide: (id: string, v: AiVerdict) => void;
  exit: () => void;
  project: () => void;
  advanced: () => void;
  exportShoot: () => void;
  deliver: () => void;
}) {
  const frames = shoot.frames;
  const verdicts = frames.map((f) =>
    resolveEffectiveVerdict(f, shoot.strictness),
  );
  const waiting = verdicts.map((v) => v === "review" || v === "unflagged");
  const [index, setIndex] = useState(() => Math.max(0, waiting.indexOf(true)));
  const [compare, setCompare] = useState(true);
  const [zoom, setZoom] = useState("");
  const [panel, setPanel] = useState("");
  const current = frames[index];
  const stats = computeShootTelemetry(shoot);
  const left = stats.review + stats.unflagged;
  const [manual, setManual] = useState<number | null>(null);
  const automatic = frames.findIndex(
    (f, i) =>
      verdicts[i] === "pick" && i !== index && f.src !== current.src &&
      !!current.burstGroupId &&
      f.burstGroupId === current.burstGroupId,
  );
  const reference = manual ?? automatic;
  function toggleCompare() {
    setZoom("");
    if (reference < 0) setPanel("Choose a reference");
    else setCompare(!compare);
  }
  const paired = compare && reference >= 0;
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(""), 2200);
    return () => window.clearTimeout(timer);
  }, [feedback]);
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const rail = strip.current;
    if (!rail) return;
    const reveal = () => {
      const frame = rail.children[index]?.getBoundingClientRect();
      const bounds = rail.getBoundingClientRect();
      if (frame && (frame.left < bounds.left || frame.right > bounds.right))
        rail.scrollLeft += frame.left - bounds.left + (frame.width - bounds.width) / 2;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [index]);
  const close = () => setPanel("");
  function move(i: number) {
    setZoom("");
    setManual(null);
    setIndex((i + frames.length) % frames.length);
  }
  function revert() {
    if (!previous) return;
    const changed = frames.findIndex(
      (f, i) => previous.frames[i]?.manualVerdict !== f.manualVerdict,
    );
    if (changed !== -1) move(changed);
    setFeedback("Last change undone");
    close();
    undo();
  }
  function choose(v: AiVerdict) {
    if (verdicts[index] !== v) decide(current.id, v);
    const result = v === "pick" ? "kept" : v === "reject" ? "culled" : "set aside";
    setFeedback("Frame " + (index + 1) + " " + result);
    if (!autoAdvance) return;
    const next = waiting.findIndex((pending, i) => pending && i > index);
    const first = waiting.findIndex((pending, i) => pending && i !== index);
    if (next !== -1 || first !== -1) move(next === -1 ? first : next);
    else if (v === "review") setPanel("Saved for later");
    else if (waiting[index]) setPanel("Review complete");
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]") || e.altKey) return;
      const k = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey) {
        if (k === "z") {
          e.preventDefault();
          revert();
        }
        return;
      }
      if (e.repeat) return;
      if (k === "arrowleft" || k === "arrowright") {
        e.preventDefault();
        move(index + (k === "arrowleft" ? -1 : 1));
      }
      if (k === "p") choose("pick");
      if (k === "x") choose("reject");
      if (k === "r") choose("review");
      if (k === "c" && frames.length > 1) toggleCompare();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function shot(i: number) {
    const f = frames[i];
    return (
      <button
        key={f.id}
        className={"shot" + (zoom === f.id ? " zoom" : "")}
        onClick={() => setZoom(zoom === f.id ? "" : f.id)}
        aria-label={`Zoom frame ${i + 1}, ${labels[verdicts[i]]}, ${i === index ? "deciding on this frame" : "reference"}`}
        aria-pressed={zoom === f.id}
      >
        <img src={f.src} alt={f.title} />
        {paired && (
          <span className="frame-role">{i === index ? "Rating frame" : "Reference"} {i + 1}</span>
        )}
        <span className="badge">
          {labels[verdicts[i]]} · {i + 1}
        </span>
      </button>
    );
  }
  return (
    <div className="cull-v2">
      <section className="review-room">
        <div className="head">
          <button onClick={exit}>
            <Icon name="back" /> Library
          </button>
          <button
            className="project-menu"
            aria-label="Shoot tools"
            onClick={() => setPanel("Shoot tools")}
          >
            <h2>{shootTitle(shoot)}</h2>
            <span>Shoot tools</span>
            <Icon name="next" />
          </button>
          <button
            disabled={frames.length < 2}
            onClick={toggleCompare}
          >
            {paired ? "Single" : "Compare"}
          </button>
        </div>
        <div className={"pair" + (paired ? "" : " single")}>
          {paired && shot(reference)}
          {shot(index)}
        </div>
        <footer>
          <button aria-label="Previous frame" aria-keyshortcuts="ArrowLeft" onClick={() => move(index - 1)}>
            <Icon name="back" />
          </button>
          <p aria-live="polite">
            <strong>Frame {index + 1} of {frames.length}</strong>
            <span>{feedback || (stats.kept + " kept · " + (left ? left + " left" : "Review complete"))}</span>
          </p>
          <button aria-label="Next frame" aria-keyshortcuts="ArrowRight" onClick={() => move(index + 1)}>
            <Icon name="arrow" />
          </button>
        </footer>
        <div className="controls">
          <button disabled={!previous} onClick={revert} aria-label="Undo" title="Undo last change" aria-keyshortcuts="Control+Z Meta+Z">
            <Icon name="undo" />
          </button>
          <button aria-keyshortcuts="X" aria-pressed={verdicts[index] === "reject"} onClick={() => choose("reject")}>
            <Icon name="close" /> Cull <kbd>X</kbd>
          </button>
          <button aria-keyshortcuts="R" aria-pressed={verdicts[index] === "review"} onClick={() => choose("review")}>
            Review later <kbd>R</kbd>
          </button>
          <button className="keep" aria-keyshortcuts="P" aria-pressed={verdicts[index] === "pick"} onClick={() => choose("pick")}>
            <Icon name="check" /> Keep <kbd>P</kbd>
          </button>
        </div>
        <div className="strip" ref={strip}>
          {frames.map((f, i) => (
            <button
              key={f.id}
              onClick={() => move(i)}
              aria-label={"Frame " + (i + 1) + ", " + labels[verdicts[i]]}
              aria-pressed={index === i}
              className={index === i ? "sel" : ""}
            >
              <img alt="" src={f.thumbSrc} />
              <span className={codes[verdicts[i]]}>
                {
                  { pick: "✓", reject: "×", review: "•", unflagged: "•" }[
                    verdicts[i]
                  ]
                }
              </span>
            </button>
          ))}
        </div>
      </section>
      {panel && (
        <Panel title={panel} close={close}>
          {panel === "Choose a reference" ? (
            <>
              <p>Choose a photo to compare with frame {index + 1}. Only frame {index + 1} will be rated.</p>
              <div className="reference-list">
                {frames.map((frame, i) => i !== index && (
                  <button key={frame.id} onClick={() => {
                    setManual(i);
                    setCompare(true);
                    close();
                  }}>
                    <img src={frame.thumbSrc} alt="" />
                    Frame {i + 1}
                  </button>
                ))}
              </div>
            </>
          ) : panel === "Shoot tools" ? (
            <>
              <p>{shoot.cameraSummary}</p>
              <button className="choice" onClick={project}>
                Open project
                <Icon name="next" />
              </button>
              <button className="choice" onClick={advanced}>
                Advanced review
                <Icon name="next" />
              </button>
              <button
                className="choice"
                onClick={() => {
                  close();
                  exportShoot();
                }}
              >
                Export XMP
                <Icon name="next" />
              </button>
              {stats.kept > 0 && (
                <button className="choice" onClick={deliver}>
                  Prepare gallery
                  <Icon name="next" />
                </button>
              )}
            </>
          ) : (
            <>
              <p>
                {left
                  ? "Frame " + (index + 1) + " will be here when you return."
                  : !stats.kept ? "No keepers yet. Check your selection to bring a frame back."
                  : stats.kept +
                    (stats.kept === 1 ? " keeper from " : " keepers from ") +
                    stats.total +
                    " frames in " +
                    shootTitle(shoot) +
                    "."}
              </p>
              {!left && stats.kept > 0 && (
                <div className="keeper-strip" aria-hidden="true">
                  {shoot.frames.filter(f => resolveEffectiveVerdict(f, shoot.strictness) === "pick")
                    .slice(0, 5).map(f => <img key={f.id} src={f.thumbSrc} alt="" />)}
                </div>
              )}
              <button className="primary" onClick={exit}>
                Back to library
              </button>
              <button className="choice" onClick={close}>
                Check selection
              </button>
              {!left && stats.kept > 0 && (
                <button className="choice" onClick={deliver}>
                  Prepare gallery
                  <Icon name="next" />
                </button>
              )}
              <button className="choice" disabled={!previous} onClick={revert}>
                Undo
                <Icon name="undo" />
              </button>
            </>
          )}
        </Panel>
      )}
    </div>
  );
}

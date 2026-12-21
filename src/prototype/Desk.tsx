import { StudioIcon, CursorPill } from "./StudioIcon";
import {
  ContactSheet,
  CoverStudio,
  usePhotos,
  treatment,
  original,
} from "./Photography";
import { Rolls, type RollControls } from "./Rolls";
import { Command, Volume2, VolumeX } from "lucide-react";
import { useState, useEffect, type ReactNode } from "react";
import {
  ArrowRight,
  Plus,
  Sun,
  Moon,
  ChevronRight,
  Play,
  Pause,
  Undo2,
} from "lucide-react";
import { Glyph, Mark, keepers, verbs, art, type Profile } from "./Identity";
import type { ShootProject } from "@/types/culling";
import type { BookingSlot } from "@/types/studio";
import { computeShootTelemetry, contactFrames } from "@/lib/cullingEngine";
type Go = (page: string, tab?: string) => void;
const sections = [
  "Home",
  "Culling",
  "Delivery",
  "Studio",
  "Business",
  "Automations",
];
const jumps = [
  ["Culling", ""],
  ["Delivery", "galleries"],
  ["Delivery", "event"],
  ["Studio", "albums"],
  ["Studio", "booking"],
  ["Project", ""],
];
const subnav = [
  ["Galleries", "Delivery", "galleries"],
  ["Guest matching", "Delivery", "facematch"],
  ["Event booth", "Delivery", "event"],
  ["Albums", "Studio", "albums"],
  ["Print store", "Delivery", "store"],
  ["Watermark & FTP", "Delivery", "lab"],
  ["Clients", "Business", "pipeline"],
  ["Calendar", "Studio", "booking"],
  ["Invitations", "Studio", "invitations"],
  ["Shot lists", "Studio", "shotlist"],
  ["Portfolio", "Studio", "portfolio"],
  ["Quotes", "Business", "quotes"],
  ["Contracts", "Business", "contracts"],
  ["Crew & finance", "Business", "crew"],
  ["Tasks & expenses", "Business", "tasks"],
  ["Workflows", "Automations", ""],
  ["Color lab", "Automations", "color"],
];
export function Desk({
  bookMode,
  shortlist,
  switchBook,
  controls,
  p,
  page,
  tab,
  go,
  shoots,
  a,
  select,
  review,
  exporter,
  show,
  theme,
  dark,
  pro,
  slots,
  schedule,
  children,
  cover,
  setCover,
  client,
  font,
  typography,
  progress,
}: {
  bookMode: boolean;
  shortlist: number;
  switchBook: (v: boolean) => void;
  controls: RollControls;
  p: Profile;
  page: string;
  tab: string;
  go: Go;
  shoots: ShootProject[];
  a: ShootProject;
  select: (id: string) => void;
  review: (a: ShootProject, m?: "grid" | "loupe") => void;
  exporter: (a: ShootProject) => void;
  show: (s: string) => void;
  theme: () => void;
  dark: boolean;
  pro: boolean;
  slots: BookingSlot[];
  schedule: (id: string) => void;
  children: ReactNode;
  cover: string;
  setCover: (s: string) => void;
  client: () => void;
  font: string;
  typography: (v: string) => void;
  progress: string[];
}) {
  const [sound, mute] = useState(true);
  const area =
    page === "Today" ? 0 : page === "Project" ? 1 : sections.indexOf(page);
  const order = [...new Set([...p.goals, 5, 0, 1, 2, 3, 4])];
  const launch = (v: number) =>
    v === 0 ? review(a) : go(jumps[v][0], jumps[v][1]);
  const picks = keepers(a),
    t = computeShootTelemetry(a);
  const project = (x: ShootProject) => {
    select(x.id);
    go("Project");
  };
  const heading = (title: ReactNode) => (
    <div className="titleline">
      <h1>{title}</h1>
      <button className="solid" onClick={() => show("Import shoot")}>
        <Plus />
        Choose a sample shoot
      </button>
    </div>
  );
  const brand = p.brand.trim() || "StillRoom";
  const recent = [a, ...shoots.filter((x) => x !== a)].slice(0, 4);
  const rank = (tab: string) => {
    const i = p.goals.findIndex((g) => jumps[g][1] === tab);
    return i < 0 ? 10 : i;
  };
  const menu = subnav
    .filter((item) => item[1] === page)
    .sort((a, b) => rank(a[2]) - rank(b[2]));
  const [tasks, complete] = useState<Record<string, boolean>>({});

  return (
    <div className="desk classic">
      <header className="legacy-topbar">
        <button className="legacy-brand" onClick={() => go("Today")}>
          <Mark size={20} />
          StillRoom<small>STUDIO OS</small>
        </button>
        <nav className="legacy-nav" aria-label="Workspaces">
          {sections.map((name, i) => (
            <button
              key={name}
              aria-current={area === i ? "page" : undefined}
              onClick={() =>
                go(
                  i ? name : "Today",
                  [
                    "",
                    "",
                    p.goals[0] === 2 ? "event" : "galleries",
                    p.goals[0] === 3 ? "albums" : "booking",
                    "pipeline",
                    "",
                  ][i],
                )
              }
            >
              {area === i && <CursorPill group="main-nav" />}
              <StudioIcon name={name} />
              {name}
            </button>
          ))}
        </nav>
        <div className="legacy-actions">
          <button
            title="Quick search"
            aria-label="Quick search"
            onClick={() => show("Quick search")}
          >
            {/Mac/.test(navigator.platform) ? <Command size={13} /> : "Ctrl"} K
          </button>
          <button
            aria-label="Shutter sound"
            title={sound ? "Mute shutter preview" : "Enable shutter preview"}
            aria-pressed={sound}
            onClick={() => mute(!sound)}
          >
            {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <button
            title="Appearance"
            aria-label={
              dark ? "Use daylight appearance" : "Use darkroom appearance"
            }
            onClick={theme}
          >
            {dark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button
            className="legacy-user"
            aria-label="Settings"
            title="Settings and license"
            onClick={() => show("Settings")}
          >
            <span>{p.initials || brand[0]}</span>
            {p.brand.trim() || "Studio"}
            {pro ? " Pro" : ""}
          </button>
        </div>
      </header>
      <div className="deskbody" data-section={page}>
        {area >= 2 && (
          <div className="subrow" role="group" aria-label={page + " tools"}>
            {menu.map(([v, s, d]) => (
              <button
                key={v}
                aria-pressed={page === s && tab === d}
                onClick={() => go(s, d)}
              >
                {tab === d && <CursorPill group={"tools-" + page} />}
                <StudioIcon name={d} />
                {v}
              </button>
            ))}
          </div>
        )}
        {page === "Today" ? (
          <main className="room morning">
            {heading(
              <>
                {p.brand.trim() || "Your studio"}
                <em> today.</em>
              </>,
            )}
            <div className="day-grid">
              <section className="day-focus">
                <button
                  className="resume"
                  title={a.name}
                  onClick={() => project(a)}
                >
                  <img src={cover || a.frames[0].src} alt="" />
                  <div>
                    <small>CONTINUE PROJECT</small>
                    <h2>{a.name.split(" · ")[0]}</h2>
                    <span>
                      {t.total} frames　·　{t.kept} keepers　·　{t.review} to
                      review
                    </span>
                    <ArrowRight />
                  </div>
                </button>
                <div className="day-links">
                  {order
                    .filter((i) => i !== 5)
                    .slice(0, 3)
                    .map((i) => (
                      <button key={i} onClick={() => launch(i)}>
                        <Glyph i={4 + i} />
                        {verbs[i]}
                      </button>
                    ))}
                </div>
              </section>
              <section className="planner">
                <button
                  className="room-link"
                  onClick={() => go("Studio", "booking")}
                >
                  On the calendar <ArrowRight />
                </button>
                {slots.slice(0, 4).map((s) => (
                  <button
                    className="appointment"
                    key={s.id}
                    onClick={() => schedule(s.id)}
                  >
                    <span className="ticket">
                      {s.dateLabel.split(" ")[1]}
                      <b>{s.dateLabel.split(" ")[2]}</b>
                    </span>
                    <span>
                      <strong>{s.clientName || s.title}</strong>
                      <small>
                        {s.timeLabel.slice(0, 5)} ·{" "}
                        {s.clientName ? s.sessionType : "Available"}
                      </small>
                    </span>
                    <ChevronRight />
                  </button>
                ))}
              </section>
            </div>
            <button className="room-link" onClick={() => go("Culling")}>
              Recent shoots <ArrowRight />
            </button>
            <section className="day-rolls">
              {recent
                .filter((x) => x.id !== a.id)
                .map((x) => (
                  <button key={x.id} onClick={() => project(x)}>
                    <span>
                      {contactFrames(x.frames).map((f) => (
                        <img alt="" key={f.id} src={f.src} />
                      ))}
                    </span>
                    <strong>{x.name}</strong>
                    <small>
                      {x.frames.length} frames · {keepers(x).length} keepers
                    </small>
                  </button>
                ))}
            </section>
          </main>
        ) : page === "Culling" ? (
          <Rolls
            controls={controls}
            shoots={shoots}
            project={project}
            review={review}
            exporter={exporter}
            go={go}
            show={show}
            p={p}
            slots={slots.filter((s) => s.id !== "wedding").length}
            launch={launch}
          />
        ) : page === "Project" ? (
          <main className="paperdesk shoot-detail">
            <button className="back-rolls" onClick={() => go("Culling")}>
              ← Recent shoots
            </button>
            <div className="titleline">
              <h1>{a.name}</h1>
              <button onClick={() => exporter(a)}>Export</button>
              <button className="solid" onClick={() => review(a)}>
                Review frames <ArrowRight />
              </button>
            </div>
            <div className="projectfilters">
              {["Overview", "Media", "Cull", "Edit", "Video", "Deliver"].map(
                (v, i) => (
                  <button
                    key={v}
                    aria-pressed={i === 0}
                    onClick={() =>
                      [
                        () => go("Project"),
                        () => review(a, "grid"),
                        () => review(a, "loupe"),
                        () => go("Edit"),
                        () => show("Video selects"),
                        () => go("Delivery", "galleries"),
                      ][i]()
                    }
                  >
                    {v}
                  </button>
                ),
              )}
            </div>
            <div className="daily">
              <div>
                <ContactSheet
                  key={a.id}
                  a={a}
                  cover={cover}
                  setCover={setCover}
                  edit={() => go("Edit")}
                  showProof={client}
                />
                <h3>Project timeline</h3>
                {[
                  "Inquiry & quote",
                  "Booking",
                  "Shoot",
                  "Culling",
                  "Editing",
                  "Client proofing",
                  "Album",
                  "Delivery",
                ].map((v, i) => (
                  <button
                    className="nextrow"
                    key={v}
                    onClick={() =>
                      i === 3
                        ? review(a)
                        : go(
                            [
                              "Business",
                              "Studio",
                              "Studio",
                              "",
                              "Edit",
                              "Delivery",
                              "Studio",
                              "Delivery",
                            ][i],
                            [
                              "quotes",
                              "booking",
                              "shotlist",
                              "",
                              "",
                              "galleries",
                              "albums",
                              "lab",
                            ][i],
                          )
                    }
                  >
                    <small>0{i + 1}</small>
                    {v}
                    <span>{i === 3 ? t.kept + " keepers" : progress[i]}</span>
                    <ChevronRight />
                  </button>
                ))}
              </div>
              <aside className="agenda">
                <h3>Project details</h3>
                <button onClick={() => go("Business", "pipeline")}>
                  <small>Client</small>
                  {a.name}
                </button>
                <button onClick={() => go("Studio", "booking")}>
                  <small>Session</small>
                  {a.createdAt.slice(0, 10)} · {a.genre}
                </button>
                <p>{a.cameraSummary}</p>
                <h3>Tasks</h3>
                {[
                  "Review remaining frames",
                  "Prepare gallery",
                  "Approve album",
                ].map((v) => (
                  <label key={v}>
                    <input
                      type="checkbox"
                      checked={!!tasks[a.id + v]}
                      onChange={() =>
                        complete({ ...tasks, [a.id + v]: !tasks[a.id + v] })
                      }
                    />
                    {v}
                  </label>
                ))}
                <button onClick={() => go("Business", "tasks")}>
                  Manage tasks & expenses →
                </button>
              </aside>
            </div>
          </main>
        ) : page === "Edit" ? null : (
          <>
            {(area === 2 || tab === "albums") && (
              <div className="projectchoice">
                <select
                  aria-label="Active project"
                  value={a.id}
                  onChange={(e) => select(e.target.value)}
                >
                  {shoots.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
                {tab === "albums" && shortlist > 0 ? (
                  <div className="album-source">
                    <button
                      aria-pressed={!bookMode}
                      onClick={() => switchBook(false)}
                    >
                      All keepers · {picks.length}
                    </button>
                    <button
                      aria-pressed={bookMode}
                      onClick={() => switchBook(true)}
                    >
                      Client selects · {shortlist}
                    </button>
                  </div>
                ) : (
                  <span>{picks.length} keepers</span>
                )}
                {shortlist > 0 && tab === "galleries" && (
                  <button
                    className="open-shortlist"
                    onClick={() => {
                      switchBook(true);
                      go("Studio", "albums");
                    }}
                  >
                    View client album · {shortlist} <ArrowRight size={14} />
                  </button>
                )}
              </div>
            )}
            {page === "Delivery" &&
              tab === "galleries" &&
              (picks.length ? (
                <CoverStudio
                  a={a}
                  brand={[p.initials, brand].filter(Boolean).join(" · ")}
                  cover={cover}
                  setCover={setCover}
                  font={font}
                  typography={typography}
                  client={client}
                  shortlist={progress[5]}
                />
              ) : (
                <div className="noitems">
                  Keep a frame to start your client gallery.
                  <button onClick={() => review(a)}>Review frames →</button>
                </div>
              ))}
          </>
        )}
        {children}
      </div>
    </div>
  );
}
const adjustments = ["Exposure", "Contrast", "Warmth", "Saturation", "Crop"];
export function Editor({
  a,
  brand,
  back,
  deliver,
}: {
  a: ShootProject;
  brand: string;
  back: () => void;
  deliver: () => void;
}) {
  const { positions, pick, looks, apply } = usePhotos()!;
  const idx = positions[a.id] ?? 0,
    frame = a.frames[idx],
    v = looks[frame.id] || original;
  const [split, slide] = useState(35),
    [wm, watermark] = useState(false);
  const [backup, save] = useState<Record<string, number[]> | null>(null);
  const picks = keepers(a);
  const presets = [
    [0, 0, 0, 0, 0],
    [6, 13, 36, 8, 0],
    [0, 24, 0, -100, 0],
    [5, -12, -15, 16, 0],
  ];
  return (
    <div className="editdesk">
      <header>
        <button onClick={back}>← Project</button>
        {a.name}
        <button onClick={deliver}>Delivery →</button>
      </header>
      <div className="editstage" key={frame.id}>
        <img src={a.frames[idx].src} />
        <div style={{ clipPath: "inset(0 0 0 " + split + "%)" }}>
          <img
            src={a.frames[idx].src}
            style={{
              ...treatment(v),
            }}
          />
          {wm && <strong>{brand}</strong>}
        </div>
        <i style={{ left: split + "%" }}>
          <span>‹ ›</span>
        </i>
        <small className="before-tag">Original</small>
        <small className="after-tag">Edited</small>
        <input
          aria-label="Before and after"
          type="range"
          value={split}
          onChange={(e) => slide(+e.target.value)}
        />
      </div>
      <aside>
        <div className="edit-meta">
          <small>{frame.filename}</small>
          <button
            disabled={v.every((n) => !n)}
            onClick={() => apply([frame.id], original)}
          >
            Reset
          </button>
        </div>
        <h3>Presets</h3>
        <div>
          {presets.map((p, i) => (
            <button
              key={i}
              aria-pressed={p.every((n, j) => n === v[j])}
              onClick={() => apply([frame.id], p)}
            >
              <img style={treatment(p)} src={a.frames[idx].src} />
              {["Original", "Golden", "Silver", "Soft"][i]}
            </button>
          ))}
        </div>
        {adjustments.map((x, i) => (
          <label key={x}>
            {x}{" "}
            <output>
              {v[i] > 0 ? "+" : ""}
              {v[i]}
            </output>
            <input
              type="range"
              aria-label={x}
              title={"Double-click to reset " + x}
              style={
                {
                  "--level": (i === 4 ? v[i] : (100 + v[i]) / 2) + "%",
                } as React.CSSProperties
              }
              onDoubleClick={() =>
                apply(
                  [frame.id],
                  v.map((w, j) => (i === j ? 0 : w)),
                )
              }
              min={i === 4 ? 0 : -100}
              max={100}
              value={v[i]}
              onChange={(e) =>
                apply(
                  [frame.id],
                  v.map((w, j) => (i === j ? +e.target.value : w)),
                )
              }
            />
          </label>
        ))}
        <label>
          <input type="checkbox" checked={wm} onChange={() => watermark(!wm)} />{" "}
          Preview watermark
        </label>
        {picks.length > 0 && (
          <button
            className="sync-look"
            onClick={() => {
              save(
                Object.fromEntries(
                  picks.map((f) => [f.id, looks[f.id] || original]),
                ),
              );
              apply(
                picks.map((f) => f.id),
                v,
              );
            }}
          >
            Apply look to {picks.length} keepers
          </button>
        )}
        {backup && (
          <button
            className="undo-look"
            title={"Look applied to " + Object.keys(backup).length + " frames"}
            onClick={() => {
              Object.entries(backup).forEach(([id, v]) => apply([id], v));
              save(null);
            }}
          >
            <Undo2 size={13} /> Undo batch edit
          </button>
        )}
      </aside>
      <footer>
        {a.frames.map((f, i) => (
          <button
            aria-label={f.filename}
            aria-pressed={i === idx}
            key={f.id}
            onClick={() => pick(a.id, i)}
          >
            <img src={f.src} style={treatment(looks[f.id])} />
          </button>
        ))}
      </footer>
    </div>
  );
}
export function Clips({ frames }: { frames: string[] }) {
  const [time, seek] = useState(3),
    [start, trim] = useState(0),
    [end, cut] = useState(24),
    [playing, play] = useState(false),
    [marks, mark] = useState<number[]>([]),
    [kept, keep] = useState([true, true, false]);
  const clip = Math.min(2, Math.floor(time / 8));
  useEffect(() => {
    if (!playing) return;
    if (time >= end) {
      play(false);
      return;
    }
    const id = setTimeout(() => seek(time + 1), 300);
    return () => clearTimeout(id);
  }, [time, playing, end]);
  return (
    <div className="clips">
      <small>
        Still-frame preview · {kept.filter(Boolean).length} of 3 clips kept
      </small>
      <img
        className="clip-image"
        alt={"Sample still · clip " + (clip + 1)}
        src={
          frames[
            Math.min(frames.length - 1, Math.floor((time * frames.length) / 24))
          ]
        }
      />
      <div className="clip-strip">
        {Array.from({ length: 8 }, (_, i) => (
          <button
            key={i}
            disabled={i * 3 > end || i * 3 + 2 < start}
            aria-label={"Seek to " + Math.max(start, i * 3) + " seconds"}
            onClick={() => seek(Math.max(start, i * 3))}
          >
            <img alt="" src={frames[Math.floor((i * frames.length) / 8)]} />
          </button>
        ))}
        <i style={{ left: (time / 24) * 100 + "%" }} />
        {marks.map((t) => (
          <b key={t} style={{ left: (t / 24) * 100 + "%" }} />
        ))}
      </div>
      <button
        aria-label={playing ? "Pause preview" : "Play preview"}
        onClick={() => {
          if (time >= end) seek(start);
          play(!playing);
        }}
      >
        {playing ? <Pause /> : <Play />} {time}s / 24s
      </button>
      <button
        onClick={() =>
          mark(
            marks.includes(time)
              ? marks.filter((t) => t !== time)
              : [...marks, time],
          )
        }
      >
        {marks.includes(time) ? "Remove marker" : "+ Add marker"}
      </button>
      <input
        type="range"
        aria-label="Playhead"
        min={start}
        max={end}
        value={time}
        onChange={(e) => seek(+e.target.value)}
      />
      {marks.map((t) => (
        <button key={t} disabled={t < start || t > end} onClick={() => seek(t)}>
          ◆ {t}s
        </button>
      ))}
      <label>
        In {start}s
        <input
          type="range"
          value={start}
          max={end - 1}
          onChange={(e) => {
            trim(+e.target.value);
            seek(Math.max(time, +e.target.value));
          }}
        />
      </label>
      <label>
        Out {end}s
        <input
          type="range"
          value={end}
          min={start + 1}
          max={24}
          onChange={(e) => {
            cut(+e.target.value);
            seek(Math.min(time, +e.target.value));
          }}
        />
      </label>
      {kept.map((k, i) => (
        <button
          key={i}
          aria-pressed={k}
          data-current={i === clip}
          onClick={() => keep(kept.map((x, j) => (i === j ? !x : x)))}
        >
          Clip {i + 1} · {k ? "Kept" : "Culled"}
        </button>
      ))}
    </div>
  );
}

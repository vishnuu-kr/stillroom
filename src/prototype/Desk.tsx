import { Mark as StudioMark } from "./Identity";
import { useWorkspaceState } from "./workspace";
import {Label} from "./Pilot";
import { StudioHome } from "./StudioHome";
import { StudioIcon, CursorPill } from "./StudioIcon";
import {
  ContactSheet,
  usePhotos,
  treatment,
  original,
} from "./Photography";
import { Rolls, type RollControls } from "./Rolls";
import { Command, Volume2, VolumeX } from "lucide-react";
import { useState, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import {
  ArrowRight,
  Sun,
  Moon,
  ChevronRight,
  Play,
  Pause,
  Undo2,
} from "lucide-react";
import { icon, workspaces } from "./WorkspaceIcons";
import { keepers, art, type Profile } from "./Identity";
import type { ShootProject } from "@/types/culling";
import type { BookingSlot } from "@/types/studio";
import { computeShootTelemetry } from "@/lib/cullingEngine";
type Go = (page: string, tab?: string) => void;
const sections = workspaces.filter((name) => name !== "More");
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
  ["Sharing", "Delivery", "manage"],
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
  homeReview,
  children,
  cover,
  setCover,
  client,
  delivery,
  calendar,
  business,
  automations,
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
  homeReview: {
    decide: (id: string, verdict: "pick" | "reject") => void;
    undo: () => void;
  };
  children: ReactNode;
  cover: string;
  setCover: (s: string) => void;
  client: () => void;
  delivery: ReactNode;
  calendar: ReactNode;
  business: ReactNode;
  automations: ReactNode;
  progress: string[];
}) {
  const galleryPage = page === "Delivery" && tab === "galleries";
  const calendarPage = page === "Studio" && tab === "booking";
  const pipelinePage = page === "Business" && tab === "pipeline";
  const automationPage = page === "Automations";
  const standalone = automationPage || pipelinePage || galleryPage || calendarPage || page === "Today" || page === "Culling";
  const [sound, mute] = useWorkspaceState("desk.sound", true);
  const area =
    page === "Today" ? 0 : page === "Project" ? 1 : sections.findIndex((name) => name === page);
  const picks = keepers(a),
    t = computeShootTelemetry(a);
  const project = (x: ShootProject) => {
    select(x.id);
    go("Project");
  };
  const brand = p.brand.trim() || "StillRoom";
  const rank = (tab: string) => {
    const i = p.goals.findIndex((g) => jumps[g][1] === tab);
    return i < 0 ? 10 : i;
  };
  const menu = subnav
    .filter((item) => item[1] === page)
    .sort((a, b) => rank(a[2]) - rank(b[2]));
  const deskRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (standalone || !deskRef.current) return;
    const rails = deskRef.current.querySelectorAll<HTMLElement>(".legacy-nav, .subrow, .projectfilters");
    const reveal = () => rails.forEach(rail => {
      const selected = rail.querySelector<HTMLElement>('[aria-current="page"], [aria-pressed=true]');
      if (!selected || rail.clientWidth >= rail.scrollWidth) return;
      const bounds = rail.getBoundingClientRect();
      const item = selected.getBoundingClientRect();
      if (item.left < bounds.left + 20 || item.right > bounds.right - 20)
        rail.scrollLeft += item.left - bounds.left + (item.width - bounds.width) / 2;
    });
    const updateEdges = (rail: HTMLElement) => {
      rail.toggleAttribute("data-before", rail.scrollLeft > 1);
      rail.toggleAttribute("data-after", rail.scrollWidth - rail.clientWidth - rail.scrollLeft > 1);
    };
    const onScroll = (event: Event) => updateEdges(event.currentTarget as HTMLElement);
    const refresh = () => {
      reveal();
      rails.forEach(updateEdges);
    };
    const observer = new ResizeObserver(refresh);
    rails.forEach(rail => {
      observer.observe(rail);
      rail.addEventListener("scroll", onScroll, { passive: true });
    });
    refresh();
    return () => {
      observer.disconnect();
      rails.forEach(rail => rail.removeEventListener("scroll", onScroll));
    };
  }, [page, tab, standalone]);
  function navigateWorkspace(i: number) {
    const destination = sections[i];
    if (destination === "Home") go("Today");
    else if (destination === "Delivery" && p.goals[0] === 2) go(destination, "event");
    else if (destination === "Studio" && p.goals[0] === 3) go(destination, "albums");
    else go(destination);
  }
  const checklist = ["Review remaining frames", "Prepare gallery", "Approve album"];
  const [tasks, complete] = useWorkspaceState<Record<string, boolean>>("desk.tasks", {});

  return (
    <div ref={deskRef} className={standalone ? undefined : "desk classic"}>
      {automationPage ? automations : pipelinePage ? business : calendarPage ? calendar : galleryPage ? delivery : page === "Today" ? (
        <StudioHome
          shoot={a}
          shoots={shoots}
          cover={cover}
          brand={p.brand.trim()}
          initials={p.initials}
          slots={slots}
          schedule={schedule}
          go={go}
          show={show}
          project={project}
          {...homeReview}
        />
      ) : page === "Culling" ? (
        <Rolls
          controls={controls}
          shoots={shoots}
          review={review}
          go={go}
          show={show}
          p={p}
          slots={slots.filter((s) => s.id !== "wedding").length}
        />
      ) : (
        <header className="legacy-topbar">
          <button className="legacy-brand" onClick={() => go("Today")}>
            <StudioMark />
            StillRoom
          </button>
          <nav className="legacy-nav" aria-label="Workspaces">
            {sections.map((name, i) => (
              <button
                key={name}
                aria-current={area === i ? "page" : undefined}
                onClick={() => navigateWorkspace(i)}
              >
                {area === i && <CursorPill group="main-nav" />}
                {icon(name)}
                <Label name={name}/>
              </button>
            ))}
          </nav>
          <div className="compact-navigation">
            <select aria-label="Workspace" value={page === "Project" ? -1 : area}
              onChange={(event) => navigateWorkspace(Number(event.target.value))}>
              {page === "Project" && <option value={-1} disabled>Project</option>}
              {sections.map((name, i) => <option value={i} key={name}><Label name={name} plain /></option>)}
            </select>
            {menu.length > 0 && (
              <select aria-label={page + " tools"} value={tab}
                onChange={(event) => go(page, event.target.value)}>
                {menu.map(([label, , tool]) => <option value={tool} key={tool}>{label}</option>)}
              </select>
            )}
          </div>
          <div className="legacy-actions">
            <button
              title="Quick search"
              aria-label="Quick search"
              onClick={() => show("Quick search")}
            >
              {/Mac/.test(navigator.platform) ? <Command size={13} /> : "Ctrl"}{" "}
              K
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
      )}
      <div className="deskbody" data-section={page}>
        {area >= 2 && !standalone && (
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
        {standalone ? null : page === "Project" ? (
          <main className="paperdesk shoot-detail">
            <button className="back-rolls" onClick={() => go("Culling")}>
              ← Shoot library
            </button>
            <div className="titleline">
              <h1>{a.name}</h1>
              <button onClick={() => exporter(a)}>Export</button>
              <button className="solid" onClick={() => review(a)}>
                {t.review + t.unflagged
                  ? "Review " + (t.review + t.unflagged) + (t.review + t.unflagged === 1 ? " frame" : " frames")
                  : "View selection"} <ArrowRight />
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
                <h3>Tasks <small role="status">{checklist.filter(v => tasks[a.id + v]).length} of {checklist.length} done</small></h3>
                {checklist.map((v) => (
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
            {(["lab", "event", "store", "albums"].includes(tab)) && (
              <div className="projectchoice">
                <select
                  aria-label="Active project"
                  title={a.name}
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
                  <span>{tab === "albums"
                    ? picks.length + (picks.length === 1 ? " keeper" : " keepers")
                    : "Preview photos"}</span>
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
  const [split, slide] = useWorkspaceState(a.id+".split", 35),
    [wm, watermark] = useWorkspaceState(a.id+".wm", false);
  const [comparison, compare] = useState("Split");
  function showChanges() {
    if (comparison === "Original") compare("Edited");
  }
  const divider = comparison === "Original" ? 100 : comparison === "Edited" ? 0 : split;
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
        <img src={frame.src} alt={"Original " + frame.filename} />
        <div style={{ clipPath: "inset(0 0 0 " + divider + "%)" }}>
          <img
            alt={"Edited " + frame.filename}
            src={frame.src}
            style={{
              ...treatment(v),
            }}
          />
          {wm && <strong>{brand}</strong>}
        </div>
        {comparison === "Split" && <>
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
        </>}
      </div>
      <aside onChangeCapture={showChanges}>
        <div className="edit-meta">
          <small aria-live="polite">{idx + 1}/{a.frames.length} · {frame.filename}</small>
          <button
            disabled={v.every((n) => !n)}
            onClick={() => { showChanges(); apply([frame.id], original); }}
          >
            Reset
          </button>
        </div>
        <div className="comparison" role="group" aria-label="Photo comparison">
          {["Original", "Split", "Edited"].map(mode => (
            <button key={mode} aria-pressed={comparison === mode} onClick={() => compare(mode)}>
              {mode}
            </button>
          ))}
        </div>
        <h3>Presets</h3>
        <div>
          {presets.map((p, i) => (
            <button
              key={i}
              aria-pressed={p.every((n, j) => n === v[j])}
              onClick={() => { showChanges(); apply([frame.id], p); }}
            >
              <img alt="" style={treatment(p)} src={frame.src} />
              {["No preset", "Golden", "Silver", "Soft"][i]}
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
            Apply look to {picks.length} {picks.length === 1 ? "keeper" : "keepers"}
          </button>
        )}
        {backup && (
          <p className="edit-result" role="status">Look applied to {Object.keys(backup).length} {Object.keys(backup).length === 1 ? "keeper" : "keepers"}</p>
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
            <img alt="" src={f.src} style={treatment(looks[f.id])} />
          </button>
        ))}
      </footer>
    </div>
  );
}
export function Clips({ frames }: { frames: string[] }) {
  const [time, seek] = useState(3),
    [start, trim] = useWorkspaceState("clips.start", 0),
    [end, cut] = useWorkspaceState("clips.end", 24),
    [playing, play] = useState(false),
    [marks, mark] = useWorkspaceState<number[]>("clips.marks", []),
    [kept, keep] = useWorkspaceState("clips.kept", [true, true, false]);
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

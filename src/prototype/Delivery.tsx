import { WorkspaceHeading } from "./WorkspaceHeading";
import { ListChecks, Share2 } from "lucide-react";
import { Mark as StudioMark } from "./Identity";
import { MoreMenu } from "./MoreMenu";
import { EmptyState, NoResults } from "./EmptyState";
import {Label} from "./Pilot";
import DeliveryKit, {type Library} from "./DeliveryKit";
import { useState, useLayoutEffect, useRef, type ReactNode } from "react";
import { keepers, type Profile } from "./Identity";
import { treatment, usePhotos } from "./Photography";
import type { ShootProject } from "@/types/culling";
import type { ClientGallery } from "@/types/studio";
import { useProofSelection } from "@/features/delivery/useProofSelection";
import { DiscardRevision } from "@/features/delivery/DiscardRevision";
import { useInspectionHints } from "@/features/delivery/useInspectionHints";
import "./delivery-v2.css";

const paths = {
  Full: "M3 4h18v16H3Z",
  Split: "M3 4h18v16H3ZM12 4v16",
  Duo: "M2 4h8v16H2ZM14 4h8v16h-8Z",
  adjust:
    "M3 7h3m5 0h10M3 17h11m5 0h2M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m8 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
  expand: "M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5",
  check: "M4 12l5 5L20 6",
  heart: "M12 21 3 12C-2 4 8 1 12 7c4-6 14-3 9 5z",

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
function icon(name: keyof typeof paths) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d={paths[name]} />
    </svg>
  );
}
const drawings = {
  "Guest matching": (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" fill="#ffddbc" />
      <circle cx="12" cy="10" r="3" fill="#fff" />
      <path d="M6 19q2-9 12 0" fill="#ff9658" />
      <path d="M7 6H6v2m11-2h1v2" />
    </>
  ),
  "Event booth": (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3" fill="#b8deff" />
      <path fill="#fff" d="M3 14h18v4q0 2-2 2H5q-2 0-2-2z" />
      <circle cx="12" cy="12" r="4.5" fill="#fff" />
      <circle cx="12" cy="12" r="2" fill="#67a6e0" />
      <path d="M17 7h1" />
    </>
  ),
  "Print store": (
    <>
      <path d="M6 9V3h12v6" fill="#fff" />
      <rect x="2" y="8" width="20" height="10" rx="3" fill="#daceff" />
      <path d="M6 14h12v7H6z" fill="white" />
      <path d="M5 11h1m3 6h6" />
    </>
  ),
  "Watermark & FTP": (
    <>
      <path d="M9 14c0-4-4-6-1-10q4-4 8 0c3 4-1 6-1 10z" fill="#94d9b1" />
      <rect x="4" y="14" width="16" height="5" rx="2" fill="#fff" />
      <path d="M5 21h14" />
    </>
  ),
};
const tools = {
  "Guest matching": "facematch",
  "Event booth": "event",
  "Print store": "store",
  "Watermark & FTP": "lab",
};
const layouts = ["Full", "Split", "Duo"] as const;
const workspaces = [
  "Home",
  "Culling",
  "Delivery",
  "Studio",
  "Business",
  "Automations",
  "More",
] as const;
type Panel =
  | "Choose a shoot"
  | "Client selections"
  | "More"
  | "Cover settings"
  | "Client preview";
function Sheet({
  title,
  close,
  children,
}: {
  title: Panel;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      id={title === "Client preview" ? "viewer" : "sheet"}
      aria-label={title}
      onCancel={(e) => {
        if (e.currentTarget === e.target) {
          e.preventDefault();
          close();
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !e.currentTarget.matches(":hover"))
          close();
      }}
    >
      <div className="head">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          {icon("close")}
        </button>
      </div>
      {children}
    </dialog>
  );
}
type Props = {
  library?: Library;
  store: (value: Library) => void;
  p: Profile;
  shoot: ShootProject;
  shoots: ShootProject[];
  covers: Record<string, string>;
  portals: Record<string, ClientGallery>;
  gallery: ClientGallery;
  restoreApproved: () => void;
  save: (g: ClientGallery) => void;
  select: (id: string) => void;
  setCover: (src: string) => void;
  font: string;
  typography: (v: string) => void;
  go: (page: string, tab?: string) => void;
  show: (s: string) => void;
  review: () => void;
  album: () => void;
  details: () => void;
};
function shootName(s: ShootProject) {
  return s.name.replace(
    / · Blink & Focus Check$| Street Walk$| Archive Roll$/,
    "",
  );
}
export function Delivery({
  library,
  store,
  p,
  shoot,
  shoots,
  covers,
  portals,
  gallery,
  restoreApproved,
  save,
  select,
  setCover,
  font,
  typography,
  go,
  show,
  review,
  album,
  details,
}: Props) {
  const [inspected, inspect] = useState<string>();
  const hints = useInspectionHints();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [query, search] = useState("");
  const [filtered, filter] = useState(false);
  const { looks, designs, design } = usePhotos()!;
  const cfg = designs[shoot.id] || { focus: 39, layout: 0 };
  const picks = keepers(shoot);
  const frames = shoot.frames.filter(f => gallery.frameIds.includes(f.id));
  const outside = frames.length - picks.length;
  const index = Math.max(
    0,
    frames.findIndex((f) => f.src === gallery.coverSrc),
  );
  const layout = cfg.layout === 2 && frames.length < 2 ? 0 : cfg.layout;
  const proof = useProofSelection(gallery, save);
  const { selected, toggle, locked } = proof;
  const approved = gallery.status === "approved" && gallery.selectedFrameIds.length > 0;
  const brand = p.brand.trim() || "StillRoom";
  const close = () => {
    proof.cancel();
    setPanel(null);
    search("");
    filter(false);
  };
  const preview = () => setPanel("Client preview");
  const photos =
    layout === 2
      ? [frames[index], frames[(index + 1) % frames.length]]
      : [frames[index]];
  const date = new Date(
    gallery.eventDate.slice(0, 10) + "T12:00:00",
  ).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  function cover(expand = false) {
    return (
      <div
        className={
          "art " + layouts[layout].toLowerCase() + " " + font.toLowerCase()
        }
      >
        {photos.map((f) => (
          <figure key={f.id}>
            <img
              style={{
                ...treatment(looks[f.id]),
                objectPosition: "center " + cfg.focus + "%",
              }}
              src={f.src}
              alt={f.filename}
            />
          </figure>
        ))}
        <div className="signature">{brand}</div>
        <div className="caption">
          <small>{date}</small>
          <h2>{gallery.title}</h2>
          <span>
            {frames.length} {frames.length === 1 ? "photograph" : "photographs"}
          </span>
        </div>
        {expand && (
          <button
            className="expand"
            onClick={preview}
            aria-label="Expand cover"
          >
            {icon("expand")}
          </button>
        )}
      </div>
    );
  }
  function item(s: ShootProject) {
    const picks = keepers(s);
    const photo =
      picks.find((f) => f.src === covers[s.id]) || picks[0] || s.frames[0];
    const ids = new Set(portals[s.id]?.selectedFrameIds);
    const count = portals[s.id]?.status === "approved" ? ids.size : picks.filter((f) => ids.has(f.id)).length;
    return (
      <button
        key={s.id}
        className="set"
        onClick={() => {
          close();
          select(s.id);
          window.scrollTo(0, 0);
        }}
      >
        {photo && (
          <img src={photo.src} alt="" style={treatment(looks[photo.id])} />
        )}
        <span>
          <b>{shootName(s)}</b>
          <small>
            {portals[s.id]?.status === "approved" && count
              ? count + " approved"
              : picks.length
              ? picks.length +
                (picks.length === 1 ? " photo" : " photos") +
                " · " +
                count +
                " shortlisted"
              : "No keepers yet"}
          </small>
        </span>
        {icon("next")}
      </button>
    );
  }
  const matches = shoots.filter((s) =>
    (s.name + " " + (portals[s.id]?.title || ""))
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  const shown = filtered
    ? frames.filter((f) => selected.includes(f.id))
    : frames;
  const sequence = shown.some((f) => f.id === inspected) ? shown : frames;
  const activeIndex = sequence.findIndex((f) => f.id === inspected);
  const active = sequence[activeIndex];
  const limitNotice = proof.limit && (
    <div role="alert" className="selection-limit">
      {proof.limit}
      <button onClick={() => {
        inspect(undefined);
        filter(true);
        proof.clearLimit();
      }}>View shortlist</button>
    </div>
  );
  function advance(step: number) {
    inspect(
      sequence[(activeIndex + step + sequence.length) % sequence.length].id,
    );
  }
  return (
    <div className="studio-home delivery-v2">
      <header>
        <button className="logo" onClick={() => go("Today")}>
          <StudioMark />StillRoom
        </button>
        <nav aria-label="Workspaces">
          {workspaces.map((name) => (
            <button
              key={name}
              aria-current={name === "Delivery" ? "page" : undefined}
              onClick={() => {
                if (name === "More") setPanel("More");
                else if (name === "Delivery") window.scrollTo(0, 0);
                else if (name === "Studio" && p.goals[0] === 3)
                  go(name, "albums");
                else go(name === "Home" ? "Today" : name);
              }}
            >
              {icon(name)}
              <Label name={name}/>
            </button>
          ))}
        </nav>
        <div className="tools">
          <button
            aria-label="Search"
            onClick={() => setPanel("Choose a shoot")}
          >
            {icon("search")}
          </button>
          <button
            aria-label="Notifications"
            onClick={() => setPanel("Client selections")}
          >
            {icon("bell")}
          </button>
          <button
            className="avatar"
            aria-label="Settings"
            onClick={() => show("Settings")}
          >
            {(p.initials || brand[0]).slice(0, 2).toUpperCase()}
          </button>
        </div>
      </header>
      <div className="sky" />
      <main>
        <WorkspaceHeading
          title={<>Client <em>galleries.</em></>}
          detail={<> { !frames.length ? "Awaiting selections" : approved ? "Selection approved" : "Gallery preview"} · {date}</>}
          art="/delivery/postman.png"
          actions={[
            ["Client selections", ListChecks, () => setPanel("Client selections")],
            ["Sharing", Share2, () => go("Delivery", "manage")],
          ]}
        />
        <section id="designer">
          {frames.length ? (
            cover(true)
          ) : (
            <div className="empty-cover">
              <img src={shoot.frames[0]?.src} alt="" />
            </div>
          )}
          <div className="config">
            <div>
              <button
                id="switch"
                data-project={shoot.id}
                onClick={() => setPanel("Choose a shoot")}
              >
                {shootName(shoot)}
                {icon("next")}
              </button>
              <div className="summary" aria-live="polite">
                {frames.length
                  ? picks.length +
                    (picks.length === 1 ? " keeper" : " keepers") +
                    " · " +
                    gallery.selectedFrameIds.length +
                    " shortlisted"
                  : "Keep a frame to start your client gallery."}
              </div>
            </div>
            {outside > 0 && (
              <div className="retained-proof" role="status">
                {outside} approved {outside === 1 ? "photo is" : "photos are"} no longer in your keepers.
                {" "}The approved album still includes {outside === 1 ? "it" : "them"}.
                <button onClick={restoreApproved}>Restore to keepers</button>
              </div>
            )}
            {frames.length ? (
              <>
                <div>
                  <div className="between">
                    <span className="label" aria-live="polite">Cover photo · {index + 1} of {frames.length}</span>
                    <button
                      id="tune"
                      onClick={() => setPanel("Cover settings")}
                    >
                      {icon("adjust")}Adjust
                    </button>
                  </div>
                  <div id="thumbs">
                    {frames.map((f, i) => (
                      <button
                        key={f.id}
                        aria-label={"Use " + f.filename}
                        aria-pressed={i === index}
                        onClick={() => setCover(f.src)}
                      >
                        <img
                          loading="lazy"
                          src={f.src}
                          style={treatment(looks[f.id])}
                          alt=""
                        />
                        {i === index && <b>{icon("check")}</b>}
                      </button>
                    ))}
                  </div>
                </div>
                <div id="layouts" role="group" aria-label="Cover layout">
                  {layouts.map((v, i) => (
                    <button
                      key={v}
                      disabled={i === 2 && frames.length < 2}
                      title={
                        i === 2 && frames.length < 2
                          ? "Keep two frames to use Duo"
                          : v
                      }
                      aria-pressed={layout === i}
                      onClick={() => design(shoot.id, { ...cfg, layout: i })}
                    >
                      {icon(v)}
                      {v}
                    </button>
                  ))}
                </div>
                <p className="layout-note" role="status">
                  {["One photo fills the cover.", "Photo and title sit side by side.", "The cover pairs this photo with the next one."][layout]}
                  {frames.length < 2 && " Duo needs two photos."}
                </p>
                <button className="primary" onClick={preview}>
                  Client preview {icon("arrow")}
                </button>
                {approved && (
                  <button onClick={album}>
                    View client album {icon("arrow")}
                  </button>
                )}
              </>
            ) : (
              <button className="primary" onClick={review}>
                Review frames {icon("arrow")}
              </button>
            )}
          </div>
        </section>
        <section id="tools">
          {(Object.keys(drawings) as (keyof typeof drawings)[]).map((name) => (
            <button key={name} onClick={() => go("Delivery", tools[name])}>
              <svg aria-hidden="true" viewBox="0 0 24 24">
                {drawings[name]}
              </svg>
              {name}
            </button>
          ))}
        </section>
        <DeliveryKit key={gallery.id} brand={brand} frames={picks} gallery={gallery} save={save} library={library} store={store} />
        <div className="row">
          <h2>Your galleries</h2>
          <button onClick={() => setPanel("Choose a shoot")}>
            View all {icon("arrow")}
          </button>
        </div>
        <section id="sets">{shoots.slice(0, 3).map(item)}</section>
        <button className="manage" onClick={() => go("Delivery", "manage")}>
          Manage galleries & sharing {icon("arrow")}
        </button>
      </main>

      {panel && (
        <Sheet title={panel} close={() => proof.requestExit(close)}>
          {panel === "More" ? (
            <MoreMenu go={go} />
          ) : panel === "Cover settings" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fields = new FormData(e.currentTarget);
                save({
                  ...gallery,
                  title: String(fields.get("title")).trim() || gallery.title,
                });
                design(shoot.id, {
                  ...cfg,
                  focus: Number(fields.get("focus")),
                });
                typography(String(fields.get("font")));
                close();
              }}
            >
              <label>
                Gallery title
                <input
                  name="title"
                  maxLength={60}
                  defaultValue={gallery.title}
                />
              </label>
              <label>
                Vertical focus
                <input type="range" name="focus" defaultValue={cfg.focus} />
              </label>
              <label>
                Typography
                <select name="font" defaultValue={font}>
                  <option>Editorial</option>
                  <option>Modern</option>
                </select>
              </label>
              <button className="primary">Apply changes</button>
            </form>
          ) : panel === "Client preview" ? (
            <>
              {cover()}
              {filtered && !shown.length && (
                <EmptyState kind="shortlist" title="Your shortlist is empty"
                  hint="Choose All photos, then tap the heart on a favorite." />
              )}
              <div id="proof" {...hints.handlers}>
                {shown.map((f) => {
                  const picked = selected.includes(f.id);
                  return (
                    <div key={f.id}>
                      <button
                        className="inspect"
                        aria-label={"Inspect " + f.filename}
                        onClick={() => inspect(f.id)}
                      >
                        <img
                          loading="lazy"
                          src={f.src}
                          alt=""
                          style={treatment(looks[f.id])}
                        />
                      </button>
                      <button
                        className="heart"
                        disabled={locked}
                        aria-label={"Shortlist frame " + f.filename}
                        aria-pressed={picked}
                        onClick={() => toggle(f.id)}
                      >
                        {icon("heart")}
                      </button>
                    </div>
                  );
                })}
              </div>
              {active && (
                <dialog
                  aria-label="Inspect photograph"
                  {...hints.handlers}
                  className="detail"
                  ref={(node) => {
                    if (node && !node.open) node.showModal();
                  }}
                  onCancel={() => inspect(undefined)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight") advance(1);
                    if (e.key === "ArrowLeft") advance(-1);
                    if (
                      e.key.toLowerCase() === "f" &&
                      !e.ctrlKey &&
                      !e.metaKey &&
                      !e.altKey &&
                      !e.repeat
                    )
                      toggle(active.id);
                  }}
                >
                  <div className="head">
                    <b>{active.filename}</b>
                    <button
                      aria-label="Close photograph"
                      onClick={() => inspect(undefined)}
                    >
                      {icon("close")}
                    </button>
                  </div>
                  <figure>
                    <img
                      src={active.src}
                      alt={active.filename}
                      style={treatment(looks[active.id])}
                    />
                  </figure>
                  <div className="between">
                    <button
                      aria-keyshortcuts="ArrowLeft"
                      aria-label="Previous photo"
                      onClick={() => advance(-1)}
                    >
                      {icon("next")}
                    </button>
                    <button
                      aria-keyshortcuts={locked ? undefined : "F"}
                      disabled={locked}
                      aria-pressed={selected.includes(active.id)}
                      onClick={() => toggle(active.id)}
                    >
                      {icon("heart")}
                      {selected.includes(active.id)
                        ? "Shortlisted"
                        : "Shortlist"}
                    </button>
                    <button aria-keyshortcuts="ArrowRight" aria-label="Next photo" onClick={() => advance(1)}>
                      {icon("next")}
                    </button>
                  </div>
                  {hints.visible && (
                    <div className="inspect-keys">
                      <kbd>←</kbd> <kbd>→</kbd> Browse
                      {!locked && <> · <kbd>F</kbd> Toggle shortlist</>}
                    </div>
                  )}
                  {limitNotice}
                </dialog>
              )}
              <div className="proof-actions">
                <div className="between proof-count">
                  <b aria-live="polite">
                    {selected.length} of {frames.length} shortlisted
                  </b>
                  {!proof.limit && (
                    <button aria-pressed={filtered} onClick={() => filter(!filtered)}>
                      {filtered ? "All photos" : "View shortlist"}
                    </button>
                  )}
                </div>
                {!active && limitNotice}
                <div role="status">{proof.message}</div>
                <div className="proof-buttons">
                  {proof.editing ? (
                    <button onClick={proof.cancel}>Cancel</button>
                  ) : (
                    <button onClick={details}>Notes &amp; prints</button>
                  )}
                  {locked ? (
                    <>
                      <button onClick={proof.edit}>Edit selection</button>
                      <button className="primary" onClick={album}>Open client album {icon("arrow")}</button>
                    </>
                  ) : (
                    <button className="primary" disabled={!selected.length} onClick={proof.submit}>
                      Submit Selection {icon("arrow")}
                    </button>
                  )}
                </div>
              </div>
              <button className="proof-back" onClick={() => proof.requestExit(close)}>Back to Delivery</button>
              {proof.confirmExit && <DiscardRevision resume={proof.resume} discard={close} />}
            </>
          ) : (
            <>
              {panel === "Choose a shoot" && (
                <input
                  autoFocus
                  aria-label="Search galleries"
                  placeholder="Search galleries"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              )}
              {matches.length ? matches.map(item) : <NoResults subject="galleries" hint="Try a shoot name or gallery title." reset={() => search("")} />}
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}

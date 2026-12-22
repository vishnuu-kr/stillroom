import { WorkspaceHeading } from "./WorkspaceHeading";
import { FolderOpen, Images, Undo2 } from "lucide-react";
import { Mark as StudioMark } from "./Identity";
import { MoreMenu } from "./MoreMenu";
import {Label} from "./Pilot";
import {isUpcoming,sessionStart} from "./jobModel";
import {TodayQueue} from "./JobHub";
import { useRef, useState } from "react";
import {
  computeShootTelemetry,
  resolveEffectiveVerdict,
} from "@/lib/cullingEngine";
import type { ShootProject } from "@/types/culling";
import type { BookingSlot } from "@/types/studio";
import "./home.css";

const paths = {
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
const art = {
  "New shoot": (
    <>
      <rect
        x="6"
        y="3"
        width="15"
        height="17"
        rx="2"
        fill="#ffaf5a"
        transform="rotate(9 14 12)"
      />
      <rect x="3" y="5" width="15" height="16" rx="2" fill="#fff6e8" />
      <path d="M10.5 17V9m-3.5 3.5 3.5-3.5 3.5 3.5" />
    </>
  ),
  "Create gallery": (
    <>
      <rect x="3" y="3" width="18" height="18" rx="4" fill="#afd9ff" />
      <path fill="white" d="m3 16 5-6 5 6 3-3 5 4v1q0 3-3 3H6q-3 0-3-3z" />
      <circle fill="#ffcb65" cx="15" cy="8" r="2.3" />
    </>
  ),
  "Quotes": (
    <>
      <path d="M3 5h18v15H3z" fill="#e0d2ff" />
      <path fill="#fff" d="M6 3h12v9l-6 4-6-4z" />
      <path d="m3 10 9 6 9-6M9 7h6" />
    </>
  ),
  "Add booking": (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" fill="#fff" />
      <path fill="#ff9267" d="M3 11V8q0-3 3-3h12q3 0 3 3v3z" />
      <path d="M8 3v4m8-4v4m-7 9 2 2 4-4" />
    </>
  ),
};

type Panel = "More" | "Notifications" | "Review frame" | "View selection";
type Props = {
  shoot: ShootProject;
  shoots: ShootProject[];
  cover: string;
  brand: string;
  initials: string;
  slots: BookingSlot[];
  schedule: (id: string) => void;
  go: (page: string, tab?: string) => void;
  show: (name: string) => void;
  project: (shoot: ShootProject) => void;
  decide: (id: string, verdict: "pick" | "reject") => void;
  undo: () => void;
};
function title(shoot: ShootProject) {
  return shoot.name.split(" · ")[0].replace(/ Street Walk$| Archive Roll$/, "");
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
export function StudioHome({
  shoot,
  shoots,
  cover,
  brand,
  initials,
  slots,
  schedule,
  go,
  show,
  project,
  decide,
  undo,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<Panel>("Review frame");
  const [last, setLast] = useState<{ id: string; action: string }>();
  const now = Date.now();
  const upcoming = slots.filter(s => isUpcoming(s, now)).sort((a,b) => sessionStart(a) - sessionStart(b));
  const stats = computeShootTelemetry(shoot);
  const remaining = stats.review + stats.unflagged;
  const index = shoot.frames.findIndex((f) => {
    const value = resolveEffectiveVerdict(f, shoot.strictness);
    return value === "review" || value === "unflagged";
  });
  const next = shoot.frames[index];
  const photo = cover || shoot.frames[0].src;
  const recent = [shoot, ...shoots.filter((s) => s.id !== shoot.id).slice(0, 2)];
  const primary = next ? "Review frame" : "View selection";
  const calendar = () => go("Studio", "booking");
  const actions = {
    "New shoot": () => show("Import shoot"),
    "Create gallery": () => go("Delivery", "galleries"),
    "Quotes": () => go("Business", "quotes"),
    "Add booking": () => go("Studio", "new-booking"),
  };
  function openPanel(name: Panel) {
    setPanel(name);
    if (!dialog.current?.open) dialog.current?.showModal();
  }
  function undoLast() {
    undo();
    setLast(undefined);
    dialog.current?.close();
  }
  function resolve(verdict: "pick" | "reject") {
    setLast({ id: next.id, action: verdict === "pick" ? "Kept" : "Culled" });
    decide(next.id, verdict);
    dialog.current?.close();
  }
  const initial = initials || brand[0] || "S";
  const date = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const lastIndex = shoot.frames.findIndex((f) => f.id === last?.id);
  return (
    <div className="studio-home">
      <header>
        <div className="logo">
          <StudioMark />
          StillRoom
        </div>
        <nav aria-label="Workspaces">
          {workspaces.map((name) => (
            <button
              key={name}
              aria-current={name === "Home" ? "page" : undefined}
              onClick={() => {
                if (name === "More") openPanel("More");
                else if (name === "Home") window.scrollTo(0, 0);
                else go(name);
              }}
            >
              <Icon name={name} />
              <Label name={name}/>
            </button>
          ))}
        </nav>
        <div className="tools">
          <button aria-label="Search" onClick={() => show("Quick search")}>
            <Icon name="search" />
          </button>
          <button
            aria-label="Notifications"
            onClick={() => openPanel("Notifications")}
          >
            <Icon name="bell" />
          </button>
          <button
            className="avatar"
            aria-label="Settings"
            title={brand || "Studio"}
            onClick={() => show("Settings")}
          >
            {initial.slice(0, 2).toUpperCase()}
          </button>
        </div>
      </header>
      <div className="sky" />
      <main>
        <WorkspaceHeading
          title={<><span>{brand || "Your studio"},</span> <em>today.</em></>}
          detail={date}
          art="/home/film.png"
          actions={[
            ["All shoots", Images, () => go("Culling")],
            ["Open project", FolderOpen, () => project(shoot)],
          ]}
        />
        <div className="home-grid">
          <article>
            <button
              className="home-prints"
              onClick={() => project(shoot)}
              aria-label={"Open project " + shoot.name}
            >
              <img
                src={shoot.frames.find((f) => f.src !== photo)?.src || photo}
                alt=""
              />
              <img src={photo} alt="" />
            </button>
            <div>
              <span className="tag" role="status">
                {remaining
                  ? remaining +
                    " frame" +
                    (remaining === 1 ? "" : "s") +
                    " left"
                  : "Review complete"}
              </span>
              <h2>{title(shoot)}</h2>
              <p>
                {stats.total - remaining} of {stats.total} reviewed · {stats.kept}{" "}
                {stats.kept === 1 ? "keeper" : "keepers"}
              </p>
              <progress aria-label="Frames reviewed" max={stats.total} value={stats.total - remaining} />
              <button className="primary" onClick={() => openPanel(primary)}>
                {primary}
                <Icon name="arrow" />
              </button>
              {last && lastIndex >= 0 && (
                <div className="home-result" role="status">
                  <span>{last.action} frame {lastIndex + 1}</span>
                  <button onClick={undoLast}><Undo2 size={15} /> Undo</button>
                </div>
              )}
            </div>
          </article>
          <aside>
            <div className="head">
              <h2><Label name="Coming up"/></h2>
              <button onClick={calendar} aria-label="Calendar">
                <Icon name="arrow" />
              </button>
            </div>
            <div>
              {!upcoming.length && <button className="slot" onClick={calendar}>Open calendar to plan your next shoot <Icon name="next" /></button>}
              {upcoming.slice(0, 3).map((slot) => {
                const [, month, day] = slot.dateLabel.split(" ");
                return (
                  <button
                    className="slot"
                    key={slot.id}
                    onClick={() => schedule(slot.id)}
                  >
                    <span className="slot-date">
                      {month}
                      <strong>{day?.replace(",","")}</strong>
                    </span>
                    <span>
                      {slot.clientName || slot.title}
                      <small>
                        {slot.timeLabel.slice(0, 5)} ·{" "}
                        {slot.status === "available"
                          ? "Available"
                          : slot.quoteId ? slot.title : slot.sessionType}
                      </small>
                    </span>
                    <Icon name="next" />
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
        <TodayQueue/>
        <div className="quick-actions">
          {(Object.keys(actions) as (keyof typeof art)[]).map((label) => (
            <button key={label} onClick={actions[label]}>
              <svg aria-hidden="true" viewBox="0 0 24 24">
                {art[label]}
              </svg>
              <Label name={label}/>
            </button>
          ))}
        </div>
        <div className="row">
          <h2><Label name="Recent shoots"/></h2>
          <button onClick={() => go("Culling")}>
            <Label name="View all"/> <Icon name="arrow" />
          </button>
        </div>
        <div className="photos">
          {recent.map((item) => {
            const { kept, review, unflagged } = computeShootTelemetry(item);
            return (
              <button
                key={item.id}
                className="shoot-card"
                onClick={() => project(item)}
              >
                <span className="cover">
                  <img
                    alt=""
                    src={item === shoot ? photo : item.frames[0].src}
                  />
                  <span className="count">
                    <Icon name="stack" />
                    {item.frames.length}
                  </span>
                </span>
                <b>{title(item)}</b>
                <small>
                  {kept} {kept === 1 ? "keeper" : "keepers"} · {review + unflagged ? (review + unflagged) + " to review" : "Review complete"}
                </small>
              </button>
            );
          })}
        </div>
      </main>
      <dialog
        ref={dialog}
        aria-label={panel}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="head">
          <h2>{panel}</h2>
          <button aria-label="Close" onClick={() => dialog.current?.close()}>
            <Icon name="close" />
          </button>
        </div>
        {panel === "More" &&
          <MoreMenu go={go} />}
        {panel === "Notifications" && (
          <>
            <button className="slot" onClick={() => openPanel(primary)}>
              {title(shoot)} ·{" "}
              {remaining ? remaining + " to review" : "Review complete"}
              <Icon name="next" />
            </button>
            {upcoming[0] && (
              <button className="slot" onClick={() => schedule(upcoming[0].id)}>
                {upcoming[0].dateLabel} · {upcoming[0].clientName || upcoming[0].title}
                <Icon name="next" />
              </button>
            )}
          </>
        )}
        {panel === "Review frame" && next && (
          <>
            <img src={next.src} alt={next.title} />
            <p>
              {title(shoot)} · Frame {index + 1} of {stats.total}
            </p>
            <div className="actions">
              <button className="secondary" onClick={() => resolve("reject")}>
                Cull
              </button>
              <button className="primary" onClick={() => resolve("pick")}>
                Keep <Icon name="arrow" />
              </button>
            </div>
          </>
        )}
        {panel === "View selection" && (
          <>
            <img src={photo} alt={title(shoot)} />
            <p>
              {title(shoot)} · {stats.kept} of {stats.total} kept
            </p>
            <button className="primary" onClick={() => project(shoot)}>
              Open project <Icon name="arrow" />
            </button>
          </>
        )}
        {last && lastIndex >= 0 && (
          <button
            className="slot"
            onClick={undoLast}
          >
            Frame {lastIndex + 1} · {last.action} · Undo review
          </button>
        )}
      </dialog>
    </div>
  );
}

import { WorkspaceHeading } from "./WorkspaceHeading";
import { CalendarPlus, List } from "lucide-react";
import { Mark as StudioMark } from "./Identity";
import { MoreMenu } from "./MoreMenu";
import { EmptyState, NoResults } from "./EmptyState";
import { useWorkspaceState } from "./workspace";
import {Label,Appointments,ShootDay} from "./Pilot";
import {StudioOps,Mark} from "./Operations";
import {HoldFields} from "./Workflow";
import {dayKey,expired,finish,isUpcoming} from "./jobModel";
import {dateOf, conflicts, nextGap} from "./jobModel";
import {useJobs} from "./JobHub";
import { calendarFile } from "./studioExports";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { BookingSlot } from "@/types/studio";
import { formatInr } from "@/lib/studioMath";
import type { Profile } from "./Identity";
import "./studio-calendar.css";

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
function icon(name: keyof typeof paths) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d={paths[name]} />
    </svg>
  );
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

const titles: Record<string, string> = {
  "slot-1": "Golden hour portraits",
  "slot-2": "Wedding coverage",
  "slot-3": "Editorial lookbook",
  wedding: "Wedding walkthrough",
};
const covers: Record<string, string> = {
  "slot-1": "/studio/golden-hour.png",
  "slot-3": "/studio-skylight.webp",
  wedding: "/gallery/koma_01.webp",
};
const shots = [
  "Wide establishing shot",
  "Candid moments",
  "Close-up details",
  "Final portrait",
];
const states = {
  confirmed: "Confirmed",
  reserved: "Reserved",
  available: "Available",
};
const shortDate = (d: Date) =>
  d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const longDate = (d: Date) =>
  d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
const month = (d: Date, style: "short" | "long" = "long") =>
  d.toLocaleDateString("en-US", { month: style });
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function timeRange(slot: BookingSlot) {
  if (slot.timeLabel.includes("–")) return slot.timeLabel;
  const [h, m] = slot.timeLabel.split(":").map(Number);
  const end = h * 60 + m + slot.durationMin;
  return (
    slot.timeLabel +
    " – " +
    String(Math.floor(end / 60) % 24).padStart(2, "0") +
    ":" +
    String(end % 60).padStart(2, "0")
  );
}
const nameOf = (s: BookingSlot) =>
  s.clientName || (s.id === "slot-2" ? "Discovery call" : s.title);
function Status({ slot }: { slot: BookingSlot }) {
  const status = expired(slot)?"Expired":states[slot.status];
  return (
    <div className="tag">
      <b className={"dot " + status} />
      {status}
    </div>
  );
}

type Panel =
  | "Studio resources" | "Session plan" | "Session details"
  | "Reserve slot"
  | "Add booking"
  | "Shot lists"
  | "Invitation preview"
  | "Studio agenda"
  | "Find a booking"
  | "Upcoming sessions"
  | "More";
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
      aria-label={title}
      onCancel={close}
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
export function useCalendarState() {
  const [focus, select] = useWorkspaceState<{ id: string; date?: number }>("calendar.focus", {
    id: "",
  });
  const [checks, update] = useWorkspaceState<Record<string, string[]>>("calendar.checks", {});
  const [creating, setCreating] = useState(false);
  return { focus, select, checks, update, creating, setCreating };
}

type Props = {
  p: Profile;
  slots: BookingSlot[];
  calendar: ReturnType<typeof useCalendarState>;
  save: (slot: BookingSlot) => void;
  go: (page: string, tab?: string) => void;
  show: (name: string) => void;
};
export function StudioCalendar({ slots, calendar, save, go, show, p }: Props) {
  const { focus, select, checks, update } = calendar;
  const hub = useJobs();
  const [,refresh]=useState(0)
  useLayoutEffect(()=>{
    const next=Math.min(...slots.filter(s=>s.status==="reserved"&&s.expires&&!expired(s)).map(s=>Date.parse(s.expires!)))
    if(!Number.isFinite(next))return
    const timer=setTimeout(()=>refresh(v=>v+1),Math.min(2147483647,Math.max(1,next-Date.now()+5)))
    return ()=>clearTimeout(timer)
  })
  const [panel, setPanel] = useState<Panel | null>(null);
  useLayoutEffect(() => {
    if (calendar.creating) {
      setPanel("Add booking");
      calendar.setCreating(false);
    }
  }, [calendar.creating, calendar.setCreating]);
  const [query, search] = useState("");
  const [error, setError] = useState("");
  const close = () => {
    setPanel(null);
    search("");
    setError("");
  };
  const ordered = slots
    .map((slot) => ({ slot, date: dateOf(slot) }))
    .sort(
      (a, b) =>
        +a.date - +b.date || a.slot.timeLabel.localeCompare(b.slot.timeLabel),
    );
  const today = new Date().setHours(0, 0, 0, 0);
  const day =
    ordered.find((a) => a.slot.id === focus.id)?.date ??
    new Date(focus.date ?? today);
  const sessions = ordered.filter((a) => +a.date === +day).map((a) => a.slot);
  const slot = sessions.find((s) => s.id === focus.id) ?? sessions[0];
  const title = slot && (titles[slot.id] || slot.title);
  const photo = (slot && covers[slot.id]) || "/home/meadow.png";
  const year = day.getFullYear(),
    m = day.getMonth();
  const offset = new Date(year, m, 1).getDay();
  const cells =
    Math.ceil((offset + new Date(year, m + 1, 0).getDate()) / 7) * 7;
  const bookings = ordered.filter(({ slot }) => slot.status !== "available"&&!expired(slot));
  const now = Date.now();
  const upcoming = ordered.filter(({ slot }) => isUpcoming(slot, now));
  const matches = (panel === "Upcoming sessions" ? upcoming : ordered).filter(
    ({ slot, date }) =>
      [
        slot.title,
        slot.clientName,
        nameOf(slot),
        titles[slot.id],
        shortDate(date),
        states[slot.status],
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const taskKey = slot?.id ?? shortDate(day);
  const done = checks[taskKey] || [];
  const choose = (d: Date) => select({ id: "", date: +d });
  function entry({ slot, date }: (typeof ordered)[number]) {
    return (
      <button
        className="entry"
        key={slot.id}
        onClick={() => {
          select({ id: slot.id });
          close();
          window.scrollTo(0, 0);
        }}
      >
        <time>
          <small>{month(date, "short")}</small>
          {date.getDate()}
        </time>
        <span>
          <b>{nameOf(slot)}</b>
          <small>
            {timeRange(slot)} · {expired(slot)?"Expired":states[slot.status]}
          </small>
        </span>
        {icon("next")}
      </button>
    );
  }
  function reserve(form: HTMLFormElement) {
    const fields = new FormData(form);
    const clientName = String(fields.get("client")).trim();
    const kind = String(fields.get("kind") ?? "").trim();
    if (!clientName || ((!slot||panel==="Add booking") && !kind)) {
      setError("Enter a client and session name.");
      return;
    }
    const booking: BookingSlot = slot && panel!=="Add booking"
      ? { ...slot, clientName, status: "reserved" }
      : {
          id: "booking-" + crypto.randomUUID(),
          title: kind,
          clientName,
          sessionType: "Portrait Studio",
          dateLabel: shortDate(new Date(String(fields.get("date")) + "T00:00:00")),
          timeLabel: String(fields.get("time")),
          durationMin: Number(fields.get("duration") || 60),
          buffer: Number(fields.get("buffer") || 0),
          depositInr: 0,
          status: "reserved",
        };
    const until=String(fields.get("until")||"");
    if(until&&!(Date.parse(until)>Date.now())){setError("Choose a future expiry.");return}
    Object.assign(booking,{timeLabel:String(fields.get("time")),durationMin:Number(fields.get("duration")),setup:Number(fields.get("setup")),buffer:Number(fields.get("buffer")),venue:String(fields.get("address")),category:String(fields.get("category")),depositInr:Number(fields.get("advance")),expires:until?new Date(until).toISOString():undefined});
    const blocked = conflicts(booking, slots);
    if (blocked.length) {
      const gap = nextGap(booking, slots);
      setError("Overlaps " + blocked.map(b => b.clientName || b.title).join(", ") +
        ". Next opening " + gap.dateLabel + " · " + gap.timeLabel);
      return;
    }
    save(booking);
    select({ id: booking.id });
    setPanel("Session details");
  }
  const active =
    slot?.status === "available"
      ? "Reserve slot"
      : slot
        ? "View session"
        : "Add booking";
  const tools = (tab: string) => go("Studio", tab);
  return (
    <div className="studio-home studio-calendar">
      <header>
        <button className="logo" onClick={() => go("Today")}>
          <StudioMark />StillRoom
        </button>
        <nav aria-label="Workspaces">
          {workspaces.map((name) => (
            <button
              key={name}
              aria-current={name === "Studio" ? "page" : undefined}
              onClick={() => {
                if (name === "More") setPanel("More");
                else if (name === "Studio") window.scrollTo(0, 0);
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
            onClick={() => setPanel("Find a booking")}
          >
            {icon("search")}
          </button>
          <button
            aria-label="Notifications"
            onClick={() => setPanel("Upcoming sessions")}
          >
            {icon("bell")}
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
          title={<>Studio <em>calendar.</em></>}
          detail={shortDate(day) + " · " + sessions.length + (sessions.length === 1 ? " session" : " sessions")}
          art="/studio/planner.png"
          actions={[
            ["Agenda", List, () => setPanel("Studio agenda")],
            ["Add booking", CalendarPlus, () => setPanel("Add booking")],
          ]}
        />
        <section id="planner">
          <div id="month">
            <div className="line">
              <h2 aria-live="polite">
                {month(day)} <span>{year}</span>
              </h2>
              <div id="controls">
                <button
                  onClick={() => {
                    const now = new Date();
                    now.setHours(0, 0, 0, 0);
                    choose(now);
                  }}
                >
                  Today
                </button>
                <button
                  aria-label="Previous month"
                  onClick={() => choose(new Date(year, m - 1, 1))}
                >
                  {icon("next")}
                </button>
                <button
                  aria-label="Next month"
                  onClick={() => choose(new Date(year, m + 1, 1))}
                >
                  {icon("next")}
                </button>
              </div>
            </div>
            <div id="days">
              {weekdays.map((w) => (
                <small key={w}>{w}</small>
              ))}
              {Array.from({ length: cells }, (_, i) => {
                const d = new Date(year, m, i + 1 - offset);
                const match =
                  +d === +day
                    ? slot
                    : ordered.find((a) => +a.date === +d)?.slot;
                return (
                  <button
                    key={+d}
                    className={d.getMonth() !== m ? "other" : ""}
                    aria-label={
                      longDate(d) + (match ? ", " + (expired(match)?"Expired":states[match.status]) : "")
                    }
                    aria-current={+d === today ? "date" : undefined}
                    aria-pressed={+day === +d}
                    onClick={() => choose(d)}
                  >
                    {d.getDate()}
                    {match && <b className={"dot " + (expired(match)?"Expired":states[match.status])} />}
                  </button>
                );
              })}
            </div>
            <div id="legend">
              {["Confirmed", "Reserved", "Available"].map((label) => (
                <span key={label}>
                  <b className={"dot " + label} /> {label}
                </span>
              ))}
            </div>
          </div>
          <div id="feature" aria-live="polite">
            <img src={photo} alt="" />
            {slot && <Status slot={slot} />}
            {sessions.length > 1 && (
              <select
                aria-label="Session time"
                value={slot.id}
                onChange={(e) => select({ id: e.target.value })}
              >
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {timeRange(s)}
                  </option>
                ))}
              </select>
            )}
            <small>{longDate(day)}</small>
            <h3>{slot ? nameOf(slot) : "A free day."}</h3>
            <div>
              {slot
                ? title + " · " + timeRange(slot)
                : "No sessions scheduled."}
            </div>
            <button
              className="primary"
              onClick={() =>
                setPanel(active === "View session" ? "Session details" : active)
              }
            >
              {active}
              {icon("arrow")}
            </button>
          </div>
        </section>
        <section id="shortcuts">
          <button onClick={() => tools("albums")}>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path
                d="M2 5Q8 3 12 6Q16 3 22 5V20Q16 18 12 21Q8 18 2 20Z"
                fill="#ffd9ae"
              />
              <path d="M12 6V21M5 9l4 1m-4 3 4 1" />
              <rect x="15" y="8" width="4" height="6" rx="1" fill="white" />
            </svg>
            Albums
          </button>
          <button onClick={() => tools("invitations")}>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path fill="#e5d8ff" d="M2 10L12 2L22 10V21H2Z" />
              <path fill="white" d="M5 11V4H19V11L12 16Z" />
              <path fill="#ff927d" d="M12 12l-2-2q-2-3 2-2 4-1 2 2z" />
              <path d="M2 10l10 6 10-6" />
            </svg>
            Invitations
          </button>
          <button onClick={() => tools("shotlist")}>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <rect x="4" y="4" width="16" height="18" rx="3" fill="#b5e4ce" />
              <rect x="8" y="2" width="8" height="5" rx="2" fill="white" />
              <path d="M8 12l1 1 2-2m3 1h3m-9 5 1 1 2-2m3 1h3" />
            </svg>
            Shot lists
          </button>
          <button onClick={() => tools("portfolio")}>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <rect
                x="5"
                y="3"
                width="16"
                height="16"
                rx="3"
                fill="#fff"
                transform="rotate(8 13 11)"
              />
              <rect x="2" y="6" width="17" height="15" rx="3" fill="#b0dbff" />
              <circle cx="14" cy="11" r="2" fill="#ffce76" />
              <path d="M2 18l5-6 7 9H5q-3 0-3-3" fill="#fff" />
            </svg>
            Portfolio
          </button>
        </section>
        <div className="row">
          <h2>Coming up</h2>
          <button onClick={() => setPanel("Studio agenda")}>
            View agenda {icon("arrow")}
          </button>
        </div>
        <section id="list">
          {upcoming.length ? (
            upcoming.slice(0, 3).map(entry)
          ) : (
            <EmptyState kind="calendar" title="No upcoming sessions" hint="Add a booking to plan your next shoot." />
          )}
        </section>
        <Appointments/><button className="ops-launch" onClick={()=>setPanel("Studio resources")}><Mark type="gear"/>Studio resources</button>
        <section className="studio-export">
          <div>
            <h2><Label name="Studio schedule"/></h2>
            <p>{bookings.length} reserved or confirmed sessions · Local times</p>
          </div>
          <button className="primary" disabled={!bookings.length} onClick={() => calendarFile(bookings, p.brand.trim())}>
            Download calendar {icon("arrow")}
          </button>
        </section>
      </main>

      {panel && (
        <Sheet key={panel} title={panel} close={close}>
          {panel==="Studio resources"?<StudioOps/>:panel==="Session plan"&&slot?<StudioOps slot={slot}/>:panel === "More" ? (
            <MoreMenu go={go} />
          ) : panel === "Reserve slot" || panel === "Add booking" ? (
            <>
              {panel === "Reserve slot" && <p>{shortDate(day)}</p>}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  reserve(e.currentTarget);
                }}
              >
                <label>
                  Client name
                  <input
                    autoFocus
                    name="client"
                    maxLength={36}
                    required
                    placeholder="Name"
                  />
                </label>
                {slot && panel!=="Add booking" ? (
                  <div className="line">
                    <span>{title}</span>
                    <b>{timeRange(slot)}</b>
                  </div>
                ) : (
                  <>
                    <label>
                      Date
                      <input type="date" name="date" required defaultValue={dayKey(day)} />
                    </label>
                    <label>
                      Session
                      <input
                        name="kind"
                        defaultValue="Portrait session"
                        required
                        maxLength={36}
                      />
                    </label>
                  </>
                )}
                <HoldFields slot={panel==="Add booking"?undefined:slot}/>
                {error && <p role="alert">{error}</p>}
                <button className="primary">Reserve slot</button>
              </form>
            </>
          ) : panel === "Session details" && slot ? (
            <>
              <img className="banner" src={photo} alt="" />
              <Status slot={slot} /><ShootDay s={slot} shots={shots} done={done} update={next=>update(prev=>({...prev,[taskKey]:next}))}/><button className="sub" onClick={()=>setPanel("Session plan")}>Crew, kit & reschedule</button>
              <h3>{nameOf(slot)}</h3>
              {slot.expires&&<p>{slot.confirmedAt?"Originally held until":expired(slot)?"Hold expired":"Held until"} · {new Date(slot.expires).toLocaleString()}</p>}
              {slot.confirmedAt&&<p>Confirmed · {new Date(slot.confirmedAt).toLocaleString()}</p>}
              <p>{slot.category||slot.sessionType} · {slot.setup||0} min setup · {slot.buffer||0} min travel each way · Ends {finish(slot.timeLabel,slot.durationMin)}</p>
              <button className="sub" onClick={()=>setPanel("Add booking")}>Add another session</button>
              {slot.venue && <p>{slot.venue}</p>}
              {slot.override && <p>Conflict override · {slot.override}</p>}
              {slot.quoteId && <button className="sub" onClick={() => hub.fromSession(slot.quoteId!)}>Open linked job {icon("arrow")}</button>}
              <p>{title}</p>
              <div className="line">
                <span>{longDate(day)}</span>
                <b>{timeRange(slot)}</b>
              </div>
              {slot.depositInr > 0 && (
                <div className="line">
                  <span>Requested advance</span>
                  <b>{formatInr(slot.depositInr)}</b>
                </div>
              )}
              {slot.status==="reserved"&&conflicts(slot,slots).length>0&&<p role="alert">Overlaps another booking.</p>}
              {slot.status === "reserved" ? (
                <button
                  className="primary"
                  disabled={expired(slot)||conflicts(slot,slots).length>0}
                  onClick={() => {if(!expired(slot)&&!conflicts(slot,slots).length)save({ ...slot, status: "confirmed",confirmedAt:new Date().toISOString() })}}
                >
                  Confirm booking {icon("arrow")}
                </button>
              ) : (
                <button
                  className="primary"
                  onClick={() => setPanel("Shot lists")}
                >
                  Open shot list {icon("arrow")}
                </button>
              )}
              <button
                className="sub"
                onClick={() => setPanel("Invitation preview")}
              >
                Preview invitation
              </button>
            </>
          ) : panel === "Invitation preview" && slot ? (
            <>
              <img className="banner" src={photo} alt="" />
              <h3>{nameOf(slot)}</h3>
              <p>Join us for {title}.</p>
              <div className="line">
                <span>{longDate(day)}</span>
                <b>{slot.timeLabel.slice(0, 5)}</b>
              </div>
              <button className="sub" onClick={() => calendarFile([{ slot, date: day }], p.brand.trim())}>
                Download calendar invitation
              </button>
              <button className="primary" onClick={close}>
                Done {icon("arrow")}
              </button>
            </>
          ) : panel === "Shot lists" ? (
            <>
              <p>{slot ? nameOf(slot) : longDate(day)}</p>
              {shots.map((label) => (
                <label className="line" key={label}>
                  {label}
                  <input
                    type="checkbox"
                    checked={done.includes(label)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...done, label]
                        : done.filter((s) => s !== label);
                      update((prev) => ({ ...prev, [taskKey]: next }));
                    }}
                  />
                </label>
              ))}
              <button className="primary" onClick={close}>
                Done {icon("arrow")}
              </button>
            </>
          ) : (
            <>
              {panel === "Find a booking" && (
                <input
                  type="search"
                  autoFocus
                  aria-label="Search bookings"
                  placeholder="Search bookings"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              )}
              {matches.length ? (
                matches.map(entry)
              ) : (
                query.trim() ? (
                  <NoResults subject="bookings" hint="Try a client, date or session title." reset={() => search("")} />
                ) : (
                  <EmptyState kind="calendar" title="No more sessions" hint="Choose a day on the calendar to add a booking." />
                )
              )}
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}

import { useState, useRef, useEffect, type ReactNode } from "react";
import {
  ArrowRight,
  Check,
  CalendarDays,
  Clock3,
  Zap,
  GitBranch,
  Mail,
  Plus,
  Search,
  ArrowUpRight,
  Play,
  List,
  RotateCcw,
  PencilLine,
  UserRound,
} from "lucide-react";
import type {
  BookingSlot,
  CrmLead,
  LeadStage,
  WorkflowRule,
} from "@/types/studio";
import { formatInr } from "@/lib/studioMath";

function Room({
  title,
  accent,
  tools,
  children,
  kind,
}: {
  title: string;
  accent: string;
  tools: ReactNode;
  children: ReactNode;
  kind: string;
}) {
  return (
    <main className={"room " + kind}>
      <header>
        <h1>
          {title} <em>{accent}</em>
        </h1>
        {tools}
      </header>
      {children}
    </main>
  );
}
function Tabs({
  items,
  active,
  select,
}: {
  items: string[];
  active: number;
  select: (v: number) => void;
}) {
  return (
    <div className="room-tabs">
      {items.map((item, i) => (
        <button
          key={item}
          aria-pressed={active === i}
          onClick={() => select(i)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
const months = ["Agenda", "December 2026", "January 2027"];
function monthOf(s: BookingSlot) {
  return s.dateLabel.includes("Jan") ? 2 : s.dateLabel.includes("Dec") ? 1 : 0;
}
function dateOf(s: BookingSlot) {
  return Number(s.dateLabel.split(" ").pop());
}
export function Planner({
  slots,
  focus,
  reserve,
}: {
  slots: BookingSlot[];
  focus: { id: string };
  reserve: (id: string, name: string) => void;
}) {
  const [month, setMonth] = useState(1),
    [day, setDay] = useState(19),
    [id, pick] = useState(""),
    [name, write] = useState("");
  const visible = slots.filter((s) => !month || monthOf(s) === month);
  const choices = visible.filter((s) => !month || dateOf(s) === day);
  const slot = choices.find((s) => s.id === id) || choices[0];
  function choose(m: number, s?: BookingSlot) {
    setMonth(m);
    pick(s?.id || "");
    setDay(s ? dateOf(s) : 1);
    write("");
  }
  const applied = useRef<typeof focus | null>(null);
  useEffect(() => {
    if (applied.current === focus) return;
    applied.current = focus;
    const s = slots.find((v) => v.id === focus.id);
    if (s) choose(monthOf(s), s);
  }, [focus, slots]);
  return (
    <Room
      kind="schedule"
      title="Studio"
      accent="calendar"
      tools={
        <Tabs
          items={months}
          active={month}
          select={(m) =>
            choose(
              m,
              slots.find((s) => !m || monthOf(s) === m),
            )
          }
        />
      }
    >
      <div className="room-sheet">
        {month ? (
          <section className="dates">
            <div className="calendar-grid">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((v) => (
                <b key={v}>{v}</b>
              ))}
              {Array.from({ length: 31 }, (_, i) => (
                <button
                  key={i}
                  style={i ? {} : { gridColumn: month === 1 ? 3 : 6 }}
                  aria-pressed={day === i + 1}
                  onClick={() => {
                    setDay(i + 1);
                    pick("");
                    write("");
                  }}
                >
                  {i + 1}
                  {visible
                    .filter((s) => dateOf(s) === i + 1)
                    .map((s) => (
                      <span key={s.id} data-status={s.status} title={s.title}>
                        {s.clientName || "Open slot"}
                      </span>
                    ))}
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section className="dates">
            {visible.map((s) => (
              <button
                key={s.id}
                className="appointment"
                aria-pressed={slot === s}
                onClick={() => choose(0, s)}
              >
                <span className="ticket">
                  {s.dateLabel.split(" ")[1]}
                  <b>{dateOf(s)}</b>
                </span>
                <span>
                  <strong>{s.title}</strong>
                  <small>
                    {s.timeLabel} · {s.clientName || "Available"}
                  </small>
                </span>
                <ArrowUpRight />
              </button>
            ))}
          </section>
        )}
        <aside key={slot?.id || day}>
          {month !== 0 && choices.length > 1 && (
            <Tabs
              items={choices.map((v) => v.timeLabel)}
              active={choices.indexOf(slot)}
              select={(i) => choose(month, choices[i])}
            />
          )}
          {slot ? (
            <>
              <div className="tear">
                <small>
                  {slot.dateLabel.split(",")[0]} ·{" "}
                  {slot.dateLabel.split(" ")[1]}
                </small>
                <b>{dateOf(slot)}</b>
              </div>
              <div className="tag" data-status={slot.status}>
                {slot.status}
              </div>
              <h2>{slot.title}</h2>
              <p>
                <Clock3 />
                {slot.timeLabel} · {slot.durationMin} min
              </p>
              <p>
                <CalendarDays />
                {slot.depositInr
                  ? formatInr(slot.depositInr) + " retainer"
                  : "Free consultation"}
              </p>
              {slot.status === "available" ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (name.trim()) reserve(slot.id, name.trim());
                  }}
                >
                  <label>
                    Client name
                    <input
                      required
                      value={name}
                      onChange={(e) => write(e.target.value)}
                      placeholder="Name or studio"
                    />
                  </label>
                  <button className="ink-btn" disabled={!name.trim()}>
                    Reserve session <ArrowRight />
                  </button>
                </form>
              ) : (
                <p>
                  <UserRound />
                  {slot.clientName}
                </p>
              )}
            </>
          ) : (
            <>
              <CalendarDays />
              <h2>
                {months[month].split(" ")[0]} {day}
              </h2>
              <p>No sessions on this date.</p>
              <button
                className="ink-btn"
                onClick={() =>
                  choose(
                    0,
                    slots.find((s) => s.status === "available") || slots[0],
                  )
                }
              >
                See agenda <List />
              </button>
            </>
          )}
        </aside>
      </div>
    </Room>
  );
}
const stages: LeadStage[] = ["inquiry", "quoted", "booked", "delivered"];
const labels = ["Inquiry", "Quoted", "Booked", "Delivered"];
export function Ledger({
  leads,
  move,
  add,
}: {
  leads: CrmLead[];
  move: (id: string, s: LeadStage) => void;
  add: (l: Omit<CrmLead, "id">) => void;
}) {
  const [stage, filter] = useState(0),
    [query, search] = useState(""),
    [id, pick] = useState(""),
    [adding, create] = useState(false);
  const rows = leads.filter(
    (l) =>
      (!stage || l.stage === stages[stage - 1]) &&
      [l.clientName, l.eventType, l.source]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const l = rows.find((row) => row.id === id) || rows[0],
    index = l ? stages.indexOf(l.stage) : -1;
  return (
    <Room
      kind="ledger"
      title="Client"
      accent="pipeline"
      tools={
        <button className="ink-btn" onClick={() => create(!adding)}>
          <Plus />
          New inquiry
        </button>
      }
    >
      <div className="room-sheet">
        <section className="register">
          <div className="searchline">
            <Search />
            <input
              type="search"
              placeholder="Search clients, shoots or sources"
              aria-label="Search clients"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          <Tabs
            active={stage}
            items={["All", ...labels].map(
              (v, i) =>
                v +
                "  " +
                leads.filter((x) => !i || x.stage === stages[i - 1]).length,
            )}
            select={filter}
          />
          {rows.map((x) => (
            <button
              key={x.id}
              className="ledger-row"
              aria-pressed={!adding && x === l}
              onClick={() => {
                pick(x.id);
                create(false);
              }}
            >
              <b className="seal">{x.clientName[0]}</b>
              <span>
                <strong>{x.clientName}</strong>
                <small>{x.eventType}</small>
              </span>
              <span className="tag" data-status={x.stage}>
                {x.stage}
              </span>
              <b>{formatInr(x.budgetInr)}</b>
            </button>
          ))}
          {!rows.length && (
            <button
              className="quiet-btn"
              onClick={() => {
                filter(0);
                search("");
              }}
            >
              No matches · Clear filters
            </button>
          )}
          <footer>
            {rows.length} {rows.length === 1 ? "client" : "clients"} · Total budget{" "}
            {formatInr(rows.reduce((n, x) => n + x.budgetInr, 0))}
          </footer>
        </section>
        <aside key={adding ? "new" : l?.id}>
          {adding ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const field = (s: string) => String(data.get(s)).trim();
                if (!field("client") || !field("event")) return;
                add({
                  clientName: field("client"),
                  eventType: field("event"),
                  eventDate: field("date"),
                  budgetInr: Number(field("budget")),
                  source: "Direct",
                  stage: "inquiry",
                  assignedCrewIds: [],
                  email: "",
                  phone: "",
                });
                filter(0);
                search(field("client"));
                pick("");
                create(false);
              }}
            >
              <h2>New inquiry</h2>
              {["client", "event", "date", "budget"].map((v, i) => (
                <label key={v}>
                  {["Client name", "Shoot type", "Event date", "Budget (₹)"][i]}
                  <input
                    required
                    name={v}
                    pattern={i < 2 ? ".*\\S.*" : undefined}
                    type={["text", "text", "date", "number"][i]}
                    min={i === 3 ? 0 : undefined}
                  />
                </label>
              ))}
              <button className="ink-btn">
                Add client <ArrowRight />
              </button>
              <button type="button" onClick={() => create(false)}>
                Cancel
              </button>
            </form>
          ) : l ? (
            <>
              <small>CLIENT RECORD</small>
              <h2>{l.clientName}</h2>
              <p>{l.eventType}</p>
              <div className="deal-stages">
                {stages.map((v, i) => (
                  <button
                    key={v}
                    data-done={i <= index}
                    aria-pressed={i === index}
                    onClick={() => {
                      filter(0);
                      pick(l.id);
                      move(l.id, v);
                    }}
                  >
                    {labels[i]}
                  </button>
                ))}
              </div>
              {[
                [
                  "Event date",
                  new Date(l.eventDate + "T12:00:00").toLocaleDateString(
                    "en-GB",
                    { day: "numeric", month: "short", year: "numeric" },
                  ),
                ],
                ["Source", l.source],
                ["Budget", formatInr(l.budgetInr)],
              ].map(([k, v]) => (
                <p className="detail-line" key={k}>
                  {k}
                  <b>{v}</b>
                </p>
              ))}
              {(l.email || l.phone) && (
                <details>
                  <summary>Contact details</summary>
                  <p>{l.email}</p>
                  <p>{l.phone}</p>
                </details>
              )}
              {index < 3 ? (
                <button
                  className="ink-btn"
                  onClick={() => {
                    pick(l.id);
                    filter(0);
                    move(l.id, stages[index + 1]);
                  }}
                >
                  Move to {labels[index + 1]} <ArrowRight />
                </button>
              ) : (
                <p>
                  <Check />
                  Delivery complete
                </p>
              )}
            </>
          ) : (
            <p>Select a client to view their project.</p>
          )}
        </aside>
      </div>
    </Room>
  );
}

export function Flow({
  rules,
  toggle,
  brand,
}: {
  rules: WorkflowRule[];
  toggle: (id: string) => void;
  brand: string;
}) {
  const [selected, select] = useState(0),
    [editing, edit] = useState(false),
    [step, advance] = useState(0);
  const [versions, save] = useState<Record<string, string[]>>({});
  const w = rules[selected];
  if (!w) return <main className="room">No workflows yet.</main>;
  const values = versions[w.id] || [
    w.trigger,
    "All clients",
    w.channel,
    w.templatePreview,
  ];
  function update(i: number, v: string) {
    const next = [...values];
    next[i] = v;
    save({ ...versions, [w.id]: next });
    advance(0);
  }
  const names = [
    "Gallery handoff",
    "Guest invitations",
    "Quote follow-up",
    "Album reminder",
  ];
  return (
    <Room
      title="Studio"
      accent="workflows"
      kind="flow"
      tools={<small>Preview only · Nothing is sent</small>}
    >
      <div className="flow-panel">
        <nav aria-label="Workflows">
          {rules.map((r, i) => (
            <button
              key={r.id}
              aria-pressed={i === selected}
              onClick={() => {
                select(i);
                edit(false);
                advance(0);
              }}
            >
              <i data-on={r.enabled} />
              {names[i] || r.name}
            </button>
          ))}
        </nav>
        <div className="flow-desk" key={w.id}>
          <section>
            <div className="flow-head">
              <button
                role="switch"
                aria-checked={w.enabled}
                aria-label={"Toggle " + w.name}
                onClick={() => toggle(w.id)}
              >
                <i />
                {w.enabled ? "Enabled" : "Paused"}
              </button>
              <button
                className="quiet-btn"
                onClick={() => {
                  edit(!editing);
                  advance(0);
                }}
              >
                <PencilLine />
                {editing ? "Done" : "Edit workflow"}
              </button>
            </div>
            {[
              [
                w.trigger,
                "Booking confirmed",
                "Gallery ready",
                "Album approved",
              ],
              ["All clients", "Deposit paid", "Selections pending"],
              [w.channel, "Email", "WhatsApp", "Create task"],
            ].map((items, i) => {
              const Icon = step > i ? Check : [Zap, GitBranch, Mail][i];
              return (
                <div key={i} className="node" data-done={step > i}>
                  <span>
                    <Icon />
                  </span>
                  <label>
                    <small>{["WHEN", "IF", "THEN"][i]}</small>
                    {editing ? (
                      <select
                        value={values[i]}
                        onChange={(e) => update(i, e.target.value)}
                      >
                        {[...new Set(items)].map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    ) : (
                      <strong>{values[i]}</strong>
                    )}
                  </label>
                </div>
              );
            })}
          </section>
          <aside>
            <small>
              {values[2] === "Create task" ? "TASK" : "MESSAGE"} PREVIEW
            </small>
            <div className="letter" data-done={step === 3}>
              <b>{brand}</b>
              <small>{values[2]}</small>
              {editing ? (
                <textarea
                  aria-label="Message template"
                  value={values[3]}
                  onChange={(e) => update(3, e.target.value)}
                />
              ) : (
                <p>{values[3] || "Add a message to preview."}</p>
              )}
            </div>
            <p aria-live="polite">
              {
                [
                  "Rehearse with a sample that meets the rule.",
                  "Trigger matched. Check the condition next.",
                  "Condition met. Preview the final action.",
                  "Rehearsal complete. Nothing was sent or created.",
                ][step]
              }
            </p>
            <button
              disabled={!values[3].trim()}
              className="ink-btn"
              onClick={() => advance((step + 1) % 4)}
            >
              {step === 3 ? <RotateCcw /> : <Play />}
              {
                [
                  "Rehearse workflow",
                  "Check condition",
                  "Preview action",
                  "Reset preview",
                ][step]
              }
            </button>
          </aside>
        </div>
      </div>
    </Room>
  );
}

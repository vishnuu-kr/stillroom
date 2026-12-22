import { EmptyState } from "./EmptyState";
import { useWorkspaceState } from "./workspace";
import {ServiceLog,stopped} from "./Pilot";
import { useState, type ReactNode } from "react";
import type { BookingSlot, CrmLead, Quotation } from "@/types/studio";
import { useJobs } from "./JobHub";
import {
  blankFile,
  blankSheet,
  owed,
  overlap,
  type Call,
  type FileData,
  type SheetData,
  type Ops,
} from "./opsModel";
import {
  balance,
  dayKey,
  dayAfter,
  rupees,
  pretty,
  conflicts,
  expired,
  dateOf,
  finish,
} from "./jobModel";
import { computeQuotationTotals } from "@/lib/studioMath";
import { download, csv, calendarFile } from "./studioExports";
import "./ops.css";

export function Mark({ type }: { type: "crew" | "gear" | "file" | "print" }) {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 24 24"
      stroke="#25242b"
      strokeWidth="1.5"
      strokeLinejoin="round"
      fill="none"
      aria-hidden="true"
    >
      {type === "gear" ? (
        <>
          <path fill="#bbdafe" d="M2 7h5l2-3h6l2 3h5v13H2Z" />
          <circle cx="12" cy="13" r="5" fill="#fbfaf6" />
          <path d="M10 13q0-2 2-2" />
        </>
      ) : type === "crew" ? (
        <>
          <circle cx="16" cy="9" r="4" fill="#f4bf76" />
          <path d="M11 20v-3q6-8 11 0v3Z" fill="#ffdc89" />
          <circle cx="8" cy="7" r="4" fill="#fff0cb" />
          <path d="M1 20v-3q7-10 14 0v3Z" fill="#b6e4cd" />
        </>
      ) : type === "print" ? (
        <>
          <path d="M5 3h14v16H5z" fill="#fff" />
          <path fill="#cbbcf8" d="M2 8h20v10H2z" />
          <path fill="white" d="M6 14h12v8H6z" />
        </>
      ) : (
        <>
          <path d="M2 5h7l3 3h10v13H2Z" fill="#ffc56b" />
          <path d="M5 3h14v14H5Z" fill="white" />
          <path d="M8 7h8M8 10h5" />
          <path d="M2 13h20l-2 8H4Z" fill="#ffda99" />
        </>
      )}
    </svg>
  );
}
function Cover({
  title,
  sub,
  gear = false,
}: {
  title: string;
  sub: string;
  gear?: boolean;
}) {
  return (
    <div className="job-hero">
      <img
        src={gear ? "/studio/golden-hour.png" : "/business/udaipur.png"}
        alt=""
      />
      <strong>{title}</strong>
      <span>{sub}</span>
    </div>
  );
}
function Field({
  name,
  value,
  set,
  type = "text",
}: {
  name: string;
  value: string | number;
  set: (v: string) => void;
  type?: string;
}) {
  return (
    <label>
      {name}
      <input
        type={type}
        value={value}
        maxLength={500}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
function Amount({
  name,
  value,
  set,
  signed = false,
}: {
  name: string;
  value: number;
  set: (v: number) => void;
  signed?: boolean;
}) {
  return (
    <label>
      {name}
      <input
        type="number"
        step=".01"
        value={value || ""}
        placeholder="0"
        onChange={(e) =>
          set(
            Math.round(
              Math.min(1e10, Math.max(signed ? -1e10 : 0, +e.target.value)) *
                100,
            ) / 100,
          )
        }
      />
    </label>
  );
}
function Pick({
  name,
  value,
  set,
  options,
}: {
  name: string;
  value: string;
  set: (v: string) => void;
  options: string[];
}) {
  return (
    <label>
      {name}
      <select
        aria-label={name}
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        {options.map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
    </label>
  );
}
function Tick({
  label,
  value,
  set,
}: {
  label: string;
  value: boolean;
  set: (v: boolean) => void;
}) {
  return (
    <label className="wave-check">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => set(e.target.checked)}
      />
      {label}
    </label>
  );
}
function fold(
  title: string,
  body: ReactNode,
  type: "gear" | "file" | "crew" | "print" = "file",
) {
  return (
    <details className="wave">
      <summary>
        <Mark type={type} />
        {title}
      </summary>
      {body}
    </details>
  );
}
function useFile(l: CrmLead) {
  const hub = useJobs(),
    f = hub.ops.files[l.id] || blankFile;
  function patch(v: Partial<FileData>) {
    hub.setOps({
      ...hub.ops,
      files: { ...hub.ops.files, [l.id]: { ...f, ...v } },
    });
  }
  return { hub, f, patch };
}
function People({ l, select }: { l: CrmLead; select: (name: string) => void }) {
  const { f } = useFile(l);
  const people = [
    {
      name: l.clientName,
      role: "Primary",
      contact: l.contact?.preferred === "Email" ? l.email : l.phone || l.email,
    },
    ...f.people,
  ];
  return (
    <label>
      Recipient
      <select
        aria-label="Recipient"
        onChange={(e) => select(people[+e.target.value].name)}
      >
        {people.map((p, i) => (
          <option value={i} key={i}>
            {p.role} · {p.name} · {p.contact || "Contact missing"}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Recipient({
  lead,
  children,
}: {
  lead: CrmLead;
  children: (s: string) => ReactNode;
}) {
  const [name, set] = useState(lead.clientName);
  if(stopped(useJobs().ops,lead))return <p>Do not contact · Draft suppressed</p>
  return (
    <>
      <People l={lead} select={set} />
      {children(name)}
    </>
  );
}
function documentFile(
  title: string,
  lines: string[],
  brand: string,
  photo = "",
) {
  const esc = (v: string) =>
    v.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const write = (cover: string) =>
    download(
      new Blob(
        [
          "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width, initial-scale=1'><title>" +
            esc(title) +
            "</title><style>body{margin:5% auto;max-width:720px;padding:18px;background:#fffdfa;color:#242522;font:16px/1.5 system-ui;overflow-wrap:anywhere}h1{font:italic 38px Georgia}p{white-space:pre-wrap;border-bottom:1px solid #ddd;padding-bottom:12px;break-inside:avoid}img{width:100%;height:200px;object-fit:cover;border-radius:24px}</style><b>" +
            esc(brand) +
            "</b>" +
            (cover ? "<img alt='' src='" + cover + "'>" : "") +
            "<h1>" +
            esc(title) +
            "</h1>" +
            lines
              .filter(Boolean)
              .map((v) => "<p>" + esc(v) + "</p>")
              .join(""),
        ],
        { type: "text/html" },
      ),
      "StillRoom-" + title.replace(/[^\w-]/g, "-") + ".html",
    );
  if (!photo) {
    write("");
    return;
  }
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = 1000;
    c.height = 400;
    const scale = Math.max(c.width / img.width, c.height / img.height);
    c.getContext("2d")!.drawImage(
      img,
      (1000 - img.width * scale) / 2,
      (400 - img.height * scale) / 2,
      img.width * scale,
      img.height * scale,
    );
    write(c.toDataURL("image/jpeg", 0.88));
  };
  img.onerror = () => write("");
  img.src = photo;
}
export function ClientFile({
  lead: l,
  repeat,
}: {
  lead: CrmLead;
  repeat: (root: string) => void;
}) {
  const { hub, f, patch } = useFile(l),
    root = f.root || l.id;
  const [state, choose] = useState(f.state),
    [reason, why] = useState(f.reason),
    [other, rival] = useState(f.other),
    [revisit, when] = useState(f.revisit);
  return (
    <div className="job-form ops">
      <Cover title={l.clientName} sub={f.state + " · " + l.eventType} />
      {fold(
        "Contacts · " + (f.people.length + 1),
        <>
          <p>
            {l.clientName} · {l.phone} · {l.email}
          </p>
          {f.people.map((p, i) => {
            const edit = (v: Partial<typeof p>) =>
              patch({
                people: f.people.map((a, n) => (n === i ? { ...p, ...v } : a)),
              });
            return (
              <div className="job-event" key={i}>
                <Pick
                  name="Relationship"
                  options={["Couple", "Family", "Planner", "Payer", "Other"]}
                  value={p.role}
                  set={(role) => edit({ role })}
                />
                <Field
                  name="Contact name"
                  value={p.name}
                  set={(name) => edit({ name })}
                />
                <Field
                  name="Phone or email"
                  value={p.contact}
                  set={(contact) => edit({ contact })}
                />
                <button
                  onClick={() =>
                    patch({ people: f.people.filter((_, k) => i !== k) })
                  }
                >
                  Remove contact
                </button>
              </div>
            );
          })}
          <button
            onClick={() =>
              patch({
                people: [
                  ...f.people,
                  { role: "Family", name: "", contact: "" },
                ],
              })
            }
          >
            Add contact
          </button>
        </>,
        "crew",
      )}
      {fold(
        "Opportunity · " + f.state,
        <>
          <Pick
            name="Opportunity status"
            value={state}
            set={(v) => choose(v as typeof state)}
            options={["Active", "Paused", "Lost"]}
          />
          {state !== "Active" && (
            <>
              <Field name="Reason" value={reason} set={why} />
              <Field name="Competitor · optional" value={other} set={rival} />
              <Field name="Revisit" type="date" value={revisit} set={when} />
            </>
          )}
          <button
            disabled={state !== "Active" && !reason.trim()}
            onClick={() =>
              patch({
                state,
                reason,
                other,
                revisit: state === "Active" ? "" : revisit,
                history: [
                  dayKey() +
                    " · " +
                    state +
                    (state === "Active"
                      ? ""
                      : " · " +
                        [reason, other, revisit].filter(Boolean).join(" · ")),
                  ...f.history,
                ],
              })
            }
          >
            {state === "Active" ? "Reopen opportunity" : "Save status"}
          </button>
          {f.history.map((v, i) => (
            <p key={i}>{v}</p>
          ))}
        </>,
      )}
      <h3>Client history</h3>
      {hub.records.leads
        .filter((v) => (hub.ops.files[v.id]?.root || v.id) === root)
        .map((v) => {
          const qs = hub.records.quotations.filter((q) => q.leadId === v.id);
          return (
            <div className="job-event" key={v.id}>
              <strong>
                {v.eventType} · {v.eventDate || "Date pending"}
              </strong>
              <p>
                {v.stage} · {v.contact?.preferred} · {v.contact?.pin}
              </p>
              <p>
                {v.phone} {v.email}{" "}
                {hub.ops.files[v.id]?.people.map((p) => p.name).join(", ")}
              </p>
              <p>
                {rupees(
                  qs
                    .filter((q) => q.status === "accepted")
                    .reduce((s, q) => s + balance(q), 0) / 100,
                )}{" "}
                unpaid
              </p>
              {qs.map((q) => (
                <button
                  key={q.id}
                  onClick={() => hub.jump(v.id, "Quote details", q.id)}
                >
                  {q.quoteNumber}
                </button>
              ))}
            </div>
          );
        })}
      <button className="primary" onClick={() => repeat(root)}>
        Repeat booking
      </button>
      <p>
        Creates a linked inquiry with contact preferences and no copied
        payments.
      </p>
    </div>
  );
}

const fields = [
  "Edited images",
  "Film duration",
  "Album material",
  "Spreads",
  "Travel",
  "Delivery dates",
];
const terms = ["Cancellation", "Rescheduling", "Revisions"];
export function Proposal({ l, q }: { l: CrmLead; q: Quotation }) {
  const { hub, f, patch } = useFile(l),
    [to, address] = useWorkspaceState(q.id+".recipient", l.clientName),
    [cover, photo] = useWorkspaceState(q.id+".proposalCover", "/business/udaipur.png");
  const standard = {
    title: q.title,
    price: computeQuotationTotals(q).grandTotal,
    hours: (q.events || []).reduce((s, e) => s + e.minutes, 0) / 60,
    outputs:
      q.events
        ?.map((e) => e.output.replace(/\s*\(₹[\d,.]+\/[^)]*\)/g, ""))
        .join(", ") || q.items.map((i) => i.description).join(", "),
    turnaround: f.scope["Delivery dates"] || "",
  };
  const options = [standard, ...f.offers].slice(0, 3),
    picked = options[f.chosen] || standard;
  const missing = [
    ...fields.filter((k) => !f.scope[k]?.trim()),
    ...terms.filter(
      (k) => !f.terms[k]?.trim() || /\{.*?\}|\[.*?\]|___/.test(f.terms[k]),
    ),
  ];
  const invalid =
    !picked.title.trim() ||
    !picked.outputs.trim() ||
    !picked.price ||
    !picked.turnaround.trim();
  const lines = [
    "Prepared for " + to,
    q.quoteNumber + " · " + l.clientName,
    picked.title +
      " · " +
      rupees(picked.price) +
      " · " +
      picked.hours +
      " hours",
    picked.outputs,
    "Turnaround · " + picked.turnaround,
    ...(q.events || []).map((e) =>
      [e.title, pretty(e.date), e.venue].join(" · "),
    ),
    ...fields.map((k) => k + " · " + (f.scope[k] || "Pending")),
    ...terms.map((k) => k + "\n" + (f.terms[k] || "Pending")),
  ];
  return (
    <div className="job-form ops">
      <Cover title="Your proposal" sub={q.quoteNumber + " · " + l.clientName} />
      <People l={l} select={address} />
      {fold(
        "Compare offers · " + options.length,
        <>
          <p>
            The original quote stays unchanged. Use Revise quote before booking
            a different offer.
          </p>
          <div className="offer-grid">
            {options.map((o, i) => {
              const edit = (v: Partial<typeof o>) =>
                patch({
                  offers: f.offers.map((a, k) =>
                    k === i - 1 ? { ...a, ...v } : a,
                  ),
                });
              return (
                <div className="job-event" key={i}>
                  {i === 0 ? (
                    <>
                      <strong>{o.title}</strong>
                      <p>{rupees(o.price)}</p>
                      <p>{o.hours} hours</p>
                      <p>{o.outputs}</p>
                      <p>{o.turnaround || "Delivery pending"}</p>
                    </>
                  ) : (
                    <>
                      <Field
                        name="Option"
                        value={o.title}
                        set={(title) => edit({ title })}
                      />
                      <Amount
                        name="Price"
                        value={o.price}
                        set={(price) => edit({ price })}
                      />
                      <Amount
                        name="Hours"
                        value={o.hours}
                        set={(hours) => edit({ hours })}
                      />
                      <Field
                        name="Outputs"
                        value={o.outputs}
                        set={(outputs) => edit({ outputs })}
                      />
                      <Field
                        name="Turnaround"
                        value={o.turnaround}
                        set={(turnaround) => edit({ turnaround })}
                      />
                      <p>
                        {rupees(o.price - standard.price)} ·{" "}
                        {o.hours - standard.hours} h change
                      </p>
                      <p>
                        {o.outputs !== standard.outputs
                          ? "Different outputs"
                          : ""}{" "}
                        {o.turnaround !== standard.turnaround
                          ? "Different turnaround"
                          : ""}
                      </p>
                      <button
                        onClick={() =>
                          patch({
                            chosen: 0,
                            offers: f.offers.filter((_, k) => k !== i - 1),
                          })
                        }
                      >
                        Remove
                      </button>
                    </>
                  )}
                  <button
                    aria-pressed={picked === o}
                    onClick={() => patch({ chosen: i })}
                  >
                    {picked === o ? "Selected" : "Choose"}
                  </button>
                </div>
              );
            })}
          </div>
          {options.length < 3 && (
            <button
              onClick={() =>
                patch({
                  offers: [
                    ...f.offers,
                    {
                      ...standard,
                      outputs: standard.outputs.slice(0, 500),
                      title: "Option " + (options.length + 1),
                    },
                  ],
                })
              }
            >
              Add option
            </button>
          )}
        </>,
      )}
      {fold(
        "Scope checklist",
        <>
          <p>Enter N/A for exclusions.</p>
          {fields.map((k) => (
            <Field
              name={k}
              key={k}
              value={f.scope[k] || ""}
              set={(v) => patch({ scope: { ...f.scope, [k]: v } })}
            />
          ))}
        </>,
      )}
      {fold(
        "Studio terms",
        <>
          {terms.map((k) => (
            <label key={k}>
              {k}
              <textarea
                maxLength={1800}
                value={f.terms[k] || ""}
                onChange={(e) =>
                  patch({ terms: { ...f.terms, [k]: e.target.value } })
                }
              />
            </label>
          ))}
          <button
            onClick={() => hub.setOps({ ...hub.ops, terms: { ...f.terms } })}
          >
            Save as studio defaults
          </button>
          <button
            disabled={!Object.keys(hub.ops.terms).length}
            onClick={() => patch({ terms: { ...hub.ops.terms } })}
          >
            Insert studio defaults
          </button>
        </>,
      )}
      <Pick
        name="Cover photo"
        options={["Udaipur", "Golden hour", "Meadow"]}
        value={
          cover.includes("udaipur")
            ? "Udaipur"
            : cover.includes("golden")
              ? "Golden hour"
              : "Meadow"
        }
        set={(v) =>
          photo(
            v === "Udaipur"
              ? "/business/udaipur.png"
              : v === "Meadow"
                ? "/home/meadow.png"
                : "/studio/golden-hour.png",
          )
        }
      />
      {fold(
        "Preview client copy",
        <>
          <img className="ops-cover" alt="" src={cover} />
          <strong>{hub.brand}</strong>
          {lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </>,
        "print",
      )}
      {(invalid || missing.length > 0) && (
        <p className="job-warning">
          Check before printing · {missing.join(", ")}{" "}
          {invalid ? " · Incomplete offer" : ""}
        </p>
      )}
      <button
        className="primary"
        disabled={invalid || !!missing.length}
        onClick={() =>
          documentFile("Proposal " + q.quoteNumber, lines, hub.brand, cover)
        }
      >
        Download client proposal
      </button>
    </div>
  );
}
const calls = (ops: Ops) => Object.values(ops.sheets).flatMap((s) => s.crew);
function commitment(c: Call) {
  return c.fee + c.extra + c.adjust;
}
export function Ledger({ l, q }: { l: CrmLead; q: Quotation }) {
  const { hub, f, patch } = useFile(l);
  const slots = hub.slots.filter((s) => s.quoteId === q.id);
  const crew = slots.flatMap((s) => hub.ops.sheets[s.id]?.crew || []);
  const total = computeQuotationTotals(q).grandTotal,
    cost =
      crew.reduce((v, c) => v + commitment(c), 0) +
      f.expenses.reduce((v, e) => v + e.cost, 0);
  return (
    <div className="job-form ops">
      <Cover
        title={rupees(total - cost)}
        sub="Estimated job margin · before overhead"
      />
      {[
        ["Quoted", total],
        ["Received", q.paidInr],
        ["Committed costs", cost],
      ].map(([k, v]) => (
        <p key={k}>
          {k} · {rupees(+v)}
        </p>
      ))}
      {f.expenses.map((e, i) => (
        <div className="job-event" key={i}>
          <strong>
            {e.label} · {rupees(e.cost)}
          </strong>
          <button
            className="sub"
            onClick={() =>
              patch({ expenses: f.expenses.filter((_, k) => i !== k) })
            }
          >
            Remove expense
          </button>
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          patch({
            expenses: [
              ...f.expenses,
              { label: String(d.get("label")), cost: Number(d.get("cost")) },
            ],
          });
          e.currentTarget.reset();
        }}
      >
        <label>
          Job expense
          <input name="label" required maxLength={120} />
        </label>
        <label>
          Amount
          <input
            type="number"
            min=".01"
            step=".01"
            max="99999999"
            required
            name="cost"
          />
        </label>
        <button className="sub">Add job expense</button>
      </form>
      <p>
        Job expenses are tracked separately from studio overhead. Agreed fees
        count once, regardless of payouts.
      </p>
      {slots.map((s) => (
        <button key={s.id} className="sub" onClick={() => hub.schedule(s.id)}>
          {s.title} · Manage crew in Studio
        </button>
      ))}
      <Freelancers crew={crew} />
    </div>
  );
}
function Freelancers({ crew }: { crew: Call[] }) {
  const names = [...new Set(crew.map((c) => c.name.trim().toLowerCase()))],
    rows = names.map((n) => {
      const group = crew.filter((c) => c.name.trim().toLowerCase() === n);
      return [
        group[0].name,
        ...[
          group.reduce((v, c) => v + commitment(c), 0),
          group.reduce((v, c) => v + owed(c), 0),
        ].map((v) => v.toFixed(2)),
      ];
    });
  return (
    <>
      <h3>Freelancer ledger</h3>
      {!rows.length && <EmptyState title="No crew assignments" hint="Add a freelancer to a session plan to track payouts." />}
      {rows.map(([name, total, due]) => (
        <p key={name}>
          {name} · {rupees(+total)} committed · {rupees(+due)} unpaid
        </p>
      ))}
      <button
        className="sub"
        disabled={!rows.some((r) => +r[2] > 0)}
        onClick={() =>
          download(
            csv([
              ["Name", "Commitment INR", "Unpaid INR"],
              ...rows.filter((r) => +r[2] > 0),
            ]),
            "unpaid.csv",
          )
        }
      >
        Export unpaid CSV
      </button>
    </>
  );
}

function local(iso: string, minutes: number) {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() + minutes);
  return dayKey(d) + "T" + d.toTimeString().slice(0, 5);
}
function begin(s: BookingSlot) {
  return dayKey(dateOf(s)) + "T" + s.timeLabel.slice(0, 5);
}
function useSheet(s: BookingSlot) {
  const hub = useJobs(),
    { ops, setOps } = hub,
    sheet = ops.sheets[s.id] || blankSheet(s);
  function patch(v: Partial<SheetData>) {
    setOps({ ...ops, sheets: { ...ops.sheets, [s.id]: { ...sheet, ...v } } });
  }
  return { hub, sheet, patch };
}
const venueKeys = {
  map: "Map link",
  parking: "Parking",
  contact: "Venue contact",
  access: "Access time",
  rules: "Restrictions",
};
function printCalls(
  s: BookingSlot,
  v: SheetData,
  ops: Ops,
  brand: string,
  publicCopy: boolean,
) {
  const lines = [
    s.title,
    s.dateLabel +
      " · " +
      s.timeLabel.slice(0, 5) +
      " – " +
      finish(s.timeLabel, s.durationMin),
    v.location,
    v.order,
    ...Object.entries(venueKeys)
      .filter(([, title]) => v.include.includes(title))
      .map(([key, title]) => title + " · " + v[key as keyof typeof venueKeys]),
  ];
  if (!publicCopy)
    lines.push(
      "Crew calls",
      ...v.crew.map(
        (c) =>
          c.role +
          " · " +
          c.name +
          " · " +
          c.start.replace("T", " ") +
          " to " +
          c.end.replace("T", " ") +
          " · " +
          c.status,
      ),
      "Kit",
      ...v.kit
        .filter((k) => k.status === "Reserved" || k.status === "Out")
        .map((k) => ops.gear.find((g) => g.id === k.id)!.label),
    );
  documentFile(
    publicCopy ? "Client itinerary" : "Crew call sheet",
    lines,
    brand,
  );
}
function Team({ slot: s }: { slot: BookingSlot }) {
  const { hub, sheet: v, patch } = useSheet(s),
    { ops, setOps } = hub;
  const [pattern, pick] = useState(
    Object.hasOwn(ops.patterns, s.category || "") ? s.category! : "Wedding",
  );
  const [name, setName] = useState("");
  const start = local(begin(s), -(s.setup || 0)),
    end = local(begin(s), s.durationMin);
  function edit(i: number, delta: Partial<Call>) {
    patch({ crew: v.crew.map((c, k) => (i === k ? { ...c, ...delta } : c)) });
  }
  return (
    <>
      {fold(
        "Venue & run order",
        <>
          <Field
            name="Address"
            value={v.location}
            set={(location) => patch({ location })}
          />
          <label>
            Run order
            <textarea
              maxLength={1800}
              value={v.order}
              onChange={(e) => patch({ order: e.target.value })}
            />
          </label>
          <p>
            Only checked venue details appear on both downloadable copies. Crew
            names and kit stay on the crew copy.
          </p>
          {Object.entries(venueKeys).map(([key, title]) => (
            <div key={key}>
              <Field
                name={title}
                value={v[key as keyof typeof venueKeys]}
                set={(val) => patch({ [key]: val })}
              />
              <Tick
                label={"Include " + title}
                value={v.include.includes(title)}
                set={(yes) =>
                  patch({
                    include: yes
                      ? [...v.include, title]
                      : v.include.filter((t) => t !== title),
                  })
                }
              />
            </div>
          ))}
        </>,
      )}
      {fold(
        "Role presets",
        <>
          <Pick
            name="Session type"
            options={Object.keys(ops.patterns)}
            value={pattern}
            set={pick}
          />
          <button onClick={() => patch({ roles: ops.patterns[pattern] })}>
            Apply crew pattern
          </button>
          {v.roles.map((r, i) => {
            const assigned = v.crew.filter(
              (c) =>
                c.role.toLowerCase() === r.role.toLowerCase() &&
                c.status !== "Unavailable",
            ).length;
            return (
              <div key={i} className="job-event">
                <Field
                  name="Required role"
                  value={r.role}
                  set={(role) =>
                    patch({
                      roles: v.roles.map((a, k) =>
                        k === i ? { ...r, role } : a,
                      ),
                    })
                  }
                />
                <Field
                  name="Required count"
                  type="number"
                  value={r.count}
                  set={(n) =>
                    patch({
                      roles: v.roles.map((a, k) =>
                        k === i
                          ? {
                              ...r,
                              count: Math.max(1, Math.min(100, Math.floor(+n))),
                            }
                          : a,
                      ),
                    })
                  }
                />
                <p>
                  {assigned} assigned · {Math.max(0, r.count - assigned)} still
                  open
                </p>
                <button
                  onClick={() =>
                    patch({ roles: v.roles.filter((_, k) => k !== i) })
                  }
                >
                  Remove role
                </button>
              </div>
            );
          })}
          <button
            onClick={() =>
              patch({ roles: [...v.roles, { role: "Assistant", count: 1 }] })
            }
          >
            Add role
          </button>
          <Field name="Save pattern as" value={name} set={setName} />
          <button
            disabled={
              !v.roles.length ||
              !(name.trim() || pattern) ||
              name in Object.prototype
            }
            onClick={() => {
              const key = name.trim() || pattern;
              setOps({ ...ops, patterns: { ...ops.patterns, [key]: v.roles } });
              pick(key);
              setName("");
            }}
          >
            Save pattern
          </button>
        </>,
        "crew",
      )}
      {v.roles.map((r, i) => {
        const left =
          r.count -
          v.crew.filter(
            (c) =>
              c.role.toLowerCase() === r.role.toLowerCase() &&
              c.status !== "Unavailable",
          ).length;
        return (
          left > 0 && (
            <p key={i} className="job-warning">
              Needed · {left} × {r.role}
            </p>
          )
        );
      })}
      {fold(
        "Crew calls · " + v.crew.length,
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget),
                val = (k: string) => String(data.get(k)).trim();
              if (!val("person") || !val("role")) return;
              patch({
                crew: [
                  ...v.crew,
                  {
                    name: val("person"),
                    role: val("role"),
                    status: "Pending",
                    fee: 0,
                    extra: 0,
                    adjust: 0,
                    start,
                    end,
                    payouts: [],
                  },
                ],
              });
              e.currentTarget.reset();
            }}
          >
            <label>
              Crew name
              <input required name="person" maxLength={100} />
            </label>
            <label>
              Role
              <input
                required
                name="role"
                defaultValue={v.roles[0]?.role || "Photographer"}
                maxLength={80}
              />
            </label>
            <button>Assign crew</button>
          </form>
          {v.crew.map((c, i) => (
            <div key={i} className="job-event">
              <strong>
                {c.name} · {c.role}
              </strong>
              <Pick
                name="Manual availability"
                options={["Pending", "Available", "Unavailable", "Confirmed"]}
                value={c.status}
                set={(status) => edit(i, { status })}
              />
              <Field
                name="Call time"
                type="datetime-local"
                value={c.start}
                set={(start) => start && edit(i, { start })}
              />
              <Field
                name="Wrap time"
                type="datetime-local"
                value={c.end}
                set={(end) => end && edit(i, { end })}
              />
              {c.start >= c.end ? (
                <p role="alert">Wrap must follow the call.</p>
              ) : (
                calls(ops).some((a) => overlap(c, a)) && (
                  <p className="job-warning">Overlapping call for {c.name}</p>
                )
              )}
              <Amount
                name="Agreed fee"
                value={c.fee}
                set={(fee) => edit(i, { fee })}
              />
              <Amount
                name="Reimbursements"
                value={c.extra}
                set={(extra) => edit(i, { extra })}
              />
              <Amount
                name="Adjustment"
                signed
                value={c.adjust}
                set={(adjust) => edit(i, { adjust })}
              />
              <strong>
                {owed(c) < 0 ? "Overpaid" : "Unpaid"} ·{" "}
                {rupees(Math.abs(owed(c)))}
              </strong>
              {c.payouts.map((p, k) => (
                <p key={k}>
                  {p.date} · Paid {rupees(p.amount)}
                </p>
              ))}
              {owed(c) > 0 && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const amount = Number(
                      new FormData(e.currentTarget).get("payout"),
                    );
                    edit(i, {
                      payouts: [...c.payouts, { amount, date: dayKey() }],
                    });
                    e.currentTarget.reset();
                  }}
                >
                  <label>
                    Manual payout
                    <input
                      type="number"
                      name="payout"
                      required
                      min=".01"
                      step=".01"
                      max={owed(c)}
                    />
                  </label>
                  <button>Record payout</button>
                </form>
              )}
              {!c.payouts.length && (
                <button
                  onClick={() =>
                    patch({ crew: v.crew.filter((_, k) => i !== k) })
                  }
                >
                  Remove crew
                </button>
              )}
            </div>
          ))}
        </>,
        "crew",
      )}
      <Kit slot={s} />
      <div className="job-buttons">
        <button onClick={() => printCalls(s, v, ops, hub.brand, false)}>
          Crew call sheet
        </button>
        <button onClick={() => printCalls(s, v, ops, hub.brand, true)}>
          Client itinerary
        </button>
      </div>
    </>
  );
}
function Register() {
  const { ops, setOps } = useJobs(),
    [term, find] = useState(""),
    [error, tell] = useState("");
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget),
            get = (k: string) => String(data.get(k)).trim(),
            label = get("label");
          if (
            !label ||
            ops.gear.some((g) => g.label.toLowerCase() === label.toLowerCase())
          ) {
            tell("Use a unique equipment label.");
            return;
          }
          setOps({
            ...ops,
            gear: [
              ...ops.gear,
              {
                id: crypto.randomUUID(),
                label,
                type: get("kind"),
                owner: get("owner"),
                serial: get("serial"),
                condition: get("condition"),
                available: true,
              },
            ],
          });
          tell("");
          find("");
          e.currentTarget.reset();
        }}
      >
        <label>
          Equipment label
          <input name="label" maxLength={100} required />
        </label>
        <label>
          Equipment type
          <select name="kind">
            {["Body", "Lens", "Drone", "Card", "Light", "Other"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Owner
          <input name="owner" maxLength={100} />
        </label>
        <label>
          Serial
          <input name="serial" maxLength={100} />
        </label>
        <label>
          Condition
          <input name="condition" defaultValue="Good" maxLength={180} />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="sub">Register equipment</button>
      </form>
      <Field name="Find equipment" value={term} set={find} />
      {ops.gear
        .filter((g) =>
          g.label.toLowerCase().includes(term.trim().toLowerCase()),
        )
        .map((g) => {
          const change = (v: Partial<typeof g>) =>
            setOps({
              ...ops,
              gear: ops.gear.map((item) =>
                item === g ? { ...g, ...v } : item,
              ),
            });
          return (
            <div className="job-event" key={g.id}>
              <strong>
                {g.label} · {g.type}
              </strong>
              <Field
                name="Owner"
                value={g.owner}
                set={(owner) => change({ owner })}
              />
              <Field
                name="Serial"
                value={g.serial}
                set={(serial) => change({ serial })}
              />
              <Field
                name="Condition"
                value={g.condition}
                set={(condition) => change({ condition })}
              />
              <ServiceLog gear={g} change={change}/>
              {!g.servicing&&<Tick
                label="Available to reserve"
                value={g.available}
                set={(available) => change({ available })}
              />}
              {Object.values(ops.sheets)
                .flatMap((v) => v.kit)
                .filter(
                  (k) => k.id === g.id && ["Out", "Missing"].includes(k.status),
                )
                .map((k) => (
                  <p key={k.id}>
                    {k.status} · {k.custodian} · {k.due}
                  </p>
                ))}
            </div>
          );
        })}
    </>
  );
}
function Kit({ slot: s }: { slot: BookingSlot }) {
  const { hub, sheet: v, patch } = useSheet(s),
    { ops } = hub;
  return fold(
    "Equipment & handover",
    <>
      {!ops.gear.length && (
        <EmptyState kind="photos" title="No gear registered" hint="Register a body, lens, drone or card to begin." />
      )}
      {ops.gear.map((g) => {
        const k = v.kit.find((k) => k.id === g.id);
        const others = hub.slots.filter(
          (o) =>
            o.id !== s.id &&
            ops.sheets[o.id]?.kit.some(
              (a) =>
                a.id === g.id &&
                ["Reserved", "Out", "Missing"].includes(a.status),
            ),
        );
        const clash = conflicts(s, others)[0],
          busy = others.some((o) =>
            ops.sheets[o.id].kit.some(
              (a) => a.id === g.id && ["Out", "Missing"].includes(a.status),
            ),
          );
        function change(delta: Partial<SheetData["kit"][number]>) {
          if (!k) return;
          const newSheet = {
            ...v,
            kit: v.kit.map((a) =>
              a !== k
                ? a
                : {
                    ...k,
                    ...delta,
                    history: delta.status
                      ? [
                          ...k.history,
                          new Date().toLocaleString() +
                            " · " +
                            delta.status +
                            " · " +
                            k.custodian +
                            " · " +
                            k.condition,
                        ]
                      : k.history,
                  },
            ),
          };
          hub.setOps({
            ...ops,
            sheets: { ...ops.sheets, [s.id]: newSheet },
            gear: ops.gear.map((item) =>
              item.id !== g.id || !delta.status
                ? item
                : delta.status === "Missing"
                  ? { ...item, available: false }
                  : delta.status === "Returned"
                    ? { ...item, condition: k.condition, available: !item.servicing }
                    : item,
            ),
          });
        }
        return (
          <div className="job-event" key={g.id}>
            <strong>
              {g.label} · {k?.status || g.type}
            </strong>
            {(clash || busy || (g.servicing || !g.available)) && (
              <p className="job-warning">
                {clash
                  ? "Reserved · " + clash.dateLabel
                  : busy
                    ? "Out with another crew"
                    : "Unavailable"}
              </p>
            )}
            {!k ? (
              <button
                disabled={!!clash || busy || (g.servicing || !g.available) || expired(s)}
                onClick={() =>
                  patch({
                    kit: [
                      ...v.kit,
                      {
                        id: g.id,
                        custodian: "",
                        due: local(begin(s), s.durationMin),
                        status: "Reserved",
                        condition: g.condition,
                        history: [],
                      },
                    ],
                  })
                }
              >
                Reserve {g.label}
              </button>
            ) : (
              <>
                {k.history.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
                {k.status === "Reserved" && (
                  <>
                    <Field
                      name="Custodian"
                      value={k.custodian}
                      set={(custodian) => change({ custodian })}
                    />
                    <Field
                      name="Due back"
                      type="datetime-local"
                      value={k.due}
                      set={(due) => change({ due })}
                    />
                    <button
                      disabled={
                        !k.custodian.trim() ||
                        !k.due ||
                        busy ||
                        !!clash ||
                        (g.servicing || !g.available) ||
                        expired(s)
                      }
                      onClick={() => change({ status: "Out" })}
                    >
                      Check out
                    </button>
                    <button onClick={() => change({ status: "Released" })}>
                      Release
                    </button>
                  </>
                )}
                {["Returned", "Released"].includes(k.status) && (
                  <button
                    disabled={!!clash || busy || (g.servicing || !g.available) || expired(s)}
                    onClick={() => change({ status: "Reserved" })}
                  >
                    Reserve again
                  </button>
                )}
                {["Missing", "Out"].includes(k.status) && (
                  <>
                    <p>
                      {k.custodian} · due {k.due}
                    </p>
                    <Field
                      name="Return condition"
                      value={k.condition}
                      set={(condition) => change({ condition })}
                    />
                    <button onClick={() => change({ status: "Returned" })}>
                      Return item
                    </button>
                    {k.status === "Out" && (
                      <button onClick={() => change({ status: "Missing" })}>
                        Mark missing
                      </button>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        );
      })}
      <button
        onClick={() =>
          documentFile(
            "Equipment handover",
            [
              s.dateLabel,
              ...v.kit
                .filter((k) => k.status !== "Released")
                .map(
                  (k) =>
                    "☐ " +
                    ops.gear.find((g) => g.id === k.id)?.label +
                    " · " +
                    k.status +
                    " · " +
                    k.custodian +
                    " · " +
                    k.due +
                    " · " +
                    k.condition,
                ),
            ],
            hub.brand,
          )
        }
      >
        Print handover list
      </button>
      {fold("Equipment register", <Register />, "gear")}
    </>,
    "gear",
  );
}

function Move({ slot: s }: { slot: BookingSlot }) {
  const { hub, sheet: v, patch } = useSheet(s),
    [next, set] = useState(begin(s)),
    [selected, check] = useState<string[]>([]),
    [done, tell] = useState(false);
  const { records } = hub,
    q = records.quotations.find((a) => a.id === s.quoteId);
  if (done)
    return (
      <>
        <p>Session updated. Share the revised time with your team.</p>
        <button
          className="sub"
          onClick={() =>
            calendarFile([{ slot: s, date: dateOf(s) }], hub.brand)
          }
        >
          Download revised calendar
        </button>
      </>
    );
  const valid = !!next && next !== begin(s) && next.slice(0, 4) >= "1900",
    day = valid ? next.slice(0, 10) : dayKey(dateOf(s)),
    date = new Date(day + "T12:00:00");
  const proposed = {
    ...s,
    dateLabel: date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    timeLabel: valid ? next.slice(11, 16) : s.timeLabel.slice(0, 5),
  };
  const offset = Math.round(
    (Date.parse(day) - Date.parse(dayKey(dateOf(s)))) / 86400000,
  );
  const minutes =
    (Date.parse(begin(proposed) + ":00Z") - Date.parse(begin(s) + ":00Z")) /
    60000;
  const shifted = (value: string) =>
    new Date(Date.parse(value.slice(0, 16) + ":00Z") + minutes * 60000)
      .toISOString()
      .slice(0, 16);
  const blocked = conflicts(proposed, hub.slots);
  const tick = (key: string, label: string) => (
    <Tick
      key={key}
      label={label}
      value={selected.includes(key)}
      set={(yes) =>
        check(yes ? [...selected, key] : selected.filter((v) => v !== key))
      }
    />
  );
  const crew = v.crew.map((c, i) =>
    selected.includes("c" + i)
      ? { ...c, start: shifted(c.start), end: shifted(c.end) }
      : c,
  );
  const clashes = crew.filter(
    (c, i) =>
      selected.includes("c" + i) &&
      [...crew, ...calls(hub.ops).filter((a) => !v.crew.includes(a))].some(
        (a) => overlap(c, a),
      ),
  );
  const active = v.kit.filter(
    (k) => !["Released", "Returned"].includes(k.status),
  );
  function apply() {
    const shift = (value: string, key: string) =>
      value && selected.includes(key) ? dayAfter(value, offset) : value;
    const events = q?.events?.map((e) =>
      e.id === s.eventId ? { ...e, date: day, time: proposed.timeLabel } : e,
    );
    const changed = q && {
      ...q,
      events,
      items: q.items.map((item) => {
        const event = events?.find(
          (e) => e.id === item.id && e.id === s.eventId,
        );
        return event
          ? {
              ...item,
              description: [
                event.title,
                pretty(day),
                event.time,
                event.venue,
                event.crew + " crew",
                event.output,
              ]
                .filter(Boolean)
                .join(" · "),
            }
          : item;
      }),
      schedule: q.schedule?.map((m, i) => ({
        ...m,
        date: shift(m.date, "m" + i),
      })),
      outputs: q.outputs?.map((o, i) => ({ ...o, due: shift(o.due, "o" + i) })),
      journal: q.journal && { ...q.journal, due: shift(q.journal.due, "due") },
    };
    hub.commit({
      leads: records.leads.map((l) =>
        l.id === q?.leadId && events?.[0]?.id === s.eventId
          ? { ...l, eventDate: day }
          : l,
      ),
      quotations: records.quotations.map((a) =>
        changed && a.id === changed.id ? changed : a,
      ),
      bookingSlots: records.bookingSlots.map((a) =>
        a.id === s.id ? proposed : a,
      ),
    });
    patch({
      crew,
      kit: v.kit.map((k) =>
        active.includes(k) && k.due ? { ...k, due: shifted(k.due) } : k,
      ),
    });
    tell(true);
  }
  return (
    <>
      <p>
        {s.dateLabel} · {s.timeLabel} → {day} · {proposed.timeLabel}
      </p>
      <Field name="New start" type="datetime-local" value={next} set={set} />
      <p>
        Select what to move. Unchecked calls and deadlines stay unchanged.
        Release equipment first if it should stay off this session.
      </p>
      {v.crew.map((c, i) =>
        tick("c" + i, c.name + " · " + c.start + " → " + shifted(c.start)),
      )}
      {active.map((k) =>
        tick(
          k.id,
          "Move kit · " +
            hub.ops.gear.find((g) => g.id === k.id)?.label +
            " · " +
            k.status,
        ),
      )}
      {q?.schedule?.map((m, i) =>
        tick(
          "m" + i,
          m.label + " · " + m.date + " → " + dayAfter(m.date, offset),
        ),
      )}
      {q?.journal?.due &&
        tick(
          "due",
          "Balance · " +
            q.journal.due +
            " → " +
            dayAfter(q.journal.due, offset),
        )}
      {q?.outputs?.map(
        (o, i) =>
          o.due &&
          tick(
            "o" + i,
            o.title + " · " + o.due + " → " + dayAfter(o.due, offset),
          ),
      )}
      {blocked.map((o) => (
        <p className="job-warning" key={o.id}>
          Overlaps {o.title} · {o.timeLabel}
        </p>
      ))}
      {clashes.map((c, i) => (
        <p className="job-warning" key={i}>
          Conflicting call · {c.name}
        </p>
      ))}
      {active.some((k) => k.status !== "Reserved") && (
        <p>Return equipment before moving this session.</p>
      )}
      <button
        className="primary"
        disabled={
          !valid ||
          !!blocked.length ||
          !!clashes.length ||
          active.some(
            (k) => k.status !== "Reserved" || !selected.includes(k.id),
          )
        }
        onClick={apply}
      >
        Confirm reschedule
      </button>
    </>
  );
}
export function StudioOps({ slot: s }: { slot?: BookingSlot }) {
  const hub = useJobs(),
    [ids, select] = useWorkspaceState<string[]>("availability.selected", []);
  const [notice, tell] = useState("");
  const open = hub.slots
    .filter((a) => a.status === "available" && !conflicts(a, hub.slots).length)
    .sort((a, b) => begin(a).localeCompare(begin(b)));
  if (s)
    return (
      <div className="job-form ops">
        <Cover
          gear
          title={s.clientName || s.title}
          sub={s.dateLabel + " · " + s.timeLabel}
        />
        <Team slot={s} />
        {hub.records.bookingSlots.some((a) => a.id === s.id) &&
          !expired(s) &&
          fold("Reschedule session", <Move slot={s} />)}
      </div>
    );
  return (
    <div className="job-form ops">
      <Cover
        gear
        title="Studio resources"
        sub={hub.ops.gear.length + " equipment records"}
      />
      {fold(
        "Availability cards",
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget),
                timeLabel = String(data.get("at")),
                dateLabel = new Date(
                  String(data.get("on")) + "T12:00:00",
                ).toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                });
              const item: BookingSlot = {
                id: crypto.randomUUID(),
                dateLabel,
                timeLabel,
                status: "available",
                durationMin: Number(data.get("minutes")),
                title: "Open session",
                depositInr: 0,
                sessionType: "Portrait Studio",
              };
              if (
                conflicts(item, hub.slots).length ||
                open.some((s) => begin(s) === begin(item))
              ) {
                tell("This opening conflicts with the calendar.");
                return;
              }
              hub.commit({
                leads: hub.records.leads,
                quotations: hub.records.quotations,
                bookingSlots: [...hub.records.bookingSlots, item],
              });
              select([...ids, item.id]);
              tell("Opening added and selected.");
            }}
          >
            <div className="job-pair">
              <label>
                Date
                <input
                  type="date"
                  required
                  name="on"
                  min={dayKey()}
                  max="9999-12-30"
                />
              </label>
              <label>
                Start
                <input name="at" type="time" required defaultValue="10:00" />
              </label>
            </div>
            <label>
              Minutes
              <input
                name="minutes"
                type="number"
                required
                defaultValue="60"
                min="1"
                max="1440"
              />
            </label>
            <button>Add opening</button>
            <p role="status">{notice}</p>
          </form>
          <p>
            Open calendar slots only. Check the dates before sharing. No client
            information is included.
          </p>
          {open.map((a) => (
            <Tick
              key={a.id}
              label={a.dateLabel + " · " + a.timeLabel}
              value={ids.includes(a.id)}
              set={(yes) =>
                select(yes ? [...ids, a.id] : ids.filter((id) => id !== a.id))
              }
            />
          ))}
          {!open.length && <EmptyState kind="calendar" title="No open slots on the calendar." hint="Add availability before sharing a booking schedule." />}
          <button
            disabled={!open.some((a) => ids.includes(a.id))}
            onClick={() =>
              documentFile(
                "Available sessions",
                [
                  "Checked " +
                    new Date().toLocaleString() +
                    " · Local time · Subject to confirmation",
                  ...open
                    .filter((a) => ids.includes(a.id))
                    .map(
                      (a) =>
                        a.dateLabel +
                        " · " +
                        a.timeLabel.slice(0, 5) +
                        " – " +
                        finish(a.timeLabel, a.durationMin),
                    ),
                ],
                hub.brand,
              )
            }
          >
            Export availability
          </button>
        </>,
      )}
      {fold("Equipment register", <Register />, "gear")}
      <Freelancers crew={calls(hub.ops)} />
    </div>
  );
}

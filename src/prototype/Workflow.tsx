import { EmptyState, NoResults } from "./EmptyState";
import {useWorkspaceState} from "./workspace";
import {Capacity} from "./Pilot";
import {Recipient} from "./Operations";
import { useState } from "react";
import type { BookingSlot, Quotation } from "@/types/studio";
import {
  stagesOfWork,
  newEvent,
  dayKey,
  dayAfter,
  pretty,
  rupees,
  paise,
  installments,
  finish,
  type FunctionPlan,
  type Service,
  type Milestone,
  type Output,
} from "./jobModel";
import { JobIcon, useJobs } from "./JobHub";
import "./workflow.css";
export const rates: Service[] = ["Coverage", "Reel", "Album", "Travel"].map(
  (label, i) => ({
    label,
    rate: [4500, 6500, 12500, 25][i],
    unit: ["hour", "reel", "album", "km"][i],
    description: [
      "Edited photos",
      "Vertical highlight reel",
      "30-page album",
      "Travel allowance",
    ][i],
  }),
);
const presets: Record<string, string[]> = {
  Portrait: ["Portrait session"],
  Commercial: ["Product stills", "Campaign film"],
  Wedding: ["Haldi", "Mehendi", "Wedding", "Reception"],
};
export function Library({
  events,
  set,
}: {
  events: FunctionPlan[];
  set: (v: FunctionPlan[]) => void;
}) {
  const { services, setServices } = useJobs();
  const [preset, pick] = useState("Wedding"),
    [skip, omit] = useState<string[]>([]),
    [target, choose] = useState(0),
    [qty, count] = useState(1);
  const [i, index] = useState(0),
    [draft, edit] = useState(services[0] || rates[0]);
  const e = events[target] || events[0],
    service = services[i];
  const valid =
    draft.label.trim() &&
    draft.unit.trim() &&
    draft.rate > 0 &&
    draft.rate <= 99999999;
  return (
    <details className="wave">
      <summary>
        <JobIcon kind="Package" /> Packages & service library
      </summary>
      <label>
        Package
        <select
          value={preset}
          onChange={(v) => {
            pick(v.target.value);
            omit([]);
          }}
        >
          {Object.keys(presets).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      {presets[preset].map((n) => (
        <label className="wave-check" key={n}>
          <input
            type="checkbox"
            checked={!skip.includes(n)}
            onChange={() =>
              omit(
                skip.includes(n) ? skip.filter((s) => s !== n) : [...skip, n],
              )
            }
          />
          {n}
        </label>
      ))}
      <button
        type="button"
        disabled={skip.length === presets[preset].length}
        onClick={() => {
          const selected = presets[preset].filter((n) => !skip.includes(n)),
            budget = events.reduce((sum,event)=>sum+paise(event.price),0) || paise(services[0]?.rate||4500),
            per = Math.floor(budget / selected.length);
          set(
            selected.map((title, i) => ({
              ...newEvent(
                title,
                dayAfter(events[0].date || dayKey(), i),
                (i === selected.length - 1 ? budget - per * i : per) / 100,
              ),
              category: preset,
              output: title.includes("film") ? "Film" : "Edited photos",
            })),
          );
          choose(0);
        }}
      >
        Replace functions with package
      </button>
      <h3>Studio rates</h3>
      <select
        aria-label="Service"
        value={i}
        onChange={(v) => {
          index(+v.target.value);
          edit(
            services[+v.target.value] || {
              label: "",
              unit: "unit",
              description: "",
              rate: 0,
            },
          );
        }}
      >
        {services.map((s, i) => (
          <option value={i} key={i}>
            {s.label} · {rupees(s.rate)} / {s.unit}
          </option>
        ))}
        <option value={services.length}>New service</option>
      </select>
      <label>
        Service name
        <input
          maxLength={60}
          value={draft.label}
          onChange={(v) => edit({ ...draft, label: v.target.value })}
        />
      </label>
      <div className="job-pair">
        <label>
          Rate (₹)
          <input
            type="number"
            min="0"
            step=".01"
            value={draft.rate || ""}
            onChange={(v) => edit({ ...draft, rate: +v.target.value })}
          />
        </label>
        <label>
          Unit
          <input
            maxLength={20}
            value={draft.unit}
            onChange={(v) => edit({ ...draft, unit: v.target.value })}
          />
        </label>
      </div>
      <label>
        Description
        <input
          maxLength={100}
          value={draft.description}
          onChange={(v) => edit({ ...draft, description: v.target.value })}
        />
      </label>
      <button
        type="button"
        disabled={!valid}
        onClick={() => {
          const list = [...services];
          list[i] = { ...draft, rate: paise(draft.rate) / 100 };
          setServices(list);
        }}
      >
        Save studio rate
      </button>
      {service && (
        <>
          <div className="job-pair">
            <label>
              Apply to
              <select
                value={events.indexOf(e)}
                onChange={(v) => choose(+v.target.value)}
              >
                {events.map((s, i) => (
                  <option key={s.id} value={i}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Units
              <input
                type="number"
                min="1"
                value={qty || ""}
                onChange={(v) => count(+v.target.value)}
              />
            </label>
          </div>
          <button
            type="button"
            disabled={
              !Number.isInteger(qty) ||
              qty <= 0 ||
              JSON.stringify(service) !== JSON.stringify(draft) ||
              service.rate * qty + e.price > 99999999
            }
            onClick={() =>
              set(
                events.map((s) =>
                  s !== e
                    ? s
                    : {
                        ...s,
                        price: paise(s.price + service.rate * qty) / 100,
                        output: [
                          s.output,
                          service.label +
                            " × " +
                            qty +
                            " " +
                            service.unit +
                            " · " +
                            service.description +
                            " (" +
                            rupees(service.rate) +
                            "/" +
                            service.unit +
                            ")",
                        ]
                          .filter(Boolean)
                          .join("; "),
                      },
                ),
              )
            }
          >
            Add {service.label} · {rupees(service.rate * qty)}
          </button>
        </>
      )}
    </details>
  );
}
export function Timing({
  event: e,
  change,
}: {
  event: FunctionPlan;
  change: (v: FunctionPlan) => void;
}) {
  return (
    <>
      <div className="job-pair">
        <label>
          Category
          <input
            maxLength={50}
            value={e.category || ""}
            placeholder="Wedding"
            onChange={(v) => change({ ...e, category: v.target.value })}
          />
        </label>
        <label>
          Setup (min)
          <input
            type="number"
            min="0"
            max="480"
            value={e.setup ?? 0}
            onChange={(v) => change({ ...e, setup: +v.target.value })}
          />
        </label>
      </div>
      <p>
        Ends {finish(e.time, e.minutes)} · travel buffer applies on both sides
      </p>
    </>
  );
}
export function HoldFields({ slot }: { slot?: BookingSlot }) {
  const [start, time] = useState(slot?.timeLabel.slice(0, 5) || "15:00"),
    [duration, min] = useState(slot?.durationMin || 60);
  return (
    <>
      <label>
        Start time
        <input
          type="time"
          name="time"
          required
          value={start}
          onChange={(v) => time(v.target.value)}
        />
      </label>
      <label>
        Minutes
        <input
          name="duration"
          type="number"
          min="1"
          max="1440"
          required
          value={duration || ""}
          onChange={(v) => min(+v.target.value)}
        />
      </label>
      <strong>Ends {finish(start, duration)}</strong>
      <label>
        Category
        <input
          name="category"
          maxLength={60}
          defaultValue={slot?.category || slot?.sessionType || "Portrait"}
        />
      </label>
      <label>
        Address
        <input name="address" maxLength={220} defaultValue={slot?.venue} />
      </label>
      <label>
        Setup (min)
        <input
          name="setup"
          type="number"
          min="0"
          max="480"
          defaultValue={slot?.setup || 0}
        />
      </label>
      <label>
        Travel each way (min)
        <input
          name="buffer"
          type="number"
          min="0"
          max="480"
          defaultValue={slot?.buffer || 0}
        />
      </label>
      <label>
        Requested advance (₹)
        <input
          name="advance"
          type="number"
          min="0"
          max="99999999"
          step=".01"
          defaultValue={slot?.depositInr || 0}
        />
      </label>
      <label>
        Hold until · optional
        <input name="until" type="datetime-local" />
      </label>
    </>
  );
}
type Editor = { q: Quotation; save: (q: Quotation) => void };
export function scope(q: Quotation): Output[] {
  return (q.events || []).flatMap((e) =>
    (e.output || "Photos")
      .replace(/\s*\(₹[\d,.]+\/[^)]*\)/g, "")
      .split(/[,;\n+]|\s+and\s+/i)
      .map((v) => v.trim())
      .filter((v) => v && !/^(travel|coverage) ×/i.test(v))
      .map((v) => ({
        title: e.title + " · " + v,
        owner: "",
        due: dayAfter(e.date, 14),
        status: "Pending" as const,
      })),
  );
}
export function Tracker({ q, save }: Editor) {
  const rows = q.outputs ?? scope(q);
  function patch(i: number, v: Partial<Output>) {
    save({ ...q, outputs: rows.map((o, k) => (k === i ? { ...o, ...v } : o)) });
  }
  return (
    <div className="job-form">
      <div className="job-hero">
        <img src="/studio/golden-hour.png" alt="" />
        <strong>{q.clientName}</strong>
        <span>
          {rows.filter((o) => o.status === "Delivered").length} of {rows.length}{" "}
          delivered
        </span>
      </div>
      <GalleryLinks booking={q.id}/>
      <IngestLog q={q} save={save} />
      <p>
        Suggested dates are two weeks after each shoot. Adjust to match the
        agreement.
      </p>
      {rows.map((o, i) => (
        <div className="job-event" key={i}>
          <h3>
            <JobIcon kind="Delivery" />
            Item {i + 1}
          </h3>
          <label>
            Deliverable {i + 1}
            <input
              maxLength={500}
              value={o.title}
              onChange={(v) => patch(i, { title: v.target.value })}
            />
          </label>
          <div className="job-pair">
            <label>
              Owner
              <input
                maxLength={80}
                value={o.owner}
                onChange={(v) => patch(i, { owner: v.target.value })}
              />
            </label>
            <label>
              Due
              <input
                type="date"
                value={o.due}
                onChange={(v) => patch(i, { due: v.target.value })}
              />
            </label>
          </div>
          <label>
            Status
            <select
              value={o.status}
              onChange={(v) =>
                patch(i, { status: v.target.value as Output["status"] })
              }
            >
              {stagesOfWork.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            Waiting for
            <select
              value={o.blocked || ""}
              onChange={(v) => patch(i, { blocked: v.target.value })}
            >
              <option value="">Nothing</option>
              <option>Selections</option>
              <option>Payment</option>
              <option>Files</option>
            </select>
          </label>
          <Rounds item={o} change={(v) => patch(i, v)} />
          {o.due && o.due < dayKey() && o.status !== "Delivered" && (
            <p className="job-warning">Overdue · {pretty(o.due)}</p>
          )}
          <button
            className="sub"
            onClick={() =>
              save({ ...q, outputs: rows.filter((_, k) => k !== i) })
            }
          >
            Remove item
          </button>
        </div>
      ))}
      <div className="job-buttons">
        {["Photos", "Film", "Reel", "Album", "Print"].map((title) => (
          <button
            key={title}
            onClick={() =>
              save({
                ...q,
                outputs: [
                  ...rows,
                  { title, owner: "", due: "", status: "Pending" },
                ],
              })
            }
          >
            + {title}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Schedule({ q, save }: Editor) {
  const [draft, set] = useWorkspaceState<Milestone[] | null>(q.id+".milestones."+q.versions?.length,null);
  const list = draft ?? q.schedule ?? [],
    { rows, remainder } = installments({ ...q, schedule: list });
  const patch = (i: number, v: Partial<Milestone>) =>
    set(list.map((m, k) => (k === i ? { ...m, ...v } : m)));
  return (
    <details className="wave">
      <summary>
        <JobIcon kind="Payments" /> Payment schedule
      </summary>
      <p>
        Payments cover the earliest date first. Any remainder follows the
        balance due date.
      </p>
      <button
        onClick={() =>
          set(
            ["Booking", "Shoot", "Delivery"].map((label, i) => ({
              label,
              date: [
                dayKey(),
                q.events?.[0]?.date || dayAfter(dayKey(), 7),
                dayAfter(q.events?.at(-1)?.date || dayKey(), 14),
              ][i],
              mode: "%",
              value: [30, 50, 20][i],
            })),
          )
        }
      >
        Split 30 / 50 / 20
      </button>
      {list.map((m, i) => (
        <div className="job-event" key={i}>
          <label>
            Milestone {i + 1}
            <input
              maxLength={80}
              value={m.label}
              onChange={(v) => patch(i, { label: v.target.value })}
            />
          </label>
          <div className="job-pair">
            <label>
              Type
              <select
                value={m.mode}
                onChange={(v) =>
                  patch(i, { mode: v.target.value as Milestone["mode"] })
                }
              >
                <option>%</option>
                <option>₹</option>
              </select>
            </label>
            <label>
              Value
              <input
                type="number"
                step=".01"
                value={m.value || ""}
                onChange={(v) => patch(i, { value: +v.target.value })}
              />
            </label>
          </div>
          <label>
            Due date
            <input
              type="date"
              value={m.date}
              onChange={(v) => patch(i, { date: v.target.value })}
            />
          </label>
          <button onClick={() => set(list.filter((_, k) => k !== i))}>
            Remove
          </button>
        </div>
      ))}
      <button
        onClick={() =>
          set([
            ...list,
            {
              label: "Installment",
              date: dayKey(),
              mode: "₹",
              value: Math.max(0, remainder / 100),
            },
          ])
        }
      >
        + Add milestone
      </button>
      {rows.map((m, i) => (
        <p key={i}>
          {m.label} · {rupees(m.amount / 100)} · {rupees(m.left / 100)}{" "}
          remaining
        </p>
      ))}
      <strong>
        {remainder < 0 ? "Over by " : "Unallocated "}
        {rupees(Math.abs(remainder) / 100)}
      </strong>
      {draft && (
        <div className="job-buttons">
          <button
            disabled={
              remainder < 0 ||
              list.some(
                (m) =>
                  !m.date ||
                  !m.label.trim() ||
                  m.value <= 0 ||
                  m.value > 1e12 ||
                  (m.mode === "%" && m.value > 100) ||
                  Math.abs(paise(m.value) - m.value * 100) > 0.001,
              )
            }
            onClick={() => {
              save({ ...q, schedule: list });
              set(null);
            }}
          >
            Save schedule
          </button>
          <button onClick={() => set(null)}>Discard</button>
        </div>
      )}
    </details>
  );
}
export function CopyDraft({ text }: { text: string }) {
  const [done, show] = useState("");
  return (
    <>
      <textarea
        aria-label="Reminder draft"
        readOnly
        value={text}
        onFocus={(e) => e.target.select()}
      />
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            show("Copied");
          } catch {
            show("Select the text to copy manually");
          }
        }}
      >
        {done || "Copy message"}
      </button>
    </>
  );
}
export function Collections({ open }: { open: (q: Quotation) => void }) {
  const { records } = useJobs(),
    now = dayKey();
  const rows = records.quotations
    .filter((q) => q.status === "accepted")
    .flatMap((q) =>
      installments(q)
        .rows.filter((m) => m.left > 0)
        .map((m) => ({
          q,
          m,
          group: !m.date ? 3 : m.date < now ? 0 : m.date === now ? 1 : 2,
        })),
    )
    .sort((a, b) => a.m.date.localeCompare(b.m.date));
  return (
    <div className="job-form">
      <div className="job-hero">
        <img src="/business/udaipur.png" alt="" />
        <strong>{rupees(rows.reduce((s, r) => s + r.m.left, 0) / 100)}</strong>
        <span>Remaining across accepted jobs</span>
      </div>
      {!rows.length && <EmptyState kind="review" title="No outstanding installments"
        hint="Unpaid amounts from accepted quotes will appear here." />}
      {["Overdue", "Due today", "Upcoming", "No due date"].map((name, i) => {
        const group = rows.filter((r) => r.group === i);
        if (!group.length) return null;
        return (
          <section key={name}>
            <h3>
              {name} · {rupees(group.reduce((s, r) => s + r.m.left, 0) / 100)}
            </h3>
            {group.map(({ q, m }, k) => {
              const l = records.leads.find((l) => l.id === q.leadId)!;
              return (
                <div className="job-event" key={q.id + k}>
                  <strong>
                    {l.clientName} · {rupees(m.left / 100)}
                  </strong>
                  <p>
                    {q.quoteNumber} · {m.label}{" "}
                    {m.date && " · " + pretty(m.date)}
                  </p>
                  <details className="wave">
                    <summary>Preview reminder</summary>
                    <Recipient lead={l}>{recipientName=><CopyDraft
                      text={
                        "Hi " +
                        recipientName +
                        ", a reminder about " +
                        m.label +
                        " for " +
                        q.quoteNumber +
                        ". The remaining amount is " +
                        rupees(m.left / 100) +
                        (m.date ? ", due " + pretty(m.date) : "") +
                        ". Please let us know if you have any questions. Thank you!"
                      }
                    />}</Recipient>
                  </details>
                  <button className="sub" onClick={() => open(q)}>
                    Open payments
                  </button>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
export function RecordSearch({ term }: { term: string }) {
  const { records, slots, jump, schedule } = useJobs(),
    key = term.trim().toLowerCase();
  if (!key) return null;
  const entries: {
    label: string;
    context: string;
    run: () => void;
    keywords?: string;
  }[] = [];
  for (const l of records.leads)
    entries.push({
      label: l.clientName,
      context: "Client · " + l.stage + " · " + (l.phone || l.email),
      keywords: l.email + " " + l.phone.replace(/\D/g, ""),
      run: () => jump(l.id, "Edit inquiry"),
    });
  for (const q of records.quotations) {
    entries.push({
      label: q.quoteNumber,
      context: "Quote · " + q.clientName + " · " + q.status,
      run: () => jump(q.leadId, "Quote details", q.id),
    });
    for (const o of q.outputs || [])
      entries.push({
        label: o.title,
        context: "Delivery · " + q.clientName + " · " + o.status + " " + o.due,
        keywords: o.owner,
        run: () => jump(q.leadId, "Deliverables", q.id),
      });
  }
  for (const s of slots)
    entries.push({
      label: s.title,
      context:
        "Session · " +
        (s.clientName || "") +
        " · " +
        s.dateLabel +
        " " +
        s.timeLabel,
      keywords: s.venue,
      run: () => schedule(s.id),
    });
  return (
    <>
      {entries
        .filter((e) =>
          [e.label, e.context, e.keywords]
            .join(" ")
            .toLowerCase()
            .includes(key),
        )
        .map((e, i) => (
          <button key={i} onClick={e.run}>
            <JobIcon
              kind={
                e.context.startsWith("Delivery")
                  ? "Delivery"
                  : e.context.startsWith("Client")
                    ? "Follow-up"
                    : e.context.startsWith("Quote")
                      ? "Collections"
                      : "Plan"
              }
            />
            {e.label}
            <small>{e.context}</small>
          </button>
        ))}
    </>
  );
}

export function History({
  q,
  revise,
}: {
  q: Quotation;
  revise: (events: FunctionPlan[]) => void;
}) {
  if (!q.events) return null;
  return (
    <div className="job-form">
      <h3>Quote history · v{q.versions?.length || 1}</h3>
      {q.status !== "accepted" && (
        <button className="sub" onClick={() => revise(q.events!)}>
          Revise quote
        </button>
      )}
      {q.versions?.map(({ events, saved, request }, i) => {
        const total = (a: FunctionPlan[]) =>
          a.reduce((sum, e) => sum + paise(e.price), 0);
        const current = q.events!,
          delta = total(current) - total(events);
        return (
          <details className="wave" key={i}>
            <summary>
              v{i + 1} · {rupees(total(events) / 100)} ·{" "}
              {new Date(saved).toLocaleDateString()}
            </summary>
            <p>{request || "Initial proposal"}</p>
            {events.map((e) => (
              <p key={e.id}>
                {e.title} · {pretty(e.date)} · {e.time} · {e.minutes} min ·{" "}
                {e.venue} · {e.crew} crew · {e.output} · {rupees(e.price)}
              </p>
            ))}
            <strong>Current difference · {rupees(delta / 100)}</strong>
            {events.map((e) => {
              const now = current.find((c) => c.id === e.id);
              return !now ? (
                <p key={e.id}>Removed · {e.title}</p>
              ) : JSON.stringify(now) !== JSON.stringify(e) ? (
                <p key={e.id}>
                  Changed · {now.title} · {now.date} {now.time} · {now.minutes}{" "}
                  min · {now.venue} · {now.crew} crew · {now.output} ·{" "}
                  {rupees(now.price)}
                </p>
              ) : null;
            })}
            {current
              .filter((e) => !events.some((old) => old.id === e.id))
              .map((e) => (
                <p key={e.id}>Added · {e.title}</p>
              ))}
            {q.status !== "accepted" && (
              <button onClick={() => revise(events)}>
                Copy into new draft
              </button>
            )}
          </details>
        );
      })}
    </div>
  );
}

function IngestLog({ q, save }: Editor) {
  const rows = q.ingest || [];
  return (
    <details className="wave">
      <summary>
        <JobIcon kind="Backup" /> Ingest checklist · {rows.length}
      </summary>
      <p>
        Manually confirmed by the operator. StillRoom does not read or copy
        these paths.
      </p>
      {rows.map((r, i) => {
        const patch = (v: Partial<typeof r>) =>
          save({
            ...q,
            ingest: rows.map((item, k) => (k === i ? { ...item, ...v } : item)),
          });
        return (
          <div key={i} className="job-event">
            {(["card", "operator", "path", "missing"] as const).map(
              (key, n) => (
                <label key={key}>
                  {
                    [
                      "Card label",
                      "Operator",
                      "Copied path",
                      "Missing batches",
                    ][n]
                  }
                  <input
                    maxLength={350}
                    value={r[key]}
                    onChange={(v) => patch({ [key]: v.target.value })}
                  />
                </label>
              ),
            )}
            {(["copied", "backup"] as const).map((key) => (
              <label className="wave-check" key={key}>
                <input
                  type="checkbox"
                  checked={r[key]}
                  onChange={(v) => patch({ [key]: v.target.checked })}
                />
                {key === "backup" ? "Backup verified" : "Copy verified"}
              </label>
            ))}
            <button
              onClick={() =>
                save({ ...q, ingest: rows.filter((_, k) => k !== i) })
              }
            >
              Remove card
            </button>
          </div>
        );
      })}
      <button
        onClick={() =>
          save({
            ...q,
            ingest: [
              ...rows,
              {
                card: "",
                operator: "",
                path: "",
                missing: "",
                backup: false,
                copied: false,
              },
            ],
          })
        }
      >
        + Log memory card
      </button>
    </details>
  );
}
function Rounds({
  item,
  change,
}: {
  item: Output;
  change: (v: Partial<Output>) => void;
}) {
  const rounds = item.rounds || [];
  return (
    <details className="wave">
      <summary>
        Review rounds · {rounds.length} of {item.included ?? 2}
      </summary>
      <label>
        Included revisions
        <input
          type="number"
          min="0"
          max="99"
          value={item.included ?? 2}
          onChange={(e) =>
            change({
              included: Math.min(99, Math.max(0, Math.floor(+e.target.value))),
            })
          }
        />
      </label>
      {rounds.map((r, i) => (
        <p key={i}>
          v{i + 1} · {pretty(r.date)} · {r.decision} · {r.request}
        </p>
      ))}
      {rounds.length >= (item.included ?? 2) && (
        <p>Additional round beyond the included revisions.</p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            request = String(f.get("request")).trim(),
            decision = String(f.get("decision"));
          if (!request) return;
          change({
            rounds: [...rounds, { request, decision, date: dayKey() }],
            status: decision === "Approved" ? "Ready" : "Changes",
          });
          e.currentTarget.reset();
        }}
      >
        <label>
          Client request
          <input name="request" required maxLength={500} />
        </label>
        <label>
          Decision
          <select name="decision">
            <option>Changes requested</option>
            <option>Approved</option>
          </select>
        </label>
        <button>Log review</button>
      </form>
    </details>
  );
}
export function Production({
  save,
  open,
}: {
  save: Editor["save"];
  open: (q: Quotation) => void;
}) {
  const { records } = useJobs(),
    [term, find] = useState("");
  const all = records.quotations
    .filter((q) => q.status === "accepted")
    .flatMap((q) =>
      (q.outputs || []).map((o, i) => ({ o, q, i, key: q.id + "." + i })),
    )
    .filter(({ q, o }) =>
      [q.clientName, o.title, o.owner, o.blocked]
        .join(" ")
        .toLowerCase()
        .includes(term.trim().toLowerCase()),
    );
  function move(key: string, status: Output["status"]) {
    const row = all.find((r) => r.key === key);
    if (row)
      save({
        ...row.q,
        outputs: row.q.outputs!.map((v, i) =>
          i === row.i ? { ...v, status } : v,
        ),
      });
  }
  return (
    <div className="job-form">
      <div className="job-hero">
        <img src="/studio/golden-hour.png" alt="" />
        <strong>Editing board</strong>
        <span>
          {all.length} {all.length===1?"item":"items"} ·{" "}
          {all.filter((r) => r.o.blocked && r.o.status !== "Delivered").length}{" "}
          waiting
        </span>
      </div>
      <Capacity/>
      <label>
        Find work
        <input
          data-search
          placeholder="Client, owner, item or blocker"
          value={term}
          onChange={(e) => find(e.target.value)}
        />
      </label>
      {all.length ? <p>Drag an item to a stage or use its menu.</p> : term.trim() ? (
        <NoResults subject="deliverables" hint="Try a client, owner, item or blocker." reset={() => find("")} />
      ) : (
        <EmptyState kind="photos" title="No work on the board"
          hint="Book a quote or add items in Track deliverables." />
      )}
      {all.length > 0 && stagesOfWork.map((status) => {
        const rows = all.filter((r) => r.o.status === status);
        return (
          <section
            className="wave"
            key={status}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              move(e.dataTransfer.getData("application/x-stillroom"), status);
            }}
          >
            <strong>
              {status} · {rows.length}
            </strong>
            {rows.map(({ o, q, key }) => (
              <div
                key={key}
                className="job-event"
                draggable
                onDragStart={(e) =>
                  e.dataTransfer.setData("application/x-stillroom", key)
                }
              >
                <strong>
                  {q.clientName} · {o.title}
                </strong>
                <p>
                  {o.owner || "Unassigned"} ·{" "}
                  {o.due ? pretty(o.due) : "No date"}{" "}
                  {o.blocked &&
                    status !== "Delivered" &&
                    " · Waiting for " + o.blocked}
                </p>
                <select
                  aria-label={"Move " + o.title}
                  value={o.status}
                  onChange={(e) =>
                    move(key, e.target.value as Output["status"])
                  }
                >
                  {stagesOfWork.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <button onClick={() => open(q)}>Open job</button>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}

export function SourceReport(){
 const {records,jump}=useJobs()
 const monthOf=(l:typeof records.leads[number])=>l.contact?.received?.slice(0,7)||"Unknown month"
 const [month,select]=useState("")
 const leads=records.leads.filter(l=>!month||monthOf(l)===month)
 const sources=[...new Set(leads.map(l=>l.source||"Unknown source"))]
 return <details className="wave job-form"><summary><JobIcon kind="Collections"/> Inquiry sources</summary>
 <label>Received month<select value={month} onChange={e=>select(e.target.value)}><option value="">All months</option>{[...new Set(records.leads.map(monthOf))].sort().reverse().map(m=><option key={m}>{m}</option>)}</select></label>
 <p>{leads.length} unique inquiries · Wins include booked and delivered jobs. Older inquiries without a recorded date appear under Unknown month.</p>
 {sources.map(source=>{
 const group=leads.filter(l=>(l.source||"Unknown source")===source)
 const wins=group.filter(l=>l.stage==="booked"||l.stage==="delivered")
 return <details key={source}><summary>{source} · {wins.length} of {group.length} won · {Math.round(100*wins.length/group.length)}%</summary>
 {group.map(l=><button key={l.id} onClick={()=>jump(l.id,"Edit inquiry")}>{l.clientName} · {l.stage}</button>)}</details>
 })}
 </details>
}

import { GalleryLinks } from "./GalleryLinks";

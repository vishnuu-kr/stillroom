import { EmptyState } from "./EmptyState";
import {readDraft,writeDraft} from "./workspace";
import {Invoice,stopped} from "./Pilot";
import { useState } from "react";
import type { CrmLead, Quotation, BookingSlot } from "@/types/studio";
import { computeQuotationTotals } from "@/lib/studioMath";
import { JobIcon, useJobs, exportJournal, follow } from "./JobHub";
import {
  channels,
  methods,
  paid,
  paise,
  dayKey,
  dayAfter,
  balance,
  getJournal,
  rupees,
  planned,
  conflicts,
  nextGap,
  dateOf,
  pretty,
  newEvent,
  type FunctionPlan,
  type Entry,
  type Contact,
} from "./jobModel";
import { acknowledgement, safe, download } from "./studioExports";

const sources = [
  "Direct",
  "Instagram",
  "WhatsApp",
  "Planner",
  "Venue",
  "Referral",
  "Web",
  "Other",
];
import { Library, Timing, Schedule } from "./Workflow";
const digits = (s: string) =>
  s.replace(/\D/g, "").replace(/^(?:91|0)(?=\d{10}$)/, "");
export function Inquiry(props:Parameters<typeof InquiryForm>[0]){
  const [version,reset]=useState(0);
  return <InquiryForm key={version} {...props} clear={()=>reset(version+1)}/>;
}
function InquiryForm({
  clear,
  client,
  save,
  open,
}: {
  clear?:()=>void;
  client?: CrmLead;
  save: (v: Omit<CrmLead, "id">) => void;
  open: (id: string) => void;
}) {
  const { records, update } = useJobs();
  const c = client?.contact;
  const key=client?null:"inquiry";
  const [draft]=useState(()=>readDraft<Record<string,string>>(key)??{});
  const [email, mail] = useState(draft.email || client?.email || ""),
    [phone, call] = useState(draft.phone || client?.phone || ""),
    [source, choose] = useState(draft.source || client?.source || "Direct");
  const [due, when] = useState(draft.due || c?.due || ""),
    [next, action] = useState(draft.next || c?.next || ""),
    [preferred, channel] = useState<Contact["preferred"]>(
      (draft.preferred as Contact["preferred"]) || c?.preferred || "Unspecified",
    );
  const matches = records.leads.filter(
    (l) =>
      l.id !== client?.id &&
      ((email.trim() && email.trim().toLowerCase() === l.email.toLowerCase()) ||
        (digits(phone).length >= 7 && digits(phone) === digits(l.phone))),
  );
  const missing =
    (preferred === "Email" && !email.trim()) ||
    (["Phone", "WhatsApp"].includes(preferred) && !phone.trim()) ||
    (!phone.trim() && !email.trim());
  return (
    <form
      className="job-form"
      onChange={e=>{if(key)writeDraft(key,Object.fromEntries(new FormData(e.currentTarget)))}}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget),
          val = (key: string) => String(data.get(key) || "").trim();
        const completing=(e.nativeEvent as SubmitEvent).submitter?.getAttribute("name")==="complete"
        const contact: Contact = {
          received:val("received")||undefined,pin: val("pin"),
          owner: val("owner"),
          referrer: val("referrer"),
          preferred,
          due:completing?"":due,
          next:completing?"":next.trim(),
          notes: val("notes"),
          history: completing&&client&&c?follow(client,"").contact!.history:c?.history || [],
        };
        if (val("log"))
          contact.history = [
            dayKey() + " · " + val("noteType") + " · " + val("log"),
            ...contact.history,
          ];
        const values = {
          clientName: val("client"),
          eventType: val("shoot"),
          budgetInr: Number(val("budget")),
          eventDate: val("date"),
          email: email.trim(),
          phone: phone.trim(),
          source,
          contact,
        };
        if (client) update({ ...client, ...values });
        writeDraft(key);
        save({
          ...values,
          assignedCrewIds: client?.assignedCrewIds || [],
          stage: client?.stage || "inquiry",
        });
      }}
    >
      {key && Object.keys(draft).length>0 && <p>Resumed inquiry draft <button type="button" onClick={()=>{
        writeDraft(key);
        clear?.();
      }}>Clear draft</button></p>}
      <label>
        Client name
        <input
          name="client"
          required
          pattern={".*\\S.*"}
          maxLength={64}
          defaultValue={draft.client??client?.clientName}
        />
      </label>
      <div className="job-pair">
        <label>
          Mobile
          <input
            type="tel"
            name="phone"
            maxLength={32}
            value={phone}
            onChange={(e) => call(e.target.value)}
          />
        </label>
        <label>
          Email
          <input
            type="email"
            name="email"
            maxLength={180}
            value={email}
            onChange={(e) => mail(e.target.value)}
          />
        </label>
      </div>
      {matches.map((l) => (
        <div key={l.id} className="job-warning">
          Possible match · {l.clientName}
          <button type="button" onClick={() => {writeDraft(key);open(l.id)}}>
            Open client
          </button>
          <button type="submit">Keep separate</button>
        </div>
      ))}
      <div className="job-pair">
        <label>
          Preferred channel
          <select
            name="preferred" value={preferred}
            onChange={(e) => channel(e.target.value as Contact["preferred"])}
          >
            {channels.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Source
          <select
            name="source"
            value={source}
            onChange={(e) => choose(e.target.value)}
          >
            {[...new Set([...sources, source])].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      <label>Inquiry received<input type="date" name="received" defaultValue={draft.received??c?.received??(client?"":dayKey())}/></label>
      {missing && (
        <p>
          Add contact details before replying. You can still save this inquiry.
        </p>
      )}
      {["Referral", "Planner", "Venue", "Other"].includes(source) && (
        <label>
          Referred by
          <input name="referrer" defaultValue={draft.referrer??c?.referrer} maxLength={100} />
        </label>
      )}
      <label>
        Shoot type
        <input
          name="shoot"
          required
          pattern={".*\\S.*"}
          maxLength={80}
          defaultValue={draft.shoot??client?.eventType}
        />
      </label>
      <div className="job-pair">
        <label>
          Shoot date
          <input
            name="date"
            type="date"
            max="9999-12-31"
            readOnly={
              !!client &&
              records.quotations.some(
                (q) => q.leadId === client.id && !!q.events,
              )
            }
            defaultValue={draft.date??client?.eventDate}
          />
        </label>
        <label>
          Budget (₹)
          <input
            name="budget"
            type="number"
            min="0"
            max="99999999"
            step=".01"
            defaultValue={draft.budget??client?.budgetInr}
          />
        </label>
      </div>
      <h3>
        <JobIcon kind="Follow-up" />
        Next conversation
      </h3>
      <label>
        Pinned client constraint
        <input
          name="pin"
          maxLength={180}
          defaultValue={draft.pin??c?.pin}
          placeholder="No public sharing"
        />
      </label>
      <label>
        Next action
        <input
          name="next"
          value={next}
          onChange={(e) => action(e.target.value)}
          required={!!due}
          pattern={".*\\S.*"}
          placeholder="Send the package options"
          maxLength={160}
        />
      </label>
      <div className="job-pair">
        <label>
          Follow-up date
          <input
            type="date"
            max="9999-12-31"
            name="due" value={due}
            required={!!next.trim()}
            onChange={(e) => when(e.target.value)}
          />
        </label>
        <label>
          Owner
          <input
            name="owner"
            placeholder="Unassigned"
            defaultValue={draft.owner??c?.owner}
            maxLength={80}
          />
        </label>
      </div>
      {client && c?.due && (
        <button
          type="button" onClick={e=>{const form=e.currentTarget.form!;form.requestSubmit(form.querySelector('button[name=complete]'))}}
          className="sub"
        >
          Complete follow-up
        </button>
      )}
      <label>
        Client brief
        <textarea
          name="notes"
          defaultValue={draft.notes??c?.notes}
          maxLength={1200}
          placeholder="Venue, priorities, constraints…"
        />
      </label>
      <label>
        Note type
        <select name="noteType" defaultValue={draft.noteType}>
          <option>Conversation</option>
          <option>Meeting outcome</option>
          <option>Promised reply</option>
        </select>
      </label>
      <label>
        Conversation note
        <input defaultValue={draft.log} name="log" placeholder="Add a dated note" maxLength={400} />
      </label>
      {c?.history.map((v, i) => (
        <p key={i}>{v}</p>
      ))}
      <button className="primary">
        {client ? "Save client" : "Add inquiry"}
      </button>
      <button hidden type="submit" name="complete" style={{display:"none"}} />
    </form>
  );
}

function EventFields({
  event: e,
  change,
  price,
}: {
  event: FunctionPlan;
  change: (v: FunctionPlan) => void;
  price: boolean;
}) {
  const edit = (patch: Partial<FunctionPlan>) => change({ ...e, ...patch });
  return (
    <>
      <label>
        Function name
        <input
          required
          maxLength={80}
          pattern={".*\\S.*"}
          value={e.title}
          onChange={(v) => edit({ title: v.target.value })}
        />
      </label>
      <div className="job-pair">
        <label>
          Function date
          <input
            type="date"
            required
            min="1900-01-01"
            max="9999-12-29"
            value={e.date}
            onChange={(v) => edit({ date: v.target.value })}
          />
        </label>
        <label>
          Start time
          <input
            type="time"
            required
            value={e.time}
            onChange={(v) => edit({ time: v.target.value })}
          />
        </label>
        <label>
          Duration (min)
          <input
            type="number"
            required
            min={1}
            max={1440}
            value={e.minutes || ""}
            onChange={(v) => edit({ minutes: +v.target.value })}
          />
        </label>
        <label>
          Buffer each side (min)
          <input
            type="number"
            min={0}
            max={480}
            placeholder="0"
            value={e.buffer || ""}
            onChange={(v) => edit({ buffer: +v.target.value })}
          />
        </label>
      </div>
      <label>
        Venue
        <input
          maxLength={120}
          placeholder="Location or address"
          value={e.venue}
          onChange={(v) => edit({ venue: v.target.value })}
        />
      </label>
      <div className="job-pair">
        <label>
          Crew count
          <input
            type="number"
            required
            min={1}
            max={500}
            value={e.crew || ""}
            onChange={(v) => edit({ crew: +v.target.value })}
          />
        </label>
        {price && (
          <label>
            Proposed amount (₹)
            <input
              name="amount"
              type="number"
              min={0}
              max={99999999}
              step=".01"
              required
              value={e.price || ""}
              onChange={(v) => edit({ price: +v.target.value })}
            />
          </label>
        )}
      </div>
      <Timing event={e} change={change} />
      <label>
        Deliverables
        <input
          required
          pattern={".*\\S.*"}
          maxLength={900}
          value={e.output}
          onChange={(v) => edit({ output: v.target.value })}
        />
      </label>
    </>
  );
}
type QuoteInput = Omit<Quotation, "id">;
function describeEvent(e: FunctionPlan) {
  return [e.title, pretty(e.date), e.time, e.venue, e.crew + " crew", e.output]
    .filter(Boolean)
    .join(" · ");
}
export function Plan({
  client,
  quote,
  revision,
  seed,
  create,
  book,
}: {
  client: CrmLead;
  quote?: Quotation;
  revision?: Quotation;
  seed?: FunctionPlan[];
  create: (q: QuoteInput) => void;
  book: (q: Quotation, slots: BookingSlot[]) => void;
}) {
  const hub = useJobs();
  const draftKey=quote||revision?null:"quote."+client.id;
  const [savedPlan]=useState(()=>readDraft<FunctionPlan[]>(draftKey));
  const [events, changePlan] = useState(
    () =>
      savedPlan || seed ||
      quote?.events || [
        newEvent(
          client.eventType,
          client.eventDate,
          quote ? computeQuotationTotals(quote).grandTotal : client.budgetInr,
        ),
      ],
  );
  function set(next:FunctionPlan[]){
    changePlan(next);
    writeDraft(draftKey,next);
  }
  const [reason, explain] = useState("");
  const total = events.reduce((a, e) => a + paise(e.price), 0);
  const valid = events.every(
    (e) =>
      e.date &&
      e.time &&
      e.minutes > 0 &&
      e.minutes <= 1440 &&
      e.buffer >= 0 &&
      e.buffer <= 480,
  );
  const sessions = quote && valid ? events.map((e) => planned(e, quote)) : [];
  const all = [
    ...hub.slots.filter((s) => s.quoteId !== quote?.id),
    ...sessions,
  ];
  const conflictsBySession = sessions.map((s) => conflicts(s, all));
  const blocked = conflictsBySession.some((arr) => arr.length);
  const update = (v: FunctionPlan) => {
    set(events.map((e) => (e.id === v.id ? v : e)));
    explain("");
  };
  function add(e: FunctionPlan) {
    set([
      ...events,
      { ...e, id: crypto.randomUUID(), date: dayAfter(e.date || dayKey()) },
    ]);
  }
  return (
    <form
      className="job-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (events.some((v) => v.output.length > 900)) return;
        if (!valid || !total || (blocked && !reason.trim())) return;
        if (quote) {
          book(
            {
              ...quote,
              status: "accepted",
              events,
              items: quote.items.map((item) => {
                const event = events.find((e) => e.id === item.id);
                return event
                  ? { ...item, description: describeEvent(event) }
                  : item;
              }),
            },
            sessions.map((s, i) =>
              conflictsBySession[i].length
                ? { ...s, override: reason.trim() }
                : s,
            ),
          );
          return;
        }
        writeDraft(draftKey);
        create({
          request: String(new FormData(e.currentTarget).get("request") || ""),
          leadId: client.id,
          clientName: client.clientName,
          title: client.eventType,
          quoteNumber:
            "SR-" +
            new Date().getFullYear() +
            "-" +
            Date.now().toString(36).toUpperCase(),
          events,
          items: events.map((e) => ({
            id: e.id,
            description: describeEvent(e),
            qty: 1,
            unitPriceInr: e.price,
          })),
          discountInr: 0,
          taxPercent: 0,
          paidInr: 0,
          status: "draft",
          createdAt: dayKey(),
        });
      }}
    >
      <div className="job-hero">
        <img src="/studio/golden-hour.png" alt="" />
        <strong>{client.clientName}</strong>
        <span>
          {events.length} {events.length === 1 ? "function" : "functions"} ·{" "}
          {rupees(total / 100)}
        </span>
      </div>
      <p>
        {quote
          ? "Check each session against your local studio calendar. Confirming books all functions together."
          : "Edit each function separately. Only the proposal is saved. Nothing is sent."}
      </p>
      {savedPlan&&<p>Resumed quote draft <button type="button" onClick={()=>{writeDraft(draftKey);changePlan([newEvent(client.eventType,client.eventDate,client.budgetInr)])}}>Clear draft</button></p>}
      {!quote && <Library events={events} set={set} />}
      {revision && (
        <label>
          Client request
          <input name="request" maxLength={300} required />
        </label>
      )}
      {events.map((ev, i) => {
        const clashes = conflictsBySession[i] || [],
          gap = clashes.length ? nextGap(sessions[i], all) : undefined;
        const locked = !!quote?.events;
        return (
          <div className="job-event" key={ev.id}>
            <h3>
              <JobIcon kind={clashes.length ? "Conflict" : "Plan"} /> {i + 1}.{" "}
              {ev.title} · {rupees(ev.price)}
            </h3>
            {locked ? (
              <>
                <p>
                  {pretty(ev.date)} · {ev.time} · {ev.minutes} min · {ev.buffer}{" "}
                  min buffer · {ev.setup||0} min setup · {ev.category||ev.title}
                </p>
                <p>
                  {ev.venue || "Venue pending"} · {ev.crew} crew · {ev.output}
                </p>
              </>
            ) : (
              <EventFields event={ev} change={update} price={!quote} />
            )}
            {!quote && (
              <div className="job-buttons">
                <button type="button" onClick={() => add(ev)}>
                  Duplicate
                </button>
                {events.length > 1 && (
                  <button
                    type="button"
                    onClick={() => set(events.filter((v) => v !== ev))}
                  >
                    Remove
                  </button>
                )}
              </div>
            )}
            {gap && (
              <div className="job-warning">
                {clashes.map((hit) => (
                  <p key={hit.id}>
                    Overlaps {hit.clientName} · {hit.title} · {hit.dateLabel} ·{" "}
                    {hit.timeLabel}
                  </p>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    update({
                      ...ev,
                      date: dayKey(dateOf(gap)),
                      time: gap.timeLabel.slice(0, 5),
                    })
                  }
                >
                  Use next gap · {gap.dateLabel} · {gap.timeLabel}
                </button>
              </div>
            )}
          </div>
        );
      })}
      {!quote && (
        <button
          type="button"
          className="sub"
          onClick={() => add(newEvent("Reception", events.at(-1)!.date, 0))}
        >
          + Add function
        </button>
      )}
      {blocked && (
        <label>
          Reason to allow overlap
          <input
            required
            pattern={".*\\S.*"}
            maxLength={200}
            placeholder="For example, separate crew confirmed"
            value={reason}
            onChange={(v) => explain(v.target.value)}
          />
        </label>
      )}
      {quote && !blocked && valid && (
        <EmptyState kind="review" title="No overlapping reservations in this workspace." />
      )}
      {events.some((v) => v.output.length > 900) && (
        <p role="alert">
          Shorten the deliverables to 900 characters per function.
        </p>
      )}
      <div className="job-total">
        <strong>Total · {rupees(total / 100)}</strong>
        <button
          className="primary"
          disabled={!valid || !total || (blocked && !reason.trim())}
        >
          {quote
            ? "Confirm booking"
            : revision
              ? "Save revision"
              : "Move to quoted"}
        </button>
      </div>
    </form>
  );
}
export function Payments({
  quote: q,
  save,
}: {
  quote: Quotation;
  save: (q: Quotation) => void;
}) {
  const { brand,records,ops } = useJobs();
  const j = getJournal(q),
    left = balance(q);
  const [message, tell] = useState(""),
    [pending, ask] = useState<Entry>();
  const [amount, set] = useState("");
  const store = (e: Entry) => {
    const journal = { ...j, entries: [...j.entries, e] };
    save({ ...q, journal, paidInr: paid(journal) / 100 });
    ask(undefined);
    tell(e.reverses ? "Reversal recorded." : "Payment recorded locally.");
    set("");
  };
  const reversed = new Set(j.entries.map((e) => e.reverses));
  return (
    <div className="job-form">
      <div className="job-hero">
        <img src="/business/udaipur.png" alt="" />
        <strong>{rupees(left / 100)} due</strong>
        <span>
          {q.clientName} · {q.quoteNumber} · {rupees(q.paidInr)} paid
        </span>
      </div>
      <Schedule q={q} save={save} />
      <p>Manual record only. StillRoom does not transfer or verify funds.</p>
      <label>
        Balance due date
        <input
          type="date"
          max="9999-12-31"
          value={j.due}
          onChange={(e) =>
            save({ ...q, journal: { ...j, due: e.target.value } })
          }
        />
      </label>
      {left > 0 && !pending && (
        <form
          onSubmit={(v) => {
            v.preventDefault();
            const f = new FormData(v.currentTarget),
              val = (n: string) => String(f.get(n) || "").trim();
            const e: Entry = {
              id: crypto.randomUUID(),
              date: val("date"),
              paise: paise(+amount),
              method: val("method") as Entry["method"],
              reference: val("reference"),
              milestone: val("milestone"),
            };
            if (e.paise <= 0 || e.paise > left) return;
            if (
              j.entries.some(
                (r) =>
                  !r.reverses &&
                  !reversed.has(r.id) &&
                  (e.reference
                    ? e.reference.toLowerCase() === r.reference.toLowerCase()
                    : r.date === e.date &&
                      r.method === e.method &&
                      r.paise === e.paise),
              )
            ) {
              ask(e);
              tell(
                "Possible duplicate. Check the history before adding another payment.",
              );
              return;
            }
            store(e);
            v.currentTarget.reset();
          }}
        >
          <div className="job-pair">
            <label>
              Amount (₹)
              <input
                type="number"
                name="payment"
                min=".01"
                max={left / 100}
                step=".01"
                required
                value={amount}
                onChange={(e) => set(e.target.value)}
              />
            </label>
            <label>
              Payment date
              <input
                type="date"
                required
                name="date"
                max={dayKey()}
                defaultValue={dayKey()}
              />
            </label>
            <label>
              Method
              <select name="method">
                {methods.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              Reference
              <input name="reference" maxLength={100} placeholder="Optional" />
            </label>
          </div>
          <label>
            Milestone
            <input
              name="milestone"
              maxLength={80}
              placeholder="Advance, shoot day, album…"
            />
          </label>
          <button className="primary">Record payment</button>
        </form>
      )}
      <p role="status">{message}</p>
      {pending && (
        <div className="job-warning">
          {pending.method} · {rupees(pending.paise / 100)} ·{" "}
          {pretty(pending.date)}
          <div className="job-buttons">
            <button
              onClick={() => {
                ask(undefined);
                tell("");
              }}
            >
              Cancel
            </button>
            <button onClick={() => store(pending)}>
              {pending.reverses ? "Confirm reversal" : "Record anyway"}
            </button>
          </div>
        </div>
      )}
      <Invoice q={q}/>
      <h3>Payment history</h3>
      {!j.entries.length && !j.opening && <EmptyState title="No payments recorded yet." hint="Add a receipt when a payment arrives." />}
      {j.opening > 0 && <p>Opening amount · {rupees(j.opening / 100)}</p>}
      {j.entries
        .slice()
        .reverse()
        .map((e) => (
          <div className="job-event" key={e.id}>
            <strong>
              {e.reverses ? "Reversal · −" : ""}
              {rupees(e.paise / 100)} · {e.method}
            </strong>
            <p>
              {[
                pretty(e.date),
                e.milestone,
                e.reference,
                reversed.has(e.id) ? "Reversed" : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {!e.reverses && !reversed.has(e.id) && (
              <button
                className="sub"
                onClick={() => acknowledgement(q, e, brand)}
              >
                Download acknowledgement
              </button>
            )}
            {!e.reverses && !reversed.has(e.id) && !pending && (
              <button
                className="sub"
                onClick={() => {
                  ask({
                    ...e,
                    id: crypto.randomUUID(),
                    date: dayKey(),
                    reverses: e.id,
                  });
                  tell(
                    "Reverse this payment? The original will remain visible.",
                  );
                }}
              >
                Reverse payment
              </button>
            )}
          </div>
        ))}
      <div className="job-buttons">
        <button onClick={() => exportJournal(q)}>Export ledger CSV</button>
        {left > 0 && !stopped(ops,records.leads.find(l=>l.id===q.leadId)!) && (
          <button
            onClick={() =>
              download(
                new Blob(
                  [
                    "Hello " +
                      q.clientName +
                      ", the remaining balance for " +
                      q.title +
                      " (" +
                      q.quoteNumber +
                      ") is " +
                      rupees(left / 100) +
                      (j.due ? ", due " + pretty(j.due) : "") +
                      ". Thank you.",
                  ],
                  { type: "text/plain" },
                ),
                safe(q.quoteNumber) + "-reminder.txt",
              )
            }
          >
            Draft reminder
          </button>
        )}
      </div>
    </div>
  );
}

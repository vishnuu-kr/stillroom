import { EmptyState } from "./EmptyState";
import { useWorkspaceState } from "./workspace";
import { useState, useRef, useLayoutEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useJobs } from "./JobHub";
import { dayKey, pretty, conflicts, expired, dateOf, rupees } from "./jobModel";
import type { Ops } from "./opsModel";
import type { BookingSlot, Quotation, CrmLead } from "@/types/studio";
import { computeQuotationTotals } from "@/lib/studioMath";
import { csv, download } from "./studioExports";
import "./pilot.css";

const dictionary: Record<string, [string, string]> = {
  "Recent shoots": ["हाल के शूट", "സമീപകാല ഷൂട്ടുകൾ"],
  "View all": ["सभी देखें", "എല്ലാം കാണുക"],
  "Personalize studio": ["स्टूडियो सजाएँ", "സ്റ്റുഡിയോ ക്രമീകരിക്കുക"],
  "Darkroom appearance": ["डार्करूम रूप", "ഡാർക്ക്റൂം രൂപം"],
  "Auto-advance after rating": ["रेटिंग के बाद आगे बढ़ें", "റേറ്റിങ്ങിനു ശേഷം മുന്നോട്ട്"],
  "Show focus boxes": ["फ़ोकस बॉक्स दिखाएँ", "ഫോക്കസ് ബോക്സ് കാണിക്കുക"],
  "Keyboard shortcuts": ["कीबोर्ड शॉर्टकट", "കീബോർഡ് കുറുക്കുവഴികൾ"],
  "Replay onboarding": ["परिचय फिर देखें", "പരിചയം വീണ്ടും കാണുക"],
  Home: ["होम", "ഹോം"],
  Culling: ["चयन", "തിരഞ്ഞെടുപ്പ്"],
  Delivery: ["डिलीवरी", "ഡെലിവറി"],
  Studio: ["स्टूडियो", "സ്റ്റുഡിയോ"],
  Business: ["व्यवसाय", "ബിസിനസ്"],
  Automations: ["ऑटोमेशन", "ഓട്ടോമേഷൻ"],
  More: ["और", "കൂടുതൽ"],
  Settings: ["सेटिंग्स", "ക്രമീകരണങ്ങൾ"],
  Workspace: ["कार्यक्षेत्र", "പ്രവർത്തനസ്ഥലം"],
  "Coming up": ["आगामी", "വരാനിരിക്കുന്നത്"],
  "Needs attention": ["ध्यान दें", "ശ്രദ്ധിക്കേണ്ടവ"],
  "New inquiry": ["नई पूछताछ", "പുതിയ അന്വേഷണം"],
  "Next steps": ["अगले कदम", "അടുത്ത ഘട്ടങ്ങൾ"],
  "New shoot": ["नया शूट", "പുതിയ ഷൂട്ട്"],
  "Create gallery": ["गैलरी बनाएँ", "ഗാലറി സൃഷ്ടിക്കുക"],
  "Quotes": ["कोटेशन", "ക്വോട്ടുകൾ"],
  "Send quote": ["कोटेशन भेजें", "ക്വോട്ട് അയയ്ക്കുക"],
  "Add booking": ["बुकिंग जोड़ें", "ബുക്കിംഗ് ചേർക്കുക"],
  "Delivery kit": ["डिलीवरी किट", "ഡെലിവറി കിറ്റ്"],
  "Studio schedule": ["स्टूडियो शेड्यूल", "സ്റ്റുഡിയോ ഷെഡ്യൂൾ"],
  "How it works": ["यह कैसे काम करता है", "ഇത് എങ്ങനെ പ്രവർത്തിക്കുന്നു"],
  Close: ["बंद करें", "അടയ്ക്കുക"],
  "Client journeys": ["ग्राहक संपर्क", "ഉപഭോക്തൃ ബന്ധങ്ങൾ"],
  "Workflow rehearsal": ["वर्कफ़्लो परीक्षण", "വർക്ക്ഫ്ലോ പരീക്ഷണം"],
  "Appointment preview": ["अपॉइंटमेंट पूर्वावलोकन", "ബുക്കിങ് പ്രിവ്യൂ"],
  "Editor capacity": ["संपादक क्षमता", "എഡിറ്റർ ലഭ്യത"],
  "Invoice draft": ["चालान मसौदा", "ഇൻവോയ്സ് ഡ്രാഫ്റ്റ്"],
  "Shoot-day mode": ["शूट मोड", "ഷൂട്ട് മോഡ്"],
  "Delivery tools": ["डिलीवरी टूल", "ഡെലിവറി ടൂളുകൾ"],
};
function translate(label: string, code: Ops["locale"]) {
  return code && code !== "en"
    ? dictionary[label]?.[code === "hi" ? 0 : 1] || label
    : label;
}
export function Label({ name, plain = false }: { name: string; plain?: boolean }) {
  const { ops } = useJobs();
  const full = translate(name, ops.locale);
  if (plain || !ops.locale || ops.locale === "en") return <>{full}</>;
  const small =
    ops.locale === "ml"
      ? (
          {
            Culling: "പിക്ക്",
            Delivery: "നൽകൽ",
            Studio: "സ്റ്റുഡിയോ",
            More: "കൂടി",
          } as Record<string, string>
        )[name]
      : undefined;
  return (
    <span lang={ops.locale} className="pilot-label" aria-label={full}>
      {small ? (
        <>
          <span className="long-locale">{full}</span>
          <span className="short-locale">{small}</span>
        </>
      ) : (
        full
      )}
    </span>
  );
}
export function Language() {
  const { ops, setOps } = useJobs(),
    lang = ops.locale || "en";
  return (
    <section className="job-backup" id="workspace-language" tabIndex={-1}>
      <h2>Workspace language</h2>
      <p>
        Preview translated navigation and key actions. Other copy remains in
        English.
      </p>
      <select
        aria-label="Workspace language"
        className="pilot-lang"
        value={lang}
        onChange={(e) =>
          setOps({ ...ops, locale: e.target.value as Ops["locale"] })
        }
      >
        <option value="en">English</option>
        <option value="hi">हिन्दी</option>
        <option value="ml">മലയാളം</option>
      </select>
      <p lang={lang}>
        {translate("Studio schedule", lang)} ·{" "}
        {new Intl.NumberFormat(lang + "-IN", {
          currency: "INR",
          style: "currency",
        }).format(123456.5)}
      </p>
    </section>
  );
}
export function Tool({
  title,
  art = "file",
  children,
}: {
  title: string;
  art?: "file" | "clock" | "camera" | "lab";
  children: ReactNode;
}) {
  const [opened, show] = useState(false),
    ref = useRef<HTMLDialogElement>(null);
  const { ops } = useJobs();
  useLayoutEffect(() => {
    if (opened) ref.current?.showModal();
  }, [opened]);
  return (
    <>
      <button type="button" className="pilot-open" onClick={() => show(true)}>
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          strokeWidth="1.6"
          stroke="#232329"
          strokeLinejoin="round"
          fill="none"
          aria-hidden="true"
        >
          {art === "file" ? (
            <>
              <rect x="4" y="3" width="16" height="19" rx="3" fill="#ffda97" />
              <rect x="8" y="1" width="8" height="5" rx="2" fill="white" />
              <path d="M8 11h8m-8 4h6" />
            </>
          ) : art === "clock" ? (
            <>
              <circle cx="12" cy="12" r="10" fill="#c8bfff" />
              <path d="M12 5v7l5 3" />
              <circle cx="12" cy="12" r="1.4" fill="#fff" />
            </>
          ) : art === "camera" ? (
            <>
              <path fill="#aee3cb" d="M2 7h5l2-3h6l2 3h5v13H2Z" />
              <circle cx="12" cy="13" r="5" fill="#fff" />
            </>
          ) : (
            <>
              <rect x="3" y="4" width="18" height="16" rx="3" fill="#a7d7ff" />
              <path d="m4 18 6-7 4 5 3-3 4 5" fill="white" />
              <circle cx="17" cy="8" r="2" fill="#ffd398" />
            </>
          )}
        </svg>
        <span>
          <Label name={title} />
        </span>
        <span aria-hidden="true">›</span>
      </button>
      {opened &&
        createPortal(
          <dialog
            className={"pilot " + (title === "Shoot-day mode" ? "onset" : "")}
            aria-label={title}
            ref={ref}
            onClose={() => show(false)}
            onClick={(e) => {
              if (e.target === e.currentTarget) ref.current?.close();
            }}
          >
            <div>
              <header>
                <h2>{translate(title, ops.locale)}</h2>
                <button
                  aria-label={translate("Close", ops.locale)}
                  onClick={() => ref.current?.close()}
                >
                  ×
                </button>
              </header>
              {title !== "Shoot-day mode" && (
                <div
                  className="pilot-art"
                  style={{
                    backgroundImage:
                      "url(" +
                      (art === "camera"
                        ? "/studio/golden-hour.png"
                        : art === "clock"
                          ? "/automations/flight.png"
                          : art === "lab"
                            ? "/home/meadow.png"
                            : "/business/udaipur.png") +
                      ")",
                  }}
                />
              )}
              {children}
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}
export function printable(name: string, title: string, lines: string[]) {
  const esc = (v: string) =>
    v.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  download(
    new Blob(
      [
        "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width, initial-scale=1'><title>" +
          esc(title) +
          "</title><style>body{max-width:720px;margin:5% auto;padding:16px;font:16px/1.6 system-ui;color:#272622}h1{font:italic 36px Georgia}p{overflow-wrap:anywhere;white-space:pre-wrap;border-bottom:1px solid #ddd;padding-bottom:18px;break-inside:avoid}</style><h1>" +
          esc(title) +
          "</h1>" +
          lines.map((v) => "<p>" + esc(v) + "</p>").join(""),
      ],
      { type: "text/html" },
    ),
    name + ".html",
  );
}
const fields = [
  "Name",
  "Phone",
  "Email",
  "Shoot type",
  "Preferred date",
  "Venue",
  "Budget",
  "Brief",
];
function Brief() {
  const { ops, setOps, brand } = useJobs(),
    list = ops.brief || fields;
  const set = (brief: string[]) => setOps({ ...ops, brief });
  function move(i: number, n: number) {
    const items = [...list];
    items.splice(i + n, 0, ...items.splice(i, 1));
    set(items);
  }
  return (
    <>
      <p>
        Choose what to ask and arrange the questions. Clients return a completed
        text file manually.
      </p>
      {list.map((v, i) => (
        <div className="p-row" key={v}>
          <b>{v}</b>
          <button
            aria-label={"Move " + v + " up"}
            disabled={!i}
            onClick={() => move(i, -1)}
          >
            ↑
          </button>
          <button
            aria-label={"Move " + v + " down"}
            disabled={i === list.length - 1}
            onClick={() => move(i, 1)}
          >
            ↓
          </button>
          <button
            aria-label={"Remove " + v}
            onClick={() => set(list.filter((x) => x !== v))}
          >
            −
          </button>
        </div>
      ))}
      {fields
        .filter((v) => !list.includes(v))
        .map((v) => (
          <button key={v} onClick={() => set([...list, v])}>
            + {v}
          </button>
        ))}
      <div className="phone">
        <strong>{brand}</strong>
        <h3>Tell us about your shoot</h3>
        {list.map((v) => (
          <label key={v}>
            {v}
            <input readOnly placeholder="Client response" />
          </label>
        ))}
      </div>
      <button
        className="solid"
        disabled={!list.length}
        onClick={() =>
          download(
            new Blob(
              [
                [
                  brand,
                  "Please fill in and return this brief to the studio.",
                  ...list.map((v) => v + " — "),
                ].join("\n\n"),
              ],
              { type: "text/plain;charset=utf-8" },
            ),
            "inquiry-brief.txt",
          )
        }
      >
        Download blank brief
      </button>
    </>
  );
}
const blank = {
  consent: false,
  stop: false,
  exclude: false,
  last: "",
  anniversary: "",
};
export function contactKey(ops: Ops, l: CrmLead) {
  return ops.files[l.id]?.root || l.id;
}
export function stopped(ops: Ops, l: CrmLead) {
  return !!ops.outreach?.[contactKey(ops, l)]?.stop;
}
function Outreach() {
  const { ops, setOps, records, brand } = useJobs(),
    [id, pick] = useState(records.leads[0].id),
    [kind, choose] = useState("Anniversary"),
    [msg, tell] = useState("");
  const leads = records.leads.filter((l) => contactKey(ops, l) === l.id);
  const client = records.leads.find((l) => l.id === id)!,
    key = contactKey(ops, client),
    value = ops.outreach?.[key] || blank;
  function patch(k: string, v: Partial<typeof blank>) {
    setOps({
      ...ops,
      outreach: {
        ...ops.outreach,
        [k]: { ...(ops.outreach?.[k] || blank), ...v },
      },
    });
    tell("");
  }
  const list = leads
    .filter((l) => {
      const c = ops.outreach?.[l.id];
      return (
        c?.consent &&
        !c.exclude &&
        !c.stop &&
        (kind === "Referral" || c.anniversary)
      );
    })
    .sort((a, b) =>
      ops
        .outreach![a.id].anniversary.slice(5)
        .localeCompare(ops.outreach![b.id].anniversary.slice(5)),
    );
  return (
    <>
      <label>
        Client
        <select value={key} onChange={(e) => pick(e.target.value)}>
          {leads.map((l) => (
            <option value={l.id} key={l.id}>
              {l.clientName} · {l.eventType}
            </option>
          ))}
        </select>
      </label>
      {(["consent", "exclude", "stop"] as const).map((v, i) => (
        <label className="tick" key={v}>
          <input
            type="checkbox"
            checked={value[v]}
            onChange={(e) => patch(key, { [v]: e.target.checked })}
          />
          {
            [
              "Opted in to follow-ups",
              "Exclude from this list",
              "Do not contact",
            ][i]
          }
        </label>
      ))}
      <div className="p-grid">
        <label>
          Anniversary
          <input
            type="date"
            value={value.anniversary}
            onChange={(e) => patch(key, { anniversary: e.target.value })}
          />
        </label>
        <label>
          Last contact
          <input
            type="date"
            value={value.last}
            onChange={(e) => patch(key, { last: e.target.value })}
          />
        </label>
      </div>
      <h3>Opt-in list · {list.length}</h3>
      <select
        aria-label="Draft type"
        value={kind}
        onChange={(e) => choose(e.target.value)}
      >
        <option>Anniversary</option>
        <option>Referral</option>
      </select>
      {!list.length && (
        <EmptyState title="No eligible contacts" hint="Check contact preferences. Anniversary drafts also need a date." />
      )}
      {list.map((l) => {
        const c = ops.outreach![l.id],
          draft =
            "Hi " +
            l.clientName +
            ", " +
            (kind === "Anniversary"
              ? "happy anniversary! We’d love to photograph your next chapter."
              : "if you know someone planning a shoot, we’d love an introduction.") +
            " — " +
            brand;
        return (
          <section key={l.id}>
            <strong>{l.clientName}</strong>
            <p>
              {kind === "Anniversary" && pretty(c.anniversary) + " · "}Last
              contact · {c.last || "None recorded"}
            </p>
            <textarea
              aria-label="Message draft"
              readOnly
              value={draft}
              onFocus={(e) => e.target.select()}
            />
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(draft);
                  tell("Copied for " + l.clientName);
                } catch {
                  tell("Select the text to copy manually");
                }
              }}
            >
              Copy draft
            </button>
            <button onClick={() => patch(l.id, { last: dayKey() })}>
              Log contact today
            </button>
          </section>
        );
      })}
      <p role="status">{msg}</p>
    </>
  );
}
export function Journeys() {
  const [tab, set] = useState("Inquiry form");
  return (
    <Tool title="Client journeys">
      <div className="p-tabs">
        {["Inquiry form", "Referrals & anniversaries"].map((n) => (
          <button key={n} aria-pressed={tab === n} onClick={() => set(n)}>
            {n}
          </button>
        ))}
      </div>
      {tab === "Inquiry form" ? <Brief /> : <Outreach />}
    </Tool>
  );
}

export function Appointments() {
  const { ops, setOps, records, commit, slots, brand } = useJobs(),
    requests = ops.requests || [];
  const [kind, choose] = useState("Portrait Studio"),
    [msg, tell] = useState("");
  const free = slots
    .filter(
      (s) =>
        s.status === "available" &&
        !conflicts(s, slots).length &&
        dayKey(dateOf(s)) >= dayKey(),
    )
    .sort((a, b) => +dateOf(a) - +dateOf(b));
  const choices = free.filter(
    (s) => s.sessionType === kind || s.title === "Open session",
  );
  const when = (s: BookingSlot) =>
    s.dateLabel +
    " · " +
    s.timeLabel.slice(0, 5) +
    " · " +
    s.durationMin +
    " min";
  function resolve(id: string, accept: boolean) {
    const request = requests.find((r) => r.id === id)!,
      slot = free.find((s) => s.id === request.slot);
    if (accept) {
      if (!slot || conflicts(slot, slots).length) {
        tell("This time is no longer open.");
        return;
      }
      commit({
        leads: records.leads,
        quotations: records.quotations,
        bookingSlots: records.bookingSlots.map((s) =>
          s.id !== slot.id
            ? s
            : {
                ...s,
                status: "confirmed",
                clientName: request.name,
                title: request.kind,
                sessionType: request.kind as BookingSlot["sessionType"],
                confirmedAt: new Date().toISOString(),
              },
        ),
      });
    }
    setOps({
      ...ops,
      requests: requests.map((r) =>
        r.id === id ? { ...r, status: accept ? "Confirmed" : "Declined" } : r,
      ),
    });
    tell(
      accept
        ? "Confirmed locally. Contact the client separately."
        : "Declined locally.",
    );
  }
  return (
    <Tool title="Appointment preview" art="camera">
      <p>
        Client rehearsal · Requests stay on this device until you confirm or
        decline them. No time is held.
      </p>
      <form
        className="phone"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget),
            s = choices.find((v) => v.id === data.get("slot")),
            name = String(data.get("name")).trim(),
            contact = String(data.get("contact")).trim();
          if (!s || !name || !contact) return;
          setOps({
            ...ops,
            requests: [
              {
                id: crypto.randomUUID(),
                slot: s.id,
                kind,
                when: when(s),
                name,
                contact,
                status: "Requested",
              },
              ...requests,
            ],
          });
          e.currentTarget.reset();
          tell("Unconfirmed request saved locally.");
        }}
      >
        <strong>{brand}</strong>
        <h3>Choose a session</h3>
        <label>
          Session type
          <select value={kind} onChange={(e) => choose(e.target.value)}>
            {[
              "Portrait Studio",
              "Mini-Session",
              "Pre-Wedding Consult",
              "Event Walkthrough",
            ].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        {!choices.length ? (
          <EmptyState kind="calendar" title="No upcoming openings"
            hint="Add an opening in Studio resources under Availability cards." />
        ) : (
          <>
            <label>
              Preferred time
              <select name="slot">
                {choices.map((s) => (
                  <option value={s.id} key={s.id}>
                    {when(s)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Name
              <input name="name" required maxLength={120} />
            </label>
            <label>
              Phone or email
              <input name="contact" required maxLength={150} />
            </label>
            <button className="solid">Request time</button>
          </>
        )}
      </form>
      <p role="status">{msg}</p>
      <h3>Request history</h3>
      {requests.map((r) => (
        <section key={r.id}>
          <b>
            {r.name} · {r.status}
          </b>
          <p>
            {r.contact} · {r.kind}
          </p>
          <p>{r.when}</p>
          {r.status === "Requested" && (
            <>
              {free.some((s) => s.id === r.slot) ? (
                <button onClick={() => resolve(r.id, true)}>
                  Confirm request
                </button>
              ) : (
                <p>Slot already taken or unavailable.</p>
              )}
              <button onClick={() => resolve(r.id, false)}>Decline</button>
            </>
          )}
        </section>
      ))}
    </Tool>
  );
}
type Gear = Ops["gear"][number];
export function ServiceLog({
  gear: g,
  change,
}: {
  gear: Gear;
  change: (v: Partial<Gear>) => void;
}) {
  const [note, set] = useState(""),
    [next, when] = useState(g.serviceLog?.[0]?.next || "");
  const rows = g.serviceLog || [];
  function log(offline: boolean) {
    change({
      servicing: offline,
      available: offline ? false : g.servicing ? true : g.available,
      serviceLog: [{ note: note.trim(), next, offline, at: dayKey() }, ...rows],
    });
    set("");
    when("");
  }
  return (
    <details className="wave">
      <summary>
        Service log ·{" "}
        {g.servicing ? "Out of service" : rows[0]?.next || "No check scheduled"}
      </summary>
      <label>
        Repair notes
        <textarea
          maxLength={600}
          value={note}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <label>
        Next check
        <input
          type="date"
          value={next}
          onChange={(e) => when(e.target.value)}
        />
      </label>
      <button type="button" onClick={() => log(!g.servicing)}>
        {g.servicing ? "Return to service" : "Mark out of service"}
      </button>
      <button
        type="button"
        disabled={!note.trim() && !next}
        onClick={() => log(!!g.servicing)}
      >
        Log check
      </button>
      {rows.map((v, i) => (
        <p key={i}>
          {v.at} · {v.offline ? "Out of service" : "In service"} · {v.note}{" "}
          {v.next && " · Next check " + v.next}
        </p>
      ))}
    </details>
  );
}
export function ShootDay({
  s,
  shots,
  done,
  update,
}: {
  s: BookingSlot;
  shots: string[];
  done: string[];
  update: (v: string[]) => void;
}) {
  const { ops, records } = useJobs(),
    sheet = ops.sheets[s.id],
    lead = records.leads.find(
      (l) =>
        l.id === records.quotations.find((q) => q.id === s.quoteId)?.leadId,
    );
  const cues = (sheet?.order || s.title)
      .split("\n")
      .map((t) => t.trim())
      .filter(Boolean),
    next = cues.findIndex((text, i) => !done.includes("cue-" + i + "-" + text));
  const toggle = (k: string) =>
    update(done.includes(k) ? done.filter((v) => v !== k) : [...done, k]);
  const hand = ["Cards handed over", "Gear counted", "Backup owner confirmed"];
  return (
    <Tool title="Shoot-day mode" art="camera">
      <h3>{s.title}</h3>
      <b>
        {s.clientName} · {s.dateLabel} · {s.timeLabel}
      </b>
      <p>{sheet?.location || s.venue}</p>
      <section>
        <small>Next cue</small>
        <h3>{cues[next] || "Run order complete"}</h3>
        {next >= 0 && (
          <button onClick={() => toggle("cue-" + next + "-" + cues[next])}>
            Finish cue
          </button>
        )}
        {next !== 0 && (
          <button
            onClick={() => {
              const i = next < 0 ? cues.length - 1 : next - 1;
              toggle("cue-" + i + "-" + cues[i]);
            }}
          >
            Previous cue
          </button>
        )}
      </section>
      <h3>Contacts</h3>
      {!sheet?.contact &&
        !lead &&
        !ops.requests?.some(
          (r) => r.slot === s.id && r.status === "Confirmed",
        ) && <EmptyState title="No contact saved for this session." hint="Add contact details to the session plan." />}
      {[
        sheet?.contact,
        lead && [lead.clientName, lead.phone, lead.email].join(" "),
        ...(lead ? ops.files[lead.id]?.people || [] : []).map(
          (p) => p.name + " · " + p.contact,
        ),
        ...(ops.requests
          ?.filter((r) => r.slot === s.id && r.status === "Confirmed")
          .map((r) => r.contact) || []),
      ]
        .filter(Boolean)
        .map((c, i) => (
          <p key={i}>{c}</p>
        ))}
      <h3>{shots.filter((v) => !done.includes(v)).length} shots remaining</h3>
      {shots.map((v) => (
        <button
          key={v}
          aria-pressed={done.includes(v)}
          onClick={() => toggle(v)}
        >
          {done.includes(v) ? "✓ " : "○ "}
          {v}
        </button>
      ))}
      <h3>Handoff</h3>
      {hand.map((v) => (
        <button
          key={v}
          aria-pressed={done.includes(v)}
          onClick={() => toggle(v)}
        >
          {done.includes(v) ? "✓ " : "○ "}
          {v}
        </button>
      ))}
    </Tool>
  );
}
export function Invoice({ q }: { q: Quotation }) {
  const { ops, setOps, brand } = useJobs(),
    saved = ops.invoices?.[q.id] || {},
    values: Record<string, string> = {
      "Business name": brand,
      "Business identifier": "",
      "Client name": q.clientName,
      "Client identifier": "",
      "Draft number": q.quoteNumber,
      "Issue date": dayKey(),
      "Registered address": "",
      "Tax labels and amounts": "",
      "Accountant notes": "",
      ...saved,
    };
  const missing = Object.keys(values).filter(
    (k) => k !== "Accountant notes" && !values[k].trim(),
  );
  const lines = [
    "DRAFT · For accountant review only",
    ...Object.entries(values).map(([k, v]) => k + " · " + (v || "—")),
    ...q.items.map(
      (i) =>
        i.description + " × " + i.qty + " · " + rupees(i.qty * i.unitPriceInr),
    ),
    "Quoted total · " + rupees(computeQuotationTotals(q).grandTotal),
    "Recorded payments · " + rupees(q.paidInr),
    "Missing fields · " + (missing.join(", ") || "None"),
  ];
  return (
    <Tool title="Invoice draft">
      <p>
        Draft only. Enter tax fields supplied by your accountant. They are
        displayed as entered and do not recalculate the quote. No filing or
        compliance verification.
      </p>
      {Object.entries(values).map(([k, v]) => (
        <label key={k}>
          {k}
          <input
            maxLength={500}
            type={k === "Issue date" ? "date" : "text"}
            value={v}
            onChange={(e) =>
              setOps({
                ...ops,
                invoices: {
                  ...ops.invoices,
                  [q.id]: { ...values, [k]: e.target.value },
                },
              })
            }
          />
        </label>
      ))}
      <strong>{lines.at(-1)}</strong>
      <section>
        <h3>Draft preview</h3>
        {lines.map((v, i) => (
          <p key={i}>{v}</p>
        ))}
      </section>
      <button
        className="solid"
        onClick={() => printable("invoice-draft", "Invoice draft", lines)}
      >
        Download draft
      </button>
    </Tool>
  );
}
export function Capacity() {
  const { records, commit } = useJobs();
  const items = records.quotations
    .flatMap((q) => (q.outputs || []).map((o, i) => ({ o, q, i })))
    .filter((a) => a.o.status !== "Delivered");
  const names = [
    ...new Set(items.map((a) => a.o.owner.trim().toLowerCase())),
  ].sort();
  return (
    <Tool title="Editor capacity" art="clock">
      <p>
        Open work only. Same-day deadlines are flagged. Blank estimates
        contribute zero hours.
      </p>
      {!items.length && (
        <EmptyState title="No editing work yet" hint="Add deliverables to a booked job to estimate workloads." />
      )}
      {names.map((n) => {
        const rows = items.filter((a) => a.o.owner.trim().toLowerCase() === n);
        return (
          <section key={n}>
            <h3>
              {rows[0].o.owner.trim() || "Unassigned"} ·{" "}
              {+rows.reduce((s, a) => s + (a.o.hours || 0), 0).toFixed(2)} h
            </h3>
            {rows.map(({ o, q, i }) => (
              <form
                key={q.id + i + o.owner}
                onSubmit={(e) => {
                  e.preventDefault();
                  const d = new FormData(e.currentTarget);
                  commit({
                    leads: records.leads,
                    bookingSlots: records.bookingSlots,
                    quotations: records.quotations.map((v) =>
                      v.id === q.id
                        ? {
                            ...v,
                            outputs: v.outputs!.map((item, k) =>
                              k === i
                                ? {
                                    ...item,
                                    owner: String(d.get("editor")).trim(),
                                    hours: Number(d.get("hours")),
                                  }
                                : item,
                            ),
                          }
                        : v,
                    ),
                  });
                }}
              >
                <b>
                  {q.clientName} · {o.title}
                </b>
                <p>
                  {o.due ? pretty(o.due) : "No deadline"}{" "}
                  {n &&
                    o.due &&
                    rows.filter((r) => r.o.due === o.due).length > 1 &&
                    " · Overlapping deadlines"}
                </p>
                <div className="p-grid">
                  <label>
                    Editor
                    <input
                      name="editor"
                      maxLength={100}
                      defaultValue={o.owner}
                    />
                  </label>
                  <label>
                    Estimated hours
                    <input
                      type="number"
                      min="0"
                      max="10000"
                      step=".01"
                      name="hours"
                      defaultValue={o.hours}
                    />
                  </label>
                </div>
                <button>Update assignment</button>
              </form>
            ))}
          </section>
        );
      })}
    </Tool>
  );
}

export function Rehearsal() {
  const { slots, records, proofs } = useJobs();
  const [kind, set] = useWorkspaceState("rehearsal.kind","Expiring holds"),
    [log, run] = useWorkspaceState<string[]>("rehearsal.log", []);
  const now = Date.now(),
    items =
      kind === "Expiring holds"
        ? slots.map((s) => ({
            title: (s.clientName || s.title) + " · " + s.dateLabel,
            skip:
              s.status !== "reserved"
                ? "Not on hold"
                : !s.expires
                  ? "No expiry"
                  : expired(s)
                    ? "Expired"
                    : Date.parse(s.expires) - now > 86400000
                      ? "Outside 24 hours"
                      : "",
            action: "Review hold before " + (s.expires || ""),
          }))
        : kind === "Overdue picks"
          ? proofs.map((v) => ({
              title: v.title,
              skip: v.returned
                ? "Picks returned"
                : !v.due
                  ? "No return date"
                  : v.due >= dayKey()
                    ? "Not overdue"
                    : "",
              action: "Review missing picks due " + v.due,
            }))
          : records.quotations.flatMap((q) =>
              (q.outputs || []).map((o) => ({
                title: q.clientName + " · " + o.title,
                skip:
                  o.status === "Delivered"
                    ? "Delivered"
                    : o.owner.trim()
                      ? "Already assigned"
                      : "",
                action: "Assign editor",
              })),
            );
  const hits = items.filter((v) => !v.skip),
    skips = items.filter((v) => v.skip);
  return (
    <Tool title="Workflow rehearsal" art="clock">
      <label>
        Template
        <select
          value={kind}
          onChange={(e) => {
            set(e.target.value);
            run([]);
          }}
        >
          <option>Expiring holds</option>
          <option>Overdue picks</option>
          <option>Unassigned edits</option>
        </select>
      </label>
      <p>
        {kind === "Expiring holds"
          ? "Checks holds expiring in the next 24 hours."
          : kind === "Overdue picks"
            ? "Checks delivery kits with a past return date and no recorded picks."
            : "Checks open deliverables with no owner."}{" "}
        Uses your local records. No updates, messages or scheduled actions.
      </p>
      <h3>
        {hits.length} matched · {skips.length} skipped
      </h3>
      {hits.map((v, i) => (
        <p key={i}>{v.title}</p>
      ))}
      <details>
        <summary>Skipped records</summary>
        {skips.map((v, i) => (
          <p key={i}>
            {v.title} · {v.skip}
          </p>
        ))}
      </details>
      <button
        className="solid"
        onClick={() =>
          run([
            new Date().toLocaleString() +
              " · " +
              kind +
              " · " +
              hits.length +
              " matches",
            ...hits.map((v) => v.title + " · " + v.action),
          ])
        }
      >
        Rehearse workflow
      </button>
      {log.length > 0 && (
        <section>
          <h3>Draft action log</h3>
          {log.map((v, i) => (
            <p key={i}>{v}</p>
          ))}
          <button
            onClick={() =>
              download(
                csv([["Preview only"], ...log.map((v) => [v])]),
                "rehearsal.csv",
              )
            }
          >
            Export log
          </button>
        </section>
      )}
    </Tool>
  );
}

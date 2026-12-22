import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { BookingSlot, CrmLead, Quotation } from "@/types/studio";
import {
  dayKey,
  dayAfter,
  pretty,
  parseBackup,
  rupees,
  balance,
  conflicts,
  getJournal,
  expired,
  installments,
  type Service,
  type Jobs,
} from "./jobModel";
import { download, csv } from "./studioExports";
import { icon } from "./WorkspaceIcons";
import "./jobs.css";

type Snapshot = ReturnType<typeof parseBackup>;
import type {Ops} from "./opsModel";
type Hub = {
  galleries:{id:string;name:string;title:string;quoteId?:string;count:number}[];
  openGallery:(id:string)=>void;
  linkGallery:(id:string,quoteId:string)=>void;
  proofs:{id:string;title:string;due:string;returned:boolean}[];
 ops:Ops;setOps:(v:Ops)=>void;commit:(v:Jobs)=>void;
  brand: string;
  services: Service[];
  setServices: (v: Service[]) => void;
  records: Jobs;
  slots: BookingSlot[];
  snapshot: () => Snapshot;
  replace: (s: Snapshot) => void;
  update: (l: CrmLead) => void;
  jump: (
    id: string,
    kind:
      | "Client file" | "Payments"
      | "Quote details"
      | "Deliverables"
      | "Edit inquiry"
      | "Booking details",
    quoteId?: string,
  ) => void;
  fromSession: (q: string) => void;
  schedule: (id: string) => void;
};
export const JobContext = createContext<Hub | null>(null);
export const useJobs = () => useContext(JobContext)!;

export function JobIcon({
  kind,
}: {
  kind:
    | "Payments"
    | "Follow-up"
    | "Conflict"
    | "Backup"
    | "Hold" | "Plan"
    | "Collections"
    | "Package"
    | "Delivery";
}) {
  const art = {
    Hold: <><circle cx="12" cy="12" r="10" fill="#ffd49a"/><path d="M12 5v7l5 3"/></>,
    Collections: (
      <>
        <rect x="4" y="2" width="14" height="19" rx="3" fill="#ffda94" />
        <path d="M7 7h8M7 11h6M7 15h3" />
        <circle cx="17" cy="16" r="5.5" fill="#97e0c0" />
        <path d="m14 16 2 2 4-4" />
      </>
    ),
    Package: (
      <>
        <path d="m2 7 10-5 10 5v11l-10 5-10-5Z" fill="#f9c27c" />
        <path d="m2 7 10 5 10-5m-10 5v11" />
        <path d="m7 5 10 5v5l2-1v-5L9 4Z" fill="#ffefe0" />
      </>
    ),
    Delivery: (
      <>
        <rect x="2" y="5" width="19" height="15" rx="3" fill="#b4d7fb" />
        <path d="m3 18 6-7 4 4 3-3 5 6" fill="white" />
        <circle cx="17" cy="6" r="5" fill="#a8dfb3" />
        <path d="m15 6 2 2 3-4" />
      </>
    ),
    Payments: (
      <>
        <rect x="2" y="5" width="19" height="15" rx="4" fill="#9ddfc4" />
        <path fill="white" d="M14 10h8v6h-8a3 3 0 0 1 0-6Z" />
        <circle cx="15" cy="13" r="1" />
      </>
    ),
    "Follow-up": (
      <>
        <path fill="#b6d9ff" d="M3 4h18v13H10l-6 4v-4H3Z" />
        <path d="M7 8h9M7 12h6" />
        <circle cx="19" cy="6" r="3.5" fill="#ffb24d" />
      </>
    ),
    Conflict: (
      <>
        <path fill="#ffc16e" d="M12 2 23 21H1Z" />
        <path d="M12 9v5m0 3v.5" />
      </>
    ),
    Backup: (
      <>
        <path d="M2 10V5h7l3 3h9v12H2Z" fill="#f4b95f" />
        <path d="M2 10h20l-2 10H2Z" fill="#ffda93" />
        <path d="M12 6v10m-3-3 3 3 3-3" />
      </>
    ),
    Plan: (
      <>
        <rect x="3" y="4" width="18" height="17" rx="3" fill="#d8c5ff" />
        <path d="M3 9h18M8 2v4m8-4v4m-9 9 3 3 6-6" />
      </>
    ),
  };
  return (
    <svg className="job-icon" viewBox="0 0 24 24" aria-hidden>
      {art[kind]}
    </svg>
  );
}
export function follow(l: CrmLead, until: string) {
  const c = l.contact!;
  return {
    ...l,
    contact: {
      ...c,
      due: until,
      next: until ? c.next : "",
      history: [
        dayKey() +
          " · " +
          (until ? "Snoozed to " + until : "Completed") +
          " · " +
          c.next,
        ...c.history,
      ],
    },
  };
}
export function TodayQueue() {
  const { ops,records, slots, update, jump, schedule,proofs,openGallery } = useJobs();
  const [expanded, expand] = useState(false);
  const [now,setNow]=useState(Date.now);const today=dayKey(new Date(now));
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);
  const tasks: {
    id: string;
    kind: "Follow-up" | "Payments" | "Conflict" | "Delivery" | "Hold";
    title: string;
    detail: string;
    date: string;
    run: () => void;
    lead?: CrmLead;
  }[] = [];
  const timing = (s: string) =>
    !s
      ? "Outstanding"
      : s < today
        ? "Overdue · " + pretty(s)
        : s === today
          ? "Due today"
          : pretty(s);
  for(const proof of proofs){
    if(!proof.returned&&proof.due&&proof.due<=today)
      tasks.push({id:"proof-"+proof.id,kind:"Delivery",title:proof.title,date:proof.due,detail:"Waiting for picks · "+timing(proof.due),run:()=>openGallery(proof.id)})
  }
  for (const l of records.leads) {
    const file=ops.files[l.id]
    if(ops.outreach?.[file?.root||l.id]?.stop)continue
    if(file&&file.state!=="Active"){
      if(file.revisit)tasks.push({id:l.id,kind:"Follow-up",title:l.clientName,detail:file.state+" · Revisit · "+timing(file.revisit),date:file.revisit,run:()=>jump(l.id,"Client file")})
      continue
    }
    const c = l.contact;
    if (c?.due)
      tasks.push({
        id: l.id,
        kind: "Follow-up",
        title: l.clientName,
        detail: [c.next, c.owner || "Unassigned", timing(c.due)].join(" · "),
        date: c.due,
        run: () => jump(l.id, "Edit inquiry"),
        lead: l,
      });
  }
  for (const q of records.quotations) {
    if (q.status !== "accepted") continue;
    q.outputs?.forEach((o, i) => {
      if (o.status !== "Delivered" && (o.blocked || q.outputs?.some(item=>item.status==="Delivered") || (o.due && o.due <= today)))
        tasks.push({
          kind: "Delivery",
          title: q.clientName,
          id: q.id + "-output-" + i,
          date: o.due,
          detail: [
            o.title,
            o.blocked && "Waiting for " + o.blocked,
            o.owner,
            o.due ? timing(o.due) : "No due date",
          ]
            .filter(Boolean)
            .join(" · "),
          run: () => jump(q.leadId, "Deliverables", q.id),
        });
    });
    if (balance(q) <= 0) continue;
    const next = installments(q).rows.find((m) => m.left > 0),
      due = next?.date || "";
    tasks.push({
      id: q.id,
      kind: "Payments",
      title: q.clientName,
      detail:
        rupees((next?.left ?? balance(q)) / 100) +
        " due · " +
        (q.schedule?.length ? next?.label + " · " : "") +
        timing(due),
      date: due || "9999",
      run: () => jump(q.leadId, "Payments", q.id),
    });
  }
  slots.forEach((s, i) => {
    if(s.status==="reserved"&&s.expires&&!expired(s)){
      const end=new Date(s.expires)
      tasks.push({id:"hold-"+s.id,kind:"Hold",title:s.clientName||s.title,
        detail:"Expires · "+end.toLocaleString("en-IN",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}),
        date:dayKey(end),run:()=>schedule(s.id)})
    }
    if (s.status === "available" || expired(s) || s.override) return;
    const hit = conflicts(s, slots.slice(i + 1)).find((h) => !h.override);
    if (hit)
      tasks.push({
        id: "conflict-" + s.id,
        kind: "Conflict",
        title: s.clientName || s.title,
        detail:
          "Overlaps " + (hit.clientName || hit.title) + " · " + s.dateLabel,
        date: "",
        run: () => schedule(s.id),
      });
  });
  const priority=(task:typeof tasks[number])=>task.kind==="Conflict"?0:task.kind==="Hold"&&task.date===today?1:task.date&&task.date<=today?2:task.kind==="Delivery"?3:4
  tasks.sort((a,b)=>priority(a)-priority(b)||a.date.localeCompare(b.date));
  if (!tasks.length) return null;
  return (
    <section className="job-today">
      <div className="row">
        <h2>{ops.locale==="hi"?"ध्यान दें":ops.locale==="ml"?"ശ്രദ്ധിക്കേണ്ടവ":"Needs attention"}</h2>
        {tasks.length > 3 && (
          <button onClick={() => expand(!expanded)}>
            {expanded ? "Show less" : "See all (" + tasks.length + ")"}{" "}
            {icon("arrow")}
          </button>
        )}
      </div>
      <div className="job-queue">
        {tasks.slice(0, expanded ? undefined : 3).map((t) => (
          <div key={t.id} className="job-task">
            <button onClick={t.run}>
              <JobIcon kind={t.kind} />
              <span>
                <small>{t.kind}</small>
                <strong>{t.title}</strong>
                <small>{t.detail}</small>
              </span>
              {icon("next")}
            </button>
            {t.lead && (
              <div>
                <button
                  onClick={() =>
                    update(
                      follow(
                        t.lead!,
                        dayAfter(t.date > today ? t.date : today),
                      ),
                    )
                  }
                >
                  Snooze 1 day
                </button>
                <button onClick={() => update(follow(t.lead!, ""))}>
                  Complete
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function counts(s: Snapshot) {
  return [
    s.leads.length + " clients",
    s.quotations.length + " quotes",
    s.bookingSlots.length + " sessions",
    (s.delivery?.length||0)+" gallery records",
    (s.ops?.gear.length||0)+" equipment items",
    s.quotations.reduce((a, q) => a + (q.journal?.entries.length || 0), 0) +
      " transactions",
  ].join(" · ");
}
export function JobBackup() {
  const { snapshot, replace,galleries } = useJobs();
  const [pending, preview] = useState<Snapshot>(),
    [rollback, keep] = useState<Snapshot>(),
    [msg, tell] = useState("");
  const ref = useRef<HTMLDialogElement>(null);
  const current = snapshot();
  const skipped=pending?.delivery?.filter(r=>!galleries.some(g=>g.id===r.shootId&&g.name===r.shootName))||[];
  async function read(file: File) {
    try {
      if (file.size > 10000000) throw Error("Backup exceeds 10 MB.");
      const next = parseBackup(JSON.parse(await file.text()));
      preview(next);
      tell("");
      ref.current?.showModal();
    } catch (e) {
      tell(
        e instanceof SyntaxError
          ? "Unreadable JSON. Nothing changed."
          : e instanceof Error
            ? e.message
            : "Could not open backup.",
      );
    }
  }
  function apply() {
    if (!pending) return;
    keep(current);
    replace(pending);
    ref.current?.close();
    preview(undefined);
    tell("Job records restored. Check the client pipeline and calendar.");
  }
  function exportFile() {
    try {
      const file = new Blob([JSON.stringify(parseBackup(current), null, 2)], {
        type: "application/json",
      });
      if (file.size > 10000000) throw Error("Backup exceeds 10 MB.");
      download(file, "StillRoom-jobs-" + dayKey() + ".json");
      tell("Backup prepared. Store it privately.");
    } catch (e) {
      tell(
        e instanceof Error ? e.message : "Check job records before exporting.",
      );
    }
  }
  return (
    <section className="job-backup" id="workspace-backup" tabIndex={-1}>
      <div>
        <JobIcon kind="Backup" />
        <h2>Job backup</h2>
      </div>
      <p>{counts(current)}</p>
      <p>
        Keep a separate backup. This readable file includes client contacts,
        quotes, follow-ups, sessions, crew fees, serial numbers, payments, task states and expenses. Includes gallery links, picks, proof notes and lab orders for matching shoots. Restore replaces this data. Keep photos and custom shoots separately. Only matching shoot IDs and names can be restored.
        Photos, credentials and other workspaces are excluded.
      </p>
      <div>
        <button className="cta" onClick={exportFile}>
          Download backup
        </button>
        <label className="job-upload">
          Restore file
          <input
            type="file"
            accept="application/json,.json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) read(f);
            }}
          />
        </label>
        {rollback && (
          <button
            onClick={() => {
              preview(rollback);
              ref.current?.showModal();
            }}
          >
            Undo restore
          </button>
        )}
      </div>
      <p role="status">{msg}</p>
      <dialog ref={ref} aria-label="Review backup">
        {pending && (
          <>
            <h2>Review backup</h2>
            <p>{new Date(pending.saved).toLocaleString()}</p>
            <h3>Current workspace</h3>
            <p>{counts(current)}</p>
            <h3>Incoming records</h3>
            <p>{counts(pending)}</p>
            {skipped.length>0&&<p role="alert">These shoots are missing. Their gallery data will be skipped. {skipped.map(r=>r.shootName).join(", ")}</p>}
            <p>
              {pending.leads
                .slice(0, 3)
                .map((l) => l.clientName)
                .join(" · ")}
              {pending.leads.length > 3 ? " …" : ""}
            </p>
            <p>
              {
                pending.leads.filter((l) =>
                  current.leads.some((v) => v.id === l.id),
                ).length
              }{" "}
              matching client IDs. Replace all job records, expenses and
              completed tasks? Current entries absent from the file will be
              removed. You can undo this until you leave Settings.
            </p>
            <button className="cta" onClick={apply}>
              Replace job records
            </button>
            <button className="link" onClick={() => ref.current?.close()}>
              Cancel
            </button>
          </>
        )}
      </dialog>
    </section>
  );
}
export function exportJournal(q: Quotation) {
  const j = getJournal(q);
  download(
    csv([
      [
        "Client",
        "Quote",
        "Date",
        "Entry",
        "INR",
        "Method",
        "Reference",
        "Milestone",
      ],
      [
        q.clientName,
        q.quoteNumber,
        "",
        "Opening",
        String(j.opening / 100),
        "",
        "",
        "",
      ],
      ...j.entries.map((e) => [
        q.clientName,
        q.quoteNumber,
        e.date,
        e.reverses ? "Reversal" : "Payment",
        String(((e.reverses ? -1 : 1) * e.paise) / 100),
        e.method,
        e.reference,
        e.milestone,
      ]),
    ]),
    "payment-history.csv",
  );
}

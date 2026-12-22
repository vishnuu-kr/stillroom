import { WorkspaceHeading } from "./WorkspaceHeading";
import { Search, ListTodo } from "lucide-react";
import { Mark as StudioMark } from "./Identity";
import { MoreMenu } from "./MoreMenu";
import { EmptyState, NoResults } from "./EmptyState";
import { useWorkspaceState } from "./workspace";
import {Label,Journeys} from "./Pilot";
import {ClientFile,Ledger,Proposal,Mark} from "./Operations";
import {blankFile} from "./opsModel";
import {SourceReport,Production,Tracker,Collections,History,scope} from "./Workflow";
import {Inquiry,Plan,Payments} from "./JobForms";
import {useJobs,JobIcon} from "./JobHub";
import {balance,rupees,pretty,calendarFile} from "./jobModel";
import { clientsFile, printQuote, download } from "./studioExports";
import { useState, useLayoutEffect, useRef, type ReactNode } from "react";
import type { CrmLead, LeadStage, Quotation } from "@/types/studio";
import type { useStudioStore } from "@/state/useStudioStore";
import { computeQuotationTotals, formatInr as money } from "@/lib/studioMath";
import type { Profile } from "./Identity";
import { usePreview } from "./preview";
import "./business-v2.css";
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

const stages: LeadStage[] = ["inquiry", "quoted", "booked", "delivered"];
const labels = ["Inquiry", "Quoted", "Booked", "Delivered"];
const next = ["Prepare quote", "Check quote", "Review booking", "View project"];
const stepIcons = ["stack", "Delivery", "Studio"] as const;
const photos: Record<string, string> = {
  "lead-1": "/business/udaipur.png",
  "lead-2": "/studio/golden-hour.png",
  "lead-3": "/gallery/koma_01.webp",
  "lead-4": "/gallery/koma_05.webp",
};
const shoots: Record<string, string> = {
  "lead-1": "Udaipur wedding",
  "lead-2": "Editorial & reception",
  "lead-3": "Winter campaign",
  "lead-4": "Street lookbook",
};
const photo = (l: CrmLead) => photos[l.id] || "/home/meadow.png";
const shoot = (l: CrmLead) => shoots[l.id] || l.eventType;
const date = (l: CrmLead) =>
  l.eventDate
    ? new Date(l.eventDate + "T12:00:00").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Date pending";
const taskId = (l: CrmLead) => l.id + "-" + l.stage;
const tools = {
  Quotes: "quotes",
  Contracts: "contracts",
  "Crew & finance": "crew",
  "Tasks & expenses": "tasks",
};
type Panel =
  | keyof typeof tools
  | "Find a client"
  | "Notifications"
  | "More"
  | "Client details"
  | "Edit inquiry" | "Review booking" | "Payments"
  | "New inquiry"
  | "Create quote"
  | "Quote details"
  | "Booking details"
  | "Add expense"
  | "Client file" | "Job margin" | "Proposal" | "Production" | "Deliverables" | "Collections" | "Revise quote" | "Finish job" | "Updated";
function Sheet({
  title,
  close,
  children,
}: {
  title: string;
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

function Line({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="line">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}
function Field({
  label,
  name,
  type = "text",
  value,
}: {
  label: string;
  name: string;
  type?: string;
  value?: number;
}) {
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        required
        maxLength={48}
        pattern={type === "text" ? ".*\\S.*" : undefined}
        min={type === "number" ? 1 : undefined}
        max={type === "number" ? 99999999 : undefined}
        defaultValue={value}
      />
    </label>
  );
}
function Track({
  index,
  move,
}: {
  index: number;
  move?: (s: LeadStage) => void;
}) {
  return (
    <div className="track">
      {stages.map((s, i) => (
        <span key={s} className={i === index ? "now" : i < index ? "done" : ""}>
          {move ? (
            <button aria-pressed={index === i} onClick={() => move(s)}>
              {labels[i]}
            </button>
          ) : (
            labels[i]
          )}
        </span>
      ))}
    </div>
  );
}
function QuoteLines({ quote, budget }: { quote: Quotation; budget: number }) {
  const { grandTotal, discount, taxAmount } = computeQuotationTotals(quote);
  const diff = grandTotal - budget;
  return (
    <>
      {quote.items.map((item) => (
        <Line
          key={item.id}
          label={item.description}
          value={money(item.qty * item.unitPriceInr)}
        />
      ))}
      {discount > 0 && <Line label="Discount" value={money(-discount)} />}
      {quote.taxPercent > 0 && (
        <Line
          label={"Tax · " + quote.taxPercent + "%"}
          value={money(taxAmount)}
        />
      )}
      <Line label="Quote total" value={money(grandTotal)} />
      <p>
        {diff === 0
          ? "Matches the budget"
          : money(Math.abs(diff)) +
            (diff > 0 ? " above" : " below") +
            " budget"}
      </p>
    </>
  );
}
export function usePipeline() {
  const [selected, pick] = useWorkspaceState("business.client", "");
  const [filter, setFilter] = useState(-1);
  const [completed, check] = useWorkspaceState<Record<string, boolean>>("tasks", {});
  const [launch,request]=useState<{panel:Panel;quoteId?:string}>();
  return { selected, pick, filter, setFilter, completed, check, launch, request };
}
type Props = {
  p: Profile;
  studio: ReturnType<typeof useStudioStore>;
  pipeline: ReturnType<typeof usePipeline>;
  go: (page: string, tab?: string) => void;
  show: (s: string) => void;
};
export function Business({ p, studio, pipeline, go, show }: Props) {
  const hub=useJobs();
  const { leads, quotations, contracts } = studio;
  const { selected, pick, filter, setFilter, completed, check } = pipeline;
  const [expenses, change] = usePreview()!.expenseLog;
  const [panel, setPanel] = useState<Panel | null>(pipeline.launch?.panel??null);
  useLayoutEffect(()=>{if(pipeline.launch){setPanel(pipeline.launch.panel);chooseQuote(pipeline.launch.quoteId??"");pipeline.request(undefined)}},[pipeline.launch]);
  const [query, search] = useState("");
  const [seed,setSeed]=useState<Quotation["events"]>();
  const [undo, setUndo] = useState<{
    lead: CrmLead;
    draft?: string;
    accepted?: Quotation;
    booked?: boolean;
    delivery?: Quotation;
  }>();
  const [quoteId, chooseQuote] = useState(pipeline.launch?.quoteId??"");
  const clients = useRef<HTMLDivElement>(null);
  const rows = leads.filter((l) => filter === -1 || l.stage === stages[filter]);
  const client = rows.find((l) => l.id === selected) || rows[0] || leads[0];
  const index = stages.indexOf(client.stage);
  const quoteFor = (l: CrmLead) => quotations.find((q) => q.leadId === l.id);
  const quote =
    quotations.find((q) => q.id === quoteId && q.leadId === client.id) ||
    quoteFor(client);
  const contract = contracts.find(
    (c) =>
      c.clientName === client.clientName && c.eventDate === client.eventDate,
  );
  const pending = leads
    .filter((l) => l.stage !== "delivered"&&(hub.ops.files[l.id]?.state??"Active")==="Active")
    .sort(
      (a, b) => Number(a.stage === "booked") - Number(b.stage === "booked"),
    );
  const tasks = pending.filter((l) => !completed[taskId(l)]);
  const matches = leads.filter((l) =>
    [l.clientName, l.eventType, l.source, shoot(l), l.phone, l.email, l.contact?.referrer,quoteFor(l)?.quoteNumber]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const close = () => {
    setPanel(null);
    search("");
    chooseQuote("");
  };
  function select(id: string) {
    pick(id);
    setFilter(-1);
    chooseQuote("");
    if (clients.current) clients.current.scrollTop = 0;
  }
  function action(l: CrmLead): [Panel, string] {
    if((hub.ops.files[l.id]?.state??"Active")!=="Active")return ["Client file","Review opportunity"]
    switch (l.stage) {
      case "inquiry":
        return ["Create quote", "Create quote"];
      case "quoted":
        return quoteFor(l)
          ? ["Quote details", "Review quote"]
          : ["Create quote", "Create quote"];
      case "booked":
        return ["Booking details", "View booking"];
      default:
        return ["Client details", "View project"];
    }
  }
  function saveProduction(q:Quotation) {
    const outputs=q.outputs?.map(o=>o.status==="Delivered"?{...o,blocked:""}:o)
    const reopen=outputs?.some(o=>o.status!=="Delivered")
    studio.replaceJobs({
      leads:leads.map(l=>l.id===q.leadId&&l.stage==="delivered"&&reopen?{...l,stage:"booked"}:l),
      quotations:quotations.map(v=>v.id===q.id?{...q,outputs}:v),
      bookingSlots:studio.bookingSlots
    })
  }
  function move(stage: LeadStage, draft?: string) {
    if(stage==="booked"&&(hub.ops.files[client.id]?.state??"Active")!=="Active"){setPanel("Client file");return}
    if(stage==="delivered"&&client.stage==="booked"&&quote?.outputs?.some(o=>o.status!=="Delivered")){
      setPanel("Finish job");return
    }
    if (stage === client.stage && !draft) return;
    if(stage==="booked"||stage==="delivered"&&client.stage!=="booked"){
      setPanel(quote?"Review booking":"Create quote");return
    }
    if(quote?.status==="accepted" && stage!=="delivered"){setPanel("Booking details");return}
    setUndo({lead:client,draft});
    studio.moveLeadStage(client.id, stage);
    select(client.id);
    setPanel("Updated");
  }
  function restore() {
    if (!undo) return;
    if(undo.delivery)studio.updateQuotation(undo.delivery.id,undo.delivery)
    if(undo.booked&&undo.accepted){
      studio.replaceJobs({leads:leads.map(l=>l.id===undo.lead.id?undo.lead:l),quotations:quotations.map(q=>q.id===undo.accepted!.id?undo.accepted!:q),bookingSlots:studio.bookingSlots.filter(s=>s.quoteId!==undo.accepted!.id)});
      select(undo.lead.id);setUndo(undefined);close();return
    }
    if (undo.draft) {studio.removeDraft(undo.draft);studio.updateLead(undo.lead)}
    if (undo.accepted)
      studio.updateQuotation(undo.accepted.id, {
        status: undo.accepted.status,
      });
    studio.moveLeadStage(undo.lead.id, undo.lead.stage);
    select(undo.lead.id);
    setUndo(undefined);
    close();
  }
  function submit(form: HTMLFormElement) {
    const fields = new FormData(form);
    const val = (k: string) => String(fields.get(k)).trim();
    change((prev) => [...prev, [val("description"), +val("amount")]]);
    setPanel("Tasks & expenses");
  }
  function row(l: CrmLead) {
    const i = stages.indexOf(l.stage);
    return (
      <button
        key={l.id}
        className="client"
        aria-pressed={l.id === client.id}
        onClick={() => {
          if (panel) {
            select(l.id);
            close();
          } else pick(l.id);
        }}
      >
        <img src={photo(l)} alt="" />
        <span>
          <strong>{l.clientName}</strong>
          <small>{date(l)}</small>
        </span>
        <em className={"status s" + i}>{hub.ops.files[l.id]?.state&&hub.ops.files[l.id].state!=="Active"?hub.ops.files[l.id].state:labels[i]}</em>
        <b>{money(l.budgetInr)}</b>
      </button>
    );
  }
  const primary = (text: string, fn: () => void) => (
    <button className="primary" onClick={fn}>
      {text}
      {icon("arrow")}
    </button>
  );
  const toolsLink = (k: keyof typeof tools, text: string) => (
    <button className="sub" onClick={() => go("Business", tools[k])}>
      {text} {icon("next")}
    </button>
  );
  const hero = (
    <>
      <img className="banner" alt="" src={photo(client)} />
      <h3>{client.clientName}</h3>
      <p>
        {shoot(client)} · {date(client)}
      </p>
    </>
  );
  const track = <Track index={index} />;
  const openAction = () => setPanel(action(client)[0]);
  const [actionPanel, actionText] = action(client);
  return (
    <div className="studio-home business-v2">
      <header>
        <button className="logo" onClick={() => go("Today")}>
          <StudioMark />StillRoom
        </button>
        <nav aria-label="Workspaces">
          {workspaces.map((name) => (
            <button
              key={name}
              aria-current={name === "Business" ? "page" : undefined}
              onClick={() => {
                if (name === "More") setPanel("More");
                else if (name === "Business") window.scrollTo(0, 0);
                else go(name === "Home" ? "Today" : name);
              }}
            >
              {icon(name)}
              <Label name={name}/>
            </button>
          ))}
        </nav>
        <div className="tools">
          <button aria-label="Search" onClick={() => setPanel("Find a client")}>
            {icon("search")}
          </button>
          <button
            aria-label="Notifications"
            onClick={() => setPanel("Notifications")}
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
          title={<>Client <em>pipeline.</em></>}
          detail={<> {filter < 0 ? "All stages" : labels[filter]} · {rows.length} of {leads.length} {leads.length === 1 ? "client" : "clients"}</>}
          art="/business/manager.png"
          actions={[
            ["Find client", Search, () => setPanel("Find a client")],
            ["Tasks (" + tasks.length + ")", ListTodo, () => setPanel("Tasks & expenses")],
          ]}
        />

        <section id="planner">
          <div id="directory">
            <div className="line">
              <h2>
                Clients <span id="count" aria-live="polite">{rows.length}</span>
              </h2>
              <button id="add" onClick={() => setPanel("New inquiry")}>
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                <Label name="New inquiry"/>
              </button>
            </div>
            <div id="tabs" role="group" aria-label="Filter clients by stage">
              {["All", ...labels].map((name, i) => (
                <button
                  key={name}
                  aria-pressed={filter === i - 1}
                  onClick={() => {
                    setFilter(i - 1);
                    pick("");
                    if (clients.current) clients.current.scrollTop = 0;
                  }}
                >
                  {name}
                  <b>{i ? leads.filter(l => l.stage === stages[i - 1]).length : leads.length}</b>
                </button>
              ))}
            </div>
            <div id="clients" ref={clients}>
              {rows.length ? (
                rows.map(row)
              ) : (
                <EmptyState title={filter < 0 ? "No clients yet" : "No clients in " + labels[filter]}>
                  {filter < 0 ? (
                    <button className="sr-reset" onClick={() => setPanel("New inquiry")}>New inquiry</button>
                  ) : (
                    <button className="sr-reset" onClick={() => setFilter(-1)}>Show all</button>
                  )}
                </EmptyState>
              )}
            </div>
          </div>
          <div id="feature" aria-live="polite">
            {rows.length ? (
              <>
                <img alt="" src={photo(client)} />
                <button
                  className="tag"
                  onClick={() => setPanel("Client details")}
                >
                  <b className={"dot s" + index} />
                  {hub.ops.files[client.id]?.state&&hub.ops.files[client.id].state!=="Active"?hub.ops.files[client.id].state:labels[index]}
                  {icon("next")}
                </button>
                <small>{date(client)}</small>
                <h3 data-long={client.clientName.length > 32 || undefined}>{client.clientName}</h3>
                <div>
                  {shoot(client)} · {money(client.budgetInr)} budget
                </div>
                {primary(actionText, openAction)}
              </>
            ) : (
              <>
                <img src="/home/meadow.png" alt="" />
                <h3>{filter < 0 ? "Your first inquiry starts here" : "No clients in this stage"}</h3>
                {filter < 0 ? primary("New inquiry", () => setPanel("New inquiry")) : primary("Show all clients", () => setFilter(-1))}
              </>
            )}
          </div>
        </section>
        {rows.length>0&&<section className="job-bar">
        <button onClick={()=>setPanel("Edit inquiry")}><JobIcon kind="Follow-up"/><span>Contact & follow-up<small>{client.contact?.due?pretty(client.contact.due):client.source}</small></span>{icon("next")}</button>
        <button onClick={()=>setPanel("Client details")}><JobIcon kind="Plan"/><span>Job details<small>{client.clientName}</small></span>{icon("next")}</button>
        <button onClick={()=>setPanel("Client file")}><Mark type="file"/><span>Client file<small>People & history</small></span>{icon("next")}</button>
        <button onClick={()=>setPanel("Production")}><JobIcon kind="Delivery"/><span>Production<small>Editing board</small></span>{icon("next")}</button>
        <button onClick={()=>setPanel("Collections")}><JobIcon kind="Collections"/><span>Collections<small>Upcoming & overdue</small></span>{icon("next")}</button>
        {quote?.status==="accepted"&&<button onClick={()=>setPanel("Payments")}><JobIcon kind="Payments"/><span>Payments<small>{rupees(balance(quote)/100)} due</small></span>{icon("next")}</button>}
        </section>}
        <Journeys/>
        <section id="shortcuts">
          <button onClick={() => setPanel("Quotes")}>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <rect
                x="5"
                y="2"
                width="15"
                height="19"
                rx="3"
                fill="#b4d9ff"
                transform="rotate(8 12 12)"
              />
              <rect x="3" y="4" width="15" height="18" rx="3" fill="#fff" />
              <path d="M7 8h7m-7 4h4" />
              <circle cx="16.5" cy="16.5" r="5.5" fill="#a8dfc4" />
              <path d="M14 16l2 2 3-3" />
            </svg>
            Quotes
          </button>
          <button onClick={() => setPanel("Contracts")}>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M4 2h10l4 4v15H4Z" fill="#ffe1ac" />
              <path d="M14 2v5h4M7 7h3m-3 4h4m-4 6 2-2 1 2 2-1" />
              <path d="M13 18l1-4 7-8 2 2-7 9Z" fill="#ff925d" />
            </svg>
            Contracts
          </button>
          <button onClick={() => setPanel("Crew & finance")}>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <circle cx="16" cy="8" r="4" fill="#fff" />
              <path d="M10 20q0-12 9-7 3 2 3 7z" fill="#b7dfff" />
              <circle cx="9" cy="8" r="4.5" fill="#dcc8ff" />
              <path d="M2 21q0-8 7-8t7 8z" fill="#c7acff" />
            </svg>
            Crew & finance
          </button>
          <button onClick={() => setPanel("Tasks & expenses")}>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <rect x="2" y="5" width="19" height="16" rx="4" fill="#a8dfc4" />
              <path d="M4 6l13-4v4M3 9h17" />
              <rect x="13" y="11" width="10" height="7" rx="3" fill="white" />
              <circle cx="16.5" cy="14.5" r=".9" fill="#232323" />
            </svg>
            Tasks & expenses
          </button>
        </section>
        <div className="row">
          <h2><Label name="Next steps"/></h2>
          <button onClick={() => setPanel("Tasks & expenses")}>
            View tasks {icon("arrow")}
          </button>
        </div>
        <section id="list">
          {tasks.length ? (
            tasks.slice(0, 3).map((l) => {
              const i = stages.indexOf(l.stage);
              return (
                <button
                  className="entry"
                  key={l.id}
                  onClick={() => {
                    select(l.id);
                    setPanel(action(l)[0]);
                  }}
                >
                  <div className="tile">{icon(stepIcons[i])}</div>
                  <span>
                    <b>{next[i]}</b>
                    <small>{l.clientName}</small>
                  </span>
                  {icon("next")}
                </button>
              );
            })
          ) : (
            <EmptyState kind="review" title="All tasks complete." />
          )}
        </section>
        <section className="studio-export">
          <div>
            <h2>Client report</h2>
            <p>{filter < 0 ? "All stages" : labels[filter]} · {rows.length} clients · {money(rows.reduce((sum, l) => sum + l.budgetInr, 0))} in budgets</p>
          </div>
          <button className="primary" disabled={!rows.length} onClick={() => clientsFile(rows)}>
            Export clients CSV {icon("arrow")}
          </button>
        </section>
      </main>

      {panel && (
        <Sheet
          key={panel}
          title={panel === "Updated" ? labels[index] : panel}
          close={close}
        >
          {panel === "More" &&
            <MoreMenu current="Business" go={name => { close(); go(name); }} />}
          {panel === "Find a client" && (
            <>
              <input
                autoFocus
                type="search"
                aria-label="Search clients"
                placeholder="Name, contact, quote or source"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {matches.length ? matches.map(row) : <NoResults subject="clients" hint="Try a name, email, phone or quote number." reset={() => search("")} />}
            </>
          )}
          {panel==="Add expense"&&<form onSubmit={e=>{e.preventDefault();submit(e.currentTarget)}}>
            <Field label="Description" name="description" />
            <Field label="Amount (₹)" name="amount" type="number" />
            <button className="primary">Save expense</button>
          </form>}
          {(panel==="New inquiry"||panel==="Edit inquiry")&&<Inquiry client={panel==="Edit inquiry"?client:undefined}
            open={id=>{select(id);setPanel("Client details")}}
            save={values=>{if(panel==="New inquiry")select(studio.addLead(values).id);close()}}/>}
          {panel==="Client file"&&<ClientFile lead={client} repeat={root=>{
           const {id,...base}=client
           const created=studio.addLead({...base,eventDate:"",stage:"inquiry",assignedCrewIds:[],contact:base.contact?{...base.contact,received:new Date().toLocaleDateString("sv-SE"),due:"",next:"",history:[],notes:""}:undefined})
           hub.setOps({...hub.ops,files:{...hub.ops.files,[created.id]:{...blankFile,root,people:hub.ops.files[id]?.people||[]}}})
           select(created.id);setPanel("Edit inquiry")
          }}/>}
          {panel==="Job margin"&&quote&&<Ledger l={client} q={quote}/>}
          {panel==="Proposal"&&quote&&<Proposal l={client} q={quote}/>}
          {panel==="Production"&&<Production save={saveProduction} open={q=>{select(q.leadId);chooseQuote(q.id);setPanel("Deliverables")}}/>}
          {panel==="Collections"&&<Collections open={q=>{select(q.leadId);chooseQuote(q.id);setPanel("Payments")}}/>}
          {panel==="Deliverables"&&quote&&<><Tracker q={quote} save={saveProduction}/>
            {client.stage==="booked"&&quote.outputs?.length&&quote.outputs.every(o=>o.status==="Delivered")?<button className="primary" onClick={()=>move("delivered")}>Finish job</button>:null}</>}
          {panel==="Revise quote"&&quote&&<Plan client={client} revision={quote} seed={seed} book={()=>{}} create={v=>{
            const versions=quote.versions??[{events:quote.events!,saved:new Date().toISOString(),request:"Initial proposal"}];
            studio.updateQuotation(quote.id,{...v,quoteNumber:quote.quoteNumber,versions:[...versions,{events:v.events!,saved:new Date().toISOString(),request:v.request||""}]});
            studio.updateLead({...client,eventDate:v.events![0].date});setPanel("Quote details")
          }}/>}
          {(panel==="Create quote"||panel==="Review booking"&&quote)&&<Plan client={client} quote={panel==="Review booking"?quote:undefined}
            create={value=>{const q=studio.addQuotation({...value,versions:[{saved:new Date().toISOString(),events:value.events!,request:"Initial proposal"}]});studio.updateLead({...client,eventDate:value.events![0].date});move("quoted",q.id)}}
            book={(accepted,slots)=>{
              if(!quote||studio.bookingSlots.some(s=>s.quoteId===accepted.id))return;
              studio.replaceJobs({leads:leads.map(l=>l.id===client.id?{...l,stage:"booked",eventDate:slots.length?accepted.events![0].date:l.eventDate}:l),quotations:quotations.map(q=>q.id===accepted.id?{...accepted,outputs:scope(accepted)}:q),bookingSlots:[...studio.bookingSlots,...slots]});
              setUndo({lead:client,accepted:quote,booked:true});select(client.id);setPanel("Updated")
            }}/>}
          {panel==="Payments"&&quote&&<Payments quote={quote} save={q=>studio.updateQuotation(q.id,q)}/>}
          {panel === "Client details" && (
            <>
              {hero}
              <Track index={index} />
              <button className="sub" onClick={()=>setPanel("Edit inquiry")}>Edit contact & follow-up {icon("next")}</button>
              {client.contact?.pin&&<p className="job-warning">{client.contact.pin}</p>}
              {quote?.status==="accepted"&&<button className="sub" onClick={()=>setPanel("Deliverables")}>Track deliverables</button>}
              {client.contact?.due&&<p>{client.contact.next} · {pretty(client.contact.due)} · {client.contact.owner||"Unassigned"}</p>}
              {client.contact?.notes&&<p>{client.contact.notes}</p>}
              {client.contact?.referrer&&<Line label="Referred by" value={client.contact.referrer}/>}
              <button className="sub" onClick={()=>setPanel("Client file")}>People & history {icon("next")}</button>
        {quote?.status==="accepted"&&<button className="sub" onClick={()=>setPanel("Payments")}>Payments · {rupees(balance(quote)/100)} due</button>}
              <Line label="Source" value={client.source} />
              <Line label="Budget" value={money(client.budgetInr)} />
              {contract && <Line label="Contract" value={contract.status} />}
              {(client.email || client.phone) && (
                <details>
                  <summary>Contact details</summary>
                  <p>
                    {client.email}
                    <br />
                    {client.phone}
                  </p>
                </details>
              )}
              {actionPanel === "Client details"
                ? primary("Done", close)
                : primary(actionText, openAction)}
            </>
          )}
          {panel === "Quote details" && quote && (
            <>
              <h3>{client.clientName}</h3>
              <p>
                {shoot(client)} · {date(client)}
              </p>
              {track}
              <button className="sub" onClick={()=>setPanel("Proposal")}>Build client proposal</button>
              <button className="sub" onClick={()=>setPanel("Job margin")}>Job margin & costs</button>
              <History q={quote} revise={v=>{setSeed(v);setPanel("Revise quote")}}/><QuoteLines quote={quote} budget={client.budgetInr} />
              <button className="sub" onClick={() => printQuote(quote, p.brand.trim(), date(client))}>
                Download printable quote
              </button>
              {quote.status==="accepted"
                ? primary("View booking",()=>setPanel("Booking details"))
                : primary("Review booking", () => move("booked"))}
              <button
                className="sub"
                onClick={() => setPanel("Client details")}
              >
                Client details
              </button>
            </>
          )}
          {panel === "Booking details" && (
            <>
              {hero}
              {track}
              {quote && (
                <Line
                  label="Quote"
                  value={money(computeQuotationTotals(quote).grandTotal)}
                />
              )}
              <Line
                label="Contract"
                value={contract?.status || "Not created"}
              />
              {quote&&<GalleryLinks booking={quote.id}/>}
              {quote&&<button className="sub" onClick={()=>setPanel("Job margin")}>Job margin & costs</button>}
              {quote&&<button className="sub" onClick={()=>setPanel("Deliverables")}>Track deliverables</button>}
              {quote&&<button className="sub" onClick={()=>setPanel("Payments")}>Payments · {rupees(balance(quote)/100)} due</button>}
              {studio.bookingSlots.filter(s=>s.quoteId===quote?.id&&s.quoteId).map(s=><button className="line" key={s.id} onClick={()=>hub.schedule(s.id)}>{s.title} · {s.dateLabel} · {s.timeLabel} {icon("next")}</button>)}
              {quote?.events && <button className="sub" onClick={()=>download(calendarFile(quote), "StillRoom-"+quote.id+".ics")}>Download calendar · {quote.events.length} sessions {icon("next")}</button>}
              {primary("Mark as delivered", () => move("delivered"))}
              {quote && (
                <button
                  className="sub"
                  onClick={() => setPanel("Quote details")}
                >
                  Review quote
                </button>
              )}
            </>
          )}
          {panel==="Finish job"&&quote&&<>
            <h3>Work still open</h3>
            <p>{client.clientName} has unfinished items. Review partial delivery or confirm that every item has been delivered.</p>
            {quote.outputs?.filter(o=>o.status!=="Delivered").map((o,i)=><Line key={i} label={o.title} value={o.blocked?"Waiting for "+o.blocked:o.status}/>)}
            {primary("Review deliverables",()=>setPanel("Deliverables"))}
            <button className="sub" disabled={quote.outputs?.some(o=>o.blocked)} onClick={()=>{
              studio.replaceJobs({leads:leads.map(l=>l.id===client.id?{...l,stage:"delivered"}:l),quotations:quotations.map(q=>q.id===quote.id?{...q,outputs:q.outputs?.map(o=>({...o,status:"Delivered",blocked:""}))}:q),bookingSlots:studio.bookingSlots})
              setUndo({lead:client,delivery:quote});select(client.id);setPanel("Updated")
            }}>Confirm all delivered</button>
            {quote.outputs?.some(o=>o.blocked)&&<p>Clear blockers before finishing the job.</p>}
          </>}
          {panel === "Updated" && (
            <>
              {hero}
              {track}
              <p>Updated in StillRoom. No messages were sent.</p>
              {primary("Done", close)}
              {undo?.booked&&<button className="sub" onClick={()=>setPanel("Booking details")}>View booking</button>}
              <button className="sub" onClick={restore}>
                Undo
              </button>
            </>
          )}
          {panel === "Quotes" && (
            <>
              {quotations.map((q) => (
                <button
                  className="line"
                  key={q.id}
                  onClick={() => {
                    select(q.leadId);
                    chooseQuote(q.id);
                    setPanel("Quote details");
                  }}
                >
                  <span>{q.clientName}</span>
                  <b>{money(computeQuotationTotals(q).grandTotal)}</b>
                  {icon("next")}
                </button>
              ))}
              {primary("New inquiry", () => setPanel("New inquiry"))}
              {toolsLink(panel, "Manage quotes & invoices")}
            </>
          )}
          {panel === "Contracts" && (
            <>
              {studio.contracts.map((v) => (
                <button
                  className="line"
                  key={v.id}
                  onClick={() => {
                    const l = leads.find(
                      (l) =>
                        l.clientName === v.clientName &&
                        l.eventDate === v.eventDate,
                    );
                    if (l) {
                      select(l.id);
                      setPanel("Client details");
                    } else go("Business", "contracts");
                  }}
                >
                  <span>{v.clientName}</span>
                  <b>{v.status}</b>
                  {icon("next")}
                </button>
              ))}
              {toolsLink(panel, "Manage contracts")}
            </>
          )}
          {panel === "Crew & finance" && (
            <>
              <Line
                label="Client budgets"
                value={money(leads.reduce((a, l) => a + l.budgetInr, 0))}
              />
              <Line
                label="Open quotes"
                value={money(
                  quotations
                    .filter((q) => q.status !== "accepted")
                    .reduce(
                      (a, q) => a + computeQuotationTotals(q).grandTotal,
                      0,
                    ),
                )}
              />
              <Line
                label="Expenses logged"
                value={money(expenses.reduce((a, x) => a + x[1], 0))}
              />
              <SourceReport/><h3>Studio crew</h3>
              {studio.staff.map((s) => (
                <Line key={s.id} label={s.name} value={s.role} />
              ))}
              {primary("Add expense", () => setPanel("Add expense"))}
              {toolsLink(panel, "Manage crew & finance")}
            </>
          )}
          {(panel === "Tasks & expenses" || panel === "Notifications") && (
            <>
              {pending.map((l) => (
                <label className="line" key={l.id}>
                  <span>
                    {next[stages.indexOf(l.stage)]} · {l.clientName}
                  </span>
                  <input
                    type="checkbox"
                    checked={!!completed[taskId(l)]}
                    onChange={() =>
                      check((prev) => ({
                        ...prev,
                        [taskId(l)]: !prev[taskId(l)],
                      }))
                    }
                  />
                </label>
              ))}
              <h3>Expenses</h3>
              {expenses.length ? (
                expenses.map(([label, v], i) => (
                  <Line key={i} label={label} value={money(v)} />
                ))
              ) : (
                <EmptyState title="No expenses yet" hint="Record a cost to include it in the studio total." />
              )}
              {primary("Add expense", () => setPanel("Add expense"))}
              {toolsLink("Tasks & expenses", "Manage tasks & expenses")}
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}

import { GalleryLinks } from "./GalleryLinks";

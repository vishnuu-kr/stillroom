import { WorkspaceHeading } from "./WorkspaceHeading";
import { History, Palette } from "lucide-react";
import { Mark as StudioMark } from "./Identity";
import { MoreMenu } from "./MoreMenu";
import { EmptyState, NoResults } from "./EmptyState";
import { useWorkspaceState } from "./workspace";
import {Label,Rehearsal} from "./Pilot";
import { useState, useLayoutEffect, useRef, type ReactNode } from "react";
import type { WorkflowRule, ColorPreset } from "@/types/studio";
import type { Profile } from "./Identity";
import "./automations-v2.css";

import {icon,workspaces} from "./WorkspaceIcons";

const colors = [
  "#e5edff",
  "#ffe9d4",
  "#e6f5ed",
  "#eee8ff",
  "#fff0d2",
  "#e6ebff",
  "#def4ec",
];
const shapes = [
  <>
    <rect
      x="6"
      y="3"
      width="15"
      height="16"
      rx="3"
      fill="#fff"
      transform="rotate(10 13 11)"
    />
    <rect x="2" y="6" width="17" height="15" rx="3" fill="#99c8ff" />
    <path fill="#fff" d="M2 18l5-6 5 5 3-3 4 4q0 3-3 3H5q-3 0-3-3Z" />
    <circle cx="14" cy="10.5" r="1.6" fill="#ffd477" />
  </>,
  <>
    <path d="M2 10L12 2L22 10V21H2Z" fill="#ffac70" />
    <path fill="white" d="M5 11V4H19V11L12 16Z" />
    <path fill="#ff927d" d="M12 12l-2-2q-2-3 2-2 4-1 2 2z" />
    <path d="M2 10l10 6 10-6" />
  </>,
  <>
    <rect x="4" y="2" width="15" height="19" rx="3" fill="white" />
    <path d="M8 7h7m-7 4h4" />
    <circle cx="16" cy="16" r="6" fill="#83dcb9" />
    <path d="M16 13v3l2 1" />
  </>,
  <>
    <path
      d="M2 5Q8 3 12 6Q16 3 22 5V20Q16 18 12 21Q8 18 2 20Z"
      fill="#c3adff"
    />
    <path d="M12 6V21M5 9l4 1m-4 3 4 1" />
    <rect x="15" y="8" width="4" height="6" rx="1" fill="white" />
  </>,
  <>
    <path d="M14 2 4 14h7l-1 8 10-13h-7z" fill="#ffbd4a" />
  </>,
  <>
    <path d="M6 4v15m0-4Q6 9 18 9V5" />
    <circle cx="6" cy="4" r="2.6" fill="#fff" />
    <circle cx="6" cy="19" r="2.6" fill="#91bfff" />
    <circle cx="18" cy="5" r="3" fill="#ad9af3" />
  </>,
  <>
    <path d="M2 11 22 3l-6 18-5-7Z" fill="#8cddbb" />
    <path fill="white" d="m11 14-1 6 4-3z" />
    <path d="M11 14 22 3" />
  </>,
];
function tile(i: number) {
  return (
    <span className="tile" style={{ background: colors[i] }}>
      <svg aria-hidden="true" viewBox="0 0 24 24">
        {shapes[i]}
      </svg>
    </span>
  );
}
const examples: Record<string, [string, string, string, string, number]> = {
  "wf-1": [
    "Gallery handoff",
    "Gallery ready",
    "All clients",
    "Hi Ananya, your gallery is ready! Open your private link to choose your favorite photographs.",
    0,
  ],
  "wf-2": [
    "Guest invitations",
    "2 hours after guest matching",
    "All clients",
    "Take a quick selfie to find your photos from Ananya & Kabir’s reception.",
    1,
  ],
  "wf-3": [
    "Quote follow-up",
    "48 hours after sending a quote",
    "Quote not accepted",
    "How does the wedding proposal look? Let us know if you’d like to adjust the coverage.",
    2,
  ],
  "wf-4": [
    "Album reminder",
    "5 days before the print deadline",
    "Selections pending",
    "You’ve chosen 24 of 40 spreads. Please finish your selections before the print deadline.",
    3,
  ],
};
// Sample rules use the short wording on the workflow cards until the first edit.
function displayRule(rule: WorkflowRule): WorkflowRule {
  const sample = examples[rule.id];
  if (!sample || rule.condition !== undefined) return rule;
  const [name, trigger, condition, templatePreview] = sample;
  return { ...rule, name, trigger, condition, templatePreview };
}
const presetNames: Record<string, string> = {
  "lut-1": "Clean Daylight",
  "lut-2": "Udaipur Warm Film",
  "lut-3": "Portra 400",
  "lut-4": "Tri-X B&W",
};
const presetName = (p: ColorPreset) => presetNames[p.id] ?? p.name;
const triggers = [
  ...Object.values(examples).map((s) => s[1]),
  "Booking confirmed",
  "Album approved",
];
const conditions = [
  "All clients",
  "Deposit paid",
  "Selections pending",
  "Quote not accepted",
];
const channels: WorkflowRule["channel"][] = [
  "Email",
  "WhatsApp",
  "Email + WhatsApp",
  "Create task",
];
type Panel =
  | "New workflow"
  | "Edit workflow"
  | "Test workflow"
  | "Color lab"
  | "Find a workflow"
  | "Recent tests"
  | "More";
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
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      className={title === "Color lab" ? "wide" : ""}
      aria-label={title}
      ref={ref}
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
      <div className="sheet-content">{children}</div>
    </dialog>
  );
}
function Editor({
  rule,
  save,
}: {
  rule?: WorkflowRule;
  save: (r: WorkflowRule) => void;
}) {
  const [channel, setChannel] = useState<WorkflowRule["channel"]>(
    rule?.channel ?? "Email",
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        const field = (key: string) => String(data.get(key)).trim();
        const templatePreview = field("message");
        if (!templatePreview) {
          form.querySelector("textarea")?.focus();
          return;
        }
        save({
          id: rule?.id ?? crypto.randomUUID(),
          name: field("name"),
          trigger: field("trigger"),
          condition: field("condition"),
          channel,
          templatePreview,
          enabled: rule?.enabled ?? false,
          runsCount: rule?.runsCount ?? 0,
        });
      }}
    >
      <label>
        Workflow name
        <input
          name="name"
          required
          pattern={".*\\S.*"}
          maxLength={32}
          defaultValue={rule?.name}
        />
      </label>
      <label>
        Trigger
        <select
          name="trigger"
          defaultValue={rule?.trigger ?? "Booking confirmed"}
        >
          {Array.from(
            new Set([...triggers, ...(rule ? [rule.trigger] : [])]),
          ).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Condition
        <select name="condition" defaultValue={rule?.condition}>
          {conditions.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Action
        <select
          name="channel"
          value={channel}
          onChange={(e) =>
            setChannel(e.target.value as WorkflowRule["channel"])
          }
        >
          {channels.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Message or task
        <textarea
          name="message"
          required
          maxLength={600}
          defaultValue={rule?.templatePreview}
          onInput={(e) =>
            e.currentTarget.setCustomValidity(
              e.currentTarget.value.trim() ? "" : "Enter a message or task.",
            )
          }
        />
      </label>
      <button className="primary">Save workflow</button>
    </form>
  );
}
function Steps({
  rule,
  progress = 0,
  edit,
}: {
  rule: WorkflowRule;
  progress?: number;
  edit?: () => void;
}) {
  const values = [
    rule.trigger,
    rule.condition ?? "All clients",
    rule.channel === "Create task" ? rule.channel : "Send via " + rule.channel,
  ];
  return (
    <>
      {["When", "If", "Then"].map((name, i) => {
        const content = (
          <>
            {tile(i + 4)}
            <span className="text">
              <small>{name}</small>
              <strong>{values[i]}</strong>
            </span>
          </>
        );
        return edit ? (
          <button key={name} className="step" onClick={edit}>
            {content}
            {i < 2 && icon("arrow")}
          </button>
        ) : (
          <div key={name} className="step">
            {content}
            {progress > i && (
              <span className="pass" aria-label="Passed">
                {icon("check")}
              </span>
            )}
          </div>
        );
      })}
    </>
  );
}
function TestRun({
  rule,
  brand,
  complete,
  close,
  edit,
}: {
  rule: WorkflowRule;
  brand: string;
  complete: () => void;
  close: () => void;
  edit: () => void;
}) {
  const [progress, setProgress] = useState(0);
  const done = progress === 3;
  const advance = () => {
    if (done) return close();
    if (progress === 2) complete();
    setProgress(progress + 1);
  };
  return (
    <Sheet title={done ? "Test complete" : "Test workflow"} close={close}>
      <h3>{rule.name}</h3>
      <Steps rule={rule} progress={progress} />
      {done && (
        <div className="letter">
          <b>
            {rule.channel === "Create task"
              ? "Task preview"
              : rule.channel + " · " + brand}
          </b>
          <p>{rule.templatePreview}</p>
        </div>
      )}
      <p className="hint" aria-live="polite">
        {
          [
            "Try a sample that matches this rule. Nothing will be sent.",
            "Trigger matched. Check who qualifies.",
            "Condition met. See what happens next.",
            "Simulation only. Nothing was sent or created.",
          ][progress]
        }
      </p>
      <button className="primary" onClick={advance}>
        {
          ["Check trigger", "Check condition", "Preview action", "Done"][
            progress
          ]
        }
        {icon("arrow")}
      </button>
      <button className="sub" onClick={edit}>
        Edit workflow
      </button>
    </Sheet>
  );
}
export function useAutomationSession() {
  const [selected, pick] = useWorkspaceState("rules.selected", "");
  const [history, record] = useWorkspaceState<string[]>("rules.history", []);
  const [preferred, prefer] = useWorkspaceState("rules.preferred", "");
  return { selected, pick, history, record, preferred, prefer };
}
type Session = ReturnType<typeof useAutomationSession>;
type Props = {
  p: Profile;
  rules: WorkflowRule[];
  presets: ColorPreset[];
  samples: string[];
  save: (r: WorkflowRule) => void;
  toggle: (id: string) => void;
  session: Session;
  directLab: boolean;
  go: (page: string, tab?: string) => void;
  show: (name: string) => void;
};
function ColorLab({
  presets,
  samples,
  session,
  initial,
  close,
}: Pick<Props, "presets" | "samples" | "session"> & {
  initial: string;
  close: () => void;
}) {
  const [look, choose] = useState(initial);
  const [photo, next] = useState(0);
  const [split, move] = useState(50);
  const preset = presets.find((p) => p.id === look) ?? presets[0];
  const photos = [
    "/studio/golden-hour.png",
    "/business/udaipur.png",
    "/home/meadow.png",
    ...samples,
  ];
  const names = [
    "Golden hour",
    "Udaipur",
    "Meadow",
    "Portrait",
    "Neon street",
    "Botanical",
  ];
  return (
    <>
      <div id="compare">
        <img src={photos[photo]} alt={names[photo] + " original"} />
        <img
          src={photos[photo]}
          alt={names[photo] + " with " + presetName(preset)}
          style={{
            filter: preset.cssFilter,
            clipPath: "inset(0 0 0 " + split + "%)",
          }}
        />
        <b style={{ left: 12 }}>Before</b>
        <b style={{ right: 12 }}>After</b>
        <div id="divider" style={{ left: split + "%" }} />
        <input
          type="range"
          aria-label="Before and after split"
          value={split}
          onChange={(e) => move(Number(e.target.value))}
        />
      </div>
      <label>
        Preset
        <select value={preset.id} onChange={(e) => choose(e.target.value)}>
          {presets.map((p) => (
            <option key={p.id} value={p.id}>
              {presetName(p)}
            </option>
          ))}
        </select>
      </label>
      <button
        className="primary"
        onClick={() => next((photo + 1) % photos.length)}
      >
        Next photo {icon("arrow")}
      </button>
      <div className="lab-actions">
        <button
          className="sub"
          aria-pressed={session.preferred === preset.id}
          onClick={() => session.prefer(preset.id)}
        >
          {session.preferred === preset.id
            ? "Studio default applied"
            : "Set as Studio default"}
        </button>
        <button className="sub" onClick={close}>
          Done
        </button>
      </div>
    </>
  );
}

export function Automations({
  p,
  rules: source,
  presets,
  samples,
  save,
  toggle,
  session,
  directLab,
  go,
  show,
}: Props) {
  const rules = source.map(displayRule);
  const [panel, setPanel] = useState<Panel | null>(
    directLab ? "Color lab" : null,
  );
  const [query, search] = useState("");
  const [initial, setInitial] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const rule = rules.find((r) => r.id === session.selected) ?? rules[0];
  const close = () => {
    setPanel(null);
    search("");
    if (directLab) go("Automations");
  };
  const edit = () => setPanel("Edit workflow");
  const lab = (id: string) => {
    setInitial(id);
    setPanel("Color lab");
  };
  const matches = rules.filter((w) =>
    [w.name, w.channel, w.trigger, w.condition]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  function row(w: WorkflowRule, searching = false) {
    const active = w.id === rule.id;
    return (
      <div className={"rule" + (active ? " active" : "")} key={w.id}>
        <button
          aria-pressed={active}
          onClick={() => {
            session.pick(w.id);
            if (searching) {
              close();
              list.current?.children[rules.indexOf(w)]?.scrollIntoView({
                block: "nearest",
              });
            }
          }}
        >
          {tile(examples[w.id]?.[4] ?? 4)}
          <span className="text">
            <strong>{w.name}</strong>
            <small>{w.enabled ? "Enabled" : "Paused"} · {w.channel}</small>
          </span>
        </button>
        {searching ? (
          icon("next")
        ) : (
          <button
            role="switch"
            aria-label={"Toggle " + w.name}
            aria-checked={w.enabled}
            onClick={() => {
              session.pick(w.id);
              toggle(w.id);
            }}
          >
            <span />
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="studio-home automation-v2">
      <header>
        <button className="logo" onClick={() => go("Today")}>
          <StudioMark />StillRoom
        </button>
        <nav aria-label="Workspaces">
          {workspaces.map((name) => (
            <button
              key={name}
              aria-current={name === "Automations" ? "page" : undefined}
              onClick={() => {
                if (name === "More") setPanel("More");
                else if (name === "Automations") window.scrollTo(0, 0);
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
            onClick={() => setPanel("Find a workflow")}
          >
            {icon("search")}
          </button>
          <button
            aria-label="Notifications"
            onClick={() => setPanel("Recent tests")}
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
          title={<>Studio <em>workflows.</em></>}
          detail={<> {rules.filter(r => r.enabled).length} of {rules.length} enabled · Preview only</>}
          art="/automations/wizard.png"
          actions={[
            ["Recent tests", History, () => setPanel("Recent tests")],
            ["Color lab", Palette, () => lab(session.preferred || presets[1]?.id || presets[0].id)],
          ]}
        />

        <section id="workbench">
          <div id="library">
            <div className="line">
              <h2>
                Workflows <span id="total">{rules.length}</span>
              </h2>
              <button id="add" onClick={() => setPanel("New workflow")}>
                {icon("plus")}New workflow
              </button>
            </div>
            <div id="rules" ref={list}>
              {rules.map((w) => row(w))}
            </div>
          </div>
          <div id="feature">
            <img src="/automations/flight.png" alt="" />
            <div id="featured" aria-live="polite">
              <span className="tag">
                <b className={rule.enabled ? "dot" : "dot paused"} />
                {rule.enabled ? "Enabled" : "Paused"}
              </span>
              <small>{rule.trigger} · {rule.channel}</small>
              <h3>{rule.name}</h3>
              <div>Preview only · Nothing is sent</div>
              <button
                className="primary"
                onClick={() => setPanel("Test workflow")}
              >
                {icon("play")}Test workflow
              </button>
            </div>
          </div>
        </section>
        <div className="row">
          <h2><Label name="How it works"/></h2>
          <button onClick={edit}>{icon("pencil")}Edit workflow</button>
        </div>
        <section id="process">
          <Steps rule={rule} edit={edit} />
        </section>
        <Rehearsal/>
        <div className="row">
          <h2>Color lab</h2>
          <button
            onClick={() =>
              lab(session.preferred || presets[1]?.id || presets[0].id)
            }
          >
            Compare looks {icon("arrow")}
          </button>
        </div>
        <section id="looks">
          {presets.map((preset) => (
            <button key={preset.id} onClick={() => lab(preset.id)}>
              <img
                loading="lazy"
                src="/studio/golden-hour.png"
                style={{ filter: preset.cssFilter }}
                alt=""
              />
              <b>{presetName(preset)}</b>
            </button>
          ))}
        </section>
      </main>
      {panel === "Test workflow" ? (
        <TestRun
          rule={rule}
          brand={p.brand.trim() || "StillRoom"}
          close={close}
          edit={edit}
          complete={() => session.record((h) => [rule.name, ...h])}
        />
      ) : (
        panel && (
          <Sheet title={panel} close={close}>
            {panel === "More" &&
              <MoreMenu current="Automations" go={name => { close(); go(name); }} />}
            {panel === "Find a workflow" && (
              <>
                <input
                  autoFocus
                  aria-label="Search workflows"
                  type="search"
                  placeholder="Search workflows"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                {matches.length ? (
                  matches.map((w) => row(w, true))
                ) : (
                  <NoResults subject="workflows" hint="Try a trigger, channel or workflow name." reset={() => search("")} />
                )}
              </>
            )}
            {panel === "Recent tests" &&
              (session.history.length ? (
                session.history.map((name, i) => (
                  <div className="line" key={i}>
                    <span>{name}</span>
                    <b>Passed</b>
                  </div>
                ))
              ) : (
                <>
                  <EmptyState kind="workflow" title="No tests yet" hint="Try this rule with a sample client. Nothing will be sent." />
                  <button
                    className="primary"
                    onClick={() => setPanel("Test workflow")}
                  >
                    Test workflow {icon("arrow")}
                  </button>
                </>
              ))}
            {(panel === "Edit workflow" || panel === "New workflow") && (
              <Editor
                rule={panel === "Edit workflow" ? rule : undefined}
                save={(w) => {
                  save(w);
                  session.pick(w.id);
                  if (panel === "New workflow" && list.current)
                    list.current.scrollTop = 0;
                  close();
                }}
              />
            )}
            {panel === "Color lab" && (
              <ColorLab
                initial={
                  initial ||
                  session.preferred ||
                  presets[1]?.id ||
                  presets[0].id
                }
                presets={presets}
                samples={samples}
                session={session}
                close={close}
              />
            )}
          </Sheet>
        )
      )}
    </div>
  );
}

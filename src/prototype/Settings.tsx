import { WorkspaceHeading } from "./WorkspaceHeading";
import { Languages, HardDrive } from "lucide-react";
import { Mark as StudioMark } from "./Identity";
import { MoreMenu } from "./MoreMenu";
import { EmptyState, NoResults } from "./EmptyState";
import {Label,Language} from "./Pilot";
import {SaveStatus} from "./SaveStatus";
import {JobBackup} from "./JobHub";
import { useState, useRef, useLayoutEffect } from "react";
import type { AppSettings } from "@/types/culling";
import { icon, workspaces } from "./WorkspaceIcons";
import { defaults, genres, goals, type Profile } from "./Identity";
import "./settings-v2.css";
const items = [
  [
    "Darkroom appearance",
    "Use a dark workspace",
    "#ece7ff",
    <>
      <path fill="#b59cff" d="M20 15A9 9 0 0 1 9 3Q6 17 20 15Z" />
      <path
        fill="#ffce65"
        d="M16 2l1.5 4.5L22 8l-4.5 1.5L16 14l-1.5-4.5L10 8l4.5-1.5Z"
      />
    </>,
  ],
  [
    "Auto-advance after rating",
    "Move straight to the next photo",
    "#ffeddc",
    <>
      <rect x="2" y="4" width="16" height="16" rx="3" fill="#fff" />
      <path fill="#ffb158" d="M3 16l5-6 6 9H4Z" />
      <circle cx="13" cy="8" r="1.5" fill="#ffd352" />
      <path d="M12 16h10m-4-4 4 4-4 4" />
    </>,
  ],
  [
    "Show focus boxes",
    "Highlight focus in Advanced review’s Loupe when available",
    "#dff5ed",
    <>
      <path d="M3 8V3H8M16 3H21V8M3 16V21H8M16 21H21V16" />
      <circle cx="12" cy="12" r="5.5" fill="#7ed7b5" />
      <circle cx="12" cy="12" r="1.5" fill="#fff" />
    </>,
  ],
  [
    "Keyboard shortcuts",
    "See all the keys for faster editing",
    "#e4edff",
    <>
      <rect x="1" y="5" width="22" height="15" rx="3" fill="#a8cbff" />
      <path d="M5 9h.5m4 0h.5m4 0h.5m4 0h.5M5 12h.5m4 0h.5m4 0h.5m4 0h.5M8 16h8" />
    </>,
  ],
  [
    "Replay onboarding",
    "Take the studio tour again",
    "#ffebdf",
    <>
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="4"
        fill="#ff945e"
        transform="rotate(-8 12 12)"
      />
      <path fill="white" d="M10 8l6 4-6 4Z" />
      <path stroke="white" d="M6 6h1m3-.5h1m3-.5h1M9 19h1m3-.5h1m3-.5h1" />
    </>,
  ],
] as const;
const looks = ["Daylight", "Paper", "Darkroom"];
type Props = {
  p: Profile;
  settings: AppSettings;
  pro: boolean;
  theme: () => void;
  prefs: (changes: Partial<AppSettings>) => void;
  personalize: (p: Profile) => void;
  show: (title: string) => void;
  go: (section: string) => void;
  tour: () => void;
  upgrade: () => void;
  exit: () => void;
};
function Choices({
  title,
  options,
  values,
  change,
  limit = options.length,
}: {
  title: string;
  options: string[];
  values: number[];
  change: (value: number[]) => void;
  limit?: number;
}) {
  return (
    <details>
      <summary aria-label={title}>
        <span>
          {values.length
            ? values.map((v) => options[v]).join(", ")
            : "Choose " + title.toLowerCase()}
        </span>
        {icon("next")}
      </summary>
      <div className="options">
        {options.map((name, i) => {
          const selected = values.includes(i);
          return (
            <button
              type="button"
              key={name}
              aria-pressed={selected}
              disabled={!selected && values.length >= limit}
              onClick={() =>
                change(
                  selected ? values.filter((n) => n !== i) : [...values, i],
                )
              }
            >
              {name}
              {selected && icon("check")}
            </button>
          );
        })}
      </div>
    </details>
  );
}
export function Settings({
  p,
  settings,
  pro,
  theme,
  prefs,
  personalize,
  show,
  go,
  tour,
  upgrade,
  exit,
}: Props) {
  const [draft, set] = useState(p);
  const [panel, open] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, search] = useState("");
  const dark = settings.theme === "dark";
  const title = p.brand.trim() || "StillRoom";
  const initials = p.initials.trim() || title[0].toUpperCase();
  const close = () => {
    open("");
    search("");
  };
  const edit = () => {
    set(p);
    open("Personalization");
  };
  useLayoutEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
  }, [panel]);
  const switches = [dark, settings.autoAdvance, settings.showFocusBoxes];
  const actions = [
    theme,
    () => prefs({ autoAdvance: !settings.autoAdvance }),
    () => prefs({ showFocusBoxes: !settings.showFocusBoxes }),
    () => show("Shortcuts"),
    tour,
  ];
  const entries = [
    "Personalization",
    ...items.map((item) => item[0]),
    "Workspace language", "Local storage", "Job backup",
    ...(pro ? [] : ["StillRoom Pro", "Activate license"]),
  ];
  const matches = entries.filter((name) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function jump(name: string) {
    close();
    const section = new Map([
      ["Workspace language", "workspace-language"],
      ["Local storage", "workspace-storage"],
      ["Job backup", "workspace-backup"],
    ]).get(name);
    if (section) {
      requestAnimationFrame(() => {
        const target = document.getElementById(section);
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: "start" });
      });
      return;
    }
    if (name === "Personalization") return edit();
    if (name === "StillRoom Pro") return upgrade();
    if (name === "Activate license") return show(name);
    const i = entries.indexOf(name) - 1;
    if (i >= 3) actions[i]();
    else
      requestAnimationFrame(() =>
        document.getElementById("preference-" + i)?.focus(),
      );
  }
  return (
    <div className={"studio-home settings-v2" + (dark ? " dark" : "")}>
      <header>
        <button className="logo" onClick={() => go("Today")}>
          <StudioMark />StillRoom
        </button>
        <nav aria-label="Workspaces">
          {workspaces.map((name) => (
            <button
              key={name}
              onClick={() =>
                name === "More"
                  ? open("More")
                  : go(name === "Home" ? "Today" : name)
              }
            >
              {icon(name)}
              <Label name={name}/>
            </button>
          ))}
        </nav>
        <div className="tools">
          <button
            aria-label="Search settings"
            onClick={() => open("Search settings")}
          >
            {icon("search")}
          </button>
          <button
            aria-label="Notifications"
            onClick={() => open("Notifications")}
          >
            {icon("bell")}
          </button>
          <button className="avatar" aria-label="Studio profile" onClick={edit}>
            {initials}
          </button>
        </div>
      </header>
      <div className="sky" />
      <main>
        <WorkspaceHeading
          title={<>Your <em>studio.</em></>}
          detail={"Settings"}
          art="/home/film.png"
          actions={[
            ["Language", Languages, () => jump("Workspace language")],
            ["Backup", HardDrive, () => jump("Job backup")],
          ]}
        />
        <section className="board">
          <div className="profile-photo">
            <div className="mark">{initials}</div>
            <h2>{title}</h2>
            <p>
              {genres[p.styles[0]] || "Photography"} · {looks[p.look]}
            </p>
            <button className="cta" onClick={edit}>
              {icon("pencil")}<Label name="Personalize studio"/>
            </button>
          </div>
          <div className="prefs">
            <h2><Label name="Workspace"/></h2>
            {items.map(([name, desc, color, shape], i) => (
              <button
                key={name}
                id={"preference-" + i}
                className="setting"
                onClick={actions[i]}
                role={i < 3 ? "switch" : undefined}
                aria-checked={switches[i]}
              >
                <span className="tile" style={{ background: color }}>
                  <svg viewBox="0 0 24 24" aria-hidden>
                    {shape}
                  </svg>
                </span>
                <span>
                  <strong><Label name={name}/></strong>
                  <small>{desc}</small>
                </span>
                {i < 3 ? <span className="toggle" /> : icon("next")}
              </button>
            ))}
          </div>
        </section>
        <Language />
        <SaveStatus />
        <JobBackup />
        <section className="plan">
          <div className="ticket">PRO</div>
          <div>
            <h2>
              StillRoom <em>Pro</em>
            </h2>
            <p>{pro ? "Pro preview active · No charge" : "Preview only · 14-day free trial · No automatic renewal"}</p>
          </div>
          {!pro && (
            <>
              <button className="cta" onClick={upgrade}>
                Preview Pro · $49 once {icon("arrow")}
              </button>
              <button className="link" onClick={() => show("Activate license")}>
                Activate license
              </button>
            </>
          )}
        </section>

      </main>
      <dialog ref={dialog} aria-label={panel} onCancel={close}>
        <div className="head">
          <h2>{panel}</h2>
          <button aria-label="Close" onClick={close}>
            {icon("close")}
          </button>
        </div>
        {panel === "Personalization" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              personalize(draft);
              close();
            }}
          >
            <label>
              Studio name
              <input
                placeholder="Your studio"
                maxLength={34}
                value={draft.brand}
                onChange={(e) => set({ ...draft, brand: e.target.value })}
              />
            </label>
            <label>
              Initials
              <input
                placeholder="SR"
                maxLength={3}
                value={draft.initials}
                onChange={(e) =>
                  set({ ...draft, initials: e.target.value.toUpperCase() })
                }
              />
            </label>
            <div style={{ marginTop: 15 }}>
              Photography
              <Choices
                title="Photography"
                options={genres}
                values={draft.styles}
                change={(styles) => set({ ...draft, styles })}
              />
            </div>
            <div style={{ marginTop: 15 }}>
              Main priority
              <Choices
                title="Main priority"
                options={goals}
                limit={3}
                values={draft.goals}
                change={(goals) => set({ ...draft, goals })}
              />
            </div>
            <label>
              Brand look
              <select
                value={draft.look}
                onChange={(e) =>
                  set({ ...draft, look: Number(e.target.value) })
                }
              >
                {looks.map((l, i) => (
                  <option value={i} key={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <button className="cta">Save changes</button>
            <button
              className="link"
              type="button"
              onClick={() => set(defaults)}
            >
              Restore defaults
            </button>
          </form>
        )}
        {panel === "Search settings" && (
          <>
            <input
              type="search"
              aria-label="Search settings"
              autoFocus
              placeholder="Search settings"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {matches.map((n) => (
              <button className="setting" key={n} onClick={() => jump(n)}>
                {n}
                {icon("next")}
              </button>
            ))}
            {!matches.length && <NoResults subject="settings" hint="Try shortcuts, appearance or license." reset={() => search("")} />}
          </>
        )}
        {panel === "Notifications" && (
          <>
            <EmptyState kind="notifications" title="No new notifications." />
            <button className="cta" onClick={close}>
              Done
            </button>
          </>
        )}
        {panel === "More" && (
          <>
            <MoreMenu go={go} />
            <button className="cta" onClick={exit}>
              Back to workspace
            </button>
          </>
        )}
      </dialog>
    </div>
  );
}

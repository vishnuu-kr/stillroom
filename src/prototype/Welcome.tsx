import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Undo2,
  Plus,
  X,
  CircleDashed,
} from "lucide-react";
import {
  Glyph,
  Mark,
  art,
  covers,
  genres,
  goals,
  type Profile,
} from "./Identity";
import {
  computeShootTelemetry,
  resolveEffectiveVerdict,
} from "@/lib/cullingEngine";
import type { AiVerdict, ShootProject } from "@/types/culling";
import { SAMPLE_SHOOTS } from "@/data/sampleShoots";

function Prints() {
  const [front, raise] = useState(1);
  return (
    <div
      className="prints"
      onPointerMove={(e) => {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const b = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty(
          "--move",
          ((e.clientX - b.left) / b.width - 0.5) * 14 + "px",
        );
      }}
      onPointerLeave={(e) => e.currentTarget.style.setProperty("--move", "0px")}
    >
      <div className="print-art">
        <div className="folio" />
        <div className="contact-mini">
          {SAMPLE_SHOOTS[0].frames.slice(0, 4).map((frame) => (
            <img key={frame.id} src={frame.thumbSrc} alt="" />
          ))}
        </div>
        {[1, 0, 3].map((n, i) => (
          <button
            key={i}
            aria-label={SAMPLE_SHOOTS[0].frames[n].title}
            aria-pressed={i === front}
            onClick={() => raise(i)}
            className={"paper p" + i}
          >
            <img src={SAMPLE_SHOOTS[0].frames[n].src} alt="" />
          </button>
        ))}
        <div className="pencil">
          <svg
            viewBox="0 0 500 260"
            fill="none"
            strokeLinecap="round"
            strokeWidth="3.5"
          >
            <path stroke="#4481bd" d="M55 72l-17-9m27-3-8-16m-7 43-15 1" />
            <path
              stroke="#e99e26"
              strokeLinejoin="round"
              fill="#ffbf51"
              d="M406 20q1 17 15 19-14 2-15 18-3-15-16-18 13-3 16-19ZM440 57v14m-7-7h14"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
const options = ["Daylight", "Paper", "Darkroom"];
export function Pickers({
  value,
  change,
  style = false,
}: {
  value: number[];
  change: (a: number[]) => void;
  style?: boolean;
}) {
  return (
    <div className={style ? "genres" : "goals"}>
      {(style ? genres : goals).map((v, i) => {
        const pos = value.indexOf(i),
          yes = pos >= 0;
        return (
          <button
            key={v}
            aria-pressed={yes}
            disabled={!style && !yes && value.length === 3}
            onClick={() =>
              change(yes ? value.filter((n) => n !== i) : [...value, i])
            }
          >
            {style && (
              <img
                src={i === 1 ? SAMPLE_SHOOTS[0].frames[0].src : art(covers[i])}
                alt=""
              />
            )}
            <span>
              <Glyph i={style ? 10 + i : i + 4} />
              {v}
              <b>{yes && (style ? <Check size={13} /> : pos + 1)}</b>
            </span>
          </button>
        );
      })}
    </div>
  );
}
export function Branding({
  p,
  set,
}: {
  p: Profile;
  set: (p: Profile) => void;
}) {
  return (
    <div className="branding">
      <label>
        Studio name
        <input
          maxLength={34}
          value={p.brand}
          placeholder="Your studio"
          onChange={(e) => set({ ...p, brand: e.target.value })}
        />
      </label>
      <label>
        Initials · Optional
        <input
          maxLength={3}
          placeholder="SR"
          value={p.initials}
          onChange={(e) =>
            set({ ...p, initials: e.target.value.toUpperCase() })
          }
        />
      </label>
      <div>
        {options.map((v, i) => (
          <button
            key={v}
            aria-pressed={i === p.look}
            onClick={() => set({ ...p, look: i })}
          >
            <span className={"theme-chip theme-" + i} aria-hidden>
              <i />
              <i />
              <i />
            </span>
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}
export function Welcome({
  exit,
  start,
}: {
  exit: () => void;
  start: () => void;
}) {
  const action = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    action.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div
      className="welcome w0"
      onKeyDown={(event) => {
        if (event.key === "Escape") exit();
      }}
    >
      <header>
        <div>
          <Mark />
          StillRoom
        </div>
        <button onClick={exit}>
          <ArrowLeft size={16} />
          Back to shoots
        </button>
      </header>
      <main className="intro">
        <Prints />
        <span className="tour-progress">Tour · 1 of 2</span>
        <h1>
          Which frame would <em>you keep?</em>
        </h1>
        <p>Compare two portraits and try changing a suggested pick.</p>
        <button ref={action} className="next" onClick={start}>
          Try a sample shoot <ArrowRight size={18} />
        </button>
      </main>
    </div>
  );
}

export type SampleDestination = "review" | "Delivery" | "Project";

const decisions = [
  { value: "pick", label: "Keep", key: "P", icon: Check },
  { value: "review", label: "Review", key: "R", icon: CircleDashed },
  { value: "reject", label: "Cull", key: "X", icon: X },
] as const;

export function SampleReview({
  shoot,
  guided,
  index,
  select,
  decide,
  canUndo,
  undo,
  exit,
  startNew,
  proceed,
}: {
  shoot: ShootProject;
  guided: boolean;
  index: number;
  select: (index: number) => void;
  decide: (value: AiVerdict) => void;
  canUndo: boolean;
  undo: () => void;
  exit: () => void;
  startNew: () => void;
  proceed: (destination: SampleDestination) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const verdictControls = useRef<HTMLDivElement>(null);
  const [destination, setDestination] = useState<SampleDestination>("review");
  const { frames, strictness } = shoot;
  const frame = frames[index];
  const current = resolveEffectiveVerdict(frame, strictness);
  const counts = computeShootTelemetry(shoot);
  const emptyGallery = destination === "Delivery" && !counts.kept;
  const next = emptyGallery ? "review" : destination;
  const alternate = frames.findIndex(
    (other) =>
      frame.burstGroupId &&
      other.burstGroupId === frame.burstGroupId &&
      frame.id !== other.id,
  );
  const pair =
    alternate < 0 ? [index] : [index, alternate].sort((a, b) => a - b);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  function handleKey(event: React.KeyboardEvent) {
    if (event.altKey) return;
    const key = event.key.toLowerCase();
    if (event.ctrlKey || event.metaKey) {
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
      }
      return;
    }
    if (event.target instanceof HTMLSelectElement) return;
    if (key === "escape") exit();
    if (key === "arrowleft" || key === "arrowright") {
      event.preventDefault();
      if ((event.target as HTMLElement).closest(".sample-pair")) {
        heading.current?.focus({ preventScroll: true });
      }
      select(
        (index + (key === "arrowright" ? 1 : -1) + frames.length) %
          frames.length,
      );
    }
    const shortcut = key === "k" ? "P" : key.toUpperCase();
    const decision = decisions.find((d) => d.key === shortcut);
    if (decision && decision.value !== current) {
      verdictControls.current
        ?.querySelector<HTMLButtonElement>(
          '[data-verdict="' + decision.value + '"]',
        )
        ?.focus({ preventScroll: true });
      decide(decision.value);
    }
  }

  return (
    <main className="sample-review" onKeyDown={handleKey}>
      <header className="sample-bar">
        <button onClick={exit}>
          <ArrowLeft size={16} />
          Back to shoots
        </button>
        <div>
          <Mark size={26} />
          StillRoom
        </div>
        <button onClick={startNew}>
          <Plus size={16} />
          New sample
        </button>
      </header>
      <div className="sample-work">
        <div className="sample-title">
          <span>Sample shoot{guided && " · Tour 2 of 2"}</span>
          <h1 ref={heading} tabIndex={-1}>
            {shoot.name}
          </h1>
        </div>
        <div className="sample-layout">
          <section className="sample-canvas" aria-label="Compare frames">
            <div className="sample-pair">
              {pair.map((i) => {
                const photo = frames[i];
                const verdict = resolveEffectiveVerdict(photo, strictness);
                return (
                  <button
                    key={photo.id}
                    aria-label={"Select " + photo.filename}
                    aria-pressed={i === index}
                    onClick={() => select(i)}
                  >
                    <img src={photo.src} alt={photo.title} />
                    <span data-verdict={verdict}>
                      {decisions.find((d) => d.value === verdict)?.label ??
                        "Unflagged"}
                    </span>
                    <strong>
                      {photo.faceCrop?.expressionLabel ?? photo.title}
                      <small>{photo.filename}</small>
                    </strong>
                  </button>
                );
              })}
            </div>
            <div className="sample-tools">
              <div className="sample-note">
                <span>{frame.filename}</span>
                <span>
                  {frame.manualVerdict ? "Your choice" : "Suggested"} ·{" "}
                  {decisions.find((d) => d.value === current)?.label ??
                    "Unflagged"}
                </span>
              </div>
              <div
                ref={verdictControls}
                className="sample-decisions"
                role="group"
                aria-label="Frame verdict"
              >
                {decisions.map(({ value, label, key, icon: Icon }) => (
                  <button
                    key={value}
                    aria-label={label}
                    aria-keyshortcuts={key}
                    data-verdict={value}
                    aria-pressed={current === value}
                    onClick={() => {
                      if (current !== value) decide(value);
                    }}
                  >
                    <Icon size={16} />
                    {label}
                    <kbd>{key}</kbd>
                  </button>
                ))}
                <button
                  onClick={() => {
                    undo();
                    requestAnimationFrame(() => {
                      verdictControls.current
                        ?.querySelector<HTMLButtonElement>(
                          '[aria-pressed="true"]',
                        )
                        ?.focus({ preventScroll: true });
                    });
                  }}
                  disabled={!canUndo}
                  aria-label="Undo"
                  aria-keyshortcuts="Control+Z Meta+Z"
                >
                  <Undo2 size={16} />
                  Undo
                </button>
              </div>
            </div>
          </section>
          <aside className="sample-results" aria-label="Selection">
            <h2>Your selection</h2>
            <p>Choose a frame, then change its verdict.</p>
            <div className="sample-groups">
              {decisions.map(({ value, label, icon: Icon }) => {
                const group = frames.filter((f) => {
                  const verdict = resolveEffectiveVerdict(f, strictness);
                  return (
                    verdict === value ||
                    (verdict === "unflagged" && value === "review")
                  );
                });
                return (
                  <section
                    key={value}
                    aria-label={label + " frames"}
                    data-verdict={value}
                  >
                    <h3>
                      <Icon size={15} />
                      {label} <span>{group.length}</span>
                    </h3>
                    <div>
                      {group.map((f) => (
                        <button
                          key={f.id}
                          aria-label={f.filename}
                          aria-pressed={frame.id === f.id}
                          onClick={() => select(frames.indexOf(f))}
                        >
                          <img src={f.thumbSrc} alt="" />
                        </button>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
            <div className="sample-next">
              <div role="status" aria-atomic="true">
                {counts.kept} kept · {counts.review + counts.unflagged} to
                review · {counts.rejected} culled
              </div>
              <label>
                What would you like to do next?
                <select
                  value={destination}
                  onChange={(e) =>
                    setDestination(e.target.value as SampleDestination)
                  }
                >
                  <option value="review">Review the photos</option>
                  <option value="Delivery">Prepare a client gallery</option>
                  <option value="Project">Explore this project</option>
                </select>
              </label>
              {emptyGallery && (
                <p role="alert">
                  Keep at least one photo to prepare a gallery.
                </p>
              )}
              <button className="solid" onClick={() => proceed(next)}>
                {
                  {
                    review: "Open review room",
                    Delivery: "Open delivery",
                    Project: "Open project",
                  }[next]
                }
                <ArrowRight size={17} />
              </button>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

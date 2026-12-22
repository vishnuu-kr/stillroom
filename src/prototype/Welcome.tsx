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
  shoot,
  exit,
  finish,
}: {
  shoot: ShootProject;
  exit: () => void;
  finish: (frameId: string) => void;
}) {
  const [step, setStep] = useState<"hello" | "pick" | "done">("hello");
  const frames = [shoot.frames[1], shoot.frames[0]];
  const [selection, select] = useState<number | null>(null);
  const letter = selection === 0 ? "A" : "B";
  const action = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const target = step === "hello" ? action.current : heading.current;
    target?.focus({ preventScroll: true });
  }, [step]);

  return (
    <div
      className="portrait-tour"
      onKeyDown={(event) => {
        if (event.key === "Escape") exit();
      }}
    >
      <main className="tour-panel">
        <section key={step} className={step} aria-labelledby="tour-heading">
          {step === "hello" ? (
            <>
              <header>
                <b className="tour-brand"><Mark size={26} />StillRoom</b>
                <button className="skip" onClick={exit}>
                  Skip
                </button>
              </header>
              <div className="friend" aria-hidden="true" />
              <h1 id="tour-heading">
                Find the frame
                <br />
                that <em>feels right.</em>
              </h1>
              <p>
                Choose a favorite from two portraits
                <br />
                in a sample shoot.
              </p>
              <button
                ref={action}
                className="cta"
                onClick={() => setStep("pick")}
              >
                Compare portraits
              </button>
            </>
          ) : (
            <>
              <header>
                <button
                  className="back"
                  aria-label="Back"
                  onClick={() => setStep(step === "pick" ? "hello" : "pick")}
                >
                  ‹
                </button>
                <span className="progress">{step === "pick" ? 1 : 2} of 2</span>
              </header>
              {step === "pick" ? (
                <>
                  <h1 id="tour-heading" ref={heading} tabIndex={-1}>
                    Which frame
                    <br />
                    would <em>you keep?</em>
                  </h1>
                  <div className="pair">
                    {frames.map((frame, index) => (
                      <button
                        key={frame.id}
                        className="frame"
                        aria-pressed={selection === index}
                        onClick={() => select(index)}
                      >
                        <img
                          src={frame.src}
                          alt={
                            index === 0
                              ? "Portrait with eyes closed"
                              : "Portrait with eyes open"
                          }
                        />
                        <span>Frame {index === 0 ? "A" : "B"}</span>
                      </button>
                    ))}
                  </div>
                  <p>Choose a portrait. Both originals stay in the shoot.</p>
                  <button className="cta" disabled={selection === null} onClick={() => setStep("done")}>
                    {selection === null ? "Select a frame" : "Keep frame " + letter}
                  </button>
                </>
              ) : selection !== null && (
                <>
                  <figure>
                    <img
                      src={frames[selection].src}
                      alt={`Selected frame ${letter}`}
                    />
                    <div className="friend" aria-hidden="true" />
                  </figure>
                  <h1 id="tour-heading" ref={heading} tabIndex={-1}>
                    Your first <em>keeper.</em>
                  </h1>
                  <p>
                    Frame {letter} is your choice.
                    <br />
                    You can change your pick in review.
                  </p>
                  <button
                    className="cta"
                    onClick={() => finish(frames[selection].id)}
                  >
                    Save pick and go to shoots
                  </button>
                </>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export type SampleDestination = "review" | "Delivery" | "Project";

const decisions = [
  { value: "pick", label: "Keep", key: "P", icon: Check },
  { value: "review", label: "Review later", key: "R", icon: CircleDashed },
  { value: "reject", label: "Cull", key: "X", icon: X },
] as const;

export function SampleReview({
  shoot,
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
          <span>Sample shoot</span>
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

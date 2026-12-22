import { EmptyState } from "./EmptyState";
import { useWorkspaceState } from "./workspace";
import { useRef, useState } from "react";
import {
  ArrowRight,
  Heart,
  MessageSquare,
  Plus,
  Trash2,
  ScanFace,
} from "lucide-react";
import { SampleCode, usePreview } from "./preview";
import { formatInr } from "@/lib/studioMath";
import type { StaffMember } from "@/types/studio";

export function EventBooth() {
  const preview = usePreview()!;
  const [title, setTitle] = useWorkspaceState(preview.project+".booth.title", preview.project);
  const guest = useRef<HTMLElement>(null);
  const [stage, setStage] = useState(0),
    [cover, setCover] = useWorkspaceState(preview.project+".booth.cover", 0),
    [hearts, like] = useWorkspaceState<number[]>(preview.project+".booth.hearts", []);
  const [wishes, setWishes] = useWorkspaceState(preview.project+".booth.wishes", [
      "To many more sunsets together! — Rhea",
    ]),
    [text, write] = useState("");
  return (
    <>
    <header className="tool-heading">
      <h1>Event <em>booth</em></h1>
      <span role="status">Guest preview · Step {stage + 1} of 4</span>
    </header>
    <div className="booth">
      <section className="soft-card">
        <h2>Event setup</h2>
        <label>
          Event title
          <input
            maxLength={38}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <h4>Cover photo</h4>
        <div className="covers">
          {Array.from({ length: Math.min(4, preview.photos.length) }, (_, i) =>
            Math.floor((i * preview.photos.length) / Math.min(4, preview.photos.length)),
          ).map((n) => (
            <button
              key={n}
              aria-label={"Cover frame " + (n + 1)}
              onClick={() => setCover(n)}
              aria-pressed={cover === n}
            >
              <img src={preview.photos[n]} />
            </button>
          ))}
        </div>
        <h4>Preview as a guest</h4>
        <div className="os-menu">
          {[
            "Welcome & event QR",
            "Selfie match",
            "Personal gallery",
            "Guest wishes",
          ].map((v, i) => (
            <button
              key={v}
              aria-pressed={i === stage}
              onClick={() => {
                setStage(i);
                guest.current?.focus({preventScroll: true});
                guest.current?.scrollIntoView({block: "nearest"});
              }}
            >
              0{i + 1}　{v}
              <small>
                <ArrowRight />
              </small>
            </button>
          ))}
        </div>
        <p>Sample event · No camera access, uploads or live links.</p>
      </section>
      <section
        ref={guest} tabIndex={-1} aria-label="Guest preview" className="event-view"
        style={{
          backgroundImage:
            "linear-gradient(#12172140,#10131c99),url(" +
            (preview.photos[cover] || preview.photos[0]) +
            ")",
        }}
      >
        <div key={stage}>
          <div className="guest-step">
            {stage > 0 && <button onClick={() => setStage(stage - 1)}>Back</button>}
            <span aria-live="polite">{stage + 1} of 4</span>
            {stage > 1 && <button onClick={() => setStage(0)}>Start over</button>}
          </div>
          <small>{preview.brand}</small>
          <h2>{title || "Our event"}</h2>
          {stage === 0 ? (
            <>
              <SampleCode />
              <p>Sample QR code · Use the button to try the guest view.</p>
              <button onClick={() => setStage(1)}>
                Try guest view <ArrowRight />
              </button>
            </>
          ) : stage === 1 ? (
            <>
              <img
                className="selfie"
                src="/burst/burst_01_keeper.jpg"
                alt="Sample portrait"
              />
              <p>Try guest matching with a sample portrait set.</p>
              <button onClick={() => setStage(2)}>
                <ScanFace />
                Find my photos
              </button>
            </>
          ) : stage === 2 ? (
            <>
              <p>
                Sample gallery · {hearts.length}{" "}
                {hearts.length === 1 ? "favorite" : "favorites"}
              </p>
              <div className="guest-grid">
                {[0, 3, 4].map((n, i) => (
                  <button
                    key={i}
                    aria-label={"Favorite frame " + (i + 1)}
                    aria-pressed={hearts.includes(i)}
                    onClick={() =>
                      like(
                        hearts.includes(i)
                          ? hearts.filter((h) => h !== i)
                          : [...hearts, i],
                      )
                    }
                  >
                    <img
                      alt=""
                      src={
                        "/burst/burst_0" +
                        (n + 1) +
                        ["_keeper", "_blink", "_blur", "_glance", "_near_dup"][
                          n
                        ] +
                        ".jpg"
                      }
                    />
                    <Heart fill={hearts.includes(i) ? "#ff796d" : "#0005"} />
                  </button>
                ))}
              </div>
              <button onClick={() => setStage(3)}>
                <MessageSquare />
                Leave a wish
              </button>
            </>
          ) : (
            <>
              <div className="wishes">
                {wishes.map((v, i) => (
                  <p key={i}>{v}</p>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (text.trim()) {
                    setWishes([text, ...wishes]);
                    write("");
                  }
                }}
              >
                <input
                  maxLength={90}
                  aria-label="Guest wish" placeholder="Write a wish…"
                  value={text}
                  onChange={(e) => write(e.target.value)}
                />
                <button disabled={!text.trim()}>
                  Add to preview <Plus />
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
    </>
  );
}

export function WorkBoard({ staff }: { staff: StaffMember[] }) {
  const [tasks, update] = useWorkspaceState("board.tasks", [
    "Review ceremony keepers",
    "Prepare album proof",
    "Check print dimensions",
    "Confirm portrait booking",
  ]);
  const [owners, assign] = useWorkspaceState<Record<number, string>>("board.owners", {});
  const [openOnly, filter] = useState(false);
  const [done, toggle] = useWorkspaceState("board.done", [0]),
    [task, setTask] = useState(""),
    [cost, amount] = useState(""),
    [item, setItem] = useState("");
  const [expenses, change] = usePreview()!.expenseLog;
  const [removed, setRemoved] = useState<{ row: [string, number]; index: number }>();
  return (
    <div className="os-board">
      <section className="soft-card">
        <div className="os-overline">
          {done.length} of {tasks.length} complete
        </div>
        <h2>Production tasks</h2>
        <progress aria-label="Production tasks complete" max={tasks.length} value={done.length} />
        {tasks.length === done.length && <EmptyState kind="review" title="All tasks complete" />}
        <div className="tool-filter" role="group" aria-label="Task status">
          <button aria-pressed={!openOnly} onClick={() => filter(false)}>All {tasks.length}</button>
          <button aria-pressed={openOnly} onClick={() => filter(true)}>Remaining {tasks.length - done.length}</button>
        </div>
        {tasks.map((v, i) => (!openOnly || !done.includes(i)) && (
          <div key={i}>
            <label>
              <input
                type="checkbox"
                checked={done.includes(i)}
                onChange={() =>
                  toggle(
                    done.includes(i)
                      ? done.filter((n) => n !== i)
                      : [...done, i],
                  )
                }
              />
              {v}
            </label>
            <select
              aria-label={"Assign " + v}
              value={owners[i] ?? staff[i % staff.length]?.id ?? ""}
              onChange={e => assign({...owners, [i]: e.target.value})}
            >
              <option value="">Unassigned</option>
              {staff.map((p) => (
                <option value={p.id} key={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (task.trim()) {
              assign({...owners, [tasks.length]: ""});
              update([...tasks, task.trim()]);
              setTask("");
            }
          }}
        >
          <input
            aria-label="New task"
            placeholder="New task"
            value={task}
            onChange={(e) => setTask(e.target.value)}
          />
          <button disabled={!task.trim()}>
            <Plus />
            Add task
          </button>
        </form>
      </section>
      <section className="soft-card">
        <div className="os-overline">Expense log</div>
        <h2>{formatInr(expenses.reduce((s, v) => s + v[1], 0))} spent</h2>
        {removed && (
          <section className="sr-undo" role="status">
            <span>Removed {removed.row[0]}</span>
            <button type="button" onClick={() => {
              const next = [...expenses];
              next.splice(removed.index, 0, removed.row);
              change(next);
              setRemoved(undefined);
            }}>Undo</button>
          </section>
        )}
        {!expenses.length && <EmptyState title="No expenses yet" hint="Enter a description and amount below." />}
        {expenses.map(([label, n], i) => (
          <div key={i}>
            <span>{label}</span>
            <b>{formatInr(n)}</b>
            <button
              aria-label={"Remove " + label}
              onClick={() => {
                setRemoved({ row: [label, n], index: i });
                change(expenses.filter((_, idx) => idx !== i));
              }}
            >
              <Trash2 />
            </button>
          </div>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (item.trim() && +cost > 0) {
              change([...expenses, [item, +cost]]);
              amount("");
              setItem("");
            }
          }}
        >
          <input
            aria-label="Expense description"
            placeholder="Expense"
            value={item}
            onChange={(e) => setItem(e.target.value)}
          />
          <input
            type="number"
            min="1"
            aria-label="Amount in rupees"
            placeholder="₹"
            value={cost}
            onChange={(e) => amount(e.target.value)}
          />
          <button disabled={!item.trim() || !(+cost > 0)}>
            <Plus />
            Log
          </button>
        </form>
      </section>
    </div>
  );
}

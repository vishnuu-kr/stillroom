import { useWorkspaceState } from "../../prototype/workspace";
import { usePreview } from "@/prototype/preview";
import { useEffect, useState } from "react";
import {
  Backpack,
  Camera,
  CheckSquare,
  Plus,
  Square,
} from "@phosphor-icons/react";

interface ChecklistItem {
  id: string;
  label: string;
  category: string;
  checked: boolean;
}

const INITIAL_SHOTS: ChecklistItem[] = [
  {
    id: "sh-1",
    label: "Bridal details: rings, invitation suite & veil flat-lay",
    category: "Getting Ready",
    checked: true,
  },
  {
    id: "sh-2",
    label: "First look wide + 85mm tight reaction pair",
    category: "Portraits",
    checked: true,
  },
  {
    id: "sh-3",
    label: "Ceremony procession & parents emotional reaction",
    category: "Ceremony",
    checked: false,
  },
  {
    id: "sh-4",
    label: "Golden hour couple editorial (15 mins)",
    category: "Portraits",
    checked: false,
  },
  {
    id: "sh-5",
    label: "Reception grand entrance & first dance",
    category: "Reception",
    checked: false,
  },
];

const INITIAL_GEAR: ChecklistItem[] = [
  {
    id: "gr-1",
    label: "Sony A7RV + A7IV (Dual bodies, time-synced)",
    category: "Bodies",
    checked: true,
  },
  {
    id: "gr-2",
    label: "FE 35mm f/1.4 GM + FE 85mm f/1.4 GM",
    category: "Lenses",
    checked: true,
  },
  {
    id: "gr-3",
    label: "Godox V1 Pro + X3 Trigger + MagMod",
    category: "Lighting",
    checked: true,
  },
  {
    id: "gr-4",
    label: "4× 128GB CFexpress Type A (Formatted)",
    category: "Media",
    checked: false,
  },
  {
    id: "gr-5",
    label: "4× NP-FZ100 Batteries (100% charged)",
    category: "Power",
    checked: false,
  },
];

function readChecklist(
  key: string,
  fallback: ChecklistItem[],
): ChecklistItem[] {
  try {
    const saved = localStorage.getItem(key);
    const items = saved === null ? null : JSON.parse(saved);
    return Array.isArray(items) ? items : fallback;
  } catch {
    return fallback;
  }
}

export function ShotListGearView() {
  const preview = usePreview();
  const [shots, setShots] = useWorkspaceState(preview?"checklist.shots":null, () =>
    preview
      ? INITIAL_SHOTS
      : readChecklist("stillroom-shot-list", INITIAL_SHOTS),
  );
  const [gear, setGear] = useWorkspaceState(preview?"checklist.gear":null, () =>
    preview ? INITIAL_GEAR : readChecklist("stillroom-gear-list", INITIAL_GEAR),
  );
  const [saveFailed, setSaveFailed] = useState(false);
  const [openOnly, filter] = useState(false);
  const [newShot, setNewShot] = useState("");
  const [newGear, setNewGear] = useState("");

  useEffect(() => {
    if (preview) return;
    try {
      localStorage.setItem("stillroom-shot-list", JSON.stringify(shots));
      localStorage.setItem("stillroom-gear-list", JSON.stringify(gear));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, [shots, gear]);

  const toggleItem = (
    list: ChecklistItem[],
    setter: React.Dispatch<React.SetStateAction<ChecklistItem[]>>,
    id: string,
  ) => {
    setter(
      list.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item,
      ),
    );
  };

  const addShot = () => {
    if (!newShot.trim()) return;
    setShots((prev) => [
      ...prev,
      {
        id: `sh-${Date.now()}`,
        label: newShot.trim(),
        category: "Custom",
        checked: false,
      },
    ]);
    setNewShot("");
  };

  const addGear = () => {
    if (!newGear.trim()) return;
    setGear((prev) => [
      ...prev,
      {
        id: `gr-${Date.now()}`,
        label: newGear.trim(),
        category: "Custom",
        checked: false,
      },
    ]);
    setNewGear("");
  };

  const shotDone = shots.filter((s) => s.checked).length;
  const gearDone = gear.filter((g) => g.checked).length;
  const totalItems = shots.length + gear.length;
  const totalDone = shotDone + gearDone;
  const readinessPct = Math.round((totalDone / Math.max(1, totalItems)) * 100);

  return (
    <div className="space-y-5">
      <div
        className={
          preview
            ? "tool-heading"
            : "soft-card rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4"
        }
      >
        {preview ? (
          <h1>
            Shoot <em>checklist</em>
          </h1>
        ) : (
          <div>
            <h2 className="text-[16px] font-bold text-[#111214] dark:text-[#F5F5F4]">
              Shot List &amp; Gear Bag Check
            </h2>
            <p className="text-[12.5px] text-[#555860] dark:text-zinc-400">
              Verify key moments, media cards, and charged batteries before
              heading on-location.
            </p>
          </div>
        )}
        {preview ? (
          <span className="ready-ring">
            <i
              style={{
                background:
                  "conic-gradient(var(--green) " +
                  readinessPct +
                  "%,var(--line) 0)",
              }}
            />
            {totalDone === totalItems
              ? "Ready for the shoot"
              : totalDone + " of " + totalItems + " checked"}
          </span>
        ) : (
          <div className="rounded-full studio-well px-4 py-1.5 font-mono text-[11.5px]">
            Readiness:{" "}
            <strong className="text-emerald-700 dark:text-emerald-400">
              {readinessPct}% ({totalDone}/{totalItems})
            </strong>
          </div>
        )}
      </div>

      {saveFailed && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          Checklist changes could not be saved on this device.
        </p>
      )}
      <div className="tool-filter" role="group" aria-label="Checklist status">
        <button aria-pressed={!openOnly} onClick={() => filter(false)}>All {totalItems}</button>
        <button aria-pressed={openOnly} onClick={() => filter(true)}>Remaining {totalItems - totalDone}</button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="soft-card rounded-[22px] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-[14px] font-bold">
              <Camera className="h-4.5 w-4.5 text-[#0284C7]" weight="duotone" />
              Key Moments Shot List
            </span>
            <span className="rounded-full studio-well px-2.5 py-0.5 font-mono text-[11px] font-semibold">
              {shotDone} / {shots.length}
            </span>
          </div>

          <div className="space-y-2">
            {openOnly && shotDone === shots.length && <p role="status">All checked</p>}
            {shots.filter(item => !openOnly || !item.checked).map((item) => (
              <button
                key={item.id} aria-pressed={item.checked}
                type="button"
                onClick={() => toggleItem(shots, setShots, item.id)}
                className="w-full text-left rounded-xl studio-well px-3.5 py-2.5 flex items-center justify-between gap-3 hover:border-black/15 transition-colors"
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  {item.checked ? (
                    <CheckSquare
                      className="h-4 w-4 shrink-0 text-emerald-600"
                      weight="fill"
                    />
                  ) : (
                    <Square className="h-4 w-4 shrink-0 text-[#787C86]" />
                  )}
                  <span
                    className={`checklist-text text-[13px] ${
                      item.checked ? "line-through opacity-80" : "font-medium"
                    }`}
                  >
                    {item.label}
                  </span>
                </span>
                <span className="rounded-full bg-white dark:bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold shrink-0">
                  {item.category}
                </span>
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              aria-label="New shot" value={newShot}
              onChange={(e) => setNewShot(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addShot()}
              placeholder="Add must-have shot…"
              className="flex-1 h-9 rounded-full border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3.5 text-[12px]"
            />
            <button
              type="button"
              disabled={!newShot.trim()} onClick={addShot}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-3.5 text-[12px] font-semibold"
            >
              <Plus className="h-3.5 w-3.5" weight="bold" />
              Add
            </button>
          </div>
        </div>

        <div className="soft-card rounded-[22px] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-[14px] font-bold">
              <Backpack
                className="h-4.5 w-4.5 text-amber-600"
                weight="duotone"
              />
              Camera &amp; Lighting Pack
            </span>
            <span className="rounded-full studio-well px-2.5 py-0.5 font-mono text-[11px] font-semibold">
              {gearDone} / {gear.length}
            </span>
          </div>

          <div className="space-y-2">
            {openOnly && gearDone === gear.length && <p role="status">All checked</p>}
            {gear.filter(item => !openOnly || !item.checked).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={item.checked}
                onClick={() => toggleItem(gear, setGear, item.id)}
                className="w-full text-left rounded-xl studio-well px-3.5 py-2.5 flex items-center justify-between gap-3 hover:border-black/15 transition-colors"
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  {item.checked ? (
                    <CheckSquare
                      className="h-4 w-4 shrink-0 text-emerald-600"
                      weight="fill"
                    />
                  ) : (
                    <Square className="h-4 w-4 shrink-0 text-[#787C86]" />
                  )}
                  <span
                    className={`checklist-text text-[13px] ${
                      item.checked ? "line-through opacity-80" : "font-medium"
                    }`}
                  >
                    {item.label}
                  </span>
                </span>
                <span className="rounded-full bg-white dark:bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold shrink-0">
                  {item.category}
                </span>
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              aria-label="New gear item" value={newGear}
              onChange={(e) => setNewGear(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addGear()}
              placeholder="Add lens, card, or battery…"
              className="flex-1 h-9 rounded-full border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3.5 text-[12px]"
            />
            <button
              type="button"
              disabled={!newGear.trim()} onClick={addGear}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-3.5 text-[12px] font-semibold"
            >
              <Plus className="h-3.5 w-3.5" weight="bold" />
              Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

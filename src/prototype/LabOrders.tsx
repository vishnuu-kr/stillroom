import { EmptyState } from "./EmptyState";
import type { Library } from "./DeliveryKit";
import { prices as defaults, type Prices } from "./proofOrders";
import { download, csv } from "./studioExports";
import { rupees } from "./jobModel";
import type { Picture } from "./deliveryExports";
import { Mark } from "./Operations";

export const presets = {
  Wedding: [
    "Choose the moments for your wedding album.",
    60,
    "Scan for wedding photos",
  ],
  School: [
    "Select your portraits and request prints.",
    5,
    "Scan for school portraits",
  ],
  Sports: [
    "Pick your highlights from the event.",
    15,
    "Scan for game day photos",
  ],
  Corporate: ["Select the images for your team.", 20, "Scan for event photos"],
} as const;
export function LabOrders({
  library,
  store,
  items,
}: {
  library: Library;
  store: (v: Library) => void;
  items: Picture[];
}) {
  const prices = library.prices || defaults,
    done = library.resolved || [],
    tickets = (library.tickets || []).filter((t) =>
      items.some((p) => p.id === t.id && p.filename === t.filename),
    );
  const orders = tickets
    .flatMap((t) =>
      t.prints.map((r) => ({
        ...r,
        filename: t.filename,
        id: t.id,
        version: t.version,
      })),
    )
    .sort((a, b) => a.size.localeCompare(b.size, undefined, { numeric: true }));
  const pins = tickets.flatMap((t) =>
    t.pins.map((p) => ({
      ...p,
      version: t.version,
      key: t.version + "-" + t.id + "-" + p.id,
      item: items.find((i) => i.id === t.id)!,
    })),
  );
  return (
    <details className="wave lab">
      <summary>
        <Mark type="print" />
        Lab orders · {orders.length} / Feedback · {pins.length}
      </summary>
      {!orders.length && !pins.length && (
        <EmptyState title="No print requests or feedback"
          hint="Import a returned proof file to see print sizes and marked details here." />
      )}
      <h3>Studio prices per copy</h3>
      <p>Estimates use current rates. No orders are placed.</p>
      <div className="lab-rates">
        {(Object.keys(prices) as (keyof Prices)[]).map((size) => (
          <label key={size}>
            {size} ₹
            <input
              type="number"
              step=".01"
              min="0"
              value={prices[size] || ""}
              onChange={(e) =>
                store({
                  ...library,
                  prices: {
                    ...prices,
                    [size]:
                      Math.round(
                        Math.min(1e6, Math.max(0, +e.target.value)) * 100,
                      ) / 100,
                  },
                })
              }
            />
          </label>
        ))}
      </div>
      {[...new Set(orders.map((r) => r.size))].map((size) => (
        <div key={size}>
          <h3>
            {size} ·{" "}
            {orders
              .filter((r) => r.size === size)
              .reduce((a, r) => a + r.qty, 0)}{" "}
            copies
          </h3>
          {orders
            .filter((r) => r.size === size)
            .map((r, i) => (
              <p key={i}>
                {r.filename} · {r.finish} × {r.qty} ·{" "}
                {rupees(prices[r.size] * r.qty)} · {r.note}
              </p>
            ))}
        </div>
      ))}
      {orders.length > 0 && (
        <button
          onClick={() =>
            download(
              csv([
                [
                  "Size",
                  "File",
                  "Frame ID",
                  "Proof version",
                  "Finish",
                  "Copies",
                  "Notes",
                  "Unit INR",
                  "Estimate INR",
                ],
                ...orders.map((r) => [
                  r.size,
                  r.filename,
                  r.id,
                  r.version,
                  r.finish,
                  String(r.qty),
                  r.note,
                  prices[r.size].toFixed(2),
                  (prices[r.size] * r.qty).toFixed(2),
                ]),
              ]),
              "lab-order.csv",
            )
          }
        >
          Download lab CSV ·{" "}
          {rupees(orders.reduce((s, r) => s + prices[r.size] * r.qty, 0))}
        </button>
      )}
      {pins.map((p) => (
        <div className="lab-pin" key={p.key}>
          <div>
            <img src={p.item.src} alt={p.item.filename} />
            <i style={{ left: p.x * 100 + "%", top: p.y * 100 + "%" }} />
          </div>
          <p>
            Spread {p.spread} · {p.item.filename} · {p.version.slice(0, 8)}
          </p>
          <strong>{p.note}</strong>
          <button
            onClick={() =>
              store({
                ...library,
                resolved: done.includes(p.key)
                  ? done.filter((k) => k !== p.key)
                  : [...done, p.key],
              })
            }
          >
            {done.includes(p.key) ? "Reopen pin" : "Resolve pin"}
          </button>
        </div>
      ))}
    </details>
  );
}

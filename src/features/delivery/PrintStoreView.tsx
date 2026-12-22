import { useState } from "react";
import { usePreview } from "@/prototype/preview";
import { computePrintMargin, formatInr } from "@/lib/studioMath";
import type { PrintProduct } from "@/types/studio";

interface PrintStoreViewProps {
  products: PrintProduct[];
  onToggleActive: (productId: string) => void;
  onUpdatePrice: (productId: string, priceInr: number) => void;
}

export function PrintStoreView({
  products,
  onToggleActive,
  onUpdatePrice,
}: PrintStoreViewProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [last, remember] = useState<PrintProduct | null>(null);
  function discard(id: string) {
    setDrafts(prev => {
      const next = {...prev};
      delete next[id];
      return next;
    });
  }
  const preview = usePreview();
  const bestMarginId = products.reduce(
    (best, p) => {
      const m = computePrintMargin(p.costInr, p.priceInr).marginPercent;
      return m > best.margin ? { id: p.id, margin: m } : best;
    },
    { id: "", margin: -1 },
  ).id;

  const avgOrderUpsell = products
    .filter((p) => p.active)
    .reduce(
      (s, p) => s + computePrintMargin(p.costInr, p.priceInr).profitInr,
      0,
    );

  return (
    <div className="space-y-5">
      {preview ? (
        <header className="tool-heading">
          <h1>
            Print <em>store</em>
          </h1>
          <span>
            {products.filter((p) => p.active).length} of {products.length}{" "}
            available in client galleries
          </span>
        </header>
      ) : (
        <div className="soft-card rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-bold text-[#111214] dark:text-[#F5F5F4]">
              Print Store &amp; Digital Catalog
            </h2>
            <p className="text-[12.5px] text-[#555860] dark:text-zinc-400">
              Configure lab fulfillment items and studio markups offered inside
              client portals.
            </p>
          </div>
          <div className="rounded-full studio-well px-4 py-1.5 font-mono text-[11.5px]">
            Est. Upsell / Gallery:{" "}
            <strong className="text-emerald-700 dark:text-emerald-400">
              +{formatInr(Math.round(avgOrderUpsell * 0.35))}
            </strong>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {products.map((product, index) => {
          const draft = drafts[product.id];
          const valid = draft !== "" && Number.isSafeInteger(Number(draft)) && Number(draft) >= 0;
          const price = valid ? Number(draft) : product.priceInr;
          const { profitInr, marginPercent } = computePrintMargin(
            product.costInr,
            price,
          );
          const isTopMargin = draft === undefined && product.id === bestMarginId && profitInr > 0;
          return (
            <div
              key={product.id}
              className={`soft-card rounded-[22px] p-5 transition-all ${
                product.active ? "" : "opacity-65"
              }`}
            >
              {preview?.photos.length ? (
                <div
                  aria-hidden="true"
                  className={"product-scene scene-" + product.category}
                >
                  <span>
                    {(product.category === "album" ||
                      product.category === "digital") && (
                      <img
                        alt=""
                        src={
                          preview.photos[(index + 1) % preview.photos.length]
                        }
                      />
                    )}
                    <img
                      alt=""
                      src={preview.photos[index % preview.photos.length]}
                    />
                  </span>
                </div>
              ) : null}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex rounded-full studio-well px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#555860] dark:text-zinc-300">
                      {product.category}
                    </span>
                    {isTopMargin && (
                      <span className="inline-flex rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Top Margin
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-[15px] font-bold text-[#111214] dark:text-[#F5F5F4]">
                    {product.name}
                  </h3>
                  <p className="text-[12px] text-[#787C86] dark:text-zinc-400">
                    {product.dimensions}
                  </p>
                </div>

                <button
                  type="button"
                  aria-label={"Offer " + product.name}
                  aria-pressed={product.active}
                  onClick={() => onToggleActive(product.id)}
                  className={`h-8 rounded-full px-3 text-[11.5px] font-semibold border transition-colors ${
                    product.active
                      ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300"
                      : "border-black/[0.1] dark:border-white/[0.12] text-[#787C86]"
                  }`}
                >
                  {product.active ? "Enabled" : "Paused"}
                </button>
              </div>

              <div className="mt-5 grid grid-cols-[1fr_1.25fr_1fr] items-center gap-2 rounded-2xl studio-well p-3 sm:gap-3 sm:p-3.5">
                <div>
                  <p className="text-[10.5px] font-medium text-[#787C86]">
                    Lab Cost
                  </p>
                  <p className="mt-0.5 font-mono text-[13px] font-semibold">
                    {formatInr(product.costInr)}
                  </p>
                </div>
                <div>
                  <label className="block text-[10.5px] font-medium text-[#787C86]">
                    Client Price
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    aria-label={product.name + " client price"}
                    value={draft ?? product.priceInr}
                    aria-invalid={draft !== undefined && !valid}
                    onChange={e => setDrafts({...drafts, [product.id]: e.target.value})}
                    onKeyDown={e => {if (e.key === "Escape") discard(product.id);}}
                    className="mt-1 w-full min-w-0 rounded-lg border border-black/[0.1] dark:border-white/[0.15] bg-white dark:bg-[#131519] px-1.5 py-2 font-mono text-[13px] font-bold"
                  />
                </div>
                <div>
                  <p className="text-[10.5px] font-medium text-[#787C86]">
                    Price less cost
                  </p>
                  <p className={profitInr < 0 ? "tool-warning" : "font-semibold"}>
                    {formatInr(profitInr)} {price > 0 && "(" + marginPercent + "%)"}
                  </p>
                </div>
              </div>
              {draft !== undefined ? (
                <div className="price-actions">
                  <span role="status">{!valid ? "Enter a whole rupee amount of zero or more." : price < product.costInr ? "Below lab cost" : "Unsaved price"}</span>
                  <button onClick={() => discard(product.id)}>Cancel</button>
                  <button className="tool-action" disabled={!valid} onClick={() => {
                    remember(product);
                    onUpdatePrice(product.id, price);
                    discard(product.id);
                  }}>Save price</button>
                </div>
              ) : last?.id === product.id && (
                <div className="price-actions" role="status">Price updated
                  <button onClick={() => {onUpdatePrice(last.id, last.priceInr); remember(null);}}>Undo</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

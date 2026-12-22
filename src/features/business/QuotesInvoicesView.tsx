import { EmptyState } from "@/prototype/EmptyState";
import { usePreview } from "@/prototype/preview";
import {JobContext} from "@/prototype/JobHub";
import { useContext, useMemo, useState } from "react";
import {
  CheckCircle,
  FileText,
  Plus,
  Printer,
  Trash,
} from "@phosphor-icons/react";
import { computeQuotationTotals, formatInr } from "@/lib/studioMath";
import type { Quotation } from "@/types/studio";

interface QuotesInvoicesViewProps {
  quotations: Quotation[];
  onUpdateQuotation: (id: string, patch: Partial<Quotation>) => void;
}

export function QuotesInvoicesView({
  quotations,
  onUpdateQuotation,
}: QuotesInvoicesViewProps) {
  const preview = usePreview();
  const jobs=useContext(JobContext);
  const [selectedId, setSelectedId] = useState(quotations[0]?.id ?? "");
  const activeQuote = useMemo(
    () => quotations.find((q) => q.id === selectedId) ?? quotations[0],
    [quotations, selectedId],
  );

  if (!activeQuote) return <EmptyState title="No quotes yet" hint="Open a client in the pipeline to prepare a quote." />;
  const totals = computeQuotationTotals(activeQuote);

  const addLineItem = () => {
    onUpdateQuotation(activeQuote.id, {
      items: [
        ...activeQuote.items,
        {
          id: `qi-${Date.now().toString(36)}`,
          description: "Additional Deliverable / Album Copy",
          qty: 1,
          unitPriceInr: 15000,
        },
      ],
    });
  };

  const removeLineItem = (itemId: string) => {
    onUpdateQuotation(activeQuote.id, {
      items: activeQuote.items.filter((it) => it.id !== itemId),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <label className="record-picker">Choose a quote
        <select value={activeQuote.id} onChange={e => setSelectedId(e.target.value)}>
          {quotations.map(q => <option key={q.id} value={q.id}>{q.clientName} · {q.quoteNumber} · {q.status}</option>)}
        </select>
      </label>
      <div className="record-list lg:col-span-4 space-y-2.5">
        {quotations.map((q) => {
          const qt = computeQuotationTotals(q);
          const active = q.id === activeQuote.id;
          return (
            <button
              key={q.id} aria-pressed={active}
              type="button"
              onClick={() => setSelectedId(q.id)}
              className={`w-full text-left soft-card rounded-2xl p-4 transition-all ${
                active
                  ? "ring-2 ring-[#111214] dark:ring-white"
                  : "opacity-80 hover:opacity-100"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold text-[#787C86]">
                  {q.quoteNumber}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                    q.status === "accepted"
                      ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                      : "bg-sky-500/12 text-[#0284C7] dark:text-sky-300"
                  }`}
                >
                  {q.status}
                </span>
              </div>
              <p className="mt-1 text-[14px] font-bold">{q.clientName}</p>
              <p className="text-[12px] text-[#555860] dark:text-zinc-400 truncate">
                {q.title}
              </p>
              <p className="mt-2 font-mono text-[13px] font-bold tabular-nums">
                {formatInr(qt.grandTotal)}
              </p>
            </button>
          );
        })}
      </div>

      {/* Quote Editor */}
      {jobs ? (
        <section className="quote-summary lg:col-span-8 soft-card rounded-[22px] p-6">
          <div className="quote-line">
            <div><small>{activeQuote.quoteNumber} · {activeQuote.status}</small>
              <h2>{activeQuote.clientName}</h2></div>
            <strong>{formatInr(totals.grandTotal)}</strong>
          </div>
          <h3>{activeQuote.title}</h3>
          {activeQuote.items.map(item => (
            <div className="quote-line" key={item.id}>
              <span>{item.description}<small>{item.qty} × {formatInr(item.unitPriceInr)}</small></span>
              <b>{formatInr(item.unitPriceInr * item.qty)}</b>
            </div>
          ))}
          <dl>
            <div><dt>Subtotal</dt><dd>{formatInr(totals.subtotal)}</dd></div>
            {totals.discount > 0 && <div><dt>Discount</dt><dd>−{formatInr(totals.discount)}</dd></div>}
            <div><dt>Tax ({activeQuote.taxPercent}%)</dt><dd>{formatInr(totals.taxAmount)}</dd></div>
            <div><dt>Paid</dt><dd>{formatInr(activeQuote.paidInr)}</dd></div>
            <div><dt>Balance</dt><dd>{formatInr(totals.balanceDue)}</dd></div>
          </dl>
          <div className="quote-actions">
            <button className="tool-action" onClick={() => jobs.jump(activeQuote.leadId,"Quote details",activeQuote.id)}>Open job quote</button>
            {activeQuote.status === "accepted" && <button className="tool-link" onClick={() => jobs.jump(activeQuote.leadId,"Payments",activeQuote.id)}>Payments</button>}
          </div>
        </section>
      ) : (
      <div className="lg:col-span-8 soft-card rounded-[22px] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
          <div>
            <div className="flex items-center gap-2 text-[#0284C7] dark:text-sky-400">
              <FileText className="h-4 w-4" weight="duotone" />
              <span className="font-mono text-[11.5px] font-semibold">
                {activeQuote.quoteNumber}
              </span>
            </div>
            <h3 className="mt-1 text-[18px] font-bold">{activeQuote.title}</h3>
            <p className="text-[12.5px] text-[#787C86]">
              Client: {activeQuote.clientName} · Issued {activeQuote.createdAt}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                preview
                  ? preview.notice("Print preview · No PDF was created")
                  : window.print()
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/[0.1] dark:border-white/[0.12] px-3.5 text-[12px] font-semibold hover:bg-black/[0.03]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateQuotation(activeQuote.id, {
                  status:
                    activeQuote.status === "accepted" ? "sent" : "accepted",
                })
              }
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12px] font-semibold ${
                activeQuote.status === "accepted"
                  ? "bg-emerald-600 text-white"
                  : "bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214]"
              }`}
            >
              <CheckCircle className="h-3.5 w-3.5" weight="fill" />
              {activeQuote.status === "accepted" ? "Accepted" : "Mark Accepted"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#787C86]">
            Quick Add:
          </span>
          {[
            { label: "+ Drone & Aerials", price: 25000 },
            { label: "+ Pre-Wedding Shoot", price: 45000 },
            { label: "+ Same-Day Edit Reel", price: 32000 },
          ].map((pkg) => (
            <button
              key={pkg.label}
              type="button"
              onClick={() =>
                onUpdateQuotation(activeQuote.id, {
                  items: [
                    ...activeQuote.items,
                    {
                      id: `qi-${Date.now().toString(36)}`,
                      description: pkg.label.replace("+ ", ""),
                      qty: 1,
                      unitPriceInr: pkg.price,
                    },
                  ],
                })
              }
              className="rounded-full studio-well px-3 py-1 text-[11.5px] font-semibold hover:bg-black/[0.08] transition-colors"
            >
              {pkg.label} ({formatInr(pkg.price)})
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {activeQuote.items.map((item) => (
            <div
              key={item.id}
              className="grid grid-cols-12 gap-2 items-center rounded-xl studio-well px-3 py-2"
            >
              <input
                type="text"
                aria-label="Line item"
                value={item.description}
                onChange={(e) =>
                  onUpdateQuotation(activeQuote.id, {
                    items: activeQuote.items.map((it) =>
                      it.id === item.id
                        ? { ...it, description: e.target.value }
                        : it,
                    ),
                  })
                }
                className="col-span-6 bg-transparent text-[12.5px] font-medium outline-none"
              />
              <input
                type="number"
                min={1}
                aria-label="Quantity"
                value={item.qty}
                onChange={(e) =>
                  onUpdateQuotation(activeQuote.id, {
                    items: activeQuote.items.map((it) =>
                      it.id === item.id
                        ? { ...it, qty: Number(e.target.value) || 1 }
                        : it,
                    ),
                  })
                }
                className="col-span-2 h-8 rounded-lg border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#131519] px-2 text-center font-mono text-[12px]"
              />
              <input
                type="number"
                min={0}
                step={500}
                aria-label="Unit price"
                value={item.unitPriceInr}
                onChange={(e) =>
                  onUpdateQuotation(activeQuote.id, {
                    items: activeQuote.items.map((it) =>
                      it.id === item.id
                        ? { ...it, unitPriceInr: Number(e.target.value) || 0 }
                        : it,
                    ),
                  })
                }
                className="col-span-3 h-8 rounded-lg border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#131519] px-2 text-right font-mono text-[12px]"
              />
              <button
                type="button"
                onClick={() => removeLineItem(item.id)}
                className="col-span-1 flex justify-center text-[#787C86] hover:text-rose-500"
                aria-label="Remove item"
              >
                <Trash className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addLineItem}
            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline pt-1"
          >
            <Plus className="h-3.5 w-3.5" weight="bold" />
            Add Line Item
          </button>
        </div>

        <div className="rounded-2xl studio-well p-4 space-y-2 text-[12.5px]">
          <div className="flex justify-between">
            <span className="text-[#555860] dark:text-zinc-400">Subtotal</span>
            <span className="font-mono font-semibold">
              {formatInr(totals.subtotal)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#555860] dark:text-zinc-400">
              Studio Discount
            </span>
            <span className="font-mono text-emerald-700 dark:text-emerald-400">
              -{formatInr(totals.discount)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#555860] dark:text-zinc-400">
              GST ({activeQuote.taxPercent}%)
            </span>
            <span className="font-mono">{formatInr(totals.taxAmount)}</span>
          </div>
          <div className="border-t border-black/[0.08] dark:border-white/[0.1] pt-2 flex justify-between text-[15px] font-bold">
            <span>Grand Total</span>
            <span className="font-mono">{formatInr(totals.grandTotal)}</span>
          </div>
          <div className="flex justify-between text-[12px]">
            <span className="text-[#555860] dark:text-zinc-400">
              Balance Due
            </span>
            <span className="font-mono font-semibold">
              {formatInr(totals.balanceDue)}
            </span>
          </div>
          <div className="flex justify-between text-[12px] pt-1 border-t border-black/[0.05] dark:border-white/[0.07]">
            <span className="text-[#0284C7] dark:text-sky-300 font-semibold">
              Suggested 40% Retainer to Lock Date
            </span>
            <span className="font-mono font-bold text-[#0284C7] dark:text-sky-300">
              {formatInr(Math.round(totals.grandTotal * 0.4))}
            </span>
          </div>
        </div>
      </div>)}
    </div>
  );
}

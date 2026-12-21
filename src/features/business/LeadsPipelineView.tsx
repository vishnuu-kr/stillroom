import { useMemo, useState } from 'react';
import { ArrowRight, CalendarBlank, MagnifyingGlass, Plus } from '@phosphor-icons/react';
import { formatInr } from '@/lib/studioMath';
import type { CrmLead, LeadStage } from '@/types/studio';

interface LeadsPipelineViewProps {
  leads: CrmLead[];
  onMoveStage: (leadId: string, stage: LeadStage) => void;
  onAddLead: (lead: Omit<CrmLead, 'id'>) => void;
}

const STAGES: Array<{ id: LeadStage; label: string; next?: LeadStage; nextLabel?: string }> = [
  { id: 'inquiry', label: 'Inquiry', next: 'quoted', nextLabel: 'Quoted' },
  { id: 'quoted', label: 'Quoted', next: 'booked', nextLabel: 'Booked' },
  { id: 'booked', label: 'Booked', next: 'delivered', nextLabel: 'Delivered' },
  { id: 'delivered', label: 'Delivered' },
];

export function LeadsPipelineView({
  leads,
  onMoveStage,
  onAddLead,
}: LeadsPipelineViewProps) {
  const [adding, setAdding] = useState(false);
  const [clientName, setClientName] = useState('');
  const [eventType, setEventType] = useState('Wedding Coverage');
  const [eventDate, setEventDate] = useState('2027-03-18');
  const [budgetInr, setBudgetInr] = useState(150000);
  const [query, setQuery] = useState('');

  const filteredLeads = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter(
      (l) =>
        l.clientName.toLowerCase().includes(q) ||
        l.eventType.toLowerCase().includes(q) ||
        l.source.toLowerCase().includes(q),
    );
  }, [leads, query]);

  const handleCreate = () => {
    if (!clientName.trim()) return;
    onAddLead({
      clientName: clientName.trim(),
      email: 'client@example.com',
      phone: '+91 98200 00000',
      eventType,
      eventDate,
      budgetInr,
      stage: 'inquiry',
      source: 'Direct',
      assignedCrewIds: ['staff-1'],
    });
    setClientName('');
    setAdding(false);
  };

  const inquiryValue = leads
    .filter((l) => l.stage === 'inquiry')
    .reduce((s, l) => s + l.budgetInr, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-[12.5px] text-[#555860] dark:text-zinc-400">
          {inquiryValue > 0 ? (
            <span>
              <strong className="font-mono text-[#111214] dark:text-white">{formatInr(inquiryValue)}</strong>{' '}
              in new inquiries awaiting quote response
            </span>
          ) : (
            <span>All new inquiries have been quoted.</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#787C86]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search leads…"
              className="h-9 w-48 rounded-full border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-[#131519] pl-8.5 pr-3 text-[12.5px] outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-4 text-[12.5px] font-semibold"
          >
            <Plus className="h-3.5 w-3.5" weight="bold" />
            New Lead
          </button>
        </div>
      </div>

      {adding && (
        <div className="soft-card rounded-[22px] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#787C86]">
              Client / Couple
            </label>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g. Aditi & Rohan"
              className="mt-1.5 w-full h-9.5 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#787C86]">
              Event Type
            </label>
            <input
              type="text"
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="mt-1.5 w-full h-9.5 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#787C86]">
              Est. Budget (INR)
            </label>
            <input
              type="number"
              step={5000}
              value={budgetInr}
              onChange={(e) => setBudgetInr(Number(e.target.value) || 0)}
              className="mt-1.5 w-full h-9.5 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3 font-mono text-[13px]"
            />
          </div>
          <button
            type="button"
            onClick={handleCreate}
            className="h-9.5 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] text-[12.5px] font-semibold"
          >
            Add to Inquiry
          </button>
        </div>
      )}

      {/* 4-Column Desktop Kanban Board */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-start">
        {STAGES.map((stage) => {
          const items = filteredLeads.filter((l) => l.stage === stage.id);
          const stageSum = items.reduce((s, l) => s + l.budgetInr, 0);
          return (
            <div
              key={stage.id}
              className="studio-well rounded-2xl p-3 flex flex-col gap-3 min-h-[220px]"
            >
              <div className="flex items-center justify-between px-1.5 pt-0.5">
                <span className="text-[12px] font-bold uppercase tracking-wider text-[#111214] dark:text-[#F5F5F4]">
                  {stage.label}{' '}
                  <span className="font-mono text-[#787C86] font-semibold">{items.length}</span>
                </span>
                <span className="font-mono text-[11px] font-semibold text-[#555860] dark:text-zinc-400 tabular-nums">
                  {formatInr(stageSum)}
                </span>
              </div>

              <div className="space-y-2.5">
                {items.map((lead) => (
                  <div
                    key={lead.id}
                    className="rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#131519] p-3.5 shadow-xs space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[13.5px] font-bold text-[#111214] dark:text-[#F5F5F4] truncate">
                        {lead.clientName}
                      </p>
                      <span className="rounded-full studio-well px-2 py-0.5 text-[10px] font-semibold text-[#555860] dark:text-zinc-300 shrink-0">
                        {lead.source}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#555860] dark:text-zinc-400 truncate">
                      {lead.eventType}
                    </p>
                    <div className="flex items-center justify-between pt-1 text-[11.5px]">
                      <span className="inline-flex items-center gap-1 text-[#787C86]">
                        <CalendarBlank className="h-3 w-3" />
                        {lead.eventDate}
                      </span>
                      <span className="font-mono font-bold tabular-nums">{formatInr(lead.budgetInr)}</span>
                    </div>

                    <div className="pt-2 border-t border-black/[0.05] dark:border-white/[0.06] flex justify-end">
                      {stage.next ? (
                        <button
                          type="button"
                          onClick={() => onMoveStage(lead.id, stage.next!)}
                          className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline"
                        >
                          <span>Move to {stage.nextLabel}</span>
                          <ArrowRight className="h-3 w-3" weight="bold" />
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-emerald-700 dark:text-emerald-400">
                          Completed
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

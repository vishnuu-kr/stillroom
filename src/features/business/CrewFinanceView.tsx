import { useState } from "react";
import { Check, Shield, Users } from '@phosphor-icons/react';
import { computeQuotationTotals, formatInr } from '@/lib/studioMath';
import type { CrmLead, Quotation, StaffMember, StaffPermission } from '@/types/studio';

interface CrewFinanceViewProps {
  staff: StaffMember[];
  leads: CrmLead[];
  quotations: Quotation[];
  onTogglePermission: (staffId: string, perm: StaffPermission) => void;
}

const PERMISSIONS: StaffPermission[] = ['culling', 'delivery', 'business', 'finance'];

export function CrewFinanceView({
  staff,
  quotations,
  onTogglePermission,
}: CrewFinanceViewProps) {
  const [last, setLast] = useState<{ member: StaffMember; perm: StaffPermission }>();
  const totalQuoted = quotations.reduce((s, q) => s + computeQuotationTotals(q).grandTotal, 0);

  return (
    <div className="space-y-5">
      {/* Monthly Booking Target */}
      <div className="soft-card rounded-[22px] p-5">
        <div className="flex items-center justify-between text-[13px] font-semibold mb-2.5">
          <span>{formatInr(totalQuoted)} quoted · Sample target ₹5,00,000</span>
          <span className="font-mono text-emerald-700 dark:text-emerald-400">
            {Math.min(100, Math.floor((totalQuoted / 500000) * 100))}% reached
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
          <div
            className="h-full rounded-full bg-[#111214] dark:bg-emerald-400 transition-all"
            style={{ width: `${Math.min(100, Math.floor((totalQuoted / 500000) * 100))}%` }}
          />
        </div>
      </div>

      {/* Estimated Net Studio Margin */}
      <div className="soft-card rounded-[22px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <span className="text-[14px] font-bold">Sample cost breakdown · All quotes</span>
          <span className="font-mono text-[12px] font-semibold text-emerald-700 dark:text-emerald-400">
            Assumed margin 72%
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-[12.5px]">
          <div className="rounded-xl studio-well p-3.5">
            <p className="text-[#555860] dark:text-zinc-400">Second Shooter &amp; Crew</p>
            <p className="mt-0.5 font-mono font-bold">-{formatInr(Math.round(totalQuoted * 0.14))}</p>
          </div>
          <div className="rounded-xl studio-well p-3.5">
            <p className="text-[#555860] dark:text-zinc-400">Album &amp; Print Lab</p>
            <p className="mt-0.5 font-mono font-bold">-{formatInr(Math.round(totalQuoted * 0.09))}</p>
          </div>
          <div className="rounded-xl studio-well p-3.5">
            <p className="text-[#555860] dark:text-zinc-400">Travel &amp; Gear Wear</p>
            <p className="mt-0.5 font-mono font-bold">-{formatInr(Math.round(totalQuoted * 0.05))}</p>
          </div>
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3.5">
            <p className="text-emerald-700 dark:text-emerald-300 font-semibold">Projected Net Profit</p>
            <p className="mt-0.5 font-mono font-bold text-emerald-700 dark:text-emerald-300">
              {formatInr(Math.round(totalQuoted * 0.72))}
            </p>
          </div>
        </div>
      </div>

      {/* Crew & Role Matrix */}
      <div className="soft-card rounded-[22px] p-5">
        <div className="flex items-center gap-2 text-[14px] font-bold mb-4">
          <Users className="h-4.5 w-4.5 text-[#0284C7]" weight="duotone" />
          Studio Team &amp; Permissions
        </div>

        <p className="tool-hint">Preview access by team member. Checked areas are enabled.</p>
        {last && <div className="tool-feedback" role="status">
          {last.member.name} · {last.perm} {last.member.permissions.includes(last.perm) ? "disabled" : "enabled"}
          <button className="tool-link" onClick={() => {
            onTogglePermission(last.member.id, last.perm);
            setLast(undefined);
          }}>Undo</button>
        </div>}
        <div className="space-y-3">
          {staff.map((member) => (
            <div
              key={member.id}
              className="rounded-2xl studio-well p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-[14px] font-bold">{member.name}</p>
                  <span className="rounded-full bg-white dark:bg-white/[0.08] px-2.5 py-0.5 text-[11px] font-semibold">
                    {member.role}
                  </span>
                </div>
                <p className="text-[12px] text-[#555860] dark:text-zinc-400">
                  {member.email} · {member.activeShootsCount} active shoots
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {PERMISSIONS.map((perm) => {
                  const enabled = member.permissions.includes(perm);
                  return (
                    <button
                      key={perm}
                      type="button"
                      aria-label={member.name + " " + perm} aria-pressed={enabled}
                      onClick={() => {
                        setLast({member, perm});
                        onTogglePermission(member.id, perm);
                      }}
                      className={`inline-flex h-7.5 items-center gap-1 rounded-full px-3 text-[11px] font-semibold capitalize border transition-colors ${
                        enabled
                          ? 'bg-[#111214] text-white border-transparent dark:bg-[#F5F5F4] dark:text-[#111214]'
                          : 'bg-white/60 dark:bg-transparent border-black/[0.1] dark:border-white/[0.12] text-[#787C86] dark:text-zinc-400'
                      }`}
                    >
                      {enabled ? <Check size={15} weight="bold" /> : <Shield size={15} />}
                      {perm}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

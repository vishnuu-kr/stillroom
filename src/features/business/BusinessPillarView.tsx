import { WorkBoard } from "@/prototype/Extras";
import { usePreview } from "@/prototype/preview";
import { useState } from "react";
import { GlassTabs } from "@/components/liquid-glass";
import { computeQuotationTotals, formatInr } from "@/lib/studioMath";
import { ContractsView } from "@/features/business/ContractsView";
import { CrewFinanceView } from "@/features/business/CrewFinanceView";
import { LeadsPipelineView } from "@/features/business/LeadsPipelineView";
import { QuotesInvoicesView } from "@/features/business/QuotesInvoicesView";
import type {
  BusinessSubTab,
  Contract,
  CrmLead,
  LeadStage,
  Quotation,
  StaffMember,
  StaffPermission,
} from "@/types/studio";

interface BusinessPillarViewProps {
  studioName?: string;
  leads: CrmLead[];
  quotations: Quotation[];
  contracts: Contract[];
  staff: StaffMember[];
  onMoveLeadStage: (leadId: string, stage: LeadStage) => void;
  onAddLead: (lead: Omit<CrmLead, "id">) => void;
  onUpdateQuotation: (quoteId: string, patch: Partial<Quotation>) => void;
  onSignContract: (contractId: string, signatureDataUrl: string) => void;
  onToggleStaffPermission: (staffId: string, perm: StaffPermission) => void;
}

export function BusinessPillarView({
  studioName = "StillRoom",
  leads,
  quotations,
  contracts,
  staff,
  onMoveLeadStage,
  onAddLead,
  onUpdateQuotation,
  onSignContract,
  onToggleStaffPermission,
}: BusinessPillarViewProps) {
  const preview = usePreview();
  const [subTab, setSubTab] = useState<BusinessSubTab | "tasks">(
    (preview?.tab as BusinessSubTab) || "pipeline",
  );

  const pipelineValue = leads.reduce((s, l) => s + l.budgetInr, 0);
  const quotedValue = quotations.reduce(
    (s, q) => s + computeQuotationTotals(q).grandTotal,
    0,
  );
  const collectedValue = quotations.reduce((s, q) => s + q.paidInr, 0);

  return (
    <main className="legacy-module-page mx-auto max-w-[1140px] px-4 sm:px-6 pt-7 pb-16 space-y-6">
      <div className="workspace-home-hero flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="legacy-module-title text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-[#111214] dark:text-[#F5F5F4] leading-tight">
            Studio Business
          </h1>
          <p className="mt-1 text-[13.5px] text-[#555860] dark:text-zinc-400">
            Manage projects, people and payments.
          </p>
        </div>

        <GlassTabs
          aria-label="Business modules"
          size="sm"
          value={subTab}
          onValueChange={(v) => setSubTab(v as BusinessSubTab)}
          highlightClassName="bg-white dark:bg-[#232732] shadow-xs"
          className="bg-[#EFEFEA] dark:bg-white/[0.06] border border-black/[0.04] dark:border-white/[0.08] self-start lg:self-auto"
          options={[
            { value: "pipeline", label: `Leads (${leads.length})` },
            { value: "quotes", label: `Quotes (${quotations.length})` },
            { value: "contracts", label: `Contracts (${contracts.length})` },
            { value: "crew", label: "Crew & Finance" },
            ...(preview ? [{ value: "tasks", label: "Tasks & Expenses" }] : []),
          ]}
        />
      </div>

      {preview ? (
        <header className="tool-heading">
          {subTab === "quotes" ? (
            <>
              <h1>
                Project <em>quotes</em>
              </h1>
              <span>
                {formatInr(quotedValue)} quoted · {formatInr(collectedValue)}{" "}
                collected
              </span>
            </>
          ) : subTab === "contracts" ? (
            <>
              <h1>
                Client <em>agreements</em>
              </h1>
              <span>
                {contracts.filter((c) => c.status === "signed").length} of{" "}
                {contracts.length} signed
              </span>
            </>
          ) : subTab === "crew" ? (
            <>
              <h1>
                Crew &amp; <em>finance</em>
              </h1>
              <span>
                {staff.length} team members · {formatInr(pipelineValue)} in
                project budgets
              </span>
            </>
          ) : (
            <h1>
              Tasks &amp; <em>expenses</em>
            </h1>
          )}
        </header>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[12px] text-[#555860] dark:text-zinc-400 tabular-nums">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              Pipeline{" "}
              <strong className="text-[#111214] dark:text-[#F5F5F4]">
                {formatInr(pipelineValue)}
              </strong>
            </span>
            <span>·</span>
            <span>
              Quoted{" "}
              <strong className="text-[#111214] dark:text-[#F5F5F4]">
                {formatInr(quotedValue)}
              </strong>
            </span>
            <span>·</span>
            <span>
              Collected{" "}
              <strong className="text-emerald-700 dark:text-emerald-400">
                {formatInr(collectedValue)}
              </strong>
            </span>
          </div>
          <span className="text-[11.5px] text-[#787C86]">
            {leads.length} active leads ·{" "}
            {contracts.filter((c) => c.status === "signed").length}/
            {contracts.length} contracts signed
          </span>
        </div>
      )}
      {preview && (
        <div hidden={subTab !== "tasks"}>
          <WorkBoard staff={staff} />
        </div>
      )}
      {subTab === "pipeline" && (
        <LeadsPipelineView
          leads={leads}
          onMoveStage={onMoveLeadStage}
          onAddLead={onAddLead}
        />
      )}

      {subTab === "quotes" && (
        <QuotesInvoicesView
          quotations={quotations}
          onUpdateQuotation={onUpdateQuotation}
        />
      )}

      {subTab === "contracts" && (
        <ContractsView
          studioName={studioName}
          contracts={contracts}
          onSignContract={onSignContract}
        />
      )}

      {subTab === "crew" && (
        <CrewFinanceView
          staff={staff}
          leads={leads}
          quotations={quotations}
          onTogglePermission={onToggleStaffPermission}
        />
      )}
    </main>
  );
}

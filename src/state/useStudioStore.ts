import { useWorkspaceState } from "../prototype/workspace";
import { useCallback, useEffect, useState } from 'react';
import {
  SAMPLE_ALBUMS,
  SAMPLE_BOOKING_SLOTS,
  SAMPLE_COLOR_PRESETS,
  SAMPLE_CONTRACTS,
  SAMPLE_FACE_CLUSTERS,
  SAMPLE_GALLERIES,
  SAMPLE_INVITATIONS,
  SAMPLE_LEADS,
  SAMPLE_PORTFOLIO,
  SAMPLE_PRINT_PRODUCTS,
  SAMPLE_QUOTATIONS,
  SAMPLE_STAFF,
  SAMPLE_TRANSFER_JOBS,
  SAMPLE_WATERMARK_PRESETS,
  SAMPLE_WORKFLOW_RULES,
} from '@/data/sampleStudioData';
import { toggleProofingSelection } from '@/lib/studioMath';
import type { ShootProject } from '@/types/culling';
import type {
  BookingSlot,
  ClientGallery,
  Contract,
  CrmLead,
  DigitalAlbum,
  DigitalInvitation,
  FaceCluster,
  LeadStage,
  PortfolioConfig,
  PrintProduct,
  Quotation,
  StaffMember,
  StaffPermission,
  TransferJob,
  WatermarkPreset,
  WorkflowRule,
} from '@/types/studio';

const STUDIO_STORAGE_KEY = 'stillroom_studio_os_v2';

interface PersistedStudioState {
  galleries: ClientGallery[];
  faceClusters: FaceCluster[];
  printProducts: PrintProduct[];
  watermarkPresets: WatermarkPreset[];
  transferJobs: TransferJob[];
  albums: DigitalAlbum[];
  invitations: DigitalInvitation[];
  portfolio: PortfolioConfig;
  bookingSlots: BookingSlot[];
  leads: CrmLead[];
  quotations: Quotation[];
  contracts: Contract[];
  staff: StaffMember[];
  workflows: WorkflowRule[];
}

const DEFAULT_STUDIO_STATE: PersistedStudioState = {
  galleries: SAMPLE_GALLERIES,
  faceClusters: SAMPLE_FACE_CLUSTERS,
  printProducts: SAMPLE_PRINT_PRODUCTS,
  watermarkPresets: SAMPLE_WATERMARK_PRESETS,
  transferJobs: SAMPLE_TRANSFER_JOBS,
  albums: SAMPLE_ALBUMS,
  invitations: SAMPLE_INVITATIONS,
  portfolio: SAMPLE_PORTFOLIO,
  bookingSlots: SAMPLE_BOOKING_SLOTS,
  leads: SAMPLE_LEADS,
  quotations: SAMPLE_QUOTATIONS,
  contracts: SAMPLE_CONTRACTS,
  staff: SAMPLE_STAFF,
  workflows: SAMPLE_WORKFLOW_RULES,
};

function loadStudioState(): PersistedStudioState {
  try {
    const raw = window.localStorage.getItem(STUDIO_STORAGE_KEY);
    if (!raw) return DEFAULT_STUDIO_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedStudioState>;
    return { ...DEFAULT_STUDIO_STATE, ...parsed };
  } catch {
    return DEFAULT_STUDIO_STATE;
  }
}

export function useStudioStore(preview=false) {
  const [state, setState] = useWorkspaceState<PersistedStudioState>(preview ? "studio" : null, preview ? DEFAULT_STUDIO_STATE : loadStudioState);
  const [studioSaveFailed, setStudioSaveFailed] = useState(false);

  useEffect(() => {
    if (preview) return;
    try {
      window.localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(state));
      setStudioSaveFailed(false);
    } catch {
      setStudioSaveFailed(true);
      // Ignore storage quota issues
    }
  }, [state,preview]);

  const createGalleryFromShoot = useCallback(
    (
      shoot: ShootProject,
      options: {
        title: string;
        clientName: string;
        pinCode: string;
        selectionLimit: number;
        allowRawSelection: boolean;
        frameIds: string[];
      },
    ): ClientGallery => {
      const id = `gal-${Date.now().toString(36)}`;
      const slug = options.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 28);
      const firstFrame = shoot.frames.find((f) => options.frameIds.includes(f.id)) ?? shoot.frames[0];
      const created: ClientGallery = {
        id,
        shootId: shoot.id,
        title: options.title,
        clientName: options.clientName || 'Client',
        eventDate: new Date().toISOString().slice(0, 10),
        coverSrc: firstFrame?.thumbSrc ?? '/burst/burst_01_keeper.jpg',
        frameIds: options.frameIds,
        selectedFrameIds: [],
        accessMode: options.pinCode ? 'pin' : 'public',
        pinCode: options.pinCode,
        selectionLimit: options.selectionLimit,
        allowRawSelection: options.allowRawSelection,
        allowDownloads: true,
        watermarkEnabled: false,
        expiresAt: '2027-06-01',
        viewsCount: 1,
        downloadsCount: 0,
        qrSlug: `stillroom.studio/g/${slug || id}`,
        comments: [],
        status: 'proofing',
      };
      setState((prev) => ({ ...prev, galleries: [created, ...prev.galleries] }));
      return created;
    },
    [],
  );

  const updateGallery = useCallback((galleryId: string, patch: Partial<ClientGallery>) => {
    setState((prev) => ({
      ...prev,
      galleries: prev.galleries.map((g) => (g.id === galleryId ? { ...g, ...patch } : g)),
    }));
  }, []);

  const toggleGalleryFrameSelection = useCallback(
    (galleryId: string, frameId: string): { limitReached: boolean } => {
      let limitReached = false;
      setState((prev) => ({
        ...prev,
        galleries: prev.galleries.map((g) => {
          if (g.id !== galleryId) return g;
          const res = toggleProofingSelection(g.selectedFrameIds, frameId, g.selectionLimit);
          limitReached = res.limitReached;
          return { ...g, selectedFrameIds: res.nextSelected };
        }),
      }));
      return { limitReached };
    },
    [],
  );

  const addGalleryComment = useCallback((galleryId: string, frameId: string, author: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      galleries: prev.galleries.map((g) =>
        g.id === galleryId
          ? {
              ...g,
              comments: [
                ...g.comments,
                {
                  id: `cmt-${Date.now().toString(36)}`,
                  frameId,
                  author: author.trim() || 'Client',
                  text: trimmed,
                  createdAt: 'Just now',
                },
              ],
            }
          : g,
      ),
    }));
  }, []);

  const renameFaceCluster = useCallback((clusterId: string, personLabel: string) => {
    setState((prev) => ({
      ...prev,
      faceClusters: prev.faceClusters.map((fc) =>
        fc.id === clusterId ? { ...fc, personLabel: personLabel.trim() || fc.personLabel } : fc,
      ),
    }));
  }, []);

  const togglePrintProductActive = useCallback((productId: string) => {
    setState((prev) => ({
      ...prev,
      printProducts: prev.printProducts.map((p) => (p.id === productId ? { ...p, active: !p.active } : p)),
    }));
  }, []);

  const updatePrintProductPrice = useCallback((productId: string, priceInr: number) => {
    setState((prev) => ({
      ...prev,
      printProducts: prev.printProducts.map((p) => (p.id === productId ? { ...p, priceInr: Math.max(0, priceInr) } : p)),
    }));
  }, []);

  const addTransferJob = useCallback((job: Omit<TransferJob, 'id' | 'progress' | 'status'>) => {
    const created: TransferJob = {
      ...job,
      id: `job-${Date.now().toString(36)}`,
      progress: 0,
      status: 'queued',
    };
    setState((prev) => ({ ...prev, transferJobs: [created, ...prev.transferJobs] }));
  }, []);

  const updateAlbum = useCallback((albumId: string, patch: Partial<DigitalAlbum>) => {
    setState((prev) => ({
      ...prev,
      albums: prev.albums.map((a) => (a.id === albumId ? { ...a, ...patch } : a)),
    }));
  }, []);

  const updateInvitation = useCallback((inviteId: string, patch: Partial<DigitalInvitation>) => {
    setState((prev) => ({
      ...prev,
      invitations: prev.invitations.map((inv) => (inv.id === inviteId ? { ...inv, ...patch } : inv)),
    }));
  }, []);

  const updatePortfolio = useCallback((patch: Partial<PortfolioConfig>) => {
    setState((prev) => ({ ...prev, portfolio: { ...prev.portfolio, ...patch } }));
  }, []);

  const replaceJobs = useCallback(({ leads, quotations, bookingSlots }: Pick<PersistedStudioState, 'leads' | 'quotations' | 'bookingSlots'>) => {
    setState(prev => ({ ...prev, leads, quotations, bookingSlots }));
  }, []);

  const updateLead = useCallback((lead: CrmLead) => {
    setState(prev => {
      const linked = new Set(prev.quotations.filter(q => q.leadId === lead.id).map(q => q.id));
      return {
        ...prev,
        leads: prev.leads.map(l => l.id === lead.id ? lead : l),
        quotations: prev.quotations.map(q => linked.has(q.id) ? {...q, clientName: lead.clientName} : q),
        bookingSlots: prev.bookingSlots.map(s => s.quoteId && linked.has(s.quoteId) ? {...s, clientName: lead.clientName} : s),
      };
    });
  }, []);

  const saveBookingSlot = useCallback((slot: BookingSlot) => {
    setState((prev) => ({
      ...prev,
      bookingSlots: prev.bookingSlots.some((s) => s.id === slot.id)
        ? prev.bookingSlots.map((s) => s.id === slot.id ? slot : s)
        : [...prev.bookingSlots, slot],
    }));
  }, []);

  const reserveBookingSlot = useCallback((slotId: string, clientName: string) => {
    setState((prev) => ({
      ...prev,
      bookingSlots: prev.bookingSlots.map((s) =>
        s.id === slotId ? { ...s, status: 'confirmed', clientName: clientName.trim() || 'Booked Client' } : s,
      ),
    }));
  }, []);

  const moveLeadStage = useCallback((leadId: string, stage: LeadStage) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === leadId ? { ...l, stage } : l)),
    }));
  }, []);

  const addLead = useCallback((lead: Omit<CrmLead, 'id'>) => {
    const created: CrmLead = { ...lead, id: `lead-${Date.now().toString(36)}` };
    setState((prev) => ({ ...prev, leads: [created, ...prev.leads] }));
    return created;
  }, []);

  const updateQuotation = useCallback((quoteId: string, patch: Partial<Quotation>) => {
    setState((prev) => ({
      ...prev,
      quotations: prev.quotations.map((q) => (q.id === quoteId ? { ...q, ...patch } : q)),
    }));
  }, []);

  const addQuotation = useCallback((quote: Omit<Quotation, 'id'>) => {
    const created: Quotation = { ...quote, id: `qt-${Date.now().toString(36)}` };
    setState((prev) => ({ ...prev, quotations: [created, ...prev.quotations] }));
    return created;
  }, []);

  const removeDraft = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      quotations: prev.quotations.filter((q) => q.id !== id || q.status !== 'draft'),
    }));
  }, []);

  const signContract = useCallback((contractId: string, signatureDataUrl: string) => {
    setState((prev) => ({
      ...prev,
      contracts: prev.contracts.map((c) =>
        c.id === contractId
          ? {
              ...c,
              status: 'signed',
              signedAt: new Date().toLocaleString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }),
              signatureDataUrl,
            }
          : c,
      ),
    }));
  }, []);

  const toggleStaffPermission = useCallback((staffId: string, perm: StaffPermission) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((m) => {
        if (m.id !== staffId) return m;
        const has = m.permissions.includes(perm);
        return {
          ...m,
          permissions: has ? m.permissions.filter((p) => p !== perm) : [...m.permissions, perm],
        };
      }),
    }));
  }, []);

  const saveWorkflowRule = useCallback((rule: WorkflowRule) => {
    setState((prev) => ({
      ...prev,
      workflows: prev.workflows.some((w) => w.id === rule.id)
        ? prev.workflows.map((w) => w.id === rule.id ? rule : w)
        : [rule, ...prev.workflows],
    }));
  }, []);

  const toggleWorkflowRule = useCallback((ruleId: string) => {
    setState((prev) => ({
      ...prev,
      workflows: prev.workflows.map((w) => (w.id === ruleId ? { ...w, enabled: !w.enabled } : w)),
    }));
  }, []);

  return {
    studioSaveFailed,
    ...state,
    colorPresets: SAMPLE_COLOR_PRESETS,
    createGalleryFromShoot,
    updateGallery,
    toggleGalleryFrameSelection,
    addGalleryComment,
    renameFaceCluster,
    togglePrintProductActive,
    updatePrintProductPrice,
    addTransferJob,
    updateAlbum,
    updateInvitation,
    updatePortfolio,
    replaceJobs,
    updateLead,
    saveBookingSlot,
    reserveBookingSlot,
    moveLeadStage,
    addLead,
    updateQuotation,
    addQuotation,
    removeDraft,
    signContract,
    toggleStaffPermission,
    saveWorkflowRule,
    toggleWorkflowRule,
  };
}

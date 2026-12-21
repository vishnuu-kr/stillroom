import type {
  AiVerdict,
  DefectFlag,
  PhotoFrame,
  ShootProject,
  ShootTelemetry,
  VerdictFilter,
} from '@/types/culling';

/**
 * Resolves the effective verdict for a frame given user manual overrides
 * and the project's live AI strictness threshold (0..100).
 */
export function resolveEffectiveVerdict(frame: PhotoFrame, strictness: number): AiVerdict {
  if (frame.manualVerdict != null) {
    return frame.manualVerdict;
  }

  // Strictness shifts the AI pick & reject thresholds around a 65% balanced baseline.
  const offset = (strictness - 65) * 0.28;
  const pickCutoff = Math.min(94, Math.max(52, 74 + offset));
  const reviewCutoff = Math.min(82, Math.max(36, 56 + offset));

  if (frame.defects.includes('blink') || frame.defects.includes('blur')) {
    return frame.aiScore >= pickCutoff + 10 ? 'review' : 'reject';
  }
  if (frame.defects.includes('duplicate') && strictness >= 40) {
    return 'reject';
  }
  if (frame.aiScore >= pickCutoff) {
    return 'pick';
  }
  if (frame.aiScore >= reviewCutoff) {
    return 'review';
  }
  return 'reject';
}

export function computeShootTelemetry(shoot: ShootProject): ShootTelemetry {
  let kept = 0;
  let review = 0;
  let rejected = 0;
  let unflagged = 0;
  let stackedDuplicates = 0;
  let blinks = 0;
  let blurs = 0;
  let exposures = 0;

  for (const frame of shoot.frames) {
    const verdict = resolveEffectiveVerdict(frame, shoot.strictness);
    if (verdict === 'pick') kept += 1;
    else if (verdict === 'review') review += 1;
    else if (verdict === 'reject') rejected += 1;
    else unflagged += 1;

    if (frame.defects.includes('duplicate')) stackedDuplicates += 1;
    if (frame.defects.includes('blink')) blinks += 1;
    if (frame.defects.includes('blur')) blurs += 1;
    if (frame.defects.includes('exposure')) exposures += 1;
  }

  return {
    total: shoot.frames.length,
    kept,
    review,
    rejected,
    unflagged,
    stackedDuplicates,
    blinks,
    blurs,
    exposures,
  };
}

export function reviewStatus(shoot: ShootProject): ShootProject['status'] {
  const { review, unflagged } = computeShootTelemetry(shoot);
  return review + unflagged ? 'needs_review' : 'ready_to_export';
}

export function ratingPatch(rating: PhotoFrame['rating']): Partial<PhotoFrame> {
  return rating >= 3 ? { rating, manualVerdict: 'pick' } : { rating };
}

export interface FrameFilterOptions {
  verdictFilter: VerdictFilter;
  defectFilters: DefectFlag[];
  burstGroupId: string | null;
  collapseBursts: boolean;
  searchQuery: string;
  minRating: number;
  strictness: number;
}

export function filterFrames(frames: PhotoFrame[], opts: FrameFilterOptions): PhotoFrame[] {
  const query = opts.searchQuery.trim().toLowerCase();
  const leads = new Map<string, PhotoFrame>();

  const matches = frames.filter((frame) => {
    const effective = resolveEffectiveVerdict(frame, opts.strictness);

    if (opts.verdictFilter !== 'all' && effective !== opts.verdictFilter) {
      return false;
    }

    if (opts.defectFilters.length > 0) {
      const hasAnyDefect = opts.defectFilters.some((d) => frame.defects.includes(d));
      if (!hasAnyDefect) return false;
    }

    if (opts.burstGroupId && frame.burstGroupId !== opts.burstGroupId) {
      return false;
    }

    if (opts.minRating > 0 && frame.rating < opts.minRating) {
      return false;
    }

    if (query) {
      const haystack = [
        frame.filename,
        frame.title,
        frame.aiReason,
        frame.exif.camera,
        frame.exif.lens,
        ...frame.defects,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    // When bursts are collapsed and we're not inspecting a specific burst cluster,
    // show only the lead frame (lowest burstIndex) per burstGroupId.
    if (opts.collapseBursts && !opts.burstGroupId && frame.burstGroupId) {
      const previous = leads.get(frame.burstGroupId);
      if (!previous || (frame.burstIndex ?? Infinity) < (previous.burstIndex ?? Infinity)) {
        leads.set(frame.burstGroupId, frame);
      }
    }

    return true;
  });
  return leads.size ? matches.filter(f => !f.burstGroupId || leads.get(f.burstGroupId) === f) : matches;
}

export interface BurstSummary {
  burstGroupId: string;
  label: string;
  leadFrame: PhotoFrame;
  frames: PhotoFrame[];
  keeperCount: number;
}

export function groupBurstClusters(frames: PhotoFrame[], strictness: number): BurstSummary[] {
  const map = new Map<string, PhotoFrame[]>();
  for (const frame of frames) {
    if (!frame.burstGroupId) continue;
    const list = map.get(frame.burstGroupId) ?? [];
    list.push(frame);
    map.set(frame.burstGroupId, list);
  }

  const groups: BurstSummary[] = [];
  let index = 1;
  for (const [burstGroupId, list] of map.entries()) {
    const leadFrame = list.reduce((a, b) => a.aiScore >= b.aiScore ? a : b);
    const keeperCount = list.filter((f) => resolveEffectiveVerdict(f, strictness) === 'pick').length;
    groups.push({
      burstGroupId,
      label: `Burst #${String(index).padStart(2, '0')}`,
      leadFrame,
      frames: list,
      keeperCount,
    });
    index += 1;
  }
  return groups;
}


/** Prefer the first frame of each burst, then fill remaining slots in source order. */
export function contactFrames(frames: PhotoFrame[]): PhotoFrame[] {
  const seen = new Set<string>();
  const leads: PhotoFrame[] = [];
  for (const frame of frames) {
    const id = frame.burstGroupId;
    if (id && seen.has(id)) continue;
    if (id) seen.add(id);
    leads.push(frame);
    if (leads.length === 3) return leads;
  }
  return [...new Set([...leads, ...frames.slice(0, 3)])].slice(0, 3);
}

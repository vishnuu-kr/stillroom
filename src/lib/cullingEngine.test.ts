import assert from 'node:assert/strict';
import test from 'node:test';
import {
  contactFrames,
  ratingPatch,
  reviewStatus,
  computeShootTelemetry,
  filterFrames,
  groupBurstClusters,
  resolveEffectiveVerdict,
} from './cullingEngine.ts';
import type { PhotoFrame, ShootProject } from '../types/culling.ts';

function makeFrame(overrides: Partial<PhotoFrame>): PhotoFrame {
  return {
    id: 'f-1',
    shootId: 's-1',
    filename: 'DSC0001.ARW',
    title: 'Sample Frame',
    src: '/gallery/koma_01.webp',
    thumbSrc: '/gallery/koma_01.webp',
    burstGroupId: null,
    aiScore: 85,
    sharpnessScore: 88,
    exposureScore: 84,
    expressionScore: 86,
    aiVerdict: 'pick',
    manualVerdict: null,
    rating: 4,
    defects: [],
    aiReason: 'Crisp frame',
    swatches: ['#141414'],
    exif: {
      camera: 'Sony A7RV',
      lens: '50mm f/1.4',
      focalLength: '50mm',
      aperture: 'f/2.0',
      shutterSpeed: '1/500s',
      iso: 100,
      dimensions: '9504 × 6336',
      capturedAt: 'Dec 07, 2026',
    },
    ...overrides,
  };
}

test('resolveEffectiveVerdict respects manual overrides over strictness', () => {
  const frame = makeFrame({ aiScore: 30, defects: ['blur'], manualVerdict: 'pick' });
  assert.equal(resolveEffectiveVerdict(frame, 95), 'pick');
});

test('resolveEffectiveVerdict tightens picks when strictness increases', () => {
  const borderline = makeFrame({ aiScore: 76, defects: [] });
  assert.equal(resolveEffectiveVerdict(borderline, 50), 'pick');
  assert.equal(resolveEffectiveVerdict(borderline, 95), 'review');
});

test('filterFrames collapses burst stacks to lead frame when enabled', () => {
  const frames = [
    makeFrame({ id: 'b-1', burstGroupId: 'burst-1', burstIndex: 1, aiScore: 95 }),
    makeFrame({ id: 'b-2', burstGroupId: 'burst-1', burstIndex: 2, aiScore: 42, defects: ['blink', 'duplicate'] }),
    makeFrame({ id: 'solo', burstGroupId: null, aiScore: 88 }),
  ];

  const collapsed = filterFrames(frames, {
    verdictFilter: 'all',
    defectFilters: [],
    burstGroupId: null,
    collapseBursts: true,
    searchQuery: '',
    minRating: 0,
    strictness: 65,
  });

  assert.deepEqual(
    collapsed.map((f) => f.id),
    ['b-1', 'solo'],
  );
});

test('computeShootTelemetry and groupBurstClusters summarize shoot accurately', () => {
  const shoot: ShootProject = {
    id: 's-1',
    name: 'Test Shoot',
    genre: 'portrait',
    cameraSummary: 'Sony',
    createdAt: '2026-12-07',
    strictness: 65,
    status: 'needs_review',
    sourceLabel: 'Test',
    timeSavedMinutes: 10,
    frames: [
      makeFrame({ id: '1', burstGroupId: 'g-1', aiScore: 92 }),
      makeFrame({ id: '2', burstGroupId: 'g-1', aiScore: 35, defects: ['blink', 'duplicate'] }),
      makeFrame({ id: '3', burstGroupId: null, aiScore: 65 }),
    ],
  };

  const stats = computeShootTelemetry(shoot);
  assert.equal(stats.total, 3);
  assert.equal(stats.kept, 1);
  assert.equal(stats.rejected, 1);
  assert.equal(stats.review, 1);
  assert.equal(stats.blinks, 1);

  const clusters = groupBurstClusters(shoot.frames, shoot.strictness);
  assert.equal(clusters.length, 1);
  assert.equal(clusters[0].leadFrame.id, '1');
  assert.equal(clusters[0].keeperCount, 1);
});

test('raising strictness cannot promote a verdict for any integer score or defect set', () => {
  const rank = { pick: 2, review: 1, reject: 0, unflagged: -1 };
  const flags = ['blink', 'blur', 'exposure', 'duplicate'] as const;
  for (let mask = 0; mask < 16; mask++) {
    const defects = flags.filter((_, i) => mask & (1 << i));
    for (let aiScore = 0; aiScore <= 100; aiScore++) {
      const frame = makeFrame({ aiScore, defects });
      let previous = 2;
      for (let strictness = 0; strictness <= 100; strictness++) {
        const next = rank[resolveEffectiveVerdict(frame, strictness)];
        assert.ok(next >= 0 && next <= previous);
        previous = next;
      }
    }
  }
});

test('ratings preserve explicit decisions below three and keep above that threshold', () => {
  for (const manualVerdict of [null, 'pick', 'reject', 'review', 'unflagged'] as const) {
    for (const rating of [0, 1, 2, 3, 4, 5] as const) {
      const frame = { ...makeFrame({ manualVerdict }), ...ratingPatch(rating) };
      assert.equal(frame.rating, rating);
      assert.equal(frame.manualVerdict, rating >= 3 ? 'pick' : manualVerdict);
      if (frame.manualVerdict != null) {
        for (let s = 0; s <= 100; s++) assert.equal(resolveEffectiveVerdict(frame, s), frame.manualVerdict);
      }
    }
  }
});

test('counts partition a shoot and only resolved decisions are ready', () => {
  const choices = ['pick', 'reject', 'review', 'unflagged'] as const;
  for (let code = 0; code < 256; code++) {
    const frames = Array.from({ length: 4 }, (_, i) =>
      makeFrame({ id: String(i), manualVerdict: choices[(code >> (i * 2)) & 3] }));
    const shoot: ShootProject = { id: 's', name: 'sample', genre: 'portrait', createdAt: '', strictness: 65,
      cameraSummary: '', timeSavedMinutes: 0, sourceLabel: '', status: 'needs_review', frames };
    const { kept, rejected, review, unflagged } = computeShootTelemetry(shoot);
    assert.equal(kept + rejected + review + unflagged, frames.length);
    assert.equal(reviewStatus(shoot) === 'ready_to_export',
      frames.every(f => f.manualVerdict === 'pick' || f.manualVerdict === 'reject'));
  }
});

test('contact strip matches the original ordering for all group sequences through length six', () => {
  for (let size = 0; size <= 6; size++) {
    for (let code = 0; code < 4 ** size; code++) {
      const frames = Array.from({ length: size }, (_, i) =>
        makeFrame({ id: String(i), burstGroupId: [null, 'a', 'b', 'c'][(code >> (2 * i)) & 3] }));
      const leads = frames.filter((f, i) => !f.burstGroupId ||
        frames.findIndex(g => g.burstGroupId === f.burstGroupId) === i);
      assert.deepEqual(contactFrames(frames), [...new Set([...leads, ...frames])].slice(0, 3));
    }
  }
});

test('collapsed bursts use the earliest matching frame in every permutation', () => {
  for (const a of [1, 2, 3]) for (const b of [1, 2, 3]) {
    if (a === b) continue;
    const frames = [a, b, 6 - a - b].map(burstIndex =>
      makeFrame({ burstIndex, burstGroupId: 'g', rating: burstIndex === 1 ? 0 : 3 }));
    for (const minRating of [0, 1, 4]) {
      const filtered = filterFrames(frames, { minRating, verdictFilter: 'all', defectFilters: [],
        burstGroupId: null, collapseBursts: true, searchQuery: '', strictness: 65 });
      assert.deepEqual(filtered.map(f => f.burstIndex), minRating === 4 ? [] : [minRating ? 2 : 1]);
    }
  }
});

import assert from 'node:assert/strict';
import { resolveObjectURL } from 'node:buffer';
import test from 'node:test';
import 'fake-indexeddb/auto';
import { loadImportedShoots, saveImportedShoots } from './shootLibrary.ts';
import type { ShootProject } from '../types/culling.ts';

test('photo library restores original bytes and review edits, then persists removal', async () => {
  const project: ShootProject = {
    id: 'test-project', name: 'Test roll', genre: 'balanced', cameraSummary: 'Imported photos', createdAt: '2026-12-14',
    strictness: 65, status: 'needs_review', sourceLabel: 'Local', timeSavedMinutes: 0,
    frames: [{
      id: 'test-frame', shootId: 'test-project', filename: 'test.jpg', title: 'Test',
      src: 'blob:old-page', thumbSrc: 'blob:old-page', sourceFile: new Blob([Uint8Array.of(1, 2, 3)], { type: 'image/jpeg' }),
      burstGroupId: null, aiScore: 80, sharpnessScore: 80, exposureScore: 80, expressionScore: 0,
      aiVerdict: 'pick', manualVerdict: 'review', rating: 1, defects: [], aiReason: '', swatches: [],
      exif: { camera: '', lens: '', focalLength: '', aperture: '', shutterSpeed: '', iso: 0, dimensions: '', capturedAt: '' },
    }],
  };

  await saveImportedShoots([project]);
  const [restored] = await loadImportedShoots();
  const [frame] = restored.frames;
  try {
    assert.equal(restored.id, project.id);
    assert.notEqual(frame.src, project.frames[0].src);
    assert.equal(frame.thumbSrc, frame.src);
    assert.equal(frame.manualVerdict, 'review');
    assert.equal(frame.rating, 1);
    const blob = resolveObjectURL(frame.src);
    assert.equal(blob?.type, 'image/jpeg');
    assert.deepEqual(new Uint8Array(await blob!.arrayBuffer()), Uint8Array.of(1, 2, 3));
  } finally {
    URL.revokeObjectURL(frame.src);
  }
  await saveImportedShoots([]);
  assert.deepEqual(await loadImportedShoots(), []);
});

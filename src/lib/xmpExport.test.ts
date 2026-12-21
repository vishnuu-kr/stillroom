import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { strFromU8, unzipSync } from 'fflate';
import { buildJpegArchive, buildSidecarArchive, embedJpegXmp, generateFrameXmp, generateShootCsvManifest, SidecarNameCollision } from './xmpExport.ts';
import type { PhotoFrame, ShootProject } from '../types/culling.ts';

const SAMPLE_FRAME: PhotoFrame = {
  id: 'f-1',
  shootId: 's-1',
  filename: 'A7R5_0811.ARW',
  title: 'Studio Key Portrait',
  src: '/burst/burst_01_keeper.jpg',
  thumbSrc: '/burst/burst_01_keeper.jpg',
  burstGroupId: null,
  aiScore: 96,
  sharpnessScore: 98,
  exposureScore: 94,
  expressionScore: 95,
  aiVerdict: 'pick',
  manualVerdict: null,
  rating: 5,
  defects: [],
  aiReason: 'Peak eye sharpness & calm gaze',
  swatches: ['#141414'],
  exif: {
    camera: 'Sony ILCE-7RM5',
    lens: 'FE 85mm F1.4 GM',
    focalLength: '85mm',
    aperture: 'f/1.8',
    shutterSpeed: '1/640s',
    iso: 160,
    dimensions: '9504 × 6336',
    capturedAt: 'Dec 07, 2026',
  },
};

test('generateFrameXmp emits valid Lightroom-compatible XMP metadata', () => {
  const xml = generateFrameXmp(SAMPLE_FRAME, 65);
  assert.match(xml, /rdf:about=""/);
  assert.match(xml, /xmp:Rating="5"/);
  assert.match(xml, /xmp:Label="Green"/);
  assert.match(xml, /xmpDM:pick="1"/);
  assert.match(generateFrameXmp({ ...SAMPLE_FRAME, rating: 0 }, 65), /xmp:Rating="0"/);
  assert.match(xml, /Peak eye sharpness/);
});

test('generateShootCsvManifest filters picks when requested', () => {
  const shoot: ShootProject = {
    id: 's-1',
    name: 'Test',
    genre: 'portrait',
    cameraSummary: 'Sony',
    createdAt: '2026-12-07',
    strictness: 65,
    status: 'needs_review',
    sourceLabel: 'Test',
    timeSavedMinutes: 10,
    frames: [
      SAMPLE_FRAME,
      {
        ...SAMPLE_FRAME,
        id: 'f-2',
        filename: 'A7R5_0812.ARW',
        aiScore: 30,
        rating: 0,
        defects: ['blink'],
        aiVerdict: 'reject',
      },
    ],
  };

  const csvPicks = generateShootCsvManifest(shoot, true);
  assert.match(csvPicks, /A7R5_0811\.ARW/);
  assert.doesNotMatch(csvPicks, /A7R5_0812\.ARW/);
});

test('XMP ZIP contains one correctly named sidecar per selected frame', () => {
  const secondFrame = { ...SAMPLE_FRAME, id: 'f-2', filename: 'A7R5_0812.ARW', rating: 2 as const };
  const archive = unzipSync(buildSidecarArchive([SAMPLE_FRAME, secondFrame], 65));
  assert.deepEqual(Object.keys(archive).sort(), ['A7R5_0811.xmp', 'A7R5_0812.xmp']);
  assert.match(strFromU8(archive['A7R5_0812.xmp']), /xmp:Rating="2"/);
  assert.throws(() => buildSidecarArchive([SAMPLE_FRAME, { ...secondFrame, filename: 'a7r5_0811.jpg' }], 65), SidecarNameCollision);
});

test('Lightroom JPEG ZIP preserves compressed image data and protects existing XMP', async () => {
  const jpeg = await readFile(new URL('../../public/burst/burst_01_keeper.jpg', import.meta.url));
  const frame = { ...SAMPLE_FRAME, filename: 'original.jpg', sourceFile: new Blob([jpeg]) };
  const { archive, count, skipped } = await buildJpegArchive([frame], 65);
  assert.equal(count, 1);
  assert.deepEqual(skipped, []);
  assert.ok(archive);
  const exported = unzipSync(archive)[frame.filename];
  assert.match(strFromU8(exported, true), /xmp:Rating="5"/);
  assert.match(strFromU8(exported, true), /xmpDM:pick="1"/);
  const startOfScan = Buffer.from([0xff, 0xda]);
  const rendered = Buffer.from(exported);
  assert.deepEqual(rendered.subarray(rendered.indexOf(startOfScan)), jpeg.subarray(jpeg.indexOf(startOfScan)));
  assert.throws(() => embedJpegXmp(exported, '<xmp/>'), /already contains XMP/);
  const existing = await buildJpegArchive([{ ...frame, sourceFile: new Blob([new Uint8Array(exported).buffer]) }], 65);
  assert.equal(existing.archive, null);
  assert.match(existing.skipped[0], /already contains XMP/);
});

test('sidecar collisions fail closed across extensions, case and input order', () => {
  for (const stem of ['DSC_004', 'a.b.c', 'Event 01', 'x']) {
    for (const extension of ['JPEG', 'nef', 'cr3', 'ARW']) {
      const a = { ...SAMPLE_FRAME, filename: stem + '.jpg' };
      const b = { ...SAMPLE_FRAME, id: 'b', filename: stem.toUpperCase() + '.' + extension };
      for (const frames of [[a, b], [b, a]]) {
        assert.throws(() => buildSidecarArchive(frames, 65), SidecarNameCollision);
      }
    }
  }
});

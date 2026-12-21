import { resolveEffectiveVerdict } from './cullingEngine.ts';
import type { PhotoFrame, ShootProject } from '../types/culling.ts';
import { strToU8, zipSync } from 'fflate';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function verdictToXmpLabel(verdict: ReturnType<typeof resolveEffectiveVerdict>): string {
  switch (verdict) {
    case 'pick':
      return 'Green';
    case 'review':
      return 'Yellow';
    case 'reject':
      return 'Red';
    default:
      return '';
  }
}

export function generateFrameXmp(frame: PhotoFrame, strictness: number): string {
  const verdict = resolveEffectiveVerdict(frame, strictness);
  const label = verdictToXmpLabel(verdict);
  const pickFlag = verdict === 'pick' ? 1 : verdict === 'reject' ? -1 : 0;

  return `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="StillRoom 0.1">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description
      rdf:about=""
      xmlns:xmp="http://ns.adobe.com/xap/1.0/"
      xmlns:dc="http://purl.org/dc/elements/1.1/"
      xmlns:xmpDM="http://ns.adobe.com/xmp/1.0/DynamicMedia/"
      xmp:CreatorTool="StillRoom AI Culling"
      xmp:Rating="${frame.rating}"
      xmp:Label="${escapeXml(label)}"
      xmpDM:pick="${pickFlag}">
      <dc:description>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">${escapeXml(frame.aiReason)} (AI Score ${frame.aiScore}/100)</rdf:li>
        </rdf:Alt>
      </dc:description>
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
}

export class SidecarNameCollision extends Error {}

const XMP_HEADER = strToU8('http://ns.adobe.com/xap/1.0/\0');
const EXTENDED_XMP_HEADER = strToU8('http://ns.adobe.com/xmp/extension/\0');

/** Insert a standard XMP APP1 segment without re-encoding the image or replacing metadata. */
export function embedJpegXmp(jpeg: Uint8Array, xml: string): Uint8Array {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error('Invalid JPEG');
  let offset = 2;
  while (offset + 4 <= jpeg.length) {
    const markerStart = offset;
    if (jpeg[offset++] !== 0xff) throw new Error('Invalid JPEG marker');
    while (jpeg[offset] === 0xff) offset += 1;
    const marker = jpeg[offset++];
    const size = (jpeg[offset] << 8) | jpeg[offset + 1];
    if (size < 2 || offset + size > jpeg.length) throw new Error('Invalid JPEG segment');
    if (marker === 0xe1 && [XMP_HEADER, EXTENDED_XMP_HEADER].some((header) =>
      size - 2 >= header.length && header.every((byte, i) => jpeg[offset + 2 + i] === byte),
    )) throw new Error('JPEG already contains XMP');
    if (marker === 0xda) {
      const payload = strToU8(xml);
      const length = 2 + XMP_HEADER.length + payload.length;
      if (length > 0xffff) throw new Error('XMP packet exceeds JPEG capacity');
      const result = new Uint8Array(jpeg.length + length + 2);
      result.set(jpeg.subarray(0, markerStart));
      result.set([0xff, 0xe1, length >> 8, length & 0xff], markerStart);
      result.set(XMP_HEADER, markerStart + 4);
      result.set(payload, markerStart + 4 + XMP_HEADER.length);
      result.set(jpeg.subarray(markerStart), markerStart + 2 + length);
      return result;
    }
    offset += size;
  }
  throw new Error('JPEG image data was not found');
}

export function canExportJpegCopy(frame: PhotoFrame): frame is PhotoFrame & { sourceFile: Blob } {
  return !!frame.sourceFile && /\.jpe?g$/i.test(frame.filename);
}

export async function buildJpegArchive(frames: PhotoFrame[], strictness: number) {
  const entries: Record<string, Uint8Array> = Object.create(null);
  const skipped: string[] = [];
  const names = new Set<string>();
  const candidates = frames.filter(canExportJpegCopy);
  if (candidates.reduce((sum, frame) => sum + frame.sourceFile.size, 0) > 256 * 1024 * 1024) {
    throw new Error('Choose a smaller scope. JPEG copy export is limited to 256 MB per archive.');
  }
  for (const frame of candidates) {
    const name = frame.filename.replace(/[\\/:*?"<>|]/g, '_');
    if (names.has(name.toLowerCase())) {
      skipped.push(`${frame.filename} (duplicate name)`);
      continue;
    }
    try {
      entries[name] = embedJpegXmp(new Uint8Array(await frame.sourceFile.arrayBuffer()), generateFrameXmp(frame, strictness));
      names.add(name.toLowerCase());
    } catch (error) {
      skipped.push(`${frame.filename} (${error instanceof Error ? error.message : 'unreadable JPEG'})`);
    }
  }
  const count = names.size;
  return { count, skipped, archive: count ? zipSync(entries, { level: 0 }) : null };
}

export function buildSidecarArchive(frames: PhotoFrame[], strictness: number): Uint8Array {
  const names = new Set<string>();
  const entries: Record<string, Uint8Array> = Object.create(null);
  for (const frame of frames) {
    const name = `${frame.filename.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]/g, '_')}.xmp`;
    const normalized = name.toLowerCase();
    if (names.has(normalized)) throw new SidecarNameCollision(name);
    names.add(normalized);
    entries[name] = strToU8(generateFrameXmp(frame, strictness));
  }
  return zipSync(entries, { level: 0 });
}

export function generateShootCsvManifest(shoot: ShootProject, onlyPicks: boolean): string {
  const header = [
    'filename',
    'verdict',
    'rating',
    'ai_score',
    'sharpness',
    'exposure',
    'defects',
    'burst_group',
    'camera',
    'ai_reason',
  ].join(',');

  const rows = shoot.frames
    .map((frame) => ({ frame, verdict: resolveEffectiveVerdict(frame, shoot.strictness) }))
    .filter(({ verdict }) => (onlyPicks ? verdict === 'pick' : true))
    .map(({ frame, verdict }) => {
      const cells = [
        frame.filename,
        verdict,
        String(frame.rating),
        String(frame.aiScore),
        String(frame.sharpnessScore),
        String(frame.exposureScore),
        frame.defects.join('|') || 'none',
        frame.burstGroupId ?? '',
        frame.exif.camera,
        frame.aiReason,
      ].map((cell) => `"${cell.replace(/"/g, '""')}"`);
      return cells.join(',');
    });

  return [header, ...rows].join('\n');
}

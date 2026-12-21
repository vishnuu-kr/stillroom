import type {
  CullingGenre,
  DefectFlag,
  PhotoFrame,
  ShootProject,
} from '@/types/culling';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function rgbToHex(r: number, g: number, b: number): string {
  const hex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`.toUpperCase();
}

interface ImageMetrics {
  sharpnessScore: number;
  exposureScore: number;
  swatches: string[];
  width: number;
  height: number;
  meanLuma: number;
  avgR: number;
  avgG: number;
  avgB: number;
}

async function analyzeImageFile(objectUrl: string): Promise<ImageMetrics | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const width = img.naturalWidth || 1600;
      const height = img.naturalHeight || 1067;

      try {
        const sampleW = 160;
        const sampleH = clamp(Math.round((height / width) * sampleW), 24, 240);
        const canvas = document.createElement('canvas');
        canvas.width = sampleW;
        canvas.height = sampleH;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          throw new Error('No 2D context');
        }
        ctx.drawImage(img, 0, 0, sampleW, sampleH);
        const { data } = ctx.getImageData(0, 0, sampleW, sampleH);

        const totalPixels = sampleW * sampleH;
        const lumas = new Float32Array(totalPixels);
        let lumaSum = 0;
        let clippedDark = 0;
        let clippedBright = 0;
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;

        // Quadrant averages for quick perceptual swatches
        const qR = [0, 0, 0, 0];
        const qG = [0, 0, 0, 0];
        const qB = [0, 0, 0, 0];
        const qCount = [0, 0, 0, 0];

        for (let y = 0; y < sampleH; y++) {
          for (let x = 0; x < sampleW; x++) {
            const i = y * sampleW + x;
            const p = i * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            lumas[i] = luma;
            lumaSum += luma;
            rSum += r;
            gSum += g;
            bSum += b;
            if (luma < 12) clippedDark += 1;
            if (luma > 246) clippedBright += 1;

            const q = (y >= sampleH / 2 ? 2 : 0) + (x >= sampleW / 2 ? 1 : 0);
            qR[q] += r;
            qG[q] += g;
            qB[q] += b;
            qCount[q] += 1;
          }
        }

        // Discrete Laplacian energy on center 60% crop for sharpness estimation
        let lapSum = 0;
        let lapCount = 0;
        const xStart = Math.floor(sampleW * 0.2);
        const xEnd = Math.floor(sampleW * 0.8);
        const yStart = Math.floor(sampleH * 0.2);
        const yEnd = Math.floor(sampleH * 0.8);

        for (let y = yStart; y < yEnd; y++) {
          for (let x = xStart; x < xEnd; x++) {
            const idx = y * sampleW + x;
            const lap = Math.abs(
              4 * lumas[idx] -
                lumas[idx - 1] -
                lumas[idx + 1] -
                lumas[idx - sampleW] -
                lumas[idx + sampleW],
            );
            lapSum += lap;
            lapCount += 1;
          }
        }

        const meanLap = lapCount > 0 ? lapSum / lapCount : 18;
        const sharpnessScore = Math.round(clamp((meanLap / 26) * 82 + 16, 28, 99));

        const meanLuma = lumaSum / totalPixels;
        const darkRatio = clippedDark / totalPixels;
        const brightRatio = clippedBright / totalPixels;
        const lumaPenalty = Math.abs(meanLuma - 124) * 0.34;
        const clipPenalty = (darkRatio + brightRatio) * 65;
        const exposureScore = Math.round(clamp(96 - lumaPenalty - clipPenalty, 34, 98));

        const swatches = [0, 1, 2, 3].map((q) => {
          const c = qCount[q] || 1;
          return rgbToHex(qR[q] / c, qG[q] / c, qB[q] / c);
        });

        resolve({
          sharpnessScore,
          exposureScore,
          swatches,
          width,
          height,
          meanLuma,
          avgR: rSum / totalPixels,
          avgG: gSum / totalPixels,
          avgB: bSum / totalPixels,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = objectUrl;
  });
}

export interface LocalAnalyzeProgress {
  processed: number;
  total: number;
  remaining: number;
  currentFilename: string;
}

export async function analyzeDroppedFiles(
  files: File[],
  shootName: string,
  genre: CullingGenre,
  strictness: number,
  onProgress?: (progress: LocalAnalyzeProgress) => void,
  signal?: AbortSignal,
): Promise<ShootProject | null> {
  const imageFiles = files
    .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f.name))
    .sort((a, b) => a.lastModified - b.lastModified || a.name.localeCompare(b.name));

  const shootId = `shoot-${crypto.randomUUID()}`;
  const analyzed: Array<{ file: File; url: string; metrics: ImageMetrics }> = [];

  for (let i = 0; i < imageFiles.length; i++) {
    if (signal?.aborted) {
      for (const item of analyzed) URL.revokeObjectURL(item.url);
      return null;
    }
    const file = imageFiles[i];
    const url = URL.createObjectURL(file);
    const metrics = await analyzeImageFile(url);
    if (metrics && !signal?.aborted) analyzed.push({ file, url, metrics });
    else URL.revokeObjectURL(url);
    if (signal?.aborted) {
      for (const item of analyzed) URL.revokeObjectURL(item.url);
      return null;
    }
    onProgress?.({
      processed: i + 1,
      total: imageFiles.length,
      remaining: imageFiles.length - (i + 1),
      currentFilename: file.name,
    });
  }

  // Suggest a burst only when neighboring files are close in both time and color.
  let burstCounter = 1;
  const clusterIds: Array<string | null> = new Array(analyzed.length).fill(null);

  for (let i = 1; i < analyzed.length; i++) {
    const prev = analyzed[i - 1];
    const curr = analyzed[i];
    const dt = Math.abs(curr.file.lastModified - prev.file.lastModified);
    const colorDist =
      Math.abs(curr.metrics.avgR - prev.metrics.avgR) +
      Math.abs(curr.metrics.avgG - prev.metrics.avgG) +
      Math.abs(curr.metrics.avgB - prev.metrics.avgB);

    if (dt > 0 && dt <= 6000 && colorDist < 28) {
      if (!clusterIds[i - 1]) {
        clusterIds[i - 1] = `${shootId}-burst-${burstCounter}`;
        burstCounter += 1;
      }
      clusterIds[i] = clusterIds[i - 1];
    }
  }

  // Compute burst sizes & identify sharpest lead per cluster
  const clusterGroups = new Map<string, number[]>();
  clusterIds.forEach((cid, idx) => {
    if (!cid) return;
    const arr = clusterGroups.get(cid) ?? [];
    arr.push(idx);
    clusterGroups.set(cid, arr);
  });

  const leadIndexByCluster = new Map<string, number>();
  for (const [cid, indices] of clusterGroups.entries()) {
    let bestIdx = indices[0];
    let bestScore = -1;
    for (const idx of indices) {
      const m = analyzed[idx].metrics;
      const score = m.sharpnessScore * 0.68 + m.exposureScore * 0.32;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    }
    leadIndexByCluster.set(cid, bestIdx);
  }

  const frames: PhotoFrame[] = analyzed.map(({ file, url, metrics }, idx) => {
    const cid = clusterIds[idx];
    const clusterIndices = cid ? clusterGroups.get(cid) ?? [idx] : [];
    const burstSize = clusterIndices.length;
    const burstPos = cid ? clusterIndices.indexOf(idx) + 1 : undefined;
    const isClusterLead = cid ? leadIndexByCluster.get(cid) === idx : true;

    const genreSharpWeight = genre === 'portrait' ? 0.65 : genre === 'street' ? 0.55 : 0.58;
    const expressionScore = Math.round(
      clamp((metrics.sharpnessScore * 0.55 + metrics.exposureScore * 0.45) + (isClusterLead ? 6 : -4), 35, 98),
    );
    const aiScore = Math.round(
      clamp(
        metrics.sharpnessScore * genreSharpWeight +
          metrics.exposureScore * (1 - genreSharpWeight) +
          (isClusterLead ? 4 : -6),
        22,
        99,
      ),
    );

    const defects: DefectFlag[] = [];
    if (metrics.sharpnessScore < 56) defects.push('blur');
    if (metrics.exposureScore < 54) defects.push('exposure');
    if (cid && !isClusterLead) defects.push('duplicate');

    let aiVerdict: PhotoFrame['aiVerdict'] = 'review';
    let aiReason = 'Balanced local exposure and edge detail; queued for quick look.';

    if (defects.includes('blur')) {
      aiVerdict = 'reject';
      aiReason = `Low edge sharpness (${metrics.sharpnessScore}/100) detected in center focus zone.`;
    } else if (defects.includes('duplicate')) {
      aiVerdict = 'reject';
      aiReason = `Near-duplicate in ${burstSize}-frame burst; higher sharpness found in cluster lead.`;
    } else if (aiScore >= 74) {
      aiVerdict = 'pick';
      aiReason = cid
        ? `Sharpest lead frame in ${burstSize}-frame burst (${metrics.sharpnessScore}/100 edge crispness).`
        : `High sharpness (${metrics.sharpnessScore}/100) and balanced dynamic range.`;
    }

    const baseTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');

    return {
      id: `${shootId}-f-${idx + 1}`,
      shootId,
      filename: file.name,
      title: baseTitle || `Frame ${idx + 1}`,
      src: url,
      thumbSrc: url,
      sourceFile: file,
      burstGroupId: cid,
      burstIndex: burstPos,
      burstSize: cid ? burstSize : undefined,
      aiScore,
      sharpnessScore: metrics.sharpnessScore,
      exposureScore: metrics.exposureScore,
      expressionScore,
      aiVerdict,
      manualVerdict: null,
      rating: aiVerdict === 'pick' ? 4 : 0,
      defects,
      aiReason,
      swatches: metrics.swatches,
      exif: {
        camera: 'Local Folder Import',
        lens: 'Detected via Browser',
        focalLength: '—',
        aperture: '—',
        shutterSpeed: '—',
        iso: 0,
        dimensions: `${metrics.width} × ${metrics.height}`,
        capturedAt: 'Unknown',
      },
    };
  });

  return {
    id: shootId,
    name: shootName || 'Local Folder Shoot',
    genre,
    cameraSummary: `${frames.length} local frames · Browser-analyzed`,
    createdAt: new Date().toISOString(),
    strictness,
    status: 'needs_review',
    sourceLabel: `Local Drop · ${frames.length} files`,
    timeSavedMinutes: 0,
    isSample: false,
    frames,
  };
}

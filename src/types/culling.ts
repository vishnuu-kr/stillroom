export type ThemeMode = 'light' | 'dark';

export type CullingGenre = 'balanced' | 'wedding' | 'portrait' | 'street';

export type KeymapPreset = 'lightroom' | 'fast';

export type AiVerdict = 'pick' | 'review' | 'reject' | 'unflagged';

export type DefectFlag = 'blink' | 'blur' | 'duplicate' | 'exposure';

export type ViewerMode = 'grid' | 'loupe' | 'compare';

export type VerdictFilter = 'all' | 'pick' | 'review' | 'reject' | 'unflagged';

export interface ExifData {
  camera: string;
  lens: string;
  focalLength: string;
  aperture: string;
  shutterSpeed: string;
  iso: number;
  dimensions: string;
  capturedAt: string;
}

export interface FaceCropRegion {
  /** Normalized 0..100 percentages for the subject face/eye crop preview */
  x: number;
  y: number;
  scale: number;
  eyesOpen: boolean;
  expressionLabel: string;
}

export interface PhotoFrame {
  id: string;
  shootId: string;
  filename: string;
  title: string;
  src: string;
  thumbSrc: string;
  /** Original imported photo. Persisted in IndexedDB, never in localStorage. */
  sourceFile?: Blob;
  burstGroupId: string | null;
  burstIndex?: number;
  burstSize?: number;
  /** Composite AI score 0..100 */
  aiScore: number;
  /** Eye / edge sharpness 0..100 */
  sharpnessScore: number;
  /** Exposure & dynamic range balance 0..100 */
  exposureScore: number;
  /** Composition & expression confidence 0..100 */
  expressionScore: number;
  aiVerdict: AiVerdict;
  /** User manual override; when null, falls back to computed verdict at current strictness */
  manualVerdict: AiVerdict | null;
  rating: 0 | 1 | 2 | 3 | 4 | 5;
  defects: DefectFlag[];
  aiReason: string;
  swatches: string[];
  exif: ExifData;
  faceCrop?: FaceCropRegion;
}

export type ShootStatus = 'needs_review' | 'ready_to_export' | 'exported';

export interface ShootProject {
  id: string;
  name: string;
  genre: CullingGenre;
  cameraSummary: string;
  createdAt: string;
  strictness: number; // 0..100
  status: ShootStatus;
  sourceLabel: string;
  timeSavedMinutes: number;
  isSample?: boolean;
  frames: PhotoFrame[];
}

export type StudioGoal = 'culling' | 'delivery' | 'business' | 'all';

export interface AppSettings {
  theme: ThemeMode;
  photographerName: string;
  primaryGoal?: StudioGoal;
  shutterSound: boolean;
  defaultGenre: CullingGenre;
  defaultStrictness: number;
  keymap: KeymapPreset;
  autoAdvance: boolean;
  showFocusBoxes: boolean;
  onboardingCompleted: boolean;
}

export interface ShootTelemetry {
  total: number;
  kept: number;
  review: number;
  rejected: number;
  unflagged: number;
  stackedDuplicates: number;
  blinks: number;
  blurs: number;
  exposures: number;
}

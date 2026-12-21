import { useCallback, useEffect, useRef, useState } from 'react';
import { SAMPLE_SHOOTS } from '@/data/sampleShoots';
import { loadImportedShoots, saveImportedShoots } from '@/lib/shootLibrary';
import type {
  AiVerdict,
  AppSettings,
  PhotoFrame,
  ShootProject,
  ShootStatus,
  ThemeMode,
} from '@/types/culling';

const SETTINGS_STORAGE_KEY = 'stillroom_settings_v2';
const THEME_STORAGE_KEY = 'stillroom_theme_v2';
const OVERRIDES_STORAGE_KEY = 'stillroom_overrides_v2';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  photographerName: 'Studio',
  primaryGoal: 'all',
  shutterSound: false,
  defaultGenre: 'balanced',
  defaultStrictness: 65,
  keymap: 'lightroom',
  autoAdvance: true,
  showFocusBoxes: true,
  onboardingCompleted: false,
};

interface PersistedFrameOverrides {
  manualVerdict?: AiVerdict | null;
  rating?: 0 | 1 | 2 | 3 | 4 | 5;
}

type OverridesByShoot = Record<string, Record<string, PersistedFrameOverrides>>;
type StatusByShoot = Record<string, { status: ShootStatus; strictness: number }>;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<T>) };
  } catch {
    return fallback;
  }
}

function readRawJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export interface UndoEntry {
  shootId: string;
  frameId: string;
  prevVerdict: AiVerdict | null;
  prevRating: 0 | 1 | 2 | 3 | 4 | 5;
}

function patchFrame(shoots: ShootProject[], shootId: string, frameId: string, patch: Partial<Pick<PhotoFrame, 'manualVerdict' | 'rating'>>) {
  return shoots.map((shoot) => shoot.id === shootId
    ? { ...shoot, frames: shoot.frames.map((frame) => frame.id === frameId ? { ...frame, ...patch } : frame) }
    : shoot);
}

export function useStillRoomStore() {
  const [settings, setSettings] = useState<AppSettings>(() =>
    readJson<AppSettings>(SETTINGS_STORAGE_KEY, DEFAULT_SETTINGS),
  );

  const [{ shoots, undoStack }, setHistory] = useState<{ shoots: ShootProject[]; undoStack: UndoEntry[] }>(() => {
    const savedOverrides = readRawJson<OverridesByShoot>(OVERRIDES_STORAGE_KEY, {});
    const savedShootMeta = readRawJson<StatusByShoot>('stillroom_beta_shoot_meta_v1', {});

    const sampleShoots = SAMPLE_SHOOTS.map((shoot) => {
      const meta = savedShootMeta[shoot.id];
      const frameMap = savedOverrides[shoot.id] ?? {};
      return {
        ...shoot,
        status: meta?.status ?? shoot.status,
        strictness: meta?.strictness ?? shoot.strictness,
        frames: shoot.frames.map((frame) => {
          const ov = frameMap[frame.id];
          if (!ov) return frame;
          return {
            ...frame,
            manualVerdict: ov.manualVerdict !== undefined ? ov.manualVerdict : frame.manualVerdict,
            rating: ov.rating !== undefined ? ov.rating : frame.rating,
          };
        }),
      };
    });
    return { shoots: sampleShoots, undoStack: [] };
  });

  const setShoots = useCallback((update: (previous: ShootProject[]) => ShootProject[]) => {
    setHistory((previous) => ({ ...previous, shoots: update(previous.shoots) }));
  }, []);
  const [libraryStatus, setLibraryStatus] = useState<'loading' | 'ready' | 'saving' | 'unavailable' | 'error'>('loading');
  const [libraryLoaded, setLibraryLoaded] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const lastImports = useRef<ShootProject[] | null>(null);
  const writeQueue = useRef(Promise.resolve());
  const retryPhotoSave = () => {
    lastImports.current = null;
    setRetryCount((count) => count + 1);
  };

  useEffect(() => {
    let active = true;
    void loadImportedShoots().then((imports) => {
      if (!active) {
        for (const shoot of imports) for (const frame of shoot.frames) URL.revokeObjectURL(frame.src);
        return;
      }
      lastImports.current = imports;
      setShoots((previous) => [...imports, ...previous]);
      setLibraryLoaded(true);
      setLibraryStatus('ready');
    }).catch(() => { if (active) setLibraryStatus('unavailable'); });
    return () => { active = false; };
  }, [setShoots]);

  useEffect(() => {
    if (!libraryLoaded) return;
    const imports = shoots.filter((shoot) => !shoot.isSample);
    const previous = lastImports.current;
    if (previous && imports.length === previous.length && imports.every((shoot, index) => shoot === previous[index])) return;
    lastImports.current = imports;
    setLibraryStatus('saving');
    let current = true;
    writeQueue.current = writeQueue.current.catch(() => {}).then(() => saveImportedShoots(imports));
    void writeQueue.current.then(() => { if (current) setLibraryStatus('ready'); }, () => {
      if (current) setLibraryStatus('error');
    });
    return () => { current = false; };
  }, [libraryLoaded, retryCount, shoots]);

  useEffect(() => {
    applyThemeToDocument(settings.theme);
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  // Persist overrides & shoot meta for sample shoots
  useEffect(() => {
    const overrides: OverridesByShoot = {};
    const shootMeta: StatusByShoot = {};
    for (const shoot of shoots) {
      if (!shoot.isSample) continue;
      shootMeta[shoot.id] = { status: shoot.status, strictness: shoot.strictness };
      const frameMap: Record<string, PersistedFrameOverrides> = {};
      for (const frame of shoot.frames) {
        {
          frameMap[frame.id] = {
            manualVerdict: frame.manualVerdict,
            rating: frame.rating,
          };
        }
      }
      if (Object.keys(frameMap).length > 0) {
        overrides[shoot.id] = frameMap;
      }
    }
    try {
      window.localStorage.setItem(OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
      window.localStorage.setItem('stillroom_beta_shoot_meta_v1', JSON.stringify(shootMeta));
    } catch {
      // Ignore storage quota errors
    }
  }, [shoots]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const addShoot = useCallback((shoot: ShootProject) => {
    setShoots((prev) => [shoot, ...prev]);
  }, [setShoots]);

  const deleteShoot = useCallback((shootId: string) => {
    setHistory((previous) => ({
      shoots: previous.shoots.filter((shoot) => shoot.id !== shootId),
      undoStack: previous.undoStack.filter((entry) => entry.shootId !== shootId),
    }));
  }, []);

  const updateShootMeta = useCallback(
    (shootId: string, patch: Partial<Pick<ShootProject, 'strictness' | 'status' | 'name' | 'genre'>>) => {
      setShoots((prev) =>
        prev.map((shoot) => (shoot.id === shootId ? { ...shoot, ...patch } : shoot)),
      );
    },
    [setShoots],
  );

  const resetShootOverrides = useCallback((shootId: string) => {
    setShoots((prev) =>
      prev.map((shoot) =>
        shoot.id === shootId
          ? {
              ...shoot,
              status: 'needs_review',
              frames: shoot.frames.map((frame) => ({
                ...frame,
                manualVerdict: null,
                rating: frame.aiVerdict === 'pick' ? 4 : 0,
              })),
            }
          : shoot,
      ),
    );
  }, [setShoots]);

  const updateFrame = useCallback(
    (
      shootId: string,
      frameId: string,
      patch: Partial<Pick<PhotoFrame, 'manualVerdict' | 'rating'>>,
    ) => {
      setHistory((previous) => {
        const frame = previous.shoots.find((shoot) => shoot.id === shootId)?.frames.find((item) => item.id === frameId);
        if (!frame) return previous;
        return {
          shoots: patchFrame(previous.shoots, shootId, frameId, patch),
          undoStack: [...previous.undoStack.slice(-29), { shootId, frameId, prevVerdict: frame.manualVerdict, prevRating: frame.rating }],
        };
      });
    },
    [],
  );

  const undoLastFrameEdit = useCallback((shootId: string) => {
    setHistory((previous) => {
      let index = previous.undoStack.length - 1;
      while (index >= 0 && previous.undoStack[index].shootId !== shootId) index -= 1;
      if (index === -1) return previous;
      const entry = previous.undoStack[index];
      return {
        shoots: patchFrame(previous.shoots, entry.shootId, entry.frameId, { manualVerdict: entry.prevVerdict, rating: entry.prevRating }),
        undoStack: previous.undoStack.filter((_, offset) => offset !== index),
      };
    });
  }, []);

  return {
    settings,
    shoots,
    undoStack,
    libraryStatus,
    retryPhotoSave,
    updateSettings,
    addShoot,
    deleteShoot,
    updateShootMeta,
    resetShootOverrides,
    updateFrame,
    undoLastFrameEdit,
  };
}

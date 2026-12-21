import {
  ArrowLeft,
  ArrowUpRight,
  Briefcase,
  Camera,
  Columns,
  Command,
  House,
  Images,
  Lightning,
  MagnifyingGlass,
  Moon,
  SlidersHorizontal,
  SpeakerHigh,
  SpeakerSlash,
  Square,
  Stack,
  SquaresFour,
  Sun,
} from '@phosphor-icons/react';
import { BrandMark } from '@/components/layout/BrandMark';
import { GlassTabs } from '@/components/liquid-glass';
import { playShutterClick } from '@/lib/shutterAudio';
import type { ShootProject, ThemeMode, ViewerMode } from '@/types/culling';
import type { StudioPillar } from '@/types/studio';

export type DashboardFilter = 'all' | 'needs_review' | 'ready_to_export' | 'exported';

const WORKSPACE_NAV = [
  { id: 'home', label: 'Overview', short: 'Home', Icon: House },
  { id: 'culling', label: 'Shoot library', short: 'Shoots', Icon: Stack },
  { id: 'delivery', label: 'Delivery', short: 'Delivery', Icon: Images },
  { id: 'studio', label: 'Studio', short: 'Studio', Icon: Camera },
  { id: 'business', label: 'Business', short: 'Business', Icon: Briefcase },
  { id: 'automations', label: 'Automations', short: 'Rules', Icon: Lightning },
] as const satisfies ReadonlyArray<{ id: StudioPillar; label: string; short: string; Icon: typeof House }>;

interface TopNavChromeProps {
  mode: 'dashboard' | 'culling';
  activePillar?: StudioPillar;
  theme: ThemeMode;
  shutterSound: boolean;
  activeShoot?: ShootProject | null;
  photographerName?: string;
  keptCount?: number;
  totalCount?: number;
  viewerMode?: ViewerMode;
  onChangePillar?: (pillar: StudioPillar) => void;
  onChangeTheme: (next: ThemeMode) => void;
  onToggleSound: () => void;
  onChangeViewerMode?: (mode: ViewerMode) => void;
  onBackToHub?: () => void;
  onOpenCommandPalette: () => void;
  onOpenSettings: () => void;
  onOpenExport?: () => void;
}

export function TopNavChrome({
  mode,
  activePillar = 'culling',
  theme,
  shutterSound,
  activeShoot,
  photographerName = 'Studio',
  keptCount = 0,
  totalCount = 0,
  viewerMode = 'loupe',
  onChangePillar,
  onChangeTheme,
  onToggleSound,
  onChangeViewerMode,
  onBackToHub,
  onOpenCommandPalette,
  onOpenSettings,
  onOpenExport,
}: TopNavChromeProps) {
  const isDark = theme === 'dark';

  const toggleTheme = () => {
    const next: ThemeMode = isDark ? 'light' : 'dark';
    if (shutterSound) playShutterClick('soft');
    onChangeTheme(next);
  };

  if (mode === 'culling' && activeShoot) {
    return (
      <header className="workspace-review-nav sticky top-0 z-30 min-h-13 border-b px-3 sm:px-5 flex items-center justify-between gap-3">
        {/* Left: Back + Brand + Shoot Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackToHub}
            aria-label="Back to Projects"
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#F1F1EE] dark:bg-white/[0.07] border border-black/[0.06] dark:border-white/[0.1] px-3 text-[12px] font-semibold text-[#111214] dark:text-[#F5F5F4] hover:bg-black/[0.06] dark:hover:bg-white/[0.12] transition-colors shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" weight="bold" aria-hidden="true" />
            <span className="hidden sm:inline">Shoots</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <BrandMark size="xs" className="hidden sm:inline-flex" />
            <h1 className="truncate text-[13.5px] font-bold tracking-[-0.015em] text-[#111214] dark:text-[#F5F5F4]">
              {activeShoot.name}
            </h1>
          </div>
        </div>

        {/* Center: View Mode GlassTabs */}
        <div className="flex items-center shrink-0">
          {onChangeViewerMode && (
            <GlassTabs
              aria-label="Culling stage view"
              size="sm"
              value={viewerMode}
              onValueChange={(v) => {
                if (shutterSound) playShutterClick('soft');
                onChangeViewerMode(v as ViewerMode);
              }}
              highlightClassName="bg-white dark:bg-[#232732] shadow-xs"
              className="bg-[#EFEFEA] dark:bg-[#191C22]"
              options={[
                {
                  value: 'grid',
                  'aria-label': 'Grid',
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <SquaresFour className="h-3.5 w-3.5" weight={viewerMode === 'grid' ? 'fill' : 'regular'} aria-hidden="true" />
                      <span className="hidden sm:inline">Grid</span>
                      <span className="font-mono text-[10px] opacity-45 hidden md:inline">G</span>
                    </span>
                  ),
                },
                {
                  value: 'loupe',
                  'aria-label': 'Loupe',
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <Square className="h-3.5 w-3.5" weight={viewerMode === 'loupe' ? 'fill' : 'regular'} aria-hidden="true" />
                      <span className="hidden sm:inline">Loupe</span>
                      <span className="font-mono text-[10px] opacity-45 hidden md:inline">E</span>
                    </span>
                  ),
                },
                {
                  value: 'compare',
                  'aria-label': 'Compare',
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <Columns className="h-3.5 w-3.5" weight={viewerMode === 'compare' ? 'fill' : 'regular'} aria-hidden="true" />
                      <span className="hidden sm:inline">Compare</span>
                      <span className="font-mono text-[10px] opacity-45 hidden md:inline">C</span>
                    </span>
                  ),
                },
              ]}
            />
          )}
        </div>

        {/* Right: Picked count, Utilities, Export */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {keptCount}/{totalCount} picked
          </span>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="Command Palette (⌘K)"
            className="hidden md:inline-flex h-8 items-center gap-1 rounded-full bg-[#F1F1EE] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.1] px-2.5 font-mono text-[11px] text-[#555860] dark:text-zinc-300 hover:bg-black/[0.06] transition-colors"
          >
            <Command className="h-3 w-3" aria-hidden="true" />
            <span>K</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Switch to Archival Daylight' : 'Switch to Darkroom'}
            aria-label={isDark ? 'Switch to Archival Daylight' : 'Switch to Darkroom'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F1EE] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.1] text-[#111214] dark:text-[#F5F5F4] hover:bg-black/[0.06] transition-colors"
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Preferences & Shortcuts (?)"
            aria-label="Preferences and shortcuts"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F1EE] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.1] text-[#111214] dark:text-[#F5F5F4] hover:bg-black/[0.06] transition-colors"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-3.5 text-[12px] font-semibold hover:opacity-90 transition-opacity"
          >
            <span>Export</span>
            <ArrowUpRight className="h-3.5 w-3.5" weight="bold" aria-hidden="true" />
          </button>
        </div>
      </header>
    );
  }

  const soundLabel = shutterSound ? 'Mute shutter feedback' : 'Enable shutter feedback';
  const themeLabel = isDark ? 'Switch to Archival Daylight' : 'Switch to Darkroom';

  return (
    <header className="legacy-topbar">
      <button type="button" className="legacy-brand" onClick={() => onChangePillar?.('home')} aria-label="Stillroom home">
        <BrandMark size="sm" />
        <span>StillRoom</span>
        <small>STUDIO OS</small>
      </button>
      <nav className="legacy-nav" aria-label="Studio workspace navigation">
        {WORKSPACE_NAV.map(({ id, label }) => (
          <button key={id} type="button" aria-current={activePillar === id ? 'page' : undefined} onClick={() => onChangePillar?.(id)}>
            {id === 'home' ? 'Home' : label}
          </button>
        ))}
      </nav>
      <div className="legacy-actions">
        <button type="button" onClick={onOpenCommandPalette} aria-label="Command palette"><Command size={15} /> <span>K</span></button>
        <button type="button" onClick={onToggleSound} aria-label={soundLabel}>{shutterSound ? <SpeakerHigh size={16} /> : <SpeakerSlash size={16} />}</button>
        <button type="button" onClick={toggleTheme} aria-label={themeLabel}>{isDark ? <Sun size={16} /> : <Moon size={16} />}</button>
        <button type="button" className="legacy-user" onClick={onOpenSettings}><span>{(photographerName.trim() || 'S').charAt(0).toUpperCase()}</span> {photographerName.trim() || 'Studio'}</button>
      </div>
    </header>
  );
}

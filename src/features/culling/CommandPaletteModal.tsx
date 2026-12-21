import { WorkspaceModal } from '@/components/layout/WorkspaceModal';
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Command,
  FolderOpen,
  MagnifyingGlass,
  Moon,
  Sparkle,
  Sun,
} from '@phosphor-icons/react';
import { EASE_EDITORIAL } from '@/components/effects/MotionPrimitives';
import type { ShootProject, ThemeMode, VerdictFilter } from '@/types/culling';
import type { StudioPillar } from '@/types/studio';

interface CommandPaletteModalProps {
  open: boolean;
  shoots: ShootProject[];
  inCullingRoom: boolean;
  onClose: () => void;
  onOpenShoot: (shootId: string) => void;
  onNavigatePillar?: (pillar: StudioPillar) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onQuickFilterVerdict?: (verdict: VerdictFilter) => void;
  onOpenExport?: () => void;
  onReplayOnboarding: () => void;
}

export function CommandPaletteModal({
  open,
  shoots,
  inCullingRoom,
  onClose,
  onOpenShoot,
  onNavigatePillar,
  onChangeTheme,
  onQuickFilterVerdict,
  onOpenExport,
  onReplayOnboarding,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const actions = useMemo(() => {
    const list: Array<{
      id: string;
      group: string;
      label: string;
      hint: string;
      icon: typeof Command;
      run: () => void;
    }> = [];

    if (onNavigatePillar) {
      list.push(
        { id: 'nav-home', group: 'Workspace', label: 'Go to Home Overview', hint: 'Home', icon: ArrowRight, run: () => onNavigatePillar('home') },
        { id: 'nav-culling', group: 'Workspace', label: 'Go to AI Culling Hub', hint: 'Culling', icon: ArrowRight, run: () => onNavigatePillar('culling') },
        { id: 'nav-delivery', group: 'Workspace', label: 'Client Galleries, Face Match & Print Store', hint: 'Delivery', icon: ArrowRight, run: () => onNavigatePillar('delivery') },
        { id: 'nav-studio', group: 'Workspace', label: 'Digital Albums, Invitations & Portfolio', hint: 'Studio', icon: ArrowRight, run: () => onNavigatePillar('studio') },
        { id: 'nav-business', group: 'Workspace', label: 'CRM Leads, Quotes, Contracts & Crew', hint: 'Business', icon: ArrowRight, run: () => onNavigatePillar('business') },
        { id: 'nav-automations', group: 'Workspace', label: 'Workflows & Color Presets', hint: 'Automations', icon: ArrowRight, run: () => onNavigatePillar('automations') },
      );
    }

    if (inCullingRoom && onQuickFilterVerdict) {
      list.push(
        {
          id: 'filter-pick',
          group: 'Culling Room',
          label: 'Show Picked frames only',
          hint: 'Filter',
          icon: Sparkle,
          run: () => onQuickFilterVerdict('pick'),
        },
        {
          id: 'filter-review',
          group: 'Culling Room',
          label: 'Jump to Review frames',
          hint: 'Filter',
          icon: Sparkle,
          run: () => onQuickFilterVerdict('review'),
        },
        {
          id: 'filter-all',
          group: 'Culling Room',
          label: 'Show All Frames',
          hint: 'Reset',
          icon: Sparkle,
          run: () => onQuickFilterVerdict('all'),
        },
      );
      if (onOpenExport) {
        list.push({
          id: 'export-xmp',
          group: 'Culling Room',
          label: 'Export Picks & .XMP Sidecars',
          hint: 'Handoff',
          icon: ArrowRight,
          run: onOpenExport,
        });
      }
    }

    for (const shoot of shoots) {
      list.push({
        id: `shoot-${shoot.id}`,
        group: 'Shoots',
        label: `Open ${shoot.name}`,
        hint: `${shoot.frames.length} frames`,
        icon: FolderOpen,
        run: () => onOpenShoot(shoot.id),
      });
    }

    list.push(
      {
        id: 'theme-light',
        group: 'Appearance',
        label: 'Switch to Archival Daylight',
        hint: '#F8F8F6',
        icon: Sun,
        run: () => onChangeTheme('light'),
      },
      {
        id: 'theme-dark',
        group: 'Appearance',
        label: 'Switch to Studio Darkroom',
        hint: '#0B0C0E',
        icon: Moon,
        run: () => onChangeTheme('dark'),
      },
      {
        id: 'replay-tour',
        group: 'App',
        label: 'Replay Setup Tour',
        hint: '3 steps',
        icon: Command,
        run: onReplayOnboarding,
      },
    );

    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q),
    );
  }, [shoots, inCullingRoom, query, onNavigatePillar, onQuickFilterVerdict, onOpenExport, onOpenShoot, onChangeTheme, onReplayOnboarding]);

  return (
    <AnimatePresence>
      {open && (
        <WorkspaceModal label="Command palette" onClose={onClose} top>
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ duration: 0.18, ease: EASE_EDITORIAL }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[560px] overflow-hidden rounded-[24px] border border-black/[0.08] dark:border-white/[0.12] bg-white dark:bg-[#131519] shadow-[0_28px_80px_rgba(0,0,0,0.28)]"
          >
            <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08]">
              <MagnifyingGlass className="h-4 w-4 text-[#787C86]" aria-hidden="true" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to shoot, filter picks, switch theme…"
                className="flex-1 bg-transparent text-[14px] outline-none placeholder:text-[#787C86]"
              />
              <span className="kbd-cap">ESC</span>
            </div>

            <div className="max-h-[360px] overflow-y-auto still-scrollbar p-2 space-y-0.5">
              {actions.length === 0 ? (
                <p className="p-6 text-center text-[13px] text-[#787C86]">
                  No matching commands or shoots.
                </p>
              ) : (
                actions.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        item.run();
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13px] hover:bg-[#F1F1EE] dark:hover:bg-white/[0.07] transition-colors"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-3.5 w-3.5 opacity-70 shrink-0" aria-hidden="true" />
                        <span className="font-medium truncate">{item.label}</span>
                      </span>
                      <span className="font-mono text-[10.5px] text-[#787C86] shrink-0">
                        {item.hint}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </WorkspaceModal>
      )}
    </AnimatePresence>
  );
}

import { WorkspaceModal } from '@/components/layout/WorkspaceModal';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowCounterClockwise, Keyboard, Moon, Sun, X } from '@phosphor-icons/react';
import { EASE_EDITORIAL } from '@/components/effects/MotionPrimitives';
import type { AppSettings, ThemeMode } from '@/types/culling';

interface SettingsModalProps {
  open: boolean;
  initialTab: 'preferences' | 'shortcuts';
  settings: AppSettings;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onReplayOnboarding: () => void;
}

const SHORTCUTS = [
  { keys: ['P'], action: 'Mark current frame as Pick' },
  { keys: ['X'], action: 'Reject current frame' },
  { keys: ['U'], action: 'Reset flag to Review' },
  { keys: ['1–5'], action: 'Assign 1 to 5 star rating' },
  { keys: ['←', '→'], action: 'Navigate previous / next frame' },
  { keys: ['G'], action: 'Switch to Contact Grid view' },
  { keys: ['E'], action: 'Switch to Optical Loupe view' },
  { keys: ['C'], action: 'Switch to 2-Up Burst Compare view' },
  { keys: ['Z'], action: 'Toggle 2× cursor magnifier in Loupe' },
  { keys: ['Space'], action: 'Toggle Burst Stack collapse / expand' },
  { keys: ['⌘Z'], action: 'Undo last pick / reject / star change' },
  { keys: ['⌘K'], action: 'Open Command Palette' },
];

export function SettingsModal({
  open,
  initialTab,
  settings,
  onClose,
  onUpdateSettings,
  onReplayOnboarding,
}: SettingsModalProps) {
  if (!open) return null;

  return (
    <AnimatePresence>
      <WorkspaceModal label="StillRoom preferences and shortcuts" onClose={onClose}>
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 8 }}
          transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[600px] max-h-[88vh] overflow-y-auto still-scrollbar rounded-[26px] border border-black/[0.08] dark:border-white/[0.12] bg-white dark:bg-[#131519] shadow-[0_32px_90px_rgba(0,0,0,0.3)]"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              <Keyboard className="h-4.5 w-4.5 text-[#111214] dark:text-[#F5F5F4]" aria-hidden="true" />
              <h2 className="text-[17px] font-bold tracking-[-0.02em]">
                {initialTab === 'shortcuts' ? 'Keyboard Shortcuts' : 'Studio Preferences'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black/[0.08] dark:border-white/[0.12] hover:bg-black/[0.04]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            <div>
              <label
                htmlFor="settings-studio-name"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#787C86] mb-2"
              >
                Studio Name
              </label>
              <input
                id="settings-studio-name"
                type="text"
                value={settings.photographerName}
                onChange={(e) => onUpdateSettings({ photographerName: e.target.value })}
                placeholder="Studio or photographer name"
                className="w-full rounded-xl border border-black/[0.09] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-white/[0.04] px-3.5 py-2.5 text-[13.5px] font-semibold outline-none focus:ring-2 focus:ring-[#0284C7]/35"
              />
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#787C86] mb-2.5">
                Appearance &amp; Optics
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    { id: 'light', label: 'Archival Daylight', icon: Sun },
                    { id: 'dark', label: 'Studio Darkroom', icon: Moon },
                  ] as Array<{ id: ThemeMode; label: string; icon: typeof Sun }>
                ).map((item) => {
                  const Icon = item.icon;
                  const active = settings.theme === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onUpdateSettings({ theme: item.id })}
                      className={`flex items-center justify-center gap-2 rounded-full border py-2.5 text-[12.5px] font-semibold transition-colors ${
                        active
                          ? 'bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] border-transparent'
                          : 'border-black/[0.08] dark:border-white/[0.1] hover:bg-black/[0.03]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" weight="bold" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex items-center justify-between rounded-2xl border border-black/[0.08] dark:border-white/[0.09] px-4 py-2.5 text-[12.5px] font-semibold cursor-pointer">
                  <span>Auto-Advance after rating</span>
                  <input
                    type="checkbox"
                    checked={settings.autoAdvance}
                    onChange={(e) => onUpdateSettings({ autoAdvance: e.target.checked })}
                    className="accent-[#111214] dark:accent-white"
                  />
                </label>

                <label className="flex items-center justify-between rounded-2xl border border-black/[0.08] dark:border-white/[0.09] px-4 py-2.5 text-[12.5px] font-semibold cursor-pointer">
                  <span>AI Eye Focus Reticle</span>
                  <input
                    type="checkbox"
                    checked={settings.showFocusBoxes}
                    onChange={(e) => onUpdateSettings({ showFocusBoxes: e.target.checked })}
                    className="accent-[#111214] dark:accent-white"
                  />
                </label>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#787C86] mb-2.5">
                Culling Room Hotkeys
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#F8F8F6] dark:bg-white/[0.03] p-4">
                {SHORTCUTS.map((row) => (
                  <div key={row.action} className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="text-[#555860] dark:text-zinc-300">{row.action}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      {row.keys.map((k) => (
                        <span key={k} className="kbd-cap">
                          {k}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReplayOnboarding();
                }}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#555860] dark:text-zinc-300 hover:underline"
              >
                <ArrowCounterClockwise className="h-3.5 w-3.5" />
                <span>Replay Setup Tour</span>
              </button>
              <span className="font-mono text-[11px] text-[#787C86]">StillRoom v0.1</span>
            </div>
          </div>
        </motion.div>
      </WorkspaceModal>
    </AnimatePresence>
  );
}

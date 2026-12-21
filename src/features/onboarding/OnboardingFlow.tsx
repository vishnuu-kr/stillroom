import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  Briefcase,
  CaretLeft,
  Check,
  Eye,
  FolderOpen,
  Images,
  ScanSmiley,
  ShieldCheck,
  Sparkle,
  SpeakerHigh,
} from '@phosphor-icons/react';
import { EASE_EDITORIAL } from '@/components/effects/MotionPrimitives';
import { BrandMark } from '@/components/layout/BrandMark';
import { playShutterClick } from '@/lib/shutterAudio';
import type { AppSettings, CullingGenre, StudioGoal } from '@/types/culling';

interface OnboardingFlowProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onCompleteWithDemo: (shootId: string) => void;
  onImportFiles: (files: File[], shootName: string, genre: CullingGenre, strictness: number) => void;
  onSkipToHub: () => void;
}

interface BurstFrameDemo {
  id: string;
  src: string;
  filename: string;
  shortFlag: string;
  detail: string;
  sharpness: number;
  status: 'pick' | 'review' | 'reject';
}

const BURST_FRAMES: BurstFrameDemo[] = [
  {
    id: '1',
    src: '/burst/burst_01_keeper.jpg',
    filename: 'A7R5_0811.ARW',
    shortFlag: 'Pick 98%',
    detail: 'Crisp iris catchlight & natural expression selected as burst lead.',
    sharpness: 98,
    status: 'pick',
  },
  {
    id: '2',
    src: '/burst/burst_02_blink.jpg',
    filename: 'A7R5_0812.ARW',
    shortFlag: 'Blink',
    detail: 'Eyes closed (+0.12s after lead frame). Auto-rejected.',
    sharpness: 84,
    status: 'reject',
  },
  {
    id: '3',
    src: '/burst/burst_03_blur.jpg',
    filename: 'A7R5_0813.ARW',
    shortFlag: 'Blur',
    detail: 'Micro-motion blur detected across eyelashes (31% sharp).',
    sharpness: 31,
    status: 'reject',
  },
  {
    id: '4',
    src: '/burst/burst_04_glance.jpg',
    filename: 'A7R5_0814.ARW',
    shortFlag: 'Glance',
    detail: 'Sharp focus (89%), subject glancing away from camera.',
    sharpness: 89,
    status: 'review',
  },
  {
    id: '5',
    src: '/burst/burst_05_near_dup.jpg',
    filename: 'A7R5_0815.ARW',
    shortFlag: 'Dupe',
    detail: '96% pose match to A7R5_0811. Stacked behind burst lead.',
    sharpness: 91,
    status: 'reject',
  },
];

const FOCUS_OPTIONS: Array<{
  id: StudioGoal;
  title: string;
  summary: string;
  deckName: string;
  icon: typeof Sparkle;
}> = [
  {
    id: 'culling',
    title: 'AI Culling',
    summary: 'Isolate sharp keepers and fold burst duplicates locally',
    deckName: 'Darkroom Culling',
    icon: Sparkle,
  },
  {
    id: 'delivery',
    title: 'Client Galleries',
    summary: 'Explore local gallery and proofing previews',
    deckName: 'Client Delivery',
    icon: ScanSmiley,
  },
  {
    id: 'business',
    title: 'CRM & Quotes',
    summary: 'Lead pipeline, itemized estimates, and e-sign agreements',
    deckName: 'Studio Ledger',
    icon: Briefcase,
  },
  {
    id: 'all',
    title: 'Complete Studio',
    summary: 'Culling, galleries, albums, and studio billing in one place',
    deckName: 'Full Studio Workspace',
    icon: Images,
  },
];

const GENRE_OPTIONS: Array<{ id: CullingGenre; label: string; rule: string }> = [
  { id: 'wedding', label: 'Wedding', rule: 'Prioritizes smiling faces & eyes' },
  { id: 'portrait', label: 'Portrait', rule: 'Strict iris sharpness focus' },
  { id: 'street', label: 'Street', rule: 'Preserves moody tonal contrast' },
  { id: 'balanced', label: 'Editorial', rule: 'Balanced sharpness & exposure' },
];

export function OnboardingFlow({
  settings,
  onUpdateSettings,
  onCompleteWithDemo,
  onImportFiles,
  onSkipToHub,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [ahaCulled, setAhaCulled] = useState(false);
  const [inspectedBurstId, setInspectedBurstId] = useState<string>('1');
  const [clientWork, setClientWork] = useState(true);
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedGoal = settings.primaryGoal ?? 'all';
  const goalMeta = FOCUS_OPTIONS.find((g) => g.id === selectedGoal) ?? FOCUS_OPTIONS[3];
  const genreMeta = GENRE_OPTIONS.find((g) => g.id === settings.defaultGenre) ?? GENRE_OPTIONS[3];
  const studioName = settings.photographerName.trim() || 'Studio';
  const inspectedFrame = BURST_FRAMES.find((f) => f.id === inspectedBurstId) ?? BURST_FRAMES[0];

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const firstPath = (files[0] as File & { webkitRelativePath?: string }).webkitRelativePath;
    const folderName = firstPath?.includes('/') ? firstPath.split('/')[0] : 'Imported Shoot';
    onImportFiles(files, folderName, settings.defaultGenre, settings.defaultStrictness);
  };

  const goTo = (next: 0 | 1 | 2) => {
    if (settings.shutterSound) playShutterClick('soft');
    setStep(next);
  };

  return (
    <div className="min-h-dvh workspace-intro flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-[920px] soft-card rounded-[28px] overflow-hidden">
        {/* Precision Studio Header Bar */}
        <div className="px-4 sm:px-8 h-15 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-3">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => goTo((step - 1) as 0 | 1 | 2)}
                aria-label="Previous step"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F1EE] dark:bg-white/[0.08] text-[#111214] dark:text-[#F5F5F4] hover:bg-black/[0.08] transition-colors"
              >
                <CaretLeft className="h-4 w-4" weight="bold" />
              </button>
            ) : (
              <BrandMark size="sm" />
            )}
            <span className="text-[14.5px] font-bold tracking-[-0.02em] text-[#111214] dark:text-[#F5F5F4]">
              StillRoom
            </span>
          </div>

          {/* Calm 3-Step Indicator */}
          <div className="hidden sm:flex items-center gap-1.5" aria-label="Onboarding progress">
            {[
              { idx: 0 as const, label: '1. Optical Culling' },
              { idx: 1 as const, label: '2. Studio Profile' },
              { idx: 2 as const, label: '3. Launch' },
            ].map((item) => {
              const active = step === item.idx;
              const passed = step > item.idx;
              return (
                <button
                  key={item.idx}
                  type="button"
                  onClick={() => goTo(item.idx)}
                  aria-current={active ? 'step' : undefined}
                  className={`rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214]'
                      : passed
                        ? 'text-[#111214] dark:text-[#F5F5F4] bg-[#F1F1EE] dark:bg-white/[0.08]'
                        : 'text-[#787C86] dark:text-zinc-500'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <span className="setup-step-count sm:hidden" aria-label={`Setup step ${step + 1} of 3`}>{step + 1} / 3</span>

          <button
            type="button"
            onClick={onSkipToHub}
            className="text-[12px] font-semibold text-[#555860] dark:text-zinc-400 hover:text-[#111214] dark:hover:text-white transition-colors"
          >
            Skip setup
          </button>
        </div>

        {/* Step Content */}
        <div className="p-6 sm:p-8">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp,.avif"
            onChange={(e) => { handleFilesSelected(e.target.files); e.currentTarget.value = ''; }}
            className="hidden"
          />
          <AnimatePresence mode="wait">
            {/* STEP 0: Instant Live Burst Culling Aha! */}
            {step === 0 && (
              <motion.div
                key="ob-step-0"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center"
              >
                <div className="lg:col-span-5 space-y-5">
                  <div>
                    <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] leading-[1.1] text-[#111214] dark:text-[#F5F5F4]">
                      Start with a shoot.
                    </h1>
                    <p className="mt-3 text-[14px] leading-[1.58] text-[#555860] dark:text-zinc-400">
                      Import your photos for a local sharpness and exposure review, or open the sample roll to try the workspace.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="workspace-primary app-primary"
                    >
                      <span>Import photos</span>
                      <ArrowRight className="h-4 w-4" weight="bold" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onCompleteWithDemo('shoot-portrait-burst')}
                      className="inline-flex h-11 items-center rounded-full border border-black/[0.1] dark:border-white/[0.14] px-5 text-[13px] font-semibold text-[#111214] dark:text-[#F5F5F4] hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors"
                    >
                      Open sample roll
                    </button>
                  </div>
                  <button type="button" onClick={() => goTo(1)} className="font-semibold text-sm text-sky-800 dark:text-sky-200 underline underline-offset-4">Configure studio</button>

                  <div className="pt-2 flex items-center gap-2 text-[12px] text-[#787C86] dark:text-zinc-400">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" weight="fill" />
                    <span>100% local processing · Zero RAW cloud uploads</span>
                  </div>
                </div>

                {/* Interactive Optical Contact Sheet */}
                <div className="lg:col-span-7 studio-well rounded-[22px] p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-[#111214] dark:text-[#F5F5F4] truncate">
                        {ahaCulled
                          ? 'Peak frame surfaced in 0.4s'
                          : '5-frame rapid portrait burst'}
                      </p>
                      <p className="text-[11.5px] text-[#555860] dark:text-zinc-400 truncate">
                        {ahaCulled
                          ? '~1.8 hrs saved at wedding scale — tap any frame to inspect'
                          : 'Run the local pass to isolate the single crisp keeper.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (settings.shutterSound) playShutterClick('shutter');
                        setAhaCulled((v) => !v);
                        setInspectedBurstId('1');
                      }}
                      className={`shrink-0 inline-flex h-8.5 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold transition-colors ${
                        ahaCulled
                          ? 'bg-white dark:bg-[#131519] text-[#111214] dark:text-white border border-black/[0.1] dark:border-white/[0.12]'
                          : 'bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214]'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" weight="bold" />
                      <span>{ahaCulled ? 'Reset burst' : 'Run AI focus pass'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {BURST_FRAMES.map((item) => {
                      const isPick = item.status === 'pick';
                      const isSelected = inspectedBurstId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (!ahaCulled) setAhaCulled(true);
                            setInspectedBurstId(item.id);
                          }}
                          className={`group relative aspect-[3/4] overflow-hidden rounded-xl border text-left transition-all duration-300 ${
                            ahaCulled
                              ? isPick
                                ? 'ring-2 ring-emerald-500 border-transparent scale-[1.02]'
                                : isSelected
                                  ? 'ring-2 ring-[#111214] dark:ring-white border-transparent'
                                  : 'opacity-70 border-black/10 dark:border-white/10 hover:opacity-100'
                              : 'border-black/10 dark:border-white/10 hover:border-black/25'
                          }`}
                        >
                          <img src={item.src} alt={item.shortFlag} className="h-full w-full object-cover" />
                          {ahaCulled && (
                            <span
                              className={`absolute bottom-1.5 left-1.5 right-1.5 rounded-md px-1.5 py-0.5 text-center font-mono text-[9.5px] font-semibold truncate shadow-sm ${
                                isPick
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-[#111214]/90 text-white'
                              }`}
                            >
                              {item.shortFlag}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Live Telemetry Readout for Selected Burst Frame */}
                  <div className="rounded-xl bg-white dark:bg-[#131519] border border-black/[0.06] dark:border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-semibold text-[#111214] dark:text-[#F5F5F4]">
                        {inspectedFrame.filename} · Sharpness {inspectedFrame.sharpness}%
                      </p>
                      <p className="text-[12px] text-[#555860] dark:text-zinc-400 truncate">
                        {inspectedFrame.detail}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        inspectedFrame.status === 'pick'
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                          : inspectedFrame.status === 'review'
                            ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                            : 'bg-rose-500/12 text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {inspectedFrame.status}
                    </span>
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 1: Studio Identity + Live Workspace Preview */}
            {step === 1 && (
              <motion.div
                key="ob-step-1"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch"
              >
                <div className="lg:col-span-7 space-y-5">
                  <div>
                    <h2 className="text-[22px] sm:text-[24px] font-bold tracking-[-0.025em] text-[#111214] dark:text-[#F5F5F4]">
                      Tailor your studio workspace
                    </h2>
                    <p className="mt-1 text-[13px] text-[#555860] dark:text-zinc-400">
                      Your studio name powers client galleries, watermarks, and quotes across StillRoom.
                    </p>
                  </div>

                  {/* Studio Name + Mode */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="ob-studio-name"
                        className="block text-[11.5px] font-semibold text-[#555860] dark:text-zinc-400 mb-1.5"
                      >
                        Studio or Photographer Name
                      </label>
                      <input
                        id="ob-studio-name"
                        type="text"
                        value={settings.photographerName}
                        onChange={(e) => onUpdateSettings({ photographerName: e.target.value })}
                        placeholder="e.g. Atelier Kapoor"
                        className="w-full h-10 rounded-xl border border-black/[0.1] dark:border-white/[0.14] bg-[#F8F8F6] dark:bg-[#181A20] px-3.5 text-[13.5px] font-semibold text-[#111214] dark:text-[#F5F5F4] outline-none focus:ring-2 focus:ring-[#0284C7]/35"
                      />
                    </div>

                    <div>
                      <span className="block text-[11.5px] font-semibold text-[#555860] dark:text-zinc-400 mb-1.5">
                        Primary Use
                      </span>
                      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F1F1EE] dark:bg-[#181A20]">
                        <button
                          type="button"
                          onClick={() => setClientWork(true)}
                          className={`h-8 rounded-lg text-[12px] font-semibold transition-colors ${
                            clientWork
                              ? 'bg-white dark:bg-[#262932] text-[#111214] dark:text-white shadow-xs'
                              : 'text-[#555860] dark:text-zinc-400'
                          }`}
                        >
                          Client Shoots
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setClientWork(false);
                            onUpdateSettings({ primaryGoal: 'culling' });
                          }}
                          className={`h-8 rounded-lg text-[12px] font-semibold transition-colors ${
                            !clientWork
                              ? 'bg-white dark:bg-[#262932] text-[#111214] dark:text-white shadow-xs'
                              : 'text-[#555860] dark:text-zinc-400'
                          }`}
                        >
                          Personal Archive
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Workflow Focus */}
                  <div>
                    <span className="block text-[11.5px] font-semibold text-[#555860] dark:text-zinc-400 mb-2">
                      Primary Workflow Priority
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {FOCUS_OPTIONS.map((goal) => {
                        const active = selectedGoal === goal.id;
                        const GIcon = goal.icon;
                        return (
                          <button
                            key={goal.id}
                            type="button"
                            onClick={() => {
                              if (settings.shutterSound) playShutterClick('soft');
                              onUpdateSettings({ primaryGoal: goal.id });
                            }}
                            className={`rounded-2xl border p-3 text-left transition-all flex items-start gap-3 ${
                              active
                                ? 'bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] border-transparent'
                                : 'bg-[#F8F8F6] dark:bg-white/[0.03] text-[#111214] dark:text-[#F5F5F4] border-black/[0.07] dark:border-white/[0.09] hover:border-black/20'
                            }`}
                          >
                            <GIcon
                              className={`h-4 w-4 mt-0.5 shrink-0 ${
                                active ? 'text-sky-400 dark:text-sky-600' : 'text-[#0284C7]'
                              }`}
                              weight="duotone"
                            />
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-bold">{goal.title}</p>
                              <p
                                className={`text-[11px] mt-0.5 leading-snug ${
                                  active ? 'text-zinc-300 dark:text-zinc-600' : 'text-[#555860] dark:text-zinc-400'
                                }`}
                              >
                                {goal.summary}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Shoot Focus Genre */}
                  <div>
                    <span className="block text-[11.5px] font-semibold text-[#555860] dark:text-zinc-400 mb-2">
                      Default AI Culling Preset
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {GENRE_OPTIONS.map((g) => {
                        const active = settings.defaultGenre === g.id;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => onUpdateSettings({ defaultGenre: g.id })}
                            className={`h-9 rounded-full px-3 text-[12px] font-semibold truncate border transition-colors ${
                              active
                                ? 'bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] border-transparent'
                                : 'bg-white dark:bg-white/[0.04] text-[#111214] dark:text-[#F5F5F4] border-black/[0.08] dark:border-white/[0.1] hover:border-black/25'
                            }`}
                          >
                            {g.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Live Personalized Studio Card Preview */}
                <div className="lg:col-span-5 studio-well rounded-[22px] p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <span className="text-[11px] font-semibold text-[#787C86] dark:text-zinc-400">
                      Live Brand Preview
                    </span>

                    <div className="rounded-2xl bg-white dark:bg-[#131519] border border-black/[0.07] dark:border-white/[0.09] overflow-hidden shadow-xs">
                      <div className="relative aspect-[16/9] overflow-hidden bg-black/10">
                        <img
                          src="/gallery/koma_11.webp"
                          alt="Studio exhibition preview"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/55 backdrop-blur-sm px-2 py-0.5 font-mono text-[9.5px] font-semibold text-white">
                          {studioName.toUpperCase()} © 2026
                        </span>
                      </div>
                      <div className="p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-bold text-[#111214] dark:text-[#F5F5F4] truncate">
                            {studioName} Client Portal
                          </span>
                          <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                            Calibrated
                          </span>
                        </div>
                        <dl className="space-y-1 text-[11.5px] pt-1 border-t border-black/[0.05] dark:border-white/[0.07]">
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#787C86]">Priority</dt>
                            <dd className="font-semibold text-[#111214] dark:text-[#F5F5F4]">
                              {goalMeta.deckName}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#787C86]">AI Preset</dt>
                            <dd className="font-semibold text-[#111214] dark:text-[#F5F5F4]">
                              {genreMeta.label}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#787C86]">Rule</dt>
                            <dd className="text-[#555860] dark:text-zinc-300 truncate">{genreMeta.rule}</dd>
                          </div>
                        </dl>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => goTo(2)}
                    className="w-full h-11 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" weight="bold" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 2: Tactile Calibration & Immediate Launch */}
            {step === 2 && (
              <motion.div
                key="ob-step-2"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
                className="max-w-[640px] mx-auto space-y-6 py-2"
              >
                <div className="text-center space-y-2">
                  <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214]">
                    <Check className="h-5 w-5" weight="bold" />
                  </div>
                  <h2 className="text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] text-[#111214] dark:text-[#F5F5F4]">
                    {studioName} is ready
                  </h2>
                  <p className="text-[13.5px] text-[#555860] dark:text-zinc-400">
                    Configured for {genreMeta.label.toLowerCase()} workflows with {goalMeta.deckName.toLowerCase()} prioritized.
                  </p>
                </div>

                {/* Tactile Controls */}
                <div className="studio-well rounded-[20px] p-4 space-y-3">
                  <div className="rounded-xl bg-white dark:bg-[#131519] border border-black/[0.06] dark:border-white/[0.08] px-4 py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <SpeakerHigh className="h-4.5 w-4.5 text-[#0284C7] shrink-0" weight="duotone" />
                      <div>
                        <p className="text-[13px] font-semibold text-[#111214] dark:text-[#F5F5F4]">
                          Shutter sound &amp; auto-advance
                        </p>
                        <p className="text-[11.5px] text-[#555860] dark:text-zinc-400">
                          Step to the next frame right after pressing Pick (P) or Reject (X).
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.shutterSound}
                      onClick={() => {
                        const next = !settings.shutterSound;
                        if (next) playShutterClick('shutter');
                        onUpdateSettings({ shutterSound: next, autoAdvance: next });
                      }}
                      className={`h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors ${
                        settings.shutterSound ? 'bg-[#111214] dark:bg-emerald-500' : 'bg-black/15 dark:bg-white/15'
                      }`}
                    >
                      <span
                        className={`block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                          settings.shutterSound ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="rounded-xl bg-white dark:bg-[#131519] border border-black/[0.06] dark:border-white/[0.08] px-4 py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Bell className="h-4.5 w-4.5 text-amber-600 dark:text-amber-400 shrink-0" weight="duotone" />
                      <div>
                        <p className="text-[13px] font-semibold text-[#111214] dark:text-[#F5F5F4]">
                          Client proofing &amp; quote updates
                        </p>
                        <p className="text-[11.5px] text-[#555860] dark:text-zinc-400">
                          Surface shortlists, album comments, and pending agreements on Home.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={alertsEnabled}
                      onClick={() => setAlertsEnabled((v) => !v)}
                      className={`h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors ${
                        alertsEnabled ? 'bg-[#111214] dark:bg-emerald-500' : 'bg-black/15 dark:bg-white/15'
                      }`}
                    >
                      <span
                        className={`block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                          alertsEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Launchpad */}
                <div className="space-y-2.5">

                  <button
                    type="button"
                    onClick={onSkipToHub}
                    className="w-full h-11.5 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] text-[14px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                  >
                    <span>Open {studioName} Home</span>
                    <ArrowRight className="h-4 w-4" weight="bold" />
                  </button>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => onCompleteWithDemo('shoot-portrait-burst')}
                      className="h-10 rounded-full border border-black/[0.1] dark:border-white/[0.14] bg-white dark:bg-white/[0.04] text-[#111214] dark:text-[#F5F5F4] text-[12.5px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-black/[0.03] dark:hover:bg-white/[0.08] transition-colors"
                    >
                      <Sparkle className="h-4 w-4 text-[#0284C7]" weight="duotone" />
                      <span>Try Portrait Culling Demo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="h-10 rounded-full border border-black/[0.1] dark:border-white/[0.14] bg-white dark:bg-white/[0.04] text-[#555860] dark:text-zinc-300 text-[12.5px] font-semibold inline-flex items-center justify-center gap-2 hover:text-[#111214] dark:hover:text-white transition-colors"
                    >
                      <FolderOpen className="h-4 w-4" weight="duotone" />
                      <span>Import Local Photos</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { GlassStyles } from '@/components/liquid-glass';
import { TopNavChrome, type DashboardFilter } from '@/components/layout/TopNavChrome';
import { CommandPaletteModal } from '@/features/culling/CommandPaletteModal';
import { CullingWorkspace } from '@/features/culling/CullingWorkspace';
import { ExportModal } from '@/features/culling/ExportModal';
import { SettingsModal } from '@/features/culling/SettingsModal';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { LiveSortingTheater, type LiveSortState } from '@/features/dashboard/LiveSortingTheater';
import { HomeStudioView } from '@/features/home/HomeStudioView';
import { OnboardingFlow } from '@/features/onboarding/OnboardingFlow';
import { computeShootTelemetry } from '@/lib/cullingEngine';
import { analyzeDroppedFiles, type LocalAnalyzeProgress } from '@/lib/localAnalyzer';
import { playShutterClick } from '@/lib/shutterAudio';
import { useStillRoomStore } from '@/state/useStillRoomStore';
import { useStudioStore } from '@/state/useStudioStore';
import type { CullingGenre, ShootProject, VerdictFilter, ViewerMode } from '@/types/culling';
import type { StudioPillar } from '@/types/studio';

const DeliveryPillarView = lazy(() => import('@/features/delivery/DeliveryPillarView').then((module) => ({ default: module.DeliveryPillarView })));
const StudioPillarView = lazy(() => import('@/features/studio/StudioPillarView').then((module) => ({ default: module.StudioPillarView })));
const BusinessPillarView = lazy(() => import('@/features/business/BusinessPillarView').then((module) => ({ default: module.BusinessPillarView })));
const AutomationsView = lazy(() => import('@/features/automations/AutomationsView').then((module) => ({ default: module.AutomationsView })));

export default function App() {
  const {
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
  } = useStillRoomStore();

  const studio = useStudioStore();
  const galleries = useMemo(() => studio.galleries.map((gallery) => {
    if (!gallery.coverSrc.startsWith('blob:')) return gallery;
    const shoot = shoots.find((item) => item.id === gallery.shootId);
    const frame = shoot?.frames.find((item) => item.id === gallery.frameIds[0]);
    return { ...gallery, coverSrc: frame?.thumbSrc ?? '/brand-mark.webp' };
  }), [shoots, studio.galleries]);
  const [activePillar, setActivePillar] = useState<StudioPillar>('home');
  const [activeShootId, setActiveShootId] = useState<string | null>(null);
  const [dashboardFilter, setDashboardFilter] = useState<DashboardFilter>('all');
  const [viewerMode, setViewerMode] = useState<ViewerMode>('loupe');
  const [verdictFilter, setVerdictFilter] = useState<VerdictFilter>('all');
  const [analyzingProgress, setAnalyzingProgress] = useState<LocalAnalyzeProgress | null>(null);
  const [importNotice, setImportNotice] = useState('');
  const [liveSortState, setLiveSortState] = useState<LiveSortState | null>(null);
  const [pendingSortedShootId, setPendingSortedShootId] = useState<string | null>(null);
  const importAbortRef = useRef<AbortController | null>(null);

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [exportShootId, setExportShootId] = useState<string | null>(null);
  const [settingsModal, setSettingsModal] = useState<{
    open: boolean;
    tab: 'preferences' | 'shortcuts';
  }>({ open: false, tab: 'preferences' });

  const activeShoot = useMemo(
    () => shoots.find((s) => s.id === activeShootId) ?? null,
    [shoots, activeShootId],
  );

  const activeShootTelemetry = useMemo(
    () => (activeShoot ? computeShootTelemetry(activeShoot) : null),
    [activeShoot],
  );

  const exportShoot = useMemo(
    () => shoots.find((s) => s.id === exportShootId) ?? null,
    [shoots, exportShootId],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        setSettingsModal({ open: true, tab: 'shortcuts' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const playLiveSortAnimation = useCallback(
    async (shoot: ShootProject, signal: AbortSignal) => {
      const total = shoot.frames.length;
      const stepDelay = total <= 14 ? 170 : total <= 40 ? 75 : 24;
      setPendingSortedShootId(shoot.id);
      setLiveSortState({
        shootName: shoot.name,
        total,
        processed: 0,
        currentFilename: shoot.frames[0]?.filename ?? '',
        incomingFrames: [...shoot.frames],
        sortedFrames: [],
        strictness: shoot.strictness,
        isComplete: false,
      });

      for (let i = 0; i < total; i++) {
        if (signal.aborted) return;
        const frame = shoot.frames[i];
        await new Promise((r) => window.setTimeout(r, stepDelay));
        if (signal.aborted) return;
        if (settings.shutterSound && i % 2 === 0) {
          playShutterClick('soft');
        }
        setLiveSortState((prev) =>
          prev
            ? {
                ...prev,
                processed: i + 1,
                currentFilename: frame.filename,
                incomingFrames: shoot.frames.slice(i + 1),
                sortedFrames: [...prev.sortedFrames, frame],
                isComplete: i + 1 === total,
              }
            : null,
        );
      }
      if (settings.shutterSound) {
        playShutterClick('shutter');
      }
    },
    [settings.shutterSound],
  );

  const handleImportFiles = useCallback(
    async (files: File[], shootName: string, genre: CullingGenre, strictness: number) => {
      if (files.length === 0) return;
      if (libraryStatus === 'loading' || libraryStatus === 'unavailable') {
        setImportNotice('The photo library is unavailable. Reload Stillroom and try again.');
        return;
      }
      setImportNotice('');
      importAbortRef.current?.abort();
      const controller = new AbortController();
      importAbortRef.current = controller;

      setAnalyzingProgress({
        processed: 0,
        total: files.length,
        remaining: files.length,
        currentFilename: files[0].name,
      });

      try {
        const created = await analyzeDroppedFiles(files, shootName, genre, strictness, (progress) => {
          if (!controller.signal.aborted) setAnalyzingProgress(progress);
        }, controller.signal);
        if (controller.signal.aborted) return;
        if (!created?.frames.length) {
          setImportNotice('No readable photos were found. Choose JPEG, PNG, WebP or AVIF files.');
          return;
        }
        const skipped = files.length - created.frames.length;
        if (skipped) setImportNotice(`Imported ${created.frames.length} photos. Skipped ${skipped} unsupported or unreadable files.`);
        addShoot(created);
        updateSettings({ onboardingCompleted: true });
        setActivePillar('culling');
        setActiveShootId(created.id);
        setVerdictFilter('all');
        setViewerMode('loupe');
      } catch {
        if (!controller.signal.aborted) setImportNotice('Import failed. Try again with a smaller group of photos.');
      } finally {
        if (importAbortRef.current === controller) {
          setAnalyzingProgress(null);
          importAbortRef.current = null;
        }
      }
    },
    [addShoot, libraryStatus, updateSettings],
  );

  const handleRunLiveDemoSort = useCallback(
    async (shootId: string) => {
      const target = shoots.find((s) => s.id === shootId);
      if (!target) return;
      importAbortRef.current?.abort();
      const controller = new AbortController();
      importAbortRef.current = controller;
      await playLiveSortAnimation(target, controller.signal);
      if (importAbortRef.current === controller) {
        importAbortRef.current = null;
      }
    },
    [shoots, playLiveSortAnimation],
  );

  const handleCancelImport = useCallback(() => {
    importAbortRef.current?.abort();
    importAbortRef.current = null;
    setAnalyzingProgress(null);
    setLiveSortState(null);
    setPendingSortedShootId(null);
  }, []);

  const handleOpenShoot = useCallback((shootId: string) => {
    setActiveShootId(shootId);
    setVerdictFilter('all');
    setViewerMode('loupe');
  }, []);

  const handleReplayOnboarding = useCallback(() => {
    setActiveShootId(null);
    updateSettings({ onboardingCompleted: false });
  }, [updateSettings]);

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-dvh stillroom-app">
      <GlassStyles />
      {importNotice && <div role="status" className="workspace-notice">{importNotice}<button onClick={() => setImportNotice('')}>Dismiss</button></div>}
      {libraryStatus === 'saving' && <div role="status" className="workspace-notice">Saving photo library…</div>}
      {studio.studioSaveFailed && <div role="alert" className="workspace-notice">Studio changes could not be saved on this device.</div>}
      {!settings.onboardingCompleted && analyzingProgress && (
        <div className="workspace-notice">
          <span role="status">Reading photos: {analyzingProgress.processed} of {analyzingProgress.total}</span>
          <button type="button" onClick={handleCancelImport}>Cancel import</button>
        </div>
      )}
      {libraryStatus === 'unavailable' && <div role="alert" className="workspace-notice">The local photo library could not be opened. Reload Stillroom to reconnect.</div>}
      {libraryStatus === 'error' && <div role="alert" className="workspace-notice">Photo changes are still in memory. Keep Stillroom open and retry saving.<button type="button" onClick={retryPhotoSave}>Retry save</button></div>}

      {!settings.onboardingCompleted ? (
        <OnboardingFlow
          settings={settings}
          onUpdateSettings={updateSettings}
          onCompleteWithDemo={(shootId) => {
            updateSettings({ onboardingCompleted: true });
            handleOpenShoot(shootId);
          }}
          onImportFiles={(files, name, genre, strictness) => {
            void handleImportFiles(files, name, genre, strictness);
          }}
          onSkipToHub={() => updateSettings({ onboardingCompleted: true })}
        />
      ) : (
        <div className={activeShoot ? 'app-review-shell' : 'app-shell'}>
          <TopNavChrome
            mode={activeShoot ? 'culling' : 'dashboard'}
            activePillar={activePillar}
            theme={settings.theme}
            shutterSound={settings.shutterSound}
            activeShoot={activeShoot}
            photographerName={settings.photographerName}
            keptCount={activeShootTelemetry?.kept ?? 0}
            totalCount={activeShootTelemetry?.total ?? 0}
            viewerMode={viewerMode}
            onChangePillar={setActivePillar}
            onChangeTheme={(theme) => updateSettings({ theme })}
            onToggleSound={() => updateSettings({ shutterSound: !settings.shutterSound })}
            onChangeViewerMode={setViewerMode}
            onBackToHub={() => setActiveShootId(null)}
            onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            onOpenSettings={() => setSettingsModal({ open: true, tab: 'preferences' })}
            onOpenExport={() => {
              if (activeShoot) setExportShootId(activeShoot.id);
            }}
          />

          <div className="app-view">
          <Suspense fallback={<div role="status" className="workspace-notice">Opening workspace…</div>}>
          {activeShoot ? (
            <CullingWorkspace
              key={activeShoot.id}
              shoot={activeShoot}
              settings={settings}
              viewerMode={viewerMode}
              verdictFilter={verdictFilter}
              undoCount={undoStack.filter((entry) => entry.shootId === activeShoot.id).length}
              onChangeViewerMode={setViewerMode}
              onChangeVerdictFilter={setVerdictFilter}
              onUpdateSettings={updateSettings}
              onUpdateShootStrictness={(strictness) =>
                updateShootMeta(activeShoot.id, { strictness })
              }
              onResetShootOverrides={() => resetShootOverrides(activeShoot.id)}
              onUpdateFrame={(frameId, patch) =>
                updateFrame(activeShoot.id, frameId, patch)
              }
              onUndo={() => undoLastFrameEdit(activeShoot.id)}
            />
          ) : activePillar === 'home' ? (
            <HomeStudioView
              photographerName={settings.photographerName}
              shoots={shoots}
              galleries={galleries}
              onNavigatePillar={setActivePillar}
              onOpenShoot={handleOpenShoot}
              onImportFiles={(files, name, genre, strictness) => {
                void handleImportFiles(files, name, genre, strictness);
              }}
            />
          ) : activePillar === 'delivery' ? (
            <DeliveryPillarView
              studioName={settings.photographerName}
              shoots={shoots}
              galleries={galleries}
              faceClusters={studio.faceClusters}
              printProducts={studio.printProducts}
              watermarkPresets={studio.watermarkPresets}
              transferJobs={studio.transferJobs}
              onCreateGallery={studio.createGalleryFromShoot}
              onUpdateGallery={studio.updateGallery}
              onRenameFaceCluster={studio.renameFaceCluster}
              onTogglePrintProduct={studio.togglePrintProductActive}
              onUpdatePrintPrice={studio.updatePrintProductPrice}
              onAddTransferJob={studio.addTransferJob}
            />
          ) : activePillar === 'studio' ? (
            <StudioPillarView
              studioName={settings.photographerName}
              shoots={shoots}
              galleries={galleries}
              albums={studio.albums}
              invitations={studio.invitations}
              portfolio={studio.portfolio}
              bookingSlots={studio.bookingSlots}
              onUpdateAlbum={studio.updateAlbum}
              onUpdateInvitation={studio.updateInvitation}
              onUpdatePortfolio={studio.updatePortfolio}
              onReserveSlot={studio.reserveBookingSlot}
            />
          ) : activePillar === 'business' ? (
            <BusinessPillarView
              studioName={settings.photographerName}
              leads={studio.leads}
              quotations={studio.quotations}
              contracts={studio.contracts}
              staff={studio.staff}
              onMoveLeadStage={studio.moveLeadStage}
              onAddLead={studio.addLead}
              onUpdateQuotation={studio.updateQuotation}
              onSignContract={studio.signContract}
              onToggleStaffPermission={studio.toggleStaffPermission}
            />
          ) : activePillar === 'automations' ? (
            <AutomationsView
              workflows={studio.workflows}
              colorPresets={studio.colorPresets}
              galleries={galleries}
              sampleFrames={[
                shoots[0]?.frames[0],
                shoots[1]?.frames[0],
                shoots[2]?.frames[0],
              ].filter((f): f is NonNullable<typeof f> => Boolean(f))}
              onToggleWorkflow={studio.toggleWorkflowRule}
            />
          ) : (
            <DashboardView
              shoots={shoots}
              filter={dashboardFilter}
              defaultGenre={settings.defaultGenre}
              defaultStrictness={settings.defaultStrictness}
              analyzingProgress={analyzingProgress}
              studioPulse={{
                proofingCount: studio.galleries.filter((g) => g.status === 'proofing').length,
                upcomingBookingsCount: studio.bookingSlots.length,
                openQuotesCount: studio.quotations.filter((q) => q.status !== 'accepted').length,
                onJumpPillar: setActivePillar,
              }}
              onChangeFilter={setDashboardFilter}
              onOpenShoot={handleOpenShoot}
              onRunDemoSort={(id) => {
                void handleRunLiveDemoSort(id);
              }}
              onDeleteShoot={(shootId) => {
                if (studio.galleries.some((gallery) => gallery.shootId === shootId)) {
                  setImportNotice('This shoot is used by a local gallery. Its photos were kept to preserve the gallery.');
                  return;
                }
                deleteShoot(shootId);
              }}
              onImportFiles={(files, name, genre, strictness) => {
                void handleImportFiles(files, name, genre, strictness);
              }}
              onCancelImport={handleCancelImport}
              onOpenExport={(shootId) => setExportShootId(shootId)}
              onReplayOnboarding={handleReplayOnboarding}
            />
          )}
          </Suspense>
          </div>
        </div>
      )}

      <CommandPaletteModal
        open={commandPaletteOpen}
        shoots={shoots}
        inCullingRoom={Boolean(activeShoot)}
        onClose={() => setCommandPaletteOpen(false)}
        onOpenShoot={handleOpenShoot}
        onNavigatePillar={(pillar) => {
          setActiveShootId(null);
          setActivePillar(pillar);
        }}
        onChangeTheme={(theme) => updateSettings({ theme })}
        onQuickFilterVerdict={(v) => setVerdictFilter(v)}
        onOpenExport={() => {
          if (activeShoot) setExportShootId(activeShoot.id);
        }}
        onReplayOnboarding={handleReplayOnboarding}
      />

      <ExportModal
        key={exportShoot?.id ?? 'closed'}
        shoot={exportShoot}
        onClose={() => setExportShootId(null)}
        onMarkExported={(shootId) => updateShootMeta(shootId, { status: 'exported' })}
        onPublishToGallery={(shoot, frameIds) => {
          studio.createGalleryFromShoot(shoot, {
            title: `${shoot.name} · Client Gallery`,
            clientName: 'Client preview',
            pinCode: '',
            selectionLimit: Math.max(10, frameIds.length),
            allowRawSelection: true,
            frameIds,
          });
          setActiveShootId(null);
          setActivePillar('delivery');
        }}
      />

      <SettingsModal
        open={settingsModal.open}
        initialTab={settingsModal.tab}
        settings={settings}
        onClose={() => setSettingsModal((prev) => ({ ...prev, open: false }))}
        onUpdateSettings={updateSettings}
        onReplayOnboarding={handleReplayOnboarding}
      />

      <LiveSortingTheater
        state={liveSortState}
        onCancel={handleCancelImport}
        onEnterRoom={() => {
          const targetId = pendingSortedShootId;
          setLiveSortState(null);
          setPendingSortedShootId(null);
          if (targetId) handleOpenShoot(targetId);
        }}
      />
    </div>
    </MotionConfig>
  );
}

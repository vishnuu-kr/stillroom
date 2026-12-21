import {usePreview} from '@/prototype/preview';
import { useMemo, useState } from 'react';
import { GlassTabs } from '@/components/liquid-glass';
import { QrShareModal } from '@/features/delivery/QrShareModal';
import { BookingCalendarView } from '@/features/studio/BookingCalendarView';
import { DigitalAlbumsView } from '@/features/studio/DigitalAlbumsView';
import { InvitationsView } from '@/features/studio/InvitationsView';
import { PortfolioBuilderView } from '@/features/studio/PortfolioBuilderView';
import { ShotListGearView } from '@/features/studio/ShotListGearView';
import type { ShootProject } from '@/types/culling';
import type {
  BookingSlot,
  ClientGallery,
  DigitalAlbum,
  DigitalInvitation,
  PortfolioConfig,
  StudioSubTab,
} from '@/types/studio';

interface StudioPillarViewProps {
  studioName?: string;
  shoots: ShootProject[];
  galleries: ClientGallery[];
  albums: DigitalAlbum[];
  invitations: DigitalInvitation[];
  portfolio: PortfolioConfig;
  bookingSlots: BookingSlot[];
  onUpdateAlbum: (albumId: string, patch: Partial<DigitalAlbum>) => void;
  onUpdateInvitation: (inviteId: string, patch: Partial<DigitalInvitation>) => void;
  onUpdatePortfolio: (patch: Partial<PortfolioConfig>) => void;
  onReserveSlot: (slotId: string, clientName: string) => void;
}

export function StudioPillarView({
  studioName = 'StillRoom',
  shoots,
  galleries,
  albums,
  invitations,
  portfolio,
  bookingSlots,
  onUpdateAlbum,
  onUpdateInvitation,
  onUpdatePortfolio,
  onReserveSlot,
}: StudioPillarViewProps) {
  const preview=usePreview();
  const [subTab, setSubTab] = useState<StudioSubTab>((preview?.tab as StudioSubTab) || 'albums');
  const [qrModal, setQrModal] = useState<{ open: boolean; title: string; url: string }>({
    open: false,
    title: '',
    url: '',
  });

  const allFrames = useMemo(() => shoots.flatMap((s) => s.frames), [shoots]);

  return (
    <main className="legacy-module-page mx-auto max-w-[1140px] px-4 sm:px-6 pt-7 pb-16 space-y-6">
      <div className="workspace-home-hero flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="legacy-module-title text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-[#111214] dark:text-[#F5F5F4] leading-tight">
            Studio Craft
          </h1>
          <p className="mt-1 text-[13.5px] text-[#555860] dark:text-zinc-400">
            Plan your shoot and preview albums, invitations, and portfolio layouts in this workspace.
          </p>
        </div>

        <GlassTabs
          aria-label="Studio modules"
          size="sm"
          value={subTab}
          onValueChange={(v) => setSubTab(v as StudioSubTab)}
          highlightClassName="bg-white dark:bg-[#232732] shadow-xs"
          className="bg-[#EFEFEA] dark:bg-white/[0.06] border border-black/[0.04] dark:border-white/[0.08] self-start lg:self-auto"
          options={[
            { value: 'albums', label: 'Albums' },
            { value: 'invitations', label: 'Invitations' },
            { value: 'portfolio', label: 'Portfolio' },
            { value: 'booking', label: 'Bookings' },
            { value: 'shotlist', label: 'Shot List' },
          ]}
        />
      </div>

      {subTab === 'albums' && (
        <DigitalAlbumsView
          albums={albums}
          allFrames={allFrames}
          onUpdateAlbum={onUpdateAlbum}
        />
      )}

      {subTab === 'invitations' && (
        <InvitationsView
          invitations={invitations}
          onUpdateInvitation={onUpdateInvitation}
          onOpenQr={(title, url) => setQrModal({ open: true, title, url })}
        />
      )}

      {subTab === 'portfolio' && (
        <PortfolioBuilderView
          studioName={studioName}
          portfolio={portfolio}
          galleries={galleries}
          onUpdatePortfolio={onUpdatePortfolio}
        />
      )}

      {subTab === 'booking' && (
        <BookingCalendarView slots={bookingSlots} onReserveSlot={onReserveSlot} />
      )}

      {subTab === 'shotlist' && <ShotListGearView />}

      <QrShareModal
        open={qrModal.open}
        title={qrModal.title}
        subtitle="Invitation preview"
        url={qrModal.url}
        onClose={() => setQrModal((prev) => ({ ...prev, open: false }))}
      />
    </main>
  );
}

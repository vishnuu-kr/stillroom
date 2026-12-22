import { EmptyState } from "@/prototype/EmptyState";
import { useState } from "react";
import { usePreview } from "@/prototype/preview";
import { CalendarHeart, MapPin, QrCode, Users } from "@phosphor-icons/react";
import type { DigitalInvitation } from "@/types/studio";

interface InvitationsViewProps {
  invitations: DigitalInvitation[];
  onUpdateInvitation: (id: string, patch: Partial<DigitalInvitation>) => void;
  onOpenQr: (title: string, url: string) => void;
}

export function InvitationsView({
  invitations,
  onUpdateInvitation,
  onOpenQr,
}: InvitationsViewProps) {
  const [showPreview, setShowPreview] = useState(false);
  const preview = usePreview(),
    [type, font] = useState("Editorial");
  const [simulated, simulate] = useState(0);
  const invite = invitations[0];
  if (!invite) return <EmptyState title="No invitations yet" hint="Choose a session in the calendar to preview its invitation." />;

  const cardTheme =
    invite.template === "heritage"
      ? "bg-[#FDF6EC] text-[#3B2314] border-[#E7D4B5]"
      : invite.template === "minimal"
        ? "bg-white text-[#111214] border-black/[0.08]"
        : "bg-[#14171D] text-white border-white/[0.12]";

  return (
    <div className="space-y-5">
      <div
        className={
          preview
            ? "tool-heading"
            : "soft-card rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4"
        }
      >
        {preview ? (
          <h1>
            Event <em>invitations</em>
          </h1>
        ) : (
          <div>
            <h2 className="text-[16px] font-bold text-[#111214] dark:text-[#F5F5F4]">
              Digital Invitations &amp; RSVP
            </h2>
            <p className="text-[12.5px] text-[#555860] dark:text-zinc-400">
              Explore a local invitation layout and sample RSVP activity.
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={() => onOpenQr(invite.eventTitle, invite.shareSlug)}
          className="inline-flex h-9 items-center gap-2 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-4 text-[12.5px] font-semibold"
        >
          <QrCode className="h-4 w-4" />
          Preview QR
        </button>
      </div>

      <div className="tool-filter mobile-mode" role="group" aria-label="Editor view">
        <button aria-pressed={!showPreview} onClick={() => setShowPreview(false)}>Edit</button>
        <button aria-pressed={showPreview} onClick={() => setShowPreview(true)}>Preview</button>
      </div>
      <div data-preview={showPreview} className="studio-editor grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 soft-card rounded-[22px] p-5 space-y-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#787C86]">
              Event Title
            </label>
            <input
              type="text"
              aria-label="Event title"
              value={invite.eventTitle}
              onChange={(e) =>
                onUpdateInvitation(invite.id, { eventTitle: e.target.value })
              }
              className="mt-1.5 w-full h-9.5 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#787C86]">
              Date &amp; Time
            </label>
            <input
              type="text"
              aria-label="Date and time"
              value={invite.eventDate}
              onChange={(e) =>
                onUpdateInvitation(invite.id, { eventDate: e.target.value })
              }
              className="mt-1.5 w-full h-9.5 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#787C86]">
              Venue
            </label>
            <input
              type="text"
              aria-label="Venue"
              value={invite.venue}
              onChange={(e) =>
                onUpdateInvitation(invite.id, { venue: e.target.value })
              }
              className="mt-1.5 w-full h-9.5 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#787C86]">
              Template Style
            </label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {(["editorial", "heritage", "minimal"] as const).map((tpl) => (
                <button
                  key={tpl} aria-pressed={invite.template === tpl}
                  type="button"
                  onClick={() =>
                    onUpdateInvitation(invite.id, { template: tpl })
                  }
                  className={`h-8 rounded-full text-[11.5px] font-semibold border capitalize ${
                    invite.template === tpl
                      ? "bg-[#111214] text-white border-transparent dark:bg-[#F5F5F4] dark:text-[#111214]"
                      : "border-black/[0.1] dark:border-white/[0.12]"
                  }`}
                >
                  {tpl}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs mb-2 font-semibold">Title typeface</p>
            {preview && (
              <select
                aria-label="Invitation typography"
                className="studio-well p-2 mb-2"
                value={type}
                onChange={(e) => font(e.target.value)}
              >
                <option>Editorial</option>
                <option>Modern</option>
              </select>
            )}
            <p className="text-xs mb-2 font-semibold">Cover photograph</p>
            <div className="covers">
              {[1, 22, 4, 0].map((n) => (
                <button
                  key={n}
                  aria-label={"Cover " + n}
                  aria-pressed={invite.heroSrc === "/shoots/" + n + ".jpg"}
                  onClick={() =>
                    onUpdateInvitation(invite.id, {
                      heroSrc: "/shoots/" + n + ".jpg",
                    })
                  }
                >
                  <img src={"/shoots/" + n + ".jpg"} />
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-2xl studio-well p-3.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-[12.5px] font-semibold">
              <Users className="h-4 w-4 text-emerald-600" weight="duotone" />
              Guest replies
            </span>
            <span className="font-mono text-[12px] font-bold">
              {invite.rsvpYesCount} yes · {invite.rsvpPendingCount} pending
            </span>
          </div>
        </div>

        {/* Live Invite Preview */}
        <div className="lg:col-span-7">
          <div
            className={`overflow-hidden rounded-3xl border shadow-lg ${cardTheme}`}
          >
            <div className="aspect-[16/8] overflow-hidden">
              <img
                src={invite.heroSrc}
                alt={invite.eventTitle}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-7 text-center space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">
                {preview && (
                  <>
                    {preview.brand}
                    <br />
                  </>
                )}
                {invite.hosts} invite you to celebrate
              </p>
              <h3
                style={
                  preview && type === "Editorial"
                    ? { font: "italic 32px var(--font-serif)" }
                    : {}
                }
                className="text-[24px] font-bold tracking-tight"
              >
                {invite.eventTitle}
              </h3>
              <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-[12.5px] opacity-85">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarHeart className="h-4 w-4" />
                  {invite.eventDate}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" />
                  {invite.venue}
                </span>
              </div>
              <p className="text-[12px] opacity-70">
                Dress Code: {invite.dressCode}
              </p>
              {invite.rsvpEnabled && (
                <div className="pt-2">
                  <button
                    type="button"
                    disabled={!invite.rsvpPendingCount}
                    onClick={() => {
                      simulate(simulated + 1);
                      onUpdateInvitation(invite.id, {
                        rsvpYesCount: invite.rsvpYesCount + 1,
                        rsvpPendingCount: invite.rsvpPendingCount - 1,
                      });
                    }}
                    className="inline-flex h-10 items-center rounded-full bg-amber-500 text-[#111214] px-6 text-[13px] font-bold hover:opacity-90 transition-opacity"
                  >
                    {invite.rsvpPendingCount ? "Simulate a yes" : "All guests replied"}
                  </button>
                  <p className="mt-3 text-sm" role="status">{invite.rsvpYesCount} yes · {invite.rsvpPendingCount} pending</p>
                  {simulated > 0 && <button className="tool-link" onClick={() => {
                    onUpdateInvitation(invite.id, {
                      rsvpYesCount: invite.rsvpYesCount - 1,
                      rsvpPendingCount: invite.rsvpPendingCount + 1,
                    });
                    simulate(simulated - 1);
                  }}>Undo simulated reply</button>}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

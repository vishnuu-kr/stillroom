import { useWorkspaceState } from "../../prototype/workspace";
import { usePreview } from "@/prototype/preview";
import { useState } from "react";
import { Desktop, DeviceMobile } from "@phosphor-icons/react";
import type { ClientGallery, PortfolioConfig } from "@/types/studio";

interface PortfolioBuilderViewProps {
  studioName?: string;
  portfolio: PortfolioConfig;
  galleries: ClientGallery[];
  onUpdatePortfolio: (patch: Partial<PortfolioConfig>) => void;
}

export function PortfolioBuilderView({
  studioName = "StillRoom",
  portfolio,
  galleries,
  onUpdatePortfolio,
}: PortfolioBuilderViewProps) {
  const [showPreview, setShowPreview] = useState(false);
  const preview = usePreview();
  const [domain, setDomain] = useWorkspaceState(preview?"portfolio.domain":null, "studio.example");
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");

  const toggleFeatured = (galleryId: string) => {
    const exists = portfolio.featuredGalleryIds.includes(galleryId);
    onUpdatePortfolio({
      featuredGalleryIds: exists
        ? portfolio.featuredGalleryIds.filter((id) => id !== galleryId)
        : [...portfolio.featuredGalleryIds, galleryId],
    });
  };

  const featured = galleries.filter((g) =>
    portfolio.featuredGalleryIds.includes(g.id),
  );
  const resolvedStudioName =
    portfolio.studioName === "StillRoom" &&
    studioName &&
    studioName !== "Studio"
      ? studioName
      : portfolio.studioName;

  const previewShellClass =
    portfolio.themePreset === "obsidian"
      ? "bg-[#101216] text-white border-white/10"
      : portfolio.themePreset === "warm-film"
        ? "bg-[#FAF6EF] text-[#221C16] border-[#E7DCCD]"
        : "bg-white text-[#111214] border-black/[0.08]";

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
            Studio <em>portfolio</em>
          </h1>
        ) : (
          <div>
            <h2 className="text-[16px] font-bold text-[#111214] dark:text-[#F5F5F4]">
              Portfolio Website Builder
            </h2>
            <p className="text-[12.5px] text-[#555860] dark:text-zinc-400">
              Preview a showcase using galleries in this workspace.
            </p>
          </div>
        )}
        <div className="inline-flex rounded-full border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-white/[0.06] p-1">
          <button
            type="button"
            aria-pressed={viewport === "desktop"} onClick={() => {setViewport("desktop"); setShowPreview(true);}}
            className={`inline-flex h-7.5 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold ${
              viewport === "desktop"
                ? "bg-[#111214] text-white dark:bg-[#F5F5F4] dark:text-[#111214]"
                : ""
            }`}
          >
            <Desktop className="h-3.5 w-3.5" />
            Desktop
          </button>
          <button
            type="button"
            aria-pressed={viewport === "mobile"} onClick={() => {setViewport("mobile"); setShowPreview(true);}}
            className={`inline-flex h-7.5 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold ${
              viewport === "mobile"
                ? "bg-[#111214] text-white dark:bg-[#F5F5F4] dark:text-[#111214]"
                : ""
            }`}
          >
            <DeviceMobile className="h-3.5 w-3.5" />
            Mobile
          </button>
        </div>
      </div>

      <div className="tool-filter mobile-mode" role="group" aria-label="Editor view">
        <button aria-pressed={!showPreview} onClick={() => setShowPreview(false)}>Edit</button>
        <button aria-pressed={showPreview} onClick={() => setShowPreview(true)}>Preview</button>
      </div>
      <div data-preview={showPreview} className="studio-editor grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 soft-card rounded-[22px] p-5 space-y-4">
          <div>
            <label className="block text-xs mb-4">
              Domain preview · Local only
              <input
                className="block w-full p-2 mt-1 rounded-xl border border-current/15"
                aria-label="Domain preview"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
              />
            </label>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#787C86]">
              Studio Name
            </label>
            <input
              type="text"
              aria-label="Studio name"
              value={resolvedStudioName}
              onChange={(e) =>
                onUpdatePortfolio({ studioName: e.target.value })
              }
              className="mt-1.5 w-full h-9.5 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#787C86]">
              Editorial Tagline
            </label>
            <textarea
              rows={2}
              aria-label="Editorial tagline"
              value={portfolio.tagline}
              onChange={(e) => onUpdatePortfolio({ tagline: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F8F8F6] dark:bg-[#181A20] p-2.5 text-[12.5px]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#787C86]">
              Site Theme
            </label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {(["daylight", "obsidian", "warm-film"] as const).map((t) => (
                <button
                  key={t} aria-pressed={portfolio.themePreset === t}
                  type="button"
                  onClick={() => onUpdatePortfolio({ themePreset: t })}
                  className={`h-8 rounded-full text-[11px] font-semibold border capitalize ${
                    portfolio.themePreset === t
                      ? "bg-[#111214] text-white border-transparent dark:bg-[#F5F5F4] dark:text-[#111214]"
                      : "border-black/[0.1] dark:border-white/[0.12]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#787C86] mb-2">
              Booking Availability
            </label>
            <label className="flex items-center justify-between rounded-xl border border-black/[0.06] dark:border-white/[0.08] px-3 py-2 text-[12px] cursor-pointer">
              <span className="font-medium">
                Show “Booking 2027”
              </span>
              <input
                type="checkbox"
                checked={portfolio.acceptingBookings}
                onChange={(e) =>
                  onUpdatePortfolio({ acceptingBookings: e.target.checked })
                }
                className="accent-[#111214]"
              />
            </label>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#787C86] mb-2">
              Featured galleries · {featured.length} of {galleries.length}
            </label>
            <div className="space-y-1.5">
              {galleries.map((g) => (
                <label
                  key={g.id}
                  className="flex items-center justify-between rounded-xl border border-black/[0.06] dark:border-white/[0.08] px-3 py-2 text-[12px] cursor-pointer"
                >
                  <span className="truncate font-medium">{g.title}</span>
                  <input
                    type="checkbox"
                    checked={portfolio.featuredGalleryIds.includes(g.id)}
                    onChange={() => toggleFeatured(g.id)}
                    className="accent-[#111214]"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Live Site Preview */}
        <div className="lg:col-span-8 flex justify-center">
          <div
            className={`w-full transition-all duration-300 rounded-3xl border shadow-lg overflow-hidden ${previewShellClass} ${
              viewport === "mobile" ? "max-w-[380px]" : ""
            }`}
          >
            <div className="px-6 py-4 border-b border-current/10 flex items-center justify-between text-[12px]">
              <span className="font-bold tracking-tight">
                {resolvedStudioName}
                <small className="block opacity-60">{domain}</small>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {portfolio.acceptingBookings ? "Booking 2027" : "Waitlist"}
              </span>
            </div>

            <div className="p-6 sm:p-8 text-center">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] opacity-60">
                {portfolio.location}
              </p>
              <h3 className="mt-2 text-[22px] sm:text-[26px] font-bold tracking-tight">
                {portfolio.tagline}
              </h3>
              <div className="mt-4 flex justify-center gap-2 text-[11.5px] opacity-75">
                <span>{portfolio.contactEmail}</span>
                <span>·</span>
                <span>{portfolio.instagramHandle}</span>
              </div>

              <div
                className={`mt-7 grid gap-4 ${
                  viewport === "mobile" ? "grid-cols-1" : "grid-cols-2"
                }`}
              >
                {!featured.length && <p className="col-span-full text-sm">Choose a featured gallery in the editor to show its cover here.</p>}
                {featured.map((gal) => (
                  <div key={gal.id} className="text-left">
                    <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-black/10">
                      <img
                        src={gal.coverSrc}
                        alt={gal.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="mt-2 text-[13px] font-bold">{gal.title}</p>
                    <p className="text-[11px] opacity-65">
                      {gal.frameIds.length} curated frames
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

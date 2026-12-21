import { StudioIcon } from "./StudioIcon";
import { PhotoSession } from "./Photography";
import { Activity } from "react";
import { MotionConfig } from "motion/react";
import {
  Welcome,
  SampleReview,
  Pickers,
  Branding,
  type SampleDestination,
} from "./Welcome";
import { Desk, Editor, Clips } from "./Desk";
import {
  Mark,
  Glyph,
  defaults,
  starter,
  keepers,
  preset,
  benefits,
  genres,
  type Profile,
} from "./Identity";
import { ClientPortalPreview } from "@/features/delivery/ClientPortalPreview";
import type { DigitalAlbum, ClientGallery } from "@/types/studio";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  Home,
  Sun,
  Command,
  X,
  Sparkles,
  Check,
  Store,
  Workflow,
  Camera,
  ChevronRight,
  Keyboard,
  Clapperboard,
} from "lucide-react";
import { GlassStyles } from "@/components/liquid-glass";
import { TopNavChrome } from "@/components/layout/TopNavChrome";
import { CullingWorkspace } from "@/features/culling/CullingWorkspace";
import { DeliveryPillarView } from "@/features/delivery/DeliveryPillarView";
import { StudioPillarView } from "@/features/studio/StudioPillarView";
import { BusinessPillarView } from "@/features/business/BusinessPillarView";
import { AutomationsView } from "@/features/automations/AutomationsView";
import { SAMPLE_SHOOTS } from "@/data/sampleShoots";
import { useStudioStore } from "@/state/useStudioStore";
import {
  computeShootTelemetry,
  resolveEffectiveVerdict,
} from "@/lib/cullingEngine";
import type {
  AppSettings,
  ShootProject,
  CullingGenre,
  ViewerMode,
  VerdictFilter,
} from "@/types/culling";
import { PreviewContext } from "./preview";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/newsreader/wght-italic.css";
import "@fontsource-variable/jetbrains-mono";
import "@/styles/index.css";
import "./style.css";
import "./studio.css";
import "./finishing.css";
import "./rooms.css";
import "./polish.css";
import "./sample.css";
import { Planner, Ledger, Flow } from "./Rooms";

const tools = [
  ["Home", "Today", ""],
  ["Shoot library", "Culling", ""],
  ["Client galleries", "Delivery", "galleries"],
  ["Guest face match", "Delivery", "facematch"],
  ["Print store", "Delivery", "store"],
  ["Watermark & FTP", "Delivery", "lab"],
  ["Digital albums", "Studio", "albums"],
  ["Invitations", "Studio", "invitations"],
  ["Portfolio website", "Studio", "portfolio"],
  ["Bookings", "Studio", "booking"],
  ["Shot list & gear", "Studio", "shotlist"],
  ["Lead pipeline", "Business", "pipeline"],
  ["Quotes & invoices", "Business", "quotes"],
  ["Contracts", "Business", "contracts"],
  ["Crew & finance", "Business", "crew"],
  ["Workflows", "Automations", ""],
  ["Event booth", "Delivery", "event"],
  ["Tasks & expenses", "Business", "tasks"],
  ["Color presets", "Automations", "color"],
] as const;
const hints = {
  balanced:
    "Balanced weights focus & exposure · culls blinks & blur, keeps burst lead.",
  portrait:
    "Prioritize sharp eyes and natural expressions · flag blinks for review.",
  wedding:
    "Preserve candid moments · compare near-duplicates within each burst.",
  street: "Favor strong composition and contrast · allow intentional motion.",
};
const initial: AppSettings = {
  theme: "light",
  photographerName: "Studio",
  shutterSound: false,
  autoAdvance: true,
  showFocusBoxes: true,
  defaultGenre: "balanced",
  defaultStrictness: 65,
  primaryGoal: "all",
  keymap: "lightroom",
  onboardingCompleted: true,
};
const keyName = /Mac/.test(navigator.platform) ? "⌘" : "Ctrl";
const photo = (id: number) => "/shoots/" + id + ".jpg";
const samples = SAMPLE_SHOOTS.map((a, i) => ({
  ...a,
  cameraSummary: i ? a.cameraSummary : "Sony A7RV · 85mm f/1.4 GM · 10 frames",
}));
function Sheet({
  children,
  close,
  title,
}: {
  children: ReactNode;
  close: () => void;
  title: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    ref.current?.querySelector<HTMLInputElement>("[data-search]")?.focus();
  }, []);
  return (
    <dialog
      className="os-sheet"
      data-sheet={title}
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section
        onKeyDown={(e) => {
          if (
            e.nativeEvent.isComposing ||
            title !== "Quick search" ||
            !["ArrowDown", "ArrowUp", "Enter"].includes(e.key)
          )
            return;
          const input =
            e.currentTarget.querySelector<HTMLInputElement>("[data-search]")!;
          const rows = Array.from(
            e.currentTarget.querySelectorAll<HTMLButtonElement>(
              ".os-menu button",
            ),
          );
          const index = rows.indexOf(e.target as HTMLButtonElement);
          if (e.target !== input && index < 0) return;
          if (e.key === "Enter") {
            if (e.target === input) {
              e.preventDefault();
              rows[0]?.click();
            }
            return;
          }
          e.preventDefault();
          if (index === -1)
            (e.key === "ArrowDown" ? rows[0] : rows.at(-1))?.focus();
          else
            (rows[index + (e.key === "ArrowDown" ? 1 : -1)] || input).focus();
        }}
      >
        <button className="os-close" aria-label="Close" onClick={close}>
          <X size={17} />
        </button>
        {children}
      </section>
    </dialog>
  );
}
function App() {
  const studio = useStudioStore(true);
  const [settings, configure] = useState(initial),
    [sound, mute] = useState(true);
  const [focusSlot, focusBooking] = useState({ id: "" });
  const [page, setPage] = useState("Culling"),
    [tab, setTab] = useState(""),
    [modal, show] = useState(""),
    [notice, tell] = useState("");
  const [intro, setIntro] = useState<"tour" | "guided" | "sample" | null>(null);
  const [sampleId, setSampleId] = useState(samples[0].id);
  const [sampleIndex, setSampleIndex] = useState(0);
  const [shoots, setShoots] = useState(samples),
    [room, enter] = useState(""),
    [current, choose] = useState(samples[0].id),
    [mode, view] = useState<ViewerMode>("loupe"),
    [filter, limit] = useState<VerdictFilter>("all"),
    [undo, record] = useState<ShootProject[]>([]);
  const [p, setProfile] = useState(defaults),
    [term, find] = useState("");
  const [viewed, visit] = useState<string[]>([]),
    [edited, editors] = useState<string[]>([]);
  const [clientBooks, chooseBook] = useState<Record<string, boolean>>({});
  const [fonts, font] = useState<Record<string, string>>({});
  const [visited, remember] = useState<string[]>([]);
  const [covers, cover] = useState<Record<string, string>>({}),
    [albums, book] = useState<Record<string, DigitalAlbum>>({}),
    [portals, portal] = useState<Record<string, ClientGallery>>({}),
    [preview, peek] = useState(false);
  const sessions = useRef<
    Record<
      string,
      { mode: ViewerMode; filter: VerdictFilter; undo: ShootProject[] }
    >
  >({});
  const [comparePlans, compare] = useState(false);
  const [destination, setDestination] = useState("Beside originals");
  const [pro, activate] = useState(false),
    [format, output] = useState("XMP sidecars"),
    [origin, from] = useState(""),
    [key, license] = useState(""),
    [error, fail] = useState(false);
  const [pick, setPick] = useState(0),
    [name, rename] = useState("Garden Wedding");
  const active = shoots.find((a) => a.id === room),
    target = shoots.find((a) => a.id === current)!,
    stats = computeShootTelemetry(target);
  const genre = settings.defaultGenre,
    strict = settings.defaultStrictness,
    dark = settings.theme === "dark";
  const prefs = (patch: Partial<AppSettings>) =>
    configure((s) => ({ ...s, ...patch }));
  const theme = () => {
    setProfile({ ...p, look: dark ? 0 : 2 });
    prefs({ theme: dark ? "light" : "dark" });
  };
  const chosen = keepers(target),
    hero = chosen.find((f) => f.src === covers[current]) || chosen[0];
  const brand = p.brand.trim() || "StillRoom";
  const selection = chosen.map((f) => f.id);
  const gallery: ClientGallery = {
    ...studio.galleries[0],
    ...portals[current],
    eventDate: target.createdAt.slice(0, 10),
    videoReelTitle: undefined,
    id: "proof-" + current,
    shootId: current,
    title: target.name,
    clientName: target.name,
    coverSrc: hero?.src || target.frames[0].src,
    frameIds: selection,
    selectedFrameIds: (portals[current]?.selectedFrameIds || []).filter((id) =>
      selection.includes(id),
    ),
    accessMode: "public",
    pinCode: "",
    selectionLimit: chosen.length,
    comments: portals[current]?.comments || [],
    watermarkEnabled: true,
  };
  const approved =
    gallery.status === "approved" && gallery.selectedFrameIds.length > 0;
  const clientBook = approved && !!clientBooks[current];
  const albumFrames = clientBook
    ? chosen.filter((f) => gallery.selectedFrameIds.includes(f.id))
    : chosen;
  const ids = albumFrames.map((f) => f.id);
  const albumKey = clientBook
    ? current + "-shortlist-" + JSON.stringify(ids)
    : current + "-keepers-" + JSON.stringify(ids);
  const groups = [ids.slice(0, 1)];
  for (let start = 1; start < ids.length;) {
    const size = ids.length - start === 3 ? 3 : 2;
    groups.push(ids.slice(start, start + size));
    start += size;
  }
  const album: DigitalAlbum = albums[albumKey] || {
    ...studio.albums[0],
    id: "book-" + albumKey,
    title: target.name + (clientBook ? " · Client selects" : " · Layflat"),
    clientName: target.name,
    spreads: groups.map((frameIds, i) => ({
      ...studio.albums[0].spreads[0],
      id: albumKey + "-spread-" + i,
      frameIds,
      title: i ? "Chapter " + i : "Cover",
      layout: (["full-bleed", "split-2", "editorial-3"] as const)[
        Math.max(0, frameIds.length - 1)
      ],
      caption: i ? "Chapter " + String(i).padStart(2, "0") : target.name,
    })),
  };
  const galleries = studio.galleries.map((g) =>
    g.qrSlug === "stillroom.studio/g/ananya-kabir"
      ? { ...g, title: "Portrait study", clientName: "Portrait client" }
      : g,
  );
  const firstProject = shoots[0];
  const slots = [
    ...(firstProject.id !== "collection-0" && p.goals[0] === 4
      ? [
          {
            ...studio.bookingSlots[0],
            id: "sample-booking",
            title: firstProject.name,
            clientName: firstProject.name,
            dateLabel: new Date(firstProject.createdAt).toLocaleDateString(
              "en-US",
              { weekday: "short", month: "short", day: "numeric" },
            ),
            timeLabel: "11:00",
          },
        ]
      : []),
    ...studio.bookingSlots,
    {
      ...studio.bookingSlots[0],
      id: "wedding",
      sessionType: "Event Walkthrough" as const,
      durationMin: 90,
      title: "Ananya & Kabir · Wedding",
      clientName: "Ananya & Kabir",
      dateLabel: "Sun, Jan 24",
      timeLabel: "19:00",
    },
  ];
  const personalize = (profile: Profile) => {
    setProfile(profile);
    setShoots((prev) => [
      ...prev,
      ...profile.styles
        .map(starter)
        .filter((x) => !prev.some((a) => a.id === x.id)),
    ]);
    prefs({
      photographerName: profile.brand.trim() || "StillRoom",
      theme: profile.look === 2 ? "dark" : "light",
      defaultGenre: preset[profile.styles[0] ?? 5],
      onboardingCompleted: true,
    });
  };
  useEffect(() => {
    if (active) sessions.current[room] = { mode, filter, undo };
  }, [active, room, mode, filter, undo]);
  const matching = tools.filter((t) =>
    t.slice(0, 3).join(" ").toLowerCase().includes(term.trim().toLowerCase()),
  );
  function close() {
    show("");
    find("");
    fail(false);
    license("");
    from("");
  }
  function go(section: string, sub = "") {
    close();
    tell("");
    enter("");
    if (section === "Edit") editors((ids) => [...new Set([...ids, current])]);
    const toolTab =
      sub ||
      ({ Delivery: "galleries", Business: "pipeline", Studio: "booking" }[
        section
      ] ??
        "");
    if (["Delivery", "Business", "Studio", "Automations"].includes(section))
      remember((keys) => [...new Set([...keys, section + "/" + toolTab])]);
    setPage(section);
    setTab(toolTab);
    window.scrollTo(0, 0);
  }
  function open(a: ShootProject, m?: ViewerMode) {
    go("Culling");
    enter(a.id);
    choose(a.id);
    visit((ids) => [...new Set([...ids, a.id])]);
    const saved = sessions.current[a.id];
    view(m || saved?.mode || "loupe");
    limit(saved?.filter || "all");
    record(saved?.undo || []);
  }
  function patch(a: ShootProject, changes: Partial<ShootProject>) {
    setShoots((prev) =>
      prev.map((x) => (x.id === a.id ? { ...x, ...changes } : x)),
    );
  }
  function edit(a: ShootProject, changes: Partial<ShootProject>) {
    record((u) => [...u, a]);
    const b = { ...a, ...changes };
    patch(a, {
      ...changes,
      status:
        computeShootTelemetry(b).review || computeShootTelemetry(b).unflagged
          ? "needs_review"
          : "ready_to_export",
    });
  }
  function updateFrame(
    a: ShootProject,
    id: string,
    changes: Partial<ShootProject["frames"][number]>,
  ) {
    edit(a, {
      frames: a.frames.map((frame) =>
        frame.id === id ? { ...frame, ...changes } : frame,
      ),
    });
  }
  function undoEdit() {
    if (!active || !undo.length) return;
    patch(active, undo.at(-1)!);
    record(undo.slice(0, -1));
  }
  function exportShoot(a: ShootProject) {
    choose(a.id);
    output("XMP sidecars");
    show("Export");
  }
  function upgrade() {
    compare(false);
    from(modal);
    show("Pro");
  }
  function upgraded() {
    activate(true);
    tell("Pro preview activated · No charge");
    show(origin === "Export" ? "Export" : "");
    from("");
    license("");
    fail(false);
  }
  function finish() {
    if (!pro && format !== "XMP sidecars" && format !== "Client gallery")
      return upgrade();
    patch(target, { status: "exported" });
    if (format === "Client gallery") {
      studio.createGalleryFromShoot(target, {
        title: target.name,
        clientName: "Client preview",
        pinCode: "",
        selectionLimit: stats.kept,
        allowRawSelection: true,
        frameIds: target.frames
          .filter(
            (f) => resolveEffectiveVerdict(f, target.strictness) === "pick",
          )
          .map((f) => f.id),
      });
      go("Delivery");
      tell("Gallery draft added · Nothing published");
    } else show("Export preview");
  }
  function sample(i: number) {
    const base = starter(i),
      id = "import-" + shoots.length;
    const a = {
      ...base,
      genre,
      name: name.trim() || base.name,
      id,
      strictness: strict,
      frames: base.frames.map((f) => ({ ...f, id: id + f.id, shootId: id })),
    };
    setShoots([a, ...shoots]);
    choose(id);
    show("First pass");
  }
  function startImport() {
    const i =
      preset[p.styles[0]] === genre
        ? p.styles[0]
        : { balanced: 0, wedding: 0, street: 3, portrait: 1 }[genre];
    setPick(i);
    rename(starter(i).name);
    show("Import shoot");
  }
  function tour() {
    go("Culling");
    setIntro("tour");
  }
  function trySample(shoot: ShootProject) {
    open(shoot, "grid");
    limit("all");
    setIntro(intro === "tour" ? "guided" : "sample");
  }
  function newSample() {
    const base = starter(1);
    const number =
      shoots.filter((x) => x.id.startsWith("sample-portrait-")).length + 2;
    const id = "sample-portrait-" + number;
    const shoot = {
      ...base,
      id,
      name: base.name + " · Sample " + number,
      strictness: strict,
      frames: base.frames.map((frame) => ({
        ...frame,
        id: id + "-" + frame.id,
        shootId: id,
      })),
    };
    setShoots((prev) => [shoot, ...prev]);
    setSampleId(id);
    setSampleIndex(0);
    trySample(shoot);
  }
  function leaveIntro(destination: SampleDestination | "Culling") {
    setIntro(null);
    if (destination !== "review") go(destination);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => {
      const selector = {
        review: ".dark-review button",
        Delivery: ".projectchoice select",
        Project: ".back-rolls",
        Culling: ".sample-launch",
      }[destination];
      const control = Array.from(
        document.querySelectorAll<HTMLElement>(selector),
      ).find((element) => element.getClientRects().length > 0);
      control?.focus({ preventScroll: true });
    });
  }
  const startSample = () => trySample(shoots.find((x) => x.id === sampleId)!);
  const backToShoots = () => leaveIntro("Culling");
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [dark]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => tell(""), 2500);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    function hot(e: KeyboardEvent) {
      if (intro || document.querySelector("dialog[open]")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show("Quick search");
        return;
      }
      if ((e.target as HTMLElement).matches("input,textarea,select")) return;
      if (e.key === "?") show("Shortcuts");
      if (e.key === "Escape" && active) go("Culling");
    }
    const prevent = (e: DragEvent) => e.preventDefault();
    window.addEventListener("keydown", hot);
    window.addEventListener("drop", prevent);
    window.addEventListener("dragover", prevent);
    return () => {
      window.removeEventListener("keydown", hot);
      window.removeEventListener("drop", prevent);
      window.removeEventListener("dragover", prevent);
    };
  });
  return (
    <PreviewContext.Provider
      value={{
        tab,
        notice: tell,
        project: target.name,
        photos: target.frames.map((f) => f.src),
        brand: [p.initials, brand].filter(Boolean).join(" · "),
      }}
    >
      <MotionConfig reducedMotion="user">
        <div className={"stillroom-app os look" + p.look}>
          <GlassStyles />
          {intro === "tour" && (
            <Welcome exit={backToShoots} start={startSample} />
          )}
          {(intro === "sample" || intro === "guided") && active && (
            <SampleReview
              key={active.id}
              guided={intro === "guided"}
              shoot={active}
              index={sampleIndex}
              select={setSampleIndex}
              decide={(verdict) =>
                updateFrame(active, active.frames[sampleIndex].id, {
                  manualVerdict: verdict,
                })
              }
              canUndo={undo.length > 0}
              undo={undoEdit}
              exit={backToShoots}
              startNew={newSample}
              proceed={leaveIntro}
            />
          )}
          <Activity mode={intro ? "hidden" : "visible"}>
            {viewed.map((id) => {
              const active = shoots.find((x) => x.id === id)!;
              return (
                <Activity key={id} mode={room === id ? "visible" : "hidden"}>
                  <div className="dark-review" data-theme="dark">
                    <div className="app-review-shell">
                      <TopNavChrome
                        mode="culling"
                        activeShoot={active}
                        theme={settings.theme}
                        shutterSound={false}
                        keptCount={stats.kept}
                        totalCount={stats.total}
                        viewerMode={mode}
                        onChangeViewerMode={view}
                        onChangeTheme={theme}
                        onToggleSound={() => mute(!sound)}
                        onBackToHub={() => go("Project")}
                        onOpenCommandPalette={() => show("Quick search")}
                        onOpenSettings={() => show("Settings")}
                        onOpenExport={() => exportShoot(active)}
                      />
                      <div className="app-view">
                        <CullingWorkspace
                          onPrepareGallery={() => {
                            limit("all");
                            go("Delivery", "galleries");
                          }}
                          key={active.id}
                          shoot={active}
                          settings={settings}
                          viewerMode={mode}
                          verdictFilter={filter}
                          undoCount={undo.length}
                          onChangeViewerMode={view}
                          onChangeVerdictFilter={limit}
                          onUpdateSettings={prefs}
                          onUpdateShootStrictness={(strictness) =>
                            edit(active, { strictness })
                          }
                          onResetShootOverrides={() =>
                            edit(active, {
                              frames: active.frames.map((f) => ({
                                ...f,
                                manualVerdict: null,
                                rating: 0,
                              })),
                            })
                          }
                          onUpdateFrame={(id, changes) =>
                            updateFrame(active, id, changes)
                          }
                          onUndo={undoEdit}
                        />
                      </div>
                    </div>
                  </div>
                </Activity>
              );
            })}
            {edited.map((id) => (
              <Activity
                key={id}
                mode={
                  !active && page === "Edit" && current === id
                    ? "visible"
                    : "hidden"
                }
              >
                <Editor
                  a={shoots.find((x) => x.id === id)!}
                  brand={brand}
                  back={() => go("Project")}
                  deliver={() => go("Delivery")}
                />
              </Activity>
            ))}
            <Activity mode={active || page === "Edit" ? "hidden" : "visible"}>
              <Desk
                bookMode={clientBook}
                shortlist={approved ? gallery.selectedFrameIds.length : 0}
                switchBook={(v) => chooseBook({ ...clientBooks, [current]: v })}
                controls={{
                  genre,
                  strict,
                  hint: hints[genre],
                  setGenre: (defaultGenre) => prefs({ defaultGenre }),
                  setStrict: (defaultStrictness) =>
                    prefs({ defaultStrictness }),
                  proofing: galleries.filter((g) => g.status === "proofing")
                    .length,
                  quotes: studio.quotations.filter(
                    (q) => q.status !== "accepted",
                  ).length,
                  tour,
                  trySample: startSample,
                }}
                p={p}
                page={page}
                tab={tab}
                go={go}
                shoots={shoots}
                a={target}
                select={choose}
                review={open}
                exporter={exportShoot}
                show={(s) => (s === "Import shoot" ? startImport() : show(s))}
                theme={theme}
                dark={dark}
                pro={pro}
                slots={slots}
                schedule={(id) => {
                  focusBooking({ id });
                  go("Studio", "booking");
                }}
                cover={hero?.src || ""}
                setCover={(src) => cover({ ...covers, [current]: src })}
                client={() => peek(true)}
                font={fonts[current] || "Editorial"}
                typography={(v) => font({ ...fonts, [current]: v })}
                progress={[
                  "",
                  "",
                  "",
                  "",
                  "",
                  gallery.status === "approved"
                    ? "Approved"
                    : gallery.selectedFrameIds.length + " shortlisted",
                  album.approvedByClient
                    ? "Print-ready"
                    : album.spreads.length + " spreads",
                  target.status === "exported" ? "Exported" : "",
                ]}
              >
                {visited.map((tool) => {
                  const [section, toolTab] = tool.split("/");
                  const visible = page === section && tab === toolTab;
                  return (
                    <Activity key={tool} mode={visible ? "visible" : "hidden"}>
                      <div className="os-view" data-tool={toolTab}>
                        {toolTab === "booking" ? (
                          <Planner
                            slots={slots}
                            focus={focusSlot}
                            reserve={studio.reserveBookingSlot}
                          />
                        ) : toolTab === "pipeline" ? (
                          <Ledger
                            leads={studio.leads}
                            move={studio.moveLeadStage}
                            add={studio.addLead}
                          />
                        ) : section === "Automations" && !toolTab ? (
                          <Flow
                            rules={studio.workflows}
                            toggle={studio.toggleWorkflowRule}
                            brand={brand}
                          />
                        ) : section === "Delivery" ? (
                          <DeliveryPillarView
                            key={current}
                            studioName={brand}
                            shoots={shoots}
                            galleries={galleries}
                            faceClusters={studio.faceClusters.map(
                              (group, i) => {
                                const frames = samples[0].frames.slice(
                                  [0, 5, 7][i],
                                  [5, 7, 9][i],
                                );
                                return {
                                  ...group,
                                  avatarSrc: frames[0].thumbSrc,
                                  frameIds: frames.map((f) => f.id),
                                  personLabel:
                                    i === 2 && group.personLabel === "Rohan M."
                                      ? "Tara M."
                                      : group.personLabel,
                                };
                              },
                            )}
                            printProducts={studio.printProducts}
                            watermarkPresets={studio.watermarkPresets}
                            transferJobs={studio.transferJobs}
                            onCreateGallery={studio.createGalleryFromShoot}
                            onUpdateGallery={studio.updateGallery}
                            onRenameFaceCluster={studio.renameFaceCluster}
                            onTogglePrintProduct={
                              studio.togglePrintProductActive
                            }
                            onUpdatePrintPrice={studio.updatePrintProductPrice}
                            onAddTransferJob={studio.addTransferJob}
                          />
                        ) : section === "Studio" ? (
                          toolTab === "albums" && !chosen.length ? (
                            <div className="noitems">
                              Choose a keeper to begin an album.
                              <button onClick={() => open(target)}>
                                Review frames
                              </button>
                            </div>
                          ) : (
                            <StudioPillarView
                              key={toolTab === "albums" ? albumKey : current}
                              studioName={brand}
                              shoots={
                                toolTab === "albums"
                                  ? [{ ...target, frames: albumFrames }]
                                  : shoots
                              }
                              galleries={galleries}
                              albums={[album]}
                              invitations={studio.invitations.map((a) =>
                                a.heroSrc.startsWith("/shoots/")
                                  ? a
                                  : { ...a, heroSrc: photo(1) },
                              )}
                              portfolio={studio.portfolio}
                              bookingSlots={slots}
                              onUpdateAlbum={(_, patch) =>
                                book({
                                  ...albums,
                                  [albumKey]: { ...album, ...patch },
                                })
                              }
                              onUpdateInvitation={studio.updateInvitation}
                              onUpdatePortfolio={studio.updatePortfolio}
                              onReserveSlot={studio.reserveBookingSlot}
                            />
                          )
                        ) : section === "Business" ? (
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
                            onToggleStaffPermission={
                              studio.toggleStaffPermission
                            }
                          />
                        ) : (
                          <AutomationsView
                            workflows={studio.workflows}
                            colorPresets={studio.colorPresets}
                            galleries={galleries}
                            sampleFrames={[
                              samples[0].frames[0],
                              samples[1].frames[0],
                              samples[2].frames[0],
                            ].filter((f): f is NonNullable<typeof f> =>
                              Boolean(f),
                            )}
                            onToggleWorkflow={studio.toggleWorkflowRule}
                          />
                        )}
                      </div>
                    </Activity>
                  );
                })}
              </Desk>
            </Activity>
            {preview && (
              <ClientPortalPreview
                typography={fonts[current] || "Editorial"}
                makeAlbum={() => {
                  peek(false);
                  chooseBook({ ...clientBooks, [current]: true });
                  go("Studio", "albums");
                }}
                onDraft={(g) => portal({ ...portals, [current]: g })}
                studioName={[p.initials, brand].filter(Boolean).join(" · ")}
                gallery={gallery}
                frames={[hero, ...chosen.filter((x) => x !== hero)].filter(
                  Boolean,
                )}
                printProducts={studio.printProducts}
                onApprove={(g) => portal({ ...portals, [current]: g })}
                onClose={() => peek(false)}
              />
            )}
          </Activity>
          {modal && (
            <Sheet
              title={modal}
              key={modal}
              close={() =>
                modal === "Checkout"
                  ? show("Pro")
                  : modal === "Pro" && origin
                    ? show(origin)
                    : close()
              }
            >
              <div className="os-overline">
                {modal === "Pro" ? "One-time license" : "StillRoom · Studio OS"}
              </div>
              {modal === "Pro" && (
                <div className="os-pro-mark">
                  <Mark size={28} />
                </div>
              )}
              <h2>
                {modal === "Pro"
                  ? "StillRoom Pro"
                  : modal === "Import shoot"
                    ? "Choose a sample shoot"
                    : modal}
              </h2>
              {modal === "Quick search" && (
                <>
                  <input
                    data-search
                    aria-label="Search StillRoom"
                    value={term}
                    onChange={(e) => {
                      find(e.target.value);
                      e.currentTarget.nextElementSibling?.scrollTo(0, 0);
                    }}
                    placeholder="Search tools, shoots or actions…"
                  />
                  <div className="os-menu">
                    {matching.map(([label, section, sub]) => (
                      <button key={label} onClick={() => go(section, sub)}>
                        <StudioIcon
                          name={section === "Today" ? "Home" : sub || section}
                        />
                        {label}
                        <small>
                          {section === "Today" ? "Studio overview" : section}
                        </small>
                      </button>
                    ))}
                    {shoots
                      .filter((a) =>
                        a.name
                          .toLowerCase()
                          .includes(term.trim().toLowerCase()),
                      )
                      .map((a) => (
                        <button key={a.id} onClick={() => open(a)}>
                          <img src={a.frames[0].thumbSrc} />
                          {a.name}
                        </button>
                      ))}
                    {[
                      "Import shoot",
                      "Video selects",
                      "Replay onboarding",
                      "Settings",
                      "Shortcuts",
                      ...(pro ? [] : ["Pro"]),
                    ]
                      .filter((x) =>
                        x.toLowerCase().includes(term.trim().toLowerCase()),
                      )
                      .map((v) => (
                        <button
                          key={v}
                          onClick={() => {
                            find("");
                            v === "Import shoot"
                              ? startImport()
                              : v === "Replay onboarding"
                                ? tour()
                                : show(v);
                          }}
                        >
                          <ArrowUpRight />
                          {v === "Import shoot" ? "Choose a sample shoot" : v}
                        </button>
                      ))}
                  </div>
                  <div className="key-help">
                    <kbd>↑</kbd>
                    <kbd>↓</kbd> Navigate <kbd>Enter</kbd> Open <kbd>Esc</kbd>{" "}
                    Close
                  </div>
                </>
              )}
              {modal === "Import shoot" && (
                <>
                  <p>
                    Choose a sample folder. Your files won’t be opened or
                    uploaded.
                  </p>
                  <div className="os-menu">
                    {genres
                      .map((_, i) => starter(i).name)
                      .map((v, i) => (
                        <button
                          key={v}
                          aria-pressed={pick === i}
                          onClick={() => {
                            setPick(i);
                            prefs({ defaultGenre: preset[i] });
                            rename(v);
                          }}
                        >
                          <img src={starter(i).frames[0].src} />
                          {v}
                          <small>{starter(i).frames.length} frames</small>
                          {pick === i && <Check />}
                        </button>
                      ))}
                  </div>
                  <label>
                    Shoot name
                    <input
                      value={name}
                      onChange={(e) => rename(e.target.value)}
                    />
                  </label>
                  <label>
                    Review preset
                    <select
                      value={genre}
                      onChange={(e) =>
                        prefs({ defaultGenre: e.target.value as CullingGenre })
                      }
                    >
                      {["balanced", "portrait", "wedding", "street"].map(
                        (v) => (
                          <option key={v}>{v}</option>
                        ),
                      )}
                    </select>
                  </label>
                  <p>{hints[genre]}</p>
                  <label>
                    Strictness · {strict}%
                    <input
                      type="range"
                      value={strict}
                      onChange={(e) =>
                        prefs({ defaultStrictness: +e.target.value })
                      }
                    />
                  </label>
                  <button
                    className="workspace-primary"
                    onClick={() => sample(pick)}
                  >
                    Preview import <ArrowRight />
                  </button>
                  <button
                    className="os-link"
                    onClick={() => show("Video selects")}
                  >
                    <Clapperboard />
                    Review video clips
                  </button>
                </>
              )}
              {modal === "First pass" && (
                <>
                  <div className="os-stack">
                    {target.frames.slice(0, 3).map((f) => (
                      <img key={f.id} src={f.thumbSrc} />
                    ))}
                  </div>
                  <h3>{target.name}</h3>
                  <p>
                    {stats.total} frames · {stats.kept} keepers · {stats.review}{" "}
                    for review · {stats.rejected} culled
                  </p>
                  <button
                    className="workspace-primary"
                    onClick={() => open(target, "grid")}
                  >
                    See the selections <ArrowRight />
                  </button>
                  <button
                    className="os-link"
                    onClick={() => open(target, "compare")}
                  >
                    Compare frames
                  </button>
                </>
              )}
              {modal === "Video selects" && (
                <Clips frames={target.frames.map((f) => f.src)} />
              )}
              {modal === "Personalization" && (
                <>
                  <p>
                    Your first choice sets the suggested project and next steps.
                    All tools stay available.
                  </p>
                  <Pickers
                    style
                    value={p.styles}
                    change={(styles) => personalize({ ...p, styles })}
                  />
                  <Pickers
                    value={p.goals}
                    change={(goals) => personalize({ ...p, goals })}
                  />
                  <Branding p={p} set={personalize} />
                  <button className="workspace-primary" onClick={close}>
                    Done
                  </button>
                  <button
                    className="os-link"
                    onClick={() => personalize(defaults)}
                  >
                    Restore defaults
                  </button>
                </>
              )}
              {modal === "Settings" && (
                <>
                  <button
                    className="profile-tile"
                    onClick={() => show("Personalization")}
                  >
                    <b>{p.initials || brand[0]}</b>
                    <span>
                      <strong>{brand}</strong>
                      <span>Personalization</span>
                    </span>
                    <ChevronRight />
                  </button>
                  <label>
                    Darkroom appearance
                    <input type="checkbox" checked={dark} onChange={theme} />
                  </label>
                  <label>
                    Auto-advance after rating
                    <input
                      type="checkbox"
                      checked={settings.autoAdvance}
                      onChange={() =>
                        prefs({ autoAdvance: !settings.autoAdvance })
                      }
                    />
                  </label>
                  <label>
                    Show focus boxes
                    <input
                      type="checkbox"
                      checked={settings.showFocusBoxes}
                      onChange={() =>
                        prefs({ showFocusBoxes: !settings.showFocusBoxes })
                      }
                    />
                  </label>
                  <div className="os-menu">
                    <button onClick={() => show("Shortcuts")}>
                      <Keyboard />
                      Keyboard shortcuts <small>?</small>
                    </button>
                    <button onClick={tour}>
                      <Camera />
                      Replay onboarding
                    </button>
                  </div>
                  <p>
                    {pro ? "Pro · Active" : "Free trial · 14 days left"} ·
                    Changes reset on refresh.
                  </p>
                  {!pro && (
                    <>
                      <button className="workspace-primary" onClick={upgrade}>
                        <Sparkles />
                        Upgrade to Pro · $49 once
                      </button>
                      <button
                        className="os-link"
                        onClick={() => show("Activate license")}
                      >
                        Activate license
                      </button>
                    </>
                  )}
                </>
              )}
              {modal === "Shortcuts" &&
                [
                  ["Quick search", keyName + " K"],
                  ["Grid · Loupe · Compare", "G · E · C"],
                  ["Keep · Review · Cull", "P · R · X"],
                  ["Rate frame", "1 – 5"],
                  ["Zoom", "Z"],
                  ["Stack bursts", "Space"],
                  ["Side panels", "[   ]"],
                  ["Filmstrip", "T"],
                  ["Undo", keyName + " Z"],
                  ["Back to shoots", "Esc"],
                ].map(([a, b]) => (
                  <label key={a}>
                    {a}
                    <kbd>{b}</kbd>
                  </label>
                ))}
              {modal === "Export" && (
                <>
                  <h3>{target.name}</h3>
                  <p>
                    {stats.kept} of {stats.total} frames selected. Originals
                    stay untouched.
                  </p>
                  <div className="os-menu">
                    {[
                      "XMP sidecars",
                      "Client gallery",
                      "Copy originals",
                      "CSV selection",
                    ].map((v, i) => (
                      <button
                        key={v}
                        aria-pressed={v === format}
                        onClick={() => output(v)}
                      >
                        <StudioIcon
                          name={["xmp", "galleries", "copy", "csv"][i]}
                        />
                        {v}
                        {!pro && i > 1 && <small>Pro</small>}
                        {v === format && <Check />}
                      </button>
                    ))}
                  </div>
                  {format !== "Client gallery" && (
                    <label>
                      Destination
                      <select
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                      >
                        <option>Beside originals</option>
                        <option>Pictures / Keepers</option>
                        <option>Desktop / Selects</option>
                      </select>
                    </label>
                  )}
                  <p>Preview only · No files will be written.</p>
                  <button
                    className="workspace-primary"
                    onClick={() => (stats.kept ? finish() : open(target))}
                  >
                    {!stats.kept
                      ? "Choose keepers"
                      : !pro &&
                          format !== "XMP sidecars" &&
                          format !== "Client gallery"
                        ? "Explore Pro options"
                        : format === "Client gallery"
                          ? "Create gallery draft"
                          : "Preview export"}
                    <ArrowRight />
                  </button>
                </>
              )}
              {modal === "Export preview" && (
                <>
                  <div className="selection-strip">
                    {chosen.slice(0, 5).map((f) => (
                      <img key={f.id} src={f.thumbSrc} alt="" />
                    ))}
                  </div>
                  <h3>
                    {stats.kept} selected · {format}
                  </h3>
                  <p>Destination · {destination}. No files were changed.</p>
                  <button
                    className="workspace-primary"
                    onClick={() => go("Culling")}
                  >
                    Back to shoots
                  </button>
                  {!pro && (
                    <button className="os-link" onClick={upgrade}>
                      Explore Pro export options
                    </button>
                  )}
                </>
              )}
              {modal === "Pro" && (
                <>
                  <div
                    className="offer"
                    style={{
                      backgroundImage:
                        "url(" + (hero || target.frames[0]).src + ")",
                    }}
                  >
                    {target.name} · {stats.kept} keepers
                  </div>
                  <h3>
                    {p.goals[0] === 4
                      ? "Give every project a place to grow."
                      : target.genre === "wedding"
                        ? "Spend more time telling their story."
                        : target.genre === "portrait"
                          ? "Find the expressions worth keeping."
                          : "Give every project a place to grow."}
                  </h3>
                  {[...new Set([...p.goals, 0, 1, 5])].slice(0, 3).map((n) => (
                    <div className="perk" key={n}>
                      <Glyph i={4 + n} size={18} />
                      {benefits[n]}
                    </div>
                  ))}
                  <button
                    className="os-link"
                    aria-expanded={comparePlans}
                    onClick={() => compare(!comparePlans)}
                  >
                    {comparePlans ? "Hide comparison" : "Compare all features"}
                  </button>
                  {comparePlans && (
                    <table>
                      <tbody>
                        {[
                          "Included|Free trial|Pro",
                          "Access|14 days|Lifetime",
                          "Shoots|Unlimited|Unlimited",
                          "Culling|Standard|Fast batch",
                          "Exports|XMP|XMP, CSV, copies",
                          "Studio|Previews|Complete toolkit",
                        ].map((row) => (
                          <tr key={row}>
                            {row.split("|").map((x, i) => (
                              <td key={i}>{x}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  <p>
                    One payment. No subscription. No automatic renewal. This
                    preview won’t charge you.
                  </p>
                  <button
                    className="workspace-primary"
                    onClick={() => show("Checkout")}
                  >
                    <Sparkles />
                    Get StillRoom Pro — $49 once
                  </button>
                  <button
                    className="os-link"
                    onClick={() => {
                      show(origin);
                      from("");
                    }}
                  >
                    Continue free trial
                  </button>
                  <button
                    className="os-link"
                    onClick={() => show("Activate license")}
                  >
                    I have a license key
                  </button>
                </>
              )}
              {modal === "Checkout" && (
                <>
                  <div className="pass">
                    <Mark size={34} />
                    <strong>{brand}</strong>
                    <h3>StillRoom Pro · $49 once</h3>
                    <small>Lifetime license · Mac + Windows</small>
                  </div>
                  <p>
                    Lifetime access for your studio. This is a simulated
                    checkout. No charge will occur and no payment details are
                    needed.
                  </p>
                  <button className="workspace-primary" onClick={upgraded}>
                    Confirm simulated purchase
                  </button>
                  <button className="os-link" onClick={() => show("Pro")}>
                    Back to Pro
                  </button>
                </>
              )}
              {modal === "Activate license" && (
                <>
                  <p>Try activation with a sample license.</p>
                  <button
                    className="sample-key"
                    onClick={() => {
                      license("SR-DEMO-2026");
                      fail(false);
                    }}
                  >
                    <code>SR-DEMO-2026</code>
                    {key === "SR-DEMO-2026" ? (
                      <Check />
                    ) : (
                      <span>Use sample key</span>
                    )}
                  </button>
                  <input
                    aria-label="License key"
                    aria-invalid={error}
                    onKeyDown={(e) => {
                      if (e.key === "Enter")
                        key.trim() === "SR-DEMO-2026" ? upgraded() : fail(true);
                    }}
                    placeholder="License key"
                    value={key}
                    onChange={(e) => {
                      license(e.target.value);
                      fail(false);
                    }}
                  />
                  {error && (
                    <p role="alert">Enter the sample key shown above.</p>
                  )}
                  <button
                    className="workspace-primary"
                    onClick={() =>
                      key.trim() === "SR-DEMO-2026" ? upgraded() : fail(true)
                    }
                  >
                    Activate Pro
                  </button>
                </>
              )}
            </Sheet>
          )}
          {notice && (
            <div className="os-toast" role="status">
              {notice}
            </div>
          )}
        </div>
      </MotionConfig>
    </PreviewContext.Provider>
  );
}
createRoot(document.getElementById("root")!).render(
  <PhotoSession>
    <App />
  </PhotoSession>,
);

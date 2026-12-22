import { NoResults } from "./EmptyState";
import { useWorkspaceState } from "./workspace";
import {emptyOps} from "./opsModel";
import {rates,RecordSearch} from "./Workflow";
import {openWorkspace} from "./workspace";
import {SaveWarning} from "./SaveStatus";
import {JobContext} from "./JobHub";
import type { Library } from "./DeliveryKit";
import { Delivery } from "./Delivery";
import { StudioIcon } from "./StudioIcon";
import { PhotoSession } from "./Photography";
import { Activity } from "react";
import { MotionConfig } from "motion/react";
import {
  Welcome,
  SampleReview,
  type SampleDestination,
} from "./Welcome";
import { FrameReview, shootTitle } from "./Rolls";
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
  Clapperboard,
} from "lucide-react";
import { GlassStyles } from "@/components/liquid-glass";
import { TopNavChrome } from "@/components/layout/TopNavChrome";
import { CullingWorkspace } from "@/features/culling/CullingWorkspace";
import { DeliveryPillarView } from "@/features/delivery/DeliveryPillarView";
import { StudioPillarView } from "@/features/studio/StudioPillarView";
import { BusinessPillarView } from "@/features/business/BusinessPillarView";
import { SAMPLE_SHOOTS } from "@/data/sampleShoots";
import { useStudioStore } from "@/state/useStudioStore";
import {
  computeShootTelemetry,
  resolveEffectiveVerdict,
  reviewStatus,
} from "@/lib/cullingEngine";
import type {
  AppSettings,
  ShootProject,
  CullingGenre,
  ViewerMode,
  VerdictFilter,
} from "@/types/culling";
import { PreviewContext, ToolPreview } from "./preview";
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
import "./portrait-tour.css";
import { StudioCalendar, useCalendarState } from "./StudioCalendar";
import { Business, usePipeline } from "./Business";
import { Automations, useAutomationSession } from "./Rooms";

import { Settings } from "./Settings";
import "./workspace-theme.css";
import "./refinements.css";
import "./details.css";
import "./workspace-layout.css";
import "./secondary-tools.css";
import "./studio-finish.css";
import { acknowledgeTool } from "./toolFeedback";

const tools = [
  ["Home", "Today", ""],
  ["Shoot library", "Culling", ""],
  ["Client galleries", "Delivery", "galleries"],
  ["Gallery sharing", "Delivery", "manage"],
  ["Guest matching", "Delivery", "facematch"],
  ["Print store", "Delivery", "store"],
  ["Watermark & FTP", "Delivery", "lab"],
  ["Digital albums", "Studio", "albums"],
  ["Invitations", "Studio", "invitations"],
  ["Portfolio website", "Studio", "portfolio"],
  ["Bookings", "Studio", "booking"],
  ["Add booking", "Studio", "new-booking"],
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

function ShortcutGuide({ mode }: { mode: "basic" | "advanced" | "all" }) {
  function rows(commands: [string, string][]) {
    return (
      <dl>
        {commands.map(([action, keys]) => (
          <div key={action}>
            <dt>{action}</dt>
            <dd><kbd>{keys}</kbd></dd>
          </div>
        ))}
      </dl>
    );
  }

  return (
    <div className="shortcut-guide">
      <h3>Global</h3>
      {rows([["Quick search", keyName + " K"], ["Show shortcuts", "?"]])}
      <h3>Both review modes</h3>
      {rows([
        ["Previous · Next photo", "← · →"],
        ["Keep · Review later · Cull", "P · R · X"],
        ["Undo", keyName + " Z"],
        ["Back to shoots", "Esc"],
      ])}
      {mode !== "advanced" && (
        <>
          <h3>Basic review</h3>
          {rows([["Compare · Single", "C"]])}
        </>
      )}
      {mode !== "basic" && (
        <details open={mode === "advanced"}>
          <summary>Advanced review</summary>
          {rows([
            ["Grid · Loupe · Compare", "G · E · C"],
            ["Clear verdict", "U"],
            ["Rate frame", "1 – 5"],
            ["Clear rating", "0"],
            ["Zoom", "Z"],
            ["Stack bursts", "Space"],
            ["Side panels", "[   ]"],
            ["Filmstrip", "T"],
          ])}
        </details>
      )}
    </div>
  );
}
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
    const sheet = ref.current!;
    sheet.showModal();
    sheet.querySelector<HTMLInputElement>("[data-search], [data-license]")?.focus();
    return () => sheet.close();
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
  const [settings, configure] = useWorkspaceState("settings", initial),
    [sound, mute] = useWorkspaceState("sound", true);
  const calendar = useCalendarState();
  const pipeline = usePipeline();
  const [libraries, setLibraries] = useWorkspaceState<Record<string, Library>>("libraries", {});
  const automationSession = useAutomationSession();
  const [ops,setOps]=useWorkspaceState("ops", emptyOps);
  const [services,setServices]=useWorkspaceState("services", rates);
  const expenseLog = useWorkspaceState<[string, number][]>("expenseLog", [
    ["Studio rental", 12000],
    ["Second photographer", 8400],
    ["Album test print", 1250],
  ]);
  const [page, setPage] = useState("Culling"),
    [tab, setTab] = useState(""),
    [modal, setModal] = useState(""),
    [notice, tell] = useState("");
  const [inSettings, setInSettings] = useState(false);
  function show(title: string) {
    if (title === "Activate license") setLicenseFromPlans(modal === "Pro");
    if (title === "Settings") {
      setModal("");
      setInSettings(true);
      window.scrollTo(0, 0);
    } else setModal(title);
  }
  const [intro, setIntro] = useState<"tour" | "sample" | null>(null);
  const [quickReview, setQuickReview] = useState(false);
  const [sampleId, setSampleId] = useState(samples[0].id);
  const [sampleIndex, setSampleIndex] = useState(0);
  const [shoots, setShoots] = useWorkspaceState("shoots", samples),
    [room, enter] = useState(""),
    [current, choose] = useWorkspaceState("current", samples[0].id),
    [mode, view] = useState<ViewerMode>("loupe"),
    [filter, limit] = useState<VerdictFilter>("all"),
    [undo, record] = useState<ShootProject[]>([]);
  const [p, setProfile] = useWorkspaceState("p", defaults),
    [term, find] = useState("");
  const [viewed, visit] = useWorkspaceState<string[]>("viewed", []),
    [edited, editors] = useWorkspaceState<string[]>("edited", []);
  const [clientBooks, chooseBook] = useWorkspaceState<Record<string, boolean>>("clientBooks", {});
  const [fonts, font] = useWorkspaceState<Record<string, string>>("fonts", {});
  const [visited, remember] = useState<string[]>([]);
  const [covers, cover] = useWorkspaceState<Record<string, string>>("covers", {}),
    [albums, book] = useWorkspaceState<Record<string, DigitalAlbum>>("albums", {}),
    [portals, portal] = useWorkspaceState<Record<string, ClientGallery>>("portals", {}),
    [preview, peek] = useState(false);
  const sessions = useRef<
    Record<
      string,
      { mode: ViewerMode; filter: VerdictFilter; undo: ShootProject[] }
    >
  >({});
  const [comparePlans, compare] = useState(false);
  const [licenseFromPlans, setLicenseFromPlans] = useState(false);
  const [destination, setDestination] = useWorkspaceState("destination", "Beside originals");
  const [pro, activate] = useWorkspaceState("pro", false),
    [format, output] = useWorkspaceState("format", "XMP sidecars"),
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
  const [lightLook,rememberLight] = useWorkspaceState("lightLook",0);
  const theme = () => {
    if (!dark) rememberLight(p.look);
    setProfile({ ...p, look: dark ? lightLook : 2 });
    prefs({ theme: dark ? "light" : "dark" });
  };
  const chosen = keepers(target),
    hero = chosen.find((f) => f.src === covers[current]) || chosen[0];
  const brand = p.brand.trim() || "StillRoom";
  // An approved shortlist belongs to the client. Later culling changes the
  // photographer's keeper set, but must not rewrite a submitted selection.
  const savedGallery = portals[current];
  const retained = new Set(savedGallery?.status === "approved" ? savedGallery.selectedFrameIds : []);
  const proofFrames = retained.size
    ? target.frames.filter(f => retained.has(f.id) || resolveEffectiveVerdict(f, target.strictness) === "pick")
    : chosen;
  const selection = proofFrames.map((f) => f.id);
  const proofCover = proofFrames.find(f => f.src === covers[current]) ?? hero ?? proofFrames[0];
  const galleryTitle=(id:string,name:string)=>portals[id]?.title || ({
      "shoot-portrait-burst":"Studio Portraits",
      "shoot-street-walk":"Midtown & Neon",
      "shoot-field-wildlife":"Field & Botanical"
    }[id] ?? name);
  const linkedJob=studio.quotations.find(q=>q.id===libraries[current]?.quoteId && q.status==="accepted");
  const gallery: ClientGallery = {
    ...studio.galleries[0],
    ...portals[current],
    eventDate: target.createdAt.slice(0, 10),
    videoReelTitle: undefined,
    id: "proof-" + current,
    shootId: current,
    title: galleryTitle(current,target.name),
    clientName: linkedJob?.clientName || target.name,
    coverSrc: proofCover?.src || target.frames[0].src,
    frameIds: selection,
    selectedFrameIds: (portals[current]?.selectedFrameIds || []).filter((id) =>
      selection.includes(id),
    ),
    accessMode: "public",
    pinCode: "",
    selectionLimit: proofFrames.length,
    comments: portals[current]?.comments || [],
    watermarkEnabled: true,
  };
  const approved =
    gallery.status === "approved" && gallery.selectedFrameIds.length > 0;
  const clientBook = approved && !!clientBooks[current];
  const albumFrames = clientBook
    ? proofFrames.filter((f) => gallery.selectedFrameIds.includes(f.id))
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
            status:"confirmed" as const, depositInr:0,
            id: "sample-booking", sessionType:"Portrait Studio" as const,durationMin:60,
            title: firstProject.name,
            clientName: firstProject.name,
            dateLabel: new Date(firstProject.createdAt).toLocaleDateString(
              "en-US",
              { weekday: "short", month: "short", day: "numeric", year:"numeric" },
            ),
            timeLabel: "11:00",
          },
        ]
      : []),
    ...studio.bookingSlots,
    {
      status:"confirmed" as const, depositInr:0,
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
    if (profile.look !== 2) rememberLight(profile.look);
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
    [...t, t[2] === "facematch" ? "guest face match" : ""].join(" ").toLowerCase().includes(term.trim().toLowerCase()),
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
    setInSettings(false);
    tell("");
    enter("");
    if (section === "Edit") editors((ids) => [...new Set([...ids, current])]);
    if (section === "Studio" && sub === "new-booking") {
      calendar.select({ id: "", date: new Date().setHours(0, 0, 0, 0) });
      calendar.setCreating(true);
      sub = "booking";
    }
    const toolTab =
      sub ||
      ({ Delivery: "galleries", Business: "pipeline", Studio: "booking" }[
        section
      ] ??
        "");
    if (!["booking", "galleries", "pipeline"].includes(toolTab) && ["Delivery", "Business", "Studio"].includes(section))
      remember((keys) => [...new Set([...keys, section + "/" + toolTab])]);
    setPage(section);
    setTab(toolTab);
    window.scrollTo(0, 0);
  }
  function open(a: ShootProject, m?: ViewerMode) {
    go("Culling");
    setQuickReview(!m);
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
  function reviewFromHome(id: string, verdict: "pick" | "reject") {
    const session = sessions.current[target.id];
    sessions.current[target.id] = {
      mode: session?.mode ?? "grid",
      filter: session?.filter ?? "all",
      undo: [...(session?.undo ?? []), target],
    };
    const frames = target.frames.map((frame) =>
      frame.id === id ? { ...frame, manualVerdict: verdict } : frame,
    );
    patch(target, { frames, status: reviewStatus({ ...target, frames }) });
  }
  function undoHomeReview() {
    const previous = sessions.current[target.id]?.undo.pop();
    if (previous) patch(target, previous);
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
  function returnFromOffer() {
    show(origin);
    from("");
  }
  function backToPlans() {
    fail(false);
    license("");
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
    setIntro("sample");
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
        Delivery: ".delivery-v2 #switch",
        Project: ".back-rolls",
        Culling: ".sample-launch",
      }[destination];
      const control = Array.from(
        document.querySelectorAll<HTMLElement>(selector),
      ).find((element) => element.getClientRects().length > 0);
      control?.focus({ preventScroll: true });
    });
  }
  const sampleShoot = shoots.find((x) => x.id === sampleId)!;
  const startSample = () => trySample(sampleShoot);
  function finishTour(frameId: string) {
    const index = sampleShoot.frames.findIndex((frame) => frame.id === frameId);
    setSampleIndex(index);
    choose(sampleShoot.id);
    if (sampleShoot.frames[index].manualVerdict !== "pick") {
      const saved = sessions.current[sampleShoot.id];
      sessions.current[sampleShoot.id] = {
        mode: saved?.mode ?? "grid",
        filter: saved?.filter ?? "all",
        undo: [...(saved?.undo ?? []), sampleShoot],
      };
      updateFrame(sampleShoot, frameId, { manualVerdict: "pick" });
    }
    backToShoots();
  }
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
      if (e.key === "Escape") {
        if (inSettings) setInSettings(false);
        else if (active) go("Culling");
      }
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
        tab: tab === "manage" ? "galleries" : tab,
        notice: tell,
        expenseLog,
        project: target.name,
        photos: target.frames.map((f) => f.src),
        brand: [p.initials, brand].filter(Boolean).join(" · "),
      }}
    >
      <JobContext.Provider value={{
        galleries:shoots.map(s=>({id:s.id,name:s.name,title:galleryTitle(s.id,s.name),quoteId:libraries[s.id]?.quoteId,count:portals[s.id]?.selectedFrameIds.length||libraries[s.id]?.localPicks.length||0})),
        openGallery:id=>{choose(id);go("Delivery","galleries")},
        linkGallery:(id,quoteId)=>setLibraries(prev=>({...prev,[id]:{...(prev[id]??{tags:{},notes:{},files:[],localPicks:[]}),quoteId:quoteId||undefined}})),
        proofs:Object.entries(libraries).map(([id,v])=>({id,title:galleryTitle(id,shoots.find(s=>s.id===id)?.name||id),due:v.due||"",returned:!!(v.localPicks.length||portals[id]?.selectedFrameIds.length)})),ops,setOps,commit:studio.replaceJobs,records: studio,brand:p.brand.trim()||"StillRoom",services,setServices,
        slots,
        snapshot:()=>({format:"StillRoom jobs",version:1,saved:new Date().toISOString(),
          delivery:shoots.filter(s=>libraries[s.id]||portals[s.id]).map(({id,name})=>{
            const {quoteId,timeline,due,prices,tickets,resolved,preset,intro,tags={},notes={},localPicks=[]}=libraries[id]||{};
            return {shootId:id,shootName:name,title:galleryTitle(id,name),picks:portals[id]?.selectedFrameIds||[],status:portals[id]?.status||"draft",
              library:{quoteId,timeline,due,prices,tickets,resolved,preset,intro,tags,notes,localPicks}};
          }),
          leads:studio.leads,quotations:studio.quotations,bookingSlots:studio.bookingSlots,
          ops,services,checks:calendar.checks,expenses:expenseLog[0],done:Object.keys(pipeline.completed).filter(k=>pipeline.completed[k])}),
        replace:s=>{
          if(s.delivery){
            const matching=s.delivery.filter(r=>shoots.some(a=>a.id===r.shootId&&a.name===r.shootName));
            setLibraries(prev=>Object.fromEntries(shoots.filter(({id})=>prev[id]?.files.length||matching.some(r=>r.shootId===id)).map(({id})=>{
              const saved=matching.find(r=>r.shootId===id)?.library;
              return [id,{...(saved||{tags:{},notes:{},localPicks:[]}),files:prev[id]?.files||[]}];
            })));
            portal(prev=>Object.fromEntries(matching.map(({shootId,title,picks,status})=>[shootId,{
              ...studio.galleries[0],...prev[shootId],shootId,id:"proof-"+shootId,title,selectedFrameIds:picks,status,comments:prev[shootId]?.comments||[]
            }])));
          }else setLibraries(prev=>Object.fromEntries(Object.entries(prev).map(([id,v])=>[id,{...v,quoteId:undefined}])));
          setOps(s.ops??emptyOps);setServices(s.services??rates);studio.replaceJobs(s);expenseLog[1](s.expenses);
          pipeline.check(Object.fromEntries(s.done.map(k=>[k,true])));
          pipeline.pick("");pipeline.setFilter(-1);calendar.select({id:s.bookingSlots[0].id});
          calendar.update(s.checks);go("Business");setInSettings(true);
        },
        update:studio.updateLead,
        jump:(id,panel,quoteId)=>{pipeline.pick(id);pipeline.setFilter(-1);pipeline.request({panel,quoteId});go("Business")},
        fromSession:id=>{const q=studio.quotations.find(q=>q.id===id);if(q){pipeline.pick(q.leadId);pipeline.setFilter(-1);pipeline.request({panel:"Booking details",quoteId:id});go("Business")}},
        schedule:id=>{calendar.select({id});go("Studio","booking")}
      }}>
      <MotionConfig reducedMotion="user">
        <div className={"stillroom-app os look" + p.look} onClickCapture={acknowledgeTool}>
          <GlassStyles />
          {intro === "tour" && (
            <Welcome
              shoot={sampleShoot}
              exit={backToShoots}
              finish={finishTour}
            />
          )}
          {intro === "sample" && active && (
            <SampleReview
              key={active.id}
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
          {inSettings && (
            <Settings
              p={p}
              settings={settings}
              pro={pro}
              theme={theme}
              prefs={prefs}
              personalize={personalize}
              show={show}
              go={go}
              tour={tour}
              upgrade={upgrade}
              exit={() => setInSettings(false)}
            />
          )}
          <Activity mode={intro || inSettings ? "hidden" : "visible"}>
            {active && quickReview && (
              <FrameReview
                autoAdvance={settings.autoAdvance}
                key={active.id}
                shoot={active}
                previous={undo.at(-1)}
                undo={undoEdit}
                decide={(id, manualVerdict) =>
                  updateFrame(active, id, { manualVerdict })
                }
                exit={() => go("Culling")}
                project={() => go("Project")}
                advanced={() => setQuickReview(false)}
                exportShoot={() => exportShoot(active)}
                deliver={() => go("Delivery", "galleries")}
              />
            )}
            {viewed.map((id) => {
              const active = shoots.find((x) => x.id === id)!;
              return (
                <Activity
                  key={id}
                  mode={room === id && !quickReview ? "visible" : "hidden"}
                >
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
                homeReview={{ decide: reviewFromHome, undo: undoHomeReview }}
                exporter={exportShoot}
                show={(s) => (s === "Import shoot" ? startImport() : show(s))}
                theme={theme}
                dark={dark}
                pro={pro}
                slots={slots}
                schedule={(id) => {
                  calendar.select({ id });
                  go("Studio", "booking");
                }}
                cover={hero?.src || ""}
                setCover={(src) => cover({ ...covers, [current]: src })}
                client={() => peek(true)}
                automations={
                  <Automations
                    key={tab}
                    p={p}
                    rules={studio.workflows}
                    presets={studio.colorPresets}
                    samples={samples.map((s) => s.frames[0].thumbSrc)}
                    save={studio.saveWorkflowRule}
                    toggle={studio.toggleWorkflowRule}
                    session={automationSession}
                    directLab={tab === "color"}
                    go={go}
                    show={show}
                  />
                }
                business={
                  <Business p={p} studio={studio} pipeline={pipeline} go={go} show={show} />
                }
                calendar={
                  <StudioCalendar
                    p={p}
                    slots={slots}
                    calendar={calendar}
                    save={studio.saveBookingSlot}
                    go={go}
                    show={show}
                  />
                }
                delivery={
                  <Delivery
                    library={libraries[current]}
                    store={(value) => setLibraries((prev) => ({ ...prev, [current]: value }))}
                    key={current}
                    p={p}
                    shoot={target}
                    shoots={shoots}
                    covers={covers}
                    portals={portals}
                    gallery={gallery}
                    restoreApproved={() => {
                      const frames = target.frames.map(f => retained.has(f.id) && resolveEffectiveVerdict(f, target.strictness) !== "pick"
                        ? { ...f, manualVerdict: "pick" as const } : f);
                      patch(target, { frames, status: reviewStatus({ ...target, frames }) });
                      tell("Approved photos restored to keepers");
                    }}
                    save={(g) => portal({ ...portals, [current]: g })}
                    select={choose}
                    setCover={(src) => cover({ ...covers, [current]: src })}
                    font={fonts[current] || "Editorial"}
                    typography={(v) => font({ ...fonts, [current]: v })}
                    go={go}
                    show={show}
                    review={() => open(target)}
                    album={() => {
                      chooseBook({ ...clientBooks, [current]: true });
                      go("Studio", "albums");
                    }}
                    details={() => peek(true)}
                  />
                }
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
                      <ToolPreview tab={toolTab}>
                      <div className="os-view" data-tool={toolTab}>
                        {section === "Delivery" ? (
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
                          toolTab === "albums" && !albumFrames.length ? (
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
                            onMoveLeadStage={id=>{
                              const q=studio.quotations.find(v=>v.leadId===id);
                              pipeline.pick(id);pipeline.setFilter(-1);
                              pipeline.request({quoteId:q?.id,panel:(ops.files[id]?.state??"Active")!=="Active"?"Client file":!q?"Create quote":q.status==="accepted"?"Booking details":"Quote details"});
                              go("Business");
                            }}
                            onAddLead={studio.addLead}
                            onUpdateQuotation={studio.updateQuotation}
                            onSignContract={studio.signContract}
                            onToggleStaffPermission={
                              studio.toggleStaffPermission
                            }
                          />
                        ) : null}
                      </div>
                      </ToolPreview>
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
                frames={[proofCover, ...proofFrames.filter((x) => x !== proofCover)].filter(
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
                modal === "Checkout" || (modal === "Activate license" && licenseFromPlans)
                  ? backToPlans()
                  : modal === "Pro" && origin
                    ? returnFromOffer()
                    : close()
              }
            >
              {modal === "Pro" && <p className="os-overline">Lifetime license · Mac + Windows</p>}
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
                    placeholder="Search clients, shoots, tools…"
                  />
                  <div className="os-menu">
                    <RecordSearch term={term}/>{matching.map(([label, section, sub]) => (
                      <button key={label} onClick={() => go(section, sub)}>
                        <StudioIcon
                          name={section === "Today" ? "Home" : sub === "new-booking" ? "booking" : sub || section}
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
                          <img src={a.frames[0].thumbSrc} alt="" />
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
                                : v === "Pro" ? upgrade() : show(v);
                          }}
                        >
                          <ArrowUpRight />
                          {v === "Import shoot" ? "Choose a sample shoot" : v}
                        </button>
                      ))}
                  </div>
                  <div className="sr-search-empty">
                    <NoResults subject="results" hint="Try a client name, quote number or tool." reset={() => find("")} />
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
                          <img src={starter(i).frames[0].src} alt="" />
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
                  <button className="os-link" onClick={() => open(target)}>
                    Compare frames
                  </button>
                </>
              )}
              {modal === "Video selects" && (
                <Clips frames={target.frames.map((f) => f.src)} />
              )}
              {modal === "Shortcuts" && (
                <ShortcutGuide mode={inSettings || !active ? "all" : quickReview ? "basic" : "advanced"} />
              )}
              {modal === "Shortcuts" && !inSettings && active && quickReview && (
                <button className="os-link" onClick={() => { close(); setQuickReview(false); }}>
                  Advanced review <ArrowRight size={15} />
                </button>
              )}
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
                    <span className="license-stamp"><Mark size={21} /> StillRoom Pro</span>
                    <strong>{shootTitle(target)}</strong>
                    <small>{stats.kept} {stats.kept === 1 ? "keeper" : "keepers"} · {stats.total} frames</small>
                  </div>
                  <div className="license-price"><strong>$49</strong> once · No subscription</div>
                  <h3>{origin === "Export" ? "Unlock more export formats" : "Included with Pro"}</h3>
                  {[...new Set([...(origin === "Export" ? [1] : []), ...p.goals, 0, 1, 5])].slice(0, 3).map((n) => (
                    <div className="perk" key={n}>
                      <Glyph i={4 + n} size={18} />
                      {n === 1 ? "Export a CSV or copy original files" : benefits[n]}
                    </div>
                  ))}
                  <button
                    className="os-link"
                    aria-expanded={comparePlans}
                    aria-controls={comparePlans ? "plan-comparison" : undefined}
                    onClick={() => compare(!comparePlans)}
                  >
                    {comparePlans ? "Hide comparison" : "Compare all features"}
                  </button>
                  {comparePlans && (
                    <table id="plan-comparison" aria-label="Plan comparison">
                      <thead><tr><th>Included</th><th>Free trial</th><th>Pro</th></tr></thead>
                      <tbody>
                        {[
                          "Access|14 days|Lifetime",
                          "Shoots|Unlimited|Unlimited",
                          "Culling|Standard|Fast batch",
                          "Gallery drafts|Yes|Yes",
                          "Exports|XMP|XMP, CSV, copies",
                        ].map((row) => (
                          <tr key={row}>
                            {row.split("|").map((x, i) => (
                              i === 0 ? <th scope="row" key={i}>{x}</th> : <td key={i}>{x}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  <p>
                    Preview checkout only. You won’t be charged.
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
                    onClick={returnFromOffer}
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
                    No charge or payment details required. This activates Pro in your preview workspace.
                  </p>
                  <button className="workspace-primary" onClick={upgraded}>
                    Confirm simulated purchase
                  </button>
                  <button className="os-link" onClick={backToPlans}>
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
                    data-license
                    aria-invalid={error}
                    aria-describedby={error ? "license-error" : undefined}
                    spellCheck={false}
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
                    <p id="license-error" role="alert">Enter the sample key shown above.</p>
                  )}
                  <button
                    className="workspace-primary"
                    onClick={() =>
                      key.trim() === "SR-DEMO-2026" ? upgraded() : fail(true)
                    }
                  >
                    Activate Pro
                  </button>
                  {licenseFromPlans && (
                    <button className="os-link" onClick={backToPlans}>
                      Back to Pro
                    </button>
                  )}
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
      </JobContext.Provider>
    </PreviewContext.Provider>
  );
}
const root=createRoot(document.getElementById("root")!);
openWorkspace().then(()=>root.render(
  <>
  <SaveWarning/>
  <PhotoSession>
    <App />
  </PhotoSession>
  </>
)).catch(()=>root.render(<main className="storage-failure">
  <h1>Couldn’t open your local workspace</h1>
  <p>Check browser storage permissions and close any other StillRoom tabs. Your saved records have not been replaced.</p>
  <button onClick={()=>location.reload()}>Try again</button>
</main>));

import { EmptyState, NoResults } from "./EmptyState";
import { useWorkspaceState } from "./workspace";
import {DeliveryPilot} from "./DeliveryPilot";
import {Label} from "./Pilot";
import {extras,type Prices,type Ticket} from "./proofOrders";
import {LabOrders,presets} from "./LabOrders";
import {CopyDraft} from "./Workflow";
import {
  useEffect,
  useState,
  useRef,
  useLayoutEffect,
  type ReactNode,
} from "react";
import qr from "qrcode-generator";
import {
  type Picture,
  type Recipe,
  download,
  safe,
  blobOf,
  packagePhotos,
  photoList,
  renderPhoto,
} from "./deliveryExports";
import type { ClientGallery } from "@/types/studio";
import type { PhotoFrame } from "@/types/culling";
import { treatment, usePhotos } from "./Photography";
import { icon } from "./WorkspaceIcons";
import "./delivery-kit.css";

import { GalleryLinks } from "./GalleryLinks";
export type Library = {
  quoteId?:string;
  timeline?:Record<string,string[]>;due?:string;prices?:Prices;tickets?:Ticket[];resolved?:string[];preset?:keyof typeof presets;intro?:string;
  files: File[];
  tags: Record<string, string>;
  notes: Record<string, string>;
  localPicks: string[];
};
const empty: Library = { files: [], tags: {}, notes: {}, localPicks: [] };
type Props = {
  brand: string;
  gallery: ClientGallery;
  frames: PhotoFrame[];
  save: (g: ClientGallery) => void;
  library?: Library;
  store: (v: Library) => void;
};
const tools = [
  [
    "Photo lab",
    "Resize, grade & watermark",
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" fill="#ffd996" />
      <path d="M6 9h12M6 15h12" />
      <circle cx="10" cy="9" r="2" fill="white" />
      <circle cx="15" cy="15" r="2" fill="white" />
    </>,
  ],
  [
    "Offline proofs",
    "Send photos & collect picks",
    <>
      <rect
        x="5"
        y="3"
        width="16"
        height="16"
        rx="3"
        fill="#e3d6ff"
        transform="rotate(9 13 11)"
      />
      <rect x="2" y="6" width="16" height="15" rx="3" fill="#fff" />
      <path
        fill="#ff927a"
        d="M10 17Q2 11 7 10Q9 9 10 11Q11 9 13 10Q18 11 10 17Z"
      />
    </>,
  ],
  [
    "Event QR",
    "Make a printable sign",
    <>
      <rect x="2" y="2" width="20" height="20" rx="4" fill="#ade8d7" />
      <path fill="white" d="M6 6h4v4H6zM14 6h4v4h-4zM6 14h4v4H6z" />
      <path d="M14 14h4v4m-4 0v-1" />
    </>,
  ],
] as const;
const grades: Record<string, string> = {
  "As edited": "",
  "Warm print": "sepia(.24) saturate(1.15) contrast(1.04)",
  "Soft light": "brightness(1.08) contrast(.92)",
  Silver: "grayscale(1) contrast(1.12)",
};
function Action({ children, run }: { children: ReactNode; run: () => void }) {
  return (
    <button className="kit-btn" onClick={run}>
      {children}
    </button>
  );
}
function EventCard({ scope,title, brand,initial }: { scope:string; title: string; brand: string; initial?:string }) {
  const [layout,layoutChange]=useWorkspaceState(scope+".poster.layout", "Table")
  const [link, setLink] = useWorkspaceState(scope+".poster.link", ""),
    [event, setEvent] = useWorkspaceState(scope+".poster.event", title),
    [caption, setCaption] = useWorkspaceState<string>(scope+".poster.caption", initial||"Scan to view the gallery"),
    [error, fail] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = canvas.current!,
      g = c.getContext("2d")!;
    g.fillStyle = layout==="Table"?"#faf6ed":layout==="Entrance"?"#1c3046":"#f5e8eb";
    g.fillRect(0, 0, c.width, c.height);
    const ink=layout==="Entrance"?"white":"#18283c";
    g.fillStyle=ink
    if(layout==="Invitation"){g.strokeStyle="#be8954";g.lineWidth=6;g.strokeRect(32,32,1136,1586);g.font="italic 42px Georgia";g.fillText("You’re invited",471,191)}
    if(layout==="Entrance"){g.font="bold 47px sans-serif";g.fillText("WELCOME",462,195)}
    g.textAlign = "center";
    g.font = "600 38px sans-serif";
    g.fillText(brand, 600, 128, 1000);
    g.font = "italic 94px Georgia";
    g.fillText(event, 600, 292, 1100);
    g.font = "48px sans-serif";
    g.fillText(caption, 600, 1460, 1050);
    g.fillStyle = "white";
    g.fillRect(110, 350, 980, 980);
    g.fillStyle = "#121820";
    try {
      const url = new URL(link.trim());
      if (
        !["https:", "http:"].includes(url.protocol) ||
        url.password ||
        url.username
      )
        throw Error();
      const code = qr(0, "M");
      code.addData(url.href);
      code.make();
      const count = code.getModuleCount(),
        step = Math.floor(980 / (count + 8)),
        start = Math.floor((980 - step * count) / 2);
      for (let y = 0; y < count; y++)
        for (let x = 0; x < count; x++)
          if (code.isDark(y, x))
            g.fillRect(
              110 + start + x * step,
              350 + start + y * step,
              step,
              step,
            );
      g.fillStyle=ink;g.font = "32px sans-serif";
      g.fillText(url.host, 600, 1540, 1040);
      fail("");
    } catch {
      g.font = "46px sans-serif";
      g.fillText("Add your link", 600, 850);
      fail(
        link
          ? "Use a valid, shorter HTTP or HTTPS link."
          : "Enter the published link to create your QR code.",
      );
    }
  }, [event, brand, caption, link,layout]);
  return (
    <div className="kit-grid">
      <canvas
        width="1200"
        height="1650"
        ref={canvas}
        aria-label="Event poster preview"
      />
      <div>
        <label>
          Poster layout<select value={layout} onChange={e=>layoutChange(e.target.value)}><option>Table</option><option>Entrance</option><option>Invitation</option></select>
        </label>
        <label>
          Published link
          <input
            type="url"
            placeholder="https://yourstudio.com/gallery"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
        </label>
        <label>
          Event name
          <input
            maxLength={60}
            value={event}
            onChange={(e) => setEvent(e.target.value)}
          />
        </label>
        <label>
          Invitation
          <input
            maxLength={80}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
        </label>
        <p>
          {error ||
            "Test the code before printing. The link must already be accessible to guests."}
        </p>
        <button
          className="primary"
          disabled={!!error || !event.trim()}
          onClick={async () =>
            download(await blobOf(canvas.current!), safe(event) + "-QR.png")
          }
        >
          Download QR poster
        </button>
        <button className="kit-btn" disabled={!!error} onClick={()=>{const w=window.open("","_blank");if(!w)return;const img=w.document.createElement("img");img.style.cssText="width:100%;max-height:94vh;object-fit:contain";img.onload=()=>w.print();img.src=canvas.current!.toDataURL();w.document.body.append(img)}}>Print test</button>
      </div>
    </div>
  );
}
function Preview({ photo, recipe }: { photo?: Picture; recipe: Recipe }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let active = true;
    const el = ref.current!;
    el.textContent = photo ? "Preparing preview…" : "Choose a photo";
    if (!photo) return;
    const timer = setTimeout(
      () =>
        renderPhoto(photo, {
          ...recipe,
          longEdge: Math.min(860, recipe.longEdge),
        })
          .then((c) => {
            if (active) el.replaceChildren(c);
          })
          .catch((e) => {
            if (active) el.textContent = e.message;
          }),
      90,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [photo?.src, photo?.scale, photo?.filter, recipe]);
  return <div className="kit-preview" ref={ref} />;
}
export default function DeliveryKit({
  brand,
  gallery,
  frames,
  save,
  library = empty,
  store,
}: Props) {
  const removal = useRef<HTMLDialogElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  useLayoutEffect(() => {
    if (confirmClear) removal.current?.showModal();
  }, [confirmClear]);
  const [tab, open] = useState(-1),
    dialog = useRef<HTMLDialogElement>(null);
  const [local, source] = useWorkspaceState(gallery.shootId+".kit.local", !frames.length || !!library.files.length),
    [urls, setUrls] = useState<string[]>([]);
  const [query, search] = useState(""),
    [tag, label] = useState(""),
    [selection, select] = useWorkspaceState<string[] | null>(gallery.shootId+".kit.selection", null),
    [focus, show] = useState("");
  const [message, tell] = useState(""),
    [busy, working] = useState(false),
    [limit, cap] = useWorkspaceState(gallery.shootId+".kit.limit", library.preset?Math.min(library.files.length||frames.length,presets[library.preset][1]):0);
  const [recipe, setRecipe] = useWorkspaceState<Recipe>(gallery.shootId+".kit.recipe", {
    longEdge: 1920,
    format: "jpeg",
    quality: 85,
    mark: library.preset?brand+" · "+library.preset:brand,
    opacity: 65,
    position: "Right",
    filter: "",
  });
  const task = useRef<AbortController | null>(null);
  const { looks } = usePhotos()!;
  const proof = tab === 1;
  useLayoutEffect(() => {
    if (tab >= 0) dialog.current?.showModal();
    else dialog.current?.close();
  }, [tab]);
  useLayoutEffect(() => {
    if (tab < 0 || !local || tab === 2) return;
    const list = library.files.map((file) => URL.createObjectURL(file));
    setUrls(list);
    return () => list.forEach((url) => URL.revokeObjectURL(url));
  }, [library.files, tab, local]);
  useEffect(() => () => task.current?.abort(), []);
  const items: Picture[] = local
    ? library.files.map((file, i) => ({
        id: "file-" + file.name + "-" + file.size + "-" + file.lastModified,
        filename: file.name,
        src: urls[i],
      }))
    : frames.map((f) => {
        const style = treatment(looks[f.id]);
        return {
          id: f.id,
          filename: f.filename,
          src: f.src,
          filter: style.filter,
          scale: Number(style.scale || 1),
        };
      });
  items.forEach((p) => (p.tag = library.tags[p.id]));
  const visible = items.filter((p) =>
    (p.filename + " " + (p.tag || ""))
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const chosen =
    selection === null ? items : items.filter((p) => selection.includes(p.id));
  const current =
    visible.find((p) => p.id === focus) ||
    (query.trim() ? visible[0] : chosen[0] || visible[0]);
  const picks = local ? library.localPicks : gallery.selectedFrameIds;
  function reset() {
    compare(undefined);select(null);
    show("");
    search("");
    tell("");
    cap(0);
  }
  function patch(change: Partial<Recipe>) {
    setRecipe({ ...recipe, ...change });
    tell("");
  }
  const [review,compare]=useState<{ids:string[],notes:Record<string,string>,unmatched:string[],tickets:Ticket[],source:boolean}>()
  function cancel() {
    compare(undefined);
    task.current?.abort();
    task.current = null;
    working(false);
    open(-1);
    tell("");
  }
  async function run() {
    const controller = new AbortController();
    task.current = controller;
    working(true);
    try {
      const blob = await packagePhotos(
        chosen,
        recipe,
        gallery.title,
        brand,
        Math.min(limit || chosen.length, chosen.length),
        proof,
        controller.signal,
        tell,library.due,library.prices,library.intro,
      );
      if (controller.signal.aborted) return;
      download(
        blob,
        safe(gallery.title) + (proof ? "-proofs.html" : "-photos.zip"),
      );
      tell("Download prepared · " + (blob.size / 1048576).toFixed(2) + " MB");
    } catch (e) {
      if (!controller.signal.aborted)
        tell(e instanceof Error ? e.message : "Could not prepare files.");
    } finally {
      if (task.current === controller) working(false);
    }
  }
  async function loadPicks(file:File){
    compare(undefined)
    try{
      if(file.size>2000000)throw Error()
      const {picks:result,title,version="legacy"}=JSON.parse(await file.text())
      if(typeof version!=="string"||version.length>100||title!==gallery.title||!Array.isArray(result)||!result.length)throw Error()
      const notes:Record<string,string>={},ids:string[]=[],unmatched:string[]=[],seen=new Set<string>()
      const tickets:Ticket[]=[];const index=new Map(items.map(p=>[p.id,p.filename]))
      for(const v of result){
        if(typeof v.id!=="string"||typeof v.filename!=="string"||seen.has(v.id)||typeof v.note!=="string"||v.note.length>400)throw Error()
        seen.add(v.id)
        if(index.get(v.id)!==v.filename){unmatched.push(v.filename);continue}
        tickets.push({...extras.parse(v),version,id:v.id,filename:v.filename});notes[v.id]=v.note;ids.push(v.id)
      }
      compare({ids,tickets,notes,unmatched,source:local});tell("")
    }catch{tell("Choose a valid selections.json from this gallery. No picks changed.")}
  }
  function applyReview(merge:boolean){
    if(!review||review.source!==local||!review.ids.length)return
    const ids=merge?[...new Set([...picks,...review.ids])]:review.ids
    const notes={...library.notes}
    if(!merge)for(const id of picks)delete notes[id]
    if(!local)save({...gallery,selectedFrameIds:ids,status:"proofing"})
    store({...library,tickets:[...(library.tickets||[]).filter(t=>!items.some(i=>i.id===t.id)||merge&&!review.ids.includes(t.id)),...review.tickets],notes:{...notes,...review.notes},localPicks:local?ids:library.localPicks})
    select(ids);show(ids[0]);search("");compare(undefined)
    tell(ids.length+" client picks imported. "+review.unmatched.length+" unmatched files skipped.")
  }
  useLayoutEffect(()=>{if(review)dialog.current?.querySelector(".proof-compare")?.scrollIntoView({block:"nearest"})},[review])
  const filename=(id:string)=>items.find(p=>p.id===id)?.filename||id
  const incoming=new Set(review?.ids),existing=new Set(picks)
  return (
    <section className="delivery-kit">
      <div className="row">
        <h2><Label name="Delivery kit"/></h2>
      </div>
      <GalleryLinks shoot={gallery.shootId}/>
      <div className="kit-actions">
        {tools.map(([name, hint, shape], i) => (
          <button
            key={name}
            onClick={() => {
              tell("");
              open(i);
            }}
          >
            <svg viewBox="0 0 24 24">{shape}</svg>
            <span>
              {name}
              <small>{hint}</small>
            </span>
            {icon("next")}
          </button>
        ))}
      </div>
      <DeliveryPilot library={library} gallery={gallery} brand={brand} store={store} frames={frames.map(f=>({id:f.id,filename:f.filename,src:f.src}))}/>
      <dialog ref={dialog} aria-label={tools[tab]?.[0]} onCancel={cancel}>
        <div className="head">
          <h2>{tools[tab]?.[0]}</h2>
          <button aria-label="Close" onClick={cancel}>
            {icon("close")}
          </button>
        </div>
        {tab === 2 ? (
          <EventCard scope={gallery.shootId} initial={library.preset?presets[library.preset][2]:undefined} brand={brand} title={gallery.title} />
        ) : (
          tab >= 0 && (
            <>
              <fieldset disabled={busy}>
                <div className="kit-tabs">
                  {tools.slice(0, 2).map(([name], i) => (
                    <button
                      aria-pressed={tab === i}
                      key={name}
                      onClick={() => {
                        open(i);
                        tell("");
                      }}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <div className="kit-grid">
                  <div>
                    <div className="kit-line">
                      <select
                        aria-label="Photo source"
                        value={local ? "files" : "keepers"}
                        onChange={(e) => {
                          source(e.target.value === "files");
                          reset();
                        }}
                      >
                        <option value="keepers">
                          Keepers ({frames.length})
                        </option>
                        <option value="files">
                          Local files ({library.files.length})
                        </option>
                      </select>
                      <label className="kit-btn">
                        Add photos
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          onChange={(e) => {
                            const all = Array.from(e.target.files || []);
                            e.target.value = "";
                            const next = [...library.files];
                            for (const file of all)
                              if (
                                [
                                  "image/jpeg",
                                  "image/png",
                                  "image/webp",
                                ].includes(file.type) &&
                                !next.some(
                                  (f) =>
                                    f.name === file.name &&
                                    f.size === file.size &&
                                    f.lastModified === file.lastModified,
                                )
                              )
                                next.push(file);
                            store({ ...library, files: next });
                            source(true);
                            reset();
                            if (
                              next.length - library.files.length !==
                              all.length
                            )
                              tell("Skipped duplicates or unsupported files.");
                          }}
                        />
                      </label>
                    </div>
                    {current ? <Preview photo={current} recipe={recipe} /> : !items.length ? (
                      <EmptyState kind="photos" title={local ? "Add your first photo" : "No keepers yet"}
                        hint={local ? "Use Add photos to choose JPEG, PNG or WebP files." : "Keep a frame in review or switch to Local files."} />
                    ) : null}
                    {current && (
                      <p className="kit-caption">
                        {current.filename}
                        {current.tag && " · " + current.tag}
                        {library.notes[current.id] && (
                          <strong> · {library.notes[current.id]}</strong>
                        )}
                      </p>
                    )}
                    <input
                      type="search"
                      aria-label="Search filename or tag"
                      placeholder="Search filename or tag"
                      value={query}
                      onChange={(e) => search(e.target.value)}
                    />
                    {!!items.length && !visible.length && (
                      <NoResults subject="photos" hint="Try a filename or tag. Your selection is unchanged." reset={() => search("")} />
                    )}
                    <div className="kit-strip">
                      {visible.map((p) => (
                        <button
                          key={p.id}
                          title={p.filename}
                          aria-label={p.filename}
                          aria-pressed={
                            selection === null || selection.includes(p.id)
                          }
                          onClick={() => {
                            show(p.id);
                            tell("");
                          }}
                        >
                          <img loading="lazy" alt="" src={p.src} />
                          {(selection === null || selection.includes(p.id)) &&
                            icon("check")}
                        </button>
                      ))}
                    </div>
                    <div className="kit-line">
                      {current && (
                        <Action
                          run={() =>
                            select(
                              chosen.some((p) => p.id === current.id)
                                ? chosen
                                    .filter((p) => p.id !== current.id)
                                    .map((p) => p.id)
                                : [...chosen.map((p) => p.id), current.id],
                            )
                          }
                        >
                          {chosen.some((p) => p.id === current.id)
                            ? "Exclude"
                            : "Include"}
                        </Action>
                      )}
                      {visible.length > 0 && (
                        <Action run={() => select(visible.map((p) => p.id))}>
                          {query.trim() ? "Select matches" : "Select all"}
                        </Action>
                      )}
                      {!!chosen.length && <Action run={() => select([])}>None</Action>}
                      {picks.length > 0 && (
                        <Action
                          run={() => {
                            select(picks);
                            show(picks[0]);
                            search("");
                          }}
                        >
                          Client picks
                        </Action>
                      )}
                    </div>
                    <div className="kit-line">
                      <input
                        placeholder="Tag selected photos"
                        maxLength={40}
                        value={tag}
                        onChange={(e) => label(e.target.value)}
                      />
                      <Action
                        run={() => {
                          store({
                            ...library,
                            tags: {
                              ...library.tags,
                              ...Object.fromEntries(
                                chosen.map((p) => [p.id, tag.trim()]),
                              ),
                            },
                          });
                          label("");
                          tell(
                            "Updated tags for " + chosen.length + " photos.",
                          );
                        }}
                      >
                        {tag.trim() ? "Tag" : "Clear tags"}
                      </Action>
                    </div>
                    {local && (
                      <p>
                        JPEG, PNG and WebP. Photos are saved in this browser. Keep your originals.{" "}
                        {library.files.length > 0 && (
                          <button type="button" onClick={() => setConfirmClear(true)}>
                            Clear local files
                          </button>
                        )}
                      </p>
                    )}
                  </div>
                  <div>
                    <div className="kit-line">
                      <label>
                        Long edge
                        <select
                          value={recipe.longEdge}
                          onChange={(e) =>
                            patch({ longEdge: Number(e.target.value) })
                          }
                        >
                          {[800, 1280, 1920, 2560, 3840].map((n) => (
                            <option key={n} value={n}>
                              {n} px
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Format
                        <select
                          value={recipe.format}
                          onChange={(e) =>
                            patch({
                              format: e.target.value as Recipe["format"],
                            })
                          }
                        >
                          <option value="jpeg">JPEG</option>
                          <option value="webp">WebP</option>
                        </select>
                      </label>
                    </div>
                    <label>
                      Quality · {recipe.quality}%
                      <input
                        type="range"
                        min="30"
                        max="100"
                        value={recipe.quality}
                        onChange={(e) =>
                          patch({ quality: Number(e.target.value) })
                        }
                      />
                    </label>
                    <label>
                      Color grade
                      <select
                        value={recipe.filter}
                        onChange={(e) => patch({ filter: e.target.value })}
                      >
                        {Object.entries(grades).map(([n, v]) => (
                          <option key={n} value={v}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Watermark
                      <input
                        placeholder="Leave blank for none"
                        maxLength={80}
                        value={recipe.mark}
                        onChange={(e) => patch({ mark: e.target.value })}
                      />
                    </label>
                    {recipe.mark.trim() && (
                      <div className="kit-line">
                        <label>
                          Position
                          <select
                            value={recipe.position}
                            onChange={(e) =>
                              patch({ position: e.target.value })
                            }
                          >
                            {["Right", "Center", "Left"].map((n) => (
                              <option key={n}>{n}</option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Opacity · {recipe.opacity}%
                          <input
                            type="range"
                            min="10"
                            max="100"
                            value={recipe.opacity}
                            onChange={(e) =>
                              patch({ opacity: Number(e.target.value) })
                            }
                          />
                        </label>
                      </div>
                    )}
                    {proof ? (
                      <>
                        <label>
                          Event preset<select value={library.preset||""} onChange={e=>{const preset=e.target.value as keyof typeof presets;if(!preset){store({...library,preset:undefined,intro:""});cap(0);patch({mark:brand});return}const [intro,max]=presets[preset];store({...library,preset,intro});cap(Math.min(chosen.length,max));patch({mark:brand+" · "+preset})}}><option value="">Custom</option>{Object.keys(presets).map(n=><option key={n}>{n}</option>)}</select>
                        </label>
                        <label>Gallery introduction<input maxLength={250} value={library.intro||""} onChange={e=>store({...library,intro:e.target.value})}/></label>
                        <label>
                          Requested return date
                          <input type="date" value={library.due||""} onChange={e=>store({...library,due:e.target.value})}/>
                        </label>
                        <p>Advisory only. Offline copies cannot be revoked.</p>
                        {library.due&&<div className="wave"><CopyDraft text={"Hello, please return your selections for "+gallery.title+" by "+library.due+". Open the proof file and send back selections.json. Thank you!"}/></div>}
                        <label>
                          Selection limit
                          <input
                            type="number"
                            min="1"
                            max={chosen.length || 1}
                            value={limit || ""}
                            placeholder={"All " + chosen.length}
                            onChange={(e) =>
                              cap(
                                Math.max(0, Math.trunc(Number(e.target.value))),
                              )
                            }
                          />
                        </label>
                        <p>
                          Send the HTML file privately. It embeds photo copies
                          without a PIN or expiry. Clients open it in a browser
                          and return selections.json.
                        </p>
                      </>
                    ) : (
                      <p>
                        {local
                          ? "Smaller photos keep their original dimensions."
                          : "Keeper exports use available previews, not RAW originals."}{" "}
                        Originals stay untouched.
                      </p>
                    )}
                    <button
                      className="primary"
                      disabled={
                        !chosen.length || (proof && limit > chosen.length)
                      }
                      onClick={run}
                    >
                      {proof ? "Download proofs" : "Download ZIP"} ·{" "}
                      {chosen.length}
                    </button>
                    <div className="kit-line">
                      <button
                        className="kit-btn"
                        disabled={!chosen.length}
                        onClick={() =>
                          download(
                            photoList(chosen, library.notes),
                            "selection.csv",
                          )
                        }
                      >
                        Export CSV
                      </button>
                      <label className="kit-btn">
                        Import picks
                        <input
                          type="file"
                          accept=".json"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (file) loadPicks(file);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </fieldset>
              {review&&review.source===local&&<div className="wave proof-compare">
                <h3>Review selections · {review.ids.length} matched</h3>
                <p>New · {review.ids.filter(id=>!existing.has(id)).map(filename).join(", ")||"None"}</p>
                <p>Removed on replacement · {picks.filter(id=>!incoming.has(id)).map(filename).join(", ")||"None"}</p>
                <p>Unmatched · {review.unmatched.join(", ")||"None"}</p>
                {review.ids.filter(id=>(library.notes[id]||"")!==review.notes[id]).map(id=><p key={id}>{filename(id)} · {library.notes[id]||"No note"} → {review.notes[id]||"No note"}</p>)}
                <p>{review.tickets.reduce((s,t)=>s+t.pins.length,0)} pins · {review.tickets.reduce((s,t)=>s+t.prints.length,0)} print lines. Matching items use the returned feedback and requests.</p>
                <p>Merge keeps existing picks. Both options use the returned notes on matching files.</p>
                <button disabled={!review.ids.length} onClick={()=>applyReview(true)}>Merge picks</button>
                <button disabled={!review.ids.length} onClick={()=>applyReview(false)}>Replace picks</button>
                <button onClick={()=>compare(undefined)}>Cancel</button>
              </div>}
              <LabOrders library={library} store={store} items={items}/>
              <p className="kit-msg" role="status">
                {message}
              </p>
              {busy && (
                <button className="kit-btn" onClick={cancel}>
                  Cancel export
                </button>
              )}
            </>
          )
        )}
      </dialog>
      {confirmClear && <dialog ref={removal} onClose={() => setConfirmClear(false)} className="sr-remove" aria-labelledby="sr-remove-title">
        <h2 id="sr-remove-title">Clear local files?</h2>
        <p>
          This removes {library.files.length} {library.files.length === 1 ? "photo" : "photos"}
          {" "}and their tags, notes and picks from this kit. Your originals stay on your device.
        </p>
        <div>
          <button className="kit-btn" type="button" onClick={() => removal.current?.close()}>Cancel</button>
          <button className="kit-btn" type="button" onClick={() => {
            removal.current?.close();
            store({
              ...library,
              files: [],
              localPicks: [],
              tags: Object.fromEntries(Object.entries(library.tags).filter(([id]) => !id.startsWith("file-"))),
              notes: Object.fromEntries(Object.entries(library.notes).filter(([id]) => !id.startsWith("file-"))),
            });
            reset();
            tell("Local files cleared. Your originals are unchanged.");
            dialog.current?.querySelector<HTMLSelectElement>('[aria-label="Photo source"]')?.focus();
          }}>Clear files</button>
        </div>
      </dialog>}
    </section>
  );
}

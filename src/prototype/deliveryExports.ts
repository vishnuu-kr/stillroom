import { csv, safe } from "./studioExports";
export { safe, download } from "./studioExports";
import { zipSync } from "fflate";

export type Picture = {
  id: string;
  filename: string;
  src: string;
  tag?: string;
  filter?: string;
  scale?: number;
};
export type Recipe = {
  longEdge: number;
  quality: number;
  format: "jpeg" | "webp";
  mark: string;
  opacity: number;
  position: string;
  filter: string;
};
export function blobOf(
  c: HTMLCanvasElement,
  type = "image/png",
  quality = 1,
): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob(
      (blob) =>
        blob && blob.type === type
          ? resolve(blob)
          : reject(new Error("This format is unavailable. Try JPEG.")),
      type,
      quality,
    ),
  );
}
export async function renderPhoto(photo: Picture, r: Recipe) {
  const image = new Image();
  image.src = photo.src;
  try {
    await image.decode();
  } catch {
    throw new Error(
      "Could not read " + photo.filename + ". Use a JPEG, PNG or WebP image.",
    );
  }
  const c = document.createElement("canvas");
  const factor = Math.min(
    1,
    r.longEdge / Math.max(image.naturalWidth, image.naturalHeight),
  );
  c.width = Math.max(1, Math.round(image.naturalWidth * factor));
  c.height = Math.max(1, Math.round(image.naturalHeight * factor));
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.save();
  ctx.filter =
    [photo.filter, r.filter].filter((v) => v && v !== "none").join(" ") ||
    "none";
  const zoom = photo.scale || 1;
  ctx.drawImage(
    image,
    (c.width * (1 - zoom)) / 2,
    (c.height * (1 - zoom)) / 2,
    c.width * zoom,
    c.height * zoom,
  );
  ctx.restore();
  if (r.mark.trim()) {
    const m = Math.min(c.width, c.height) * 0.05;
    ctx.font = "600 " + m + "px sans-serif";
    ctx.globalAlpha = r.opacity / 100;
    ctx.shadowColor = "#0009";
    ctx.shadowBlur = m / 5;
    ctx.textAlign =
      r.position === "Center"
        ? "center"
        : r.position === "Left"
          ? "left"
          : "right";
    ctx.fillText(
      r.mark.trim(),
      r.position === "Center"
        ? c.width / 2
        : r.position === "Left"
          ? m
          : c.width - m,
      r.position === "Center" ? c.height / 2 : c.height - m,
      c.width - 2 * m,
    );
  }
  return c;
}
export function photoList(items: Picture[], notes: Record<string, string>) {
  return csv([
    ["Filename", "Tag", "Client note"],
    ...items.map((p) => [p.filename, p.tag || "", notes[p.id] || ""]),
  ]);
}
import {proofTools,prices as defaults,type Prices} from "./proofOrders";
export async function packagePhotos(
  items: Picture[],
  r: Recipe,
  title: string,
  brand: string,
  limit: number,
  proof: boolean,
  signal: AbortSignal,
  progress: (msg: string) => void, due="", prices:Prices=defaults,intro="",
) {
  const files: Record<string, Uint8Array> = {},
    gallery: { id: string; filename: string; src: string }[] = [];
  let bytes = 0;
  for (const [i, item] of items.entries()) {
    signal.throwIfAborted();
    progress("Preparing " + (i + 1) + " of " + items.length);
    const canvas = await renderPhoto(item, r);
    const blob = await blobOf(canvas, "image/" + r.format, r.quality / 100);
    canvas.width = 0;
    bytes += blob.size;
    if (bytes > (proof ? 48 : 160) * 1024 * 1024)
      throw new Error(
        "This package is too large. Reduce the long edge or select fewer photos.",
      );
    if (proof) {
      const src = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      gallery.push({ id: item.id, filename: item.filename, src });
    } else {
      files[
        String(i + 1).padStart(3, "0") +
          "-" +
          safe(item.filename.replace(/\.[^.]+$/, "")) +
          "." +
          (r.format === "jpeg" ? "jpg" : "webp")
      ] = new Uint8Array(await blob.arrayBuffer());
    }
  }
  signal.throwIfAborted();
  if (!proof)
    return new Blob([new Uint8Array(zipSync(files, { level: 0 }))], {
      type: "application/zip",
    });
  // Never interpolate user-provided names or notes into markup.
  const data = JSON.stringify({ title, brand, limit, gallery,due,prices,intro,version:crypto.randomUUID() }).replaceAll(
    "<",
    "\\u003c",
  );
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Client proofs</title>
 <style>*{box-sizing:border-box}body{margin:0;background:#f7f6f1;color:#201f20;font:16px system-ui}header{text-align:center;padding:42px 18px 20px}h1{font:italic 46px Georgia;margin:12px 0;overflow-wrap:anywhere}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:16px;max-width:1150px;margin:auto;padding:20px}article{padding:10px;border-radius:20px;background:white;min-width:0}img{width:100%;height:260px;object-fit:contain;border-radius:12px;background:#f4f3ef}button,input{font:inherit;padding:12px 16px;border:0;border-radius:25px}button{background:#202021;color:white;cursor:pointer}article button,input{width:100%;margin-top:8px;overflow-wrap:anywhere}button[aria-pressed=true]{background:#176b50}input{background:#f5f5f2}nav{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:12px;position:sticky;top:0;background:#f7f6f1f5;padding:12px}button:disabled{opacity:.45}@media print{nav,input{display:none}main{grid-template-columns:1fr 1fr}article{break-inside:avoid}}article img{cursor:zoom-in}dialog{border:0;border-radius:20px;background:#191919;color:white;width:min(94vw,1160px);padding:12px}dialog::backdrop{background:#141416de}details{padding:12px}summary{cursor:pointer}select{padding:10px;border-radius:14px;margin:4px;border:1px solid #ccc}dialog input{max-width:320px}dialog label input{width:90px}dialog img{cursor:crosshair;height:52dvh;background:#191919}dialog footer{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap}dialog button{background:#383838}dialog p{text-align:center;margin:8px;overflow-wrap:anywhere}</style>
 <header><b></b><h1></h1>Choose your favorites and save your list to send back to the studio. <small id="draftStatus" role="status">Selections stay in this browser when local storage is available.</small></header>
 <nav><span aria-live="polite"></span><button id="save">Save selections</button><button id="printList">Print proofs</button></nav><main></main>
 <dialog aria-label="Photo review"><img alt=""><p></p><footer><button id="prev" aria-label="Previous photo">←</button><button id="pick"></button><button id="next" aria-label="Next photo">→</button><button id="close">Close</button></footer></dialog>
 <script>
 const {title,brand,limit,gallery,due,prices,intro,version}=${data};
 const q=s=>document.querySelector(s);
 document.title=title;q('b').textContent=brand;q('h1').textContent=title;if(due){const reminder=document.createElement('p');reminder.textContent='Please return your selections by '+due+' · Suggested date only';q('h1').after(reminder)}
 const selected=new Map(),viewer=q('dialog'),buttons=[];
 if(intro){const introText=document.createElement('p');introText.textContent=intro;q('h1').after(introText)}
 let index=0;
 const draftKey="stillroom-proof-"+version;
 const statusText=q('#draftStatus');
 const unavailable=()=>statusText.textContent="Local saving unavailable. Save selections before closing.";
 let previous=new Map();
 try{
  const saved=JSON.parse(localStorage.getItem(draftKey)||"[]");
  previous=new Map(saved.filter(row=>row&&typeof row.id==='string'&&typeof row.note==='string'&&Array.isArray(row.pins)&&Array.isArray(row.prints)).map(row=>[row.id,row]));
 }catch{unavailable()}
 ${proofTools}
 function saveDraft(){
  try{
   localStorage.setItem(draftKey,JSON.stringify([...selected.values()].map(p=>({...p,pins:pins.get(p.id)||[],prints:prints.get(p.id)||[]}))));
   statusText.textContent="Draft saved in this browser. Save selections to send them to the studio.";
  }catch{unavailable()}
 }
 function review(i){
 index=(i+gallery.length)%gallery.length;
 const item=gallery[index];
 q('dialog img').src=item.src;q('dialog img').alt=item.filename;
 q('dialog p').textContent=item.filename+' · '+(index+1)+' / '+gallery.length;
 q('#pick').textContent=selected.has(item.id)?'Remove pick':'Pick photo';
 listPins();if(!viewer.open)viewer.showModal()
 }
 q('#close').onclick=()=>viewer.close();
 q('#next').onclick=()=>review(index+1);q('#prev').onclick=()=>review(index-1);
 q('#pick').onclick=()=>{buttons[index].click();review(index);if(q('span').textContent.startsWith('Limit'))q('dialog p').textContent=q('span').textContent};
 viewer.onkeydown=e=>{if(e.key==='ArrowLeft')review(index-1);if(e.key==='ArrowRight')review(index+1)};

 function update(){q('span').textContent=selected.size+' of '+limit+' selected';q('#save').disabled=!selected.size}
 for(const {id,filename,src} of gallery){
 const card=document.createElement('article'),img=new Image(),btn=document.createElement('button'),note=document.createElement('input');
 const number=buttons.length;buttons.push(btn);
 img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-label','Enlarge '+filename);
 img.onclick=()=>review(number);img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();review(number)}};
 img.src=src;img.alt=filename;img.loading='lazy';note.placeholder='Note for the studio';note.maxLength=400;note.hidden=true;
 function refresh(){const picked=selected.has(id);btn.setAttribute('aria-pressed',String(picked));btn.textContent=(picked?'♥  ':'♡  ')+filename;note.hidden=!picked;update()}
 btn.onclick=()=>{if(selected.has(id))selected.delete(id);else if(selected.size<limit)selected.set(id,{id,filename,note:note.value});else{q('span').textContent='Limit reached. Deselect a photo first.';return}refresh();saveDraft()};
 const saved=previous.get(id);
 if(saved&&selected.size<limit){
  note.value=saved.note;
  selected.set(id,{id,filename,note:note.value});
  pins.set(id,saved.pins);
  prints.set(id,saved.prints);
 }
 note.oninput=()=>{selected.get(id).note=note.value;saveDraft()};refresh();card.append(img,btn,note);setupItem(id,card);q('main').append(card)}
 q('#printList').onclick=()=>window.print();
 q('#save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({title,version,picks:[...selected.values()].map(p=>({...p,pins:pins.get(p.id)||[],prints:prints.get(p.id)||[]}))},null,2)],{type:'application/json'}));a.download='selections.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
 </script></html>`;
  return new Blob([html], { type: "text/html;charset=utf-8" });
}

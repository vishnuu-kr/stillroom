import { z } from "zod";
export const prices = { "4×6": 12, "5×7": 25, "8×10": 75, "12×18": 190 };
export type Prices = typeof prices;
const pin = z.strictObject({
  id: z.string().uuid(),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  spread: z.number().int().min(1).max(999),
  note: z.string().min(1).max(300),
});
const print = z.strictObject({
  size: z.enum(["4×6", "5×7", "8×10", "12×18"]),
  finish: z.enum(["Matte", "Gloss", "Lustre"]),
  qty: z.number().int().min(1).max(100),
  note: z.string().max(250),
});
export const extras = z.object({
  pins: z.array(pin).max(50).default([]),
  prints: z.array(print).max(20).default([]),
});
export type Ticket = z.infer<typeof extras> & {
  id: string;
  filename: string;
  version: string;
};
export const proofTools = `
const pins=new Map(),prints=new Map();
function setupItem(id,card){
 const order=document.createElement('details')
 order.innerHTML='<summary>Print requests & feedback</summary><p>Pick this photo to include requests. Enlarge it and tap a point to leave a note.</p><select aria-label="Print size"></select><select aria-label="Finish"><option>Matte</option><option>Gloss</option><option>Lustre</option></select><input aria-label="Copies" type="number" min="1" max="100" value="1"><input aria-label="Print notes" maxlength="250" placeholder="Lab notes"><button>Add print</button><div></div>'
 const [size,finish]=order.querySelectorAll('select'), [qty,note]=order.querySelectorAll('input')
 Object.keys(prices).forEach(s=>size.add(new Option(s+' · ₹'+prices[s],s)))
 const rows=prints.get(id)||[]
 prints.set(id,rows)
 function render(){
  const list=order.querySelector('div');list.replaceChildren()
  rows.forEach((r,i)=>{
    const remove=document.createElement('button')
    remove.textContent='Remove '+r.qty+' × '+r.size+' · '+r.finish
    remove.onclick=()=>{rows.splice(i,1);render();saveDraft()}
    list.append(remove)
  })
  list.append('Estimate only · ₹'+rows.reduce((a,r)=>a+prices[r.size]*r.qty,0).toFixed(2))
  update()
 }
 order.querySelector('button').onclick=()=>{
 if(!selected.has(id))buttons[gallery.findIndex(p=>p.id===id)].click()
 if(!selected.has(id)||!qty.reportValidity()||!Number.isInteger(+qty.value)||+qty.value<1||rows.length>=20)return
 rows.push({size:size.value,finish:finish.value,qty:+qty.value,note:note.value});render();saveDraft()
 }
 if(rows.length)render()
 card.append(order)
}
const pinPanel=document.createElement('div')
pinPanel.innerHTML='<label>Spread <input aria-label="Spread" type="number" value="1" min="1" max="999"></label><input aria-label="Pin note" placeholder="Tap the photo, then describe the edit" maxlength="300"><button disabled>Add pin</button><div></div>'
viewer.append(pinPanel)
const [spread,comment]=pinPanel.querySelectorAll('input'),addPin=pinPanel.querySelector('button')
let point=null
function listPins(){
 const id=gallery[index].id, rows=pins.get(id)||[],list=pinPanel.querySelector('div')
 list.replaceChildren();point=null;addPin.disabled=true;addPin.textContent='Tap the photo to pin';comment.value=''
 rows.forEach((r,i)=>{const b=document.createElement('button');b.textContent='Remove · spread '+r.spread+' · '+r.note;b.onclick=()=>{rows.splice(i,1);listPins();saveDraft()};list.append(b)})
}
q('dialog img').onclick=e=>{
 const img=e.currentTarget,r=img.getBoundingClientRect(),scale=Math.min(r.width/img.naturalWidth,r.height/img.naturalHeight)
 const x=(e.clientX-r.left-r.width/2)/(img.naturalWidth*scale)+.5,y=(e.clientY-r.top-r.height/2)/(img.naturalHeight*scale)+.5
 if(!(x>=0&&x<=1&&y>=0&&y<=1))return
 point={x,y};addPin.disabled=false;addPin.textContent='Add pin · '+Math.round(x*100)+'%, '+Math.round(y*100)+'%';comment.focus()
}
addPin.onclick=()=>{
 if(!point||!comment.value.trim()||!spread.reportValidity()||+spread.value<1)return
 const id=gallery[index].id,rows=pins.get(id)||[]
 if(!selected.has(id))buttons[index].click()
 if(!selected.has(id)||rows.length>=50)return
 rows.push({...point,id:crypto.randomUUID(),spread:+spread.value,note:comment.value.trim()})
 pins.set(id,rows);saveDraft();review(index)
}
`;

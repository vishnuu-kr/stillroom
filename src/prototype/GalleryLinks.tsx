import {useState} from "react";
import {JobIcon,useJobs} from "./JobHub";

export function GalleryLinks({shoot,booking}:{shoot?:string;booking?:string}) {
  const {galleries,records,jump,openGallery,linkGallery}=useJobs();
  const [pick,select]=useState("");
  const jobs=records.quotations.filter(q=>q.status==="accepted");
  const linked=galleries.filter(g=>(shoot?g.id===shoot:g.quoteId===booking)&&jobs.some(q=>q.id===g.quoteId));
  const options=shoot?jobs.map(q=>[q.id,q.clientName+" · "+q.quoteNumber]):
    galleries.filter(g=>!jobs.some(q=>q.id===g.quoteId)).map(g=>[g.id,g.title]);
  const label=shoot?"job":"gallery";
  return <details className="sr-link">
    <summary><JobIcon kind="Delivery"/>{shoot?"Studio job":"Client galleries"} · {linked.length?(shoot?jobs.find(q=>q.id===linked[0].quoteId)?.clientName:linked.length):"Link "+label}</summary>
    {linked.map(g=>{
      const job=jobs.find(q=>q.id===g.quoteId)!;
      return <div key={g.id}>
        <strong>{shoot?job.clientName+" · "+job.quoteNumber:g.title} · {g.count} picks</strong>
        <button type="button" onClick={()=>shoot?jump(job.leadId,"Deliverables",job.id):openGallery(g.id)}>Open {label}</button>
        <button type="button" onClick={()=>linkGallery(g.id,"")}>Unlink</button>
      </div>
    })}
    {(!shoot||!linked.length)&&(options.length?<div>
      <select aria-label={"Choose "+label} value={pick} onChange={e=>select(e.target.value)}>
        <option value="">Choose {label}</option>
        {options.map(([id,title])=><option value={id} key={id}>{title}</option>)}
      </select>
      <button type="button" disabled={!options.some(([id])=>id===pick)} onClick={()=>{linkGallery(shoot||pick,booking||pick);select("")}}>Link {label}</button>
    </div>:<p>{shoot?"Confirm a booking in Business to link this gallery.":"All available galleries are linked."}</p>)}
  </details>
}

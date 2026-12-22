import {useEffect, useState} from "react";
import {useSaveStatus,retrySave} from "./workspace";
import "./save-status.css";

const errors = {
  quota:"Browser storage is full. Free space and retry before closing StillRoom.",
  error:"Changes couldn’t be saved. Check browser storage and retry before closing.",
  conflict:"Another tab changed this workspace. Saving paused to protect those changes. Back up this tab’s work before reloading."
};

export function SaveWarning(){
  const state=useSaveStatus();
  if(state==="saved"||state==="saving")return null;
  return <aside className="storage-warning" role="alert">
    <strong>Unsaved changes</strong> {errors[state]}
    {state!=="conflict"&&<button onClick={retrySave}>Retry save</button>}
  </aside>
}

export function SaveStatus(){
  const state=useSaveStatus();
  const [protectedStorage,setProtected]=useState(false);
  const [message,tell]=useState("");
  useEffect(()=>{
    navigator.storage?.persisted?.().then(setProtected).catch(()=>{});
  },[]);
  async function protect(){
    const granted=await navigator.storage.persist().catch(()=>false);
    setProtected(granted);
    tell(granted?"":"Storage protection wasn’t granted. Keep a backup separately.");
  }
  return <section className="local-status" id="workspace-storage" tabIndex={-1}>
    <strong role="status">{state==="saved"?"Saved on this device":state==="saving"?"Saving locally…":"Unsaved changes"}</strong>
    <p>StillRoom saves your workspace in this browser, including imported gallery photos. Clearing site data or ending a private session removes it.</p>
    {protectedStorage?<small>Browser storage protection enabled</small>:typeof navigator.storage?.persist==="function" && <button type="button" onClick={protect}>Request storage protection</button>}
    {message&&<p>{message}</p>}
  </section>
}

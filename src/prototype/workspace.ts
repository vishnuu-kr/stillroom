import type { Library } from "./DeliveryKit";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const storeName = "workspace";
const revisionKey = "$revision";
let db: IDBDatabase;
let revision = 0;
const cache = new Map<string, unknown>();
const dirty = new Set<string>();
let writing = false;
let scheduled = false;
type Status = "saved" | "saving" | "quota" | "error" | "conflict";
let status: Status = "saved";
const listeners = new Set<() => void>();

function publish(next: Status) {
  if (status === next) return;
  status = next;
  listeners.forEach(fn => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
export function useSaveStatus() {
  return useSyncExternalStore(subscribe, () => status);
}

// Hydrate before mounting React. A failed read must never seed an existing DB.
export function openWorkspace() {
  return new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("stillroom-v2", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onerror = request.onblocked = () => reject(new Error("Cannot open workspace"));
    request.onsuccess = () => {
      db = request.result;
      db.onversionchange = () => { db.close(); publish("conflict"); };
      db.onclose = () => publish("error");
      const tx = db.transaction(storeName);
      const cursor = tx.objectStore(storeName).openCursor();
      cursor.onsuccess = () => {
        const row = cursor.result;
        if (!row) return;
        cache.set(String(row.key), row.value);
        row.continue();
      };
      tx.onabort = () => reject(tx.error);
      tx.oncomplete = () => {
        revision = Number(cache.get(revisionKey) ?? 0);
        if (!Number.isSafeInteger(revision)) return reject(new Error("Invalid workspace version"));
        const libraries = cache.get("libraries") as Record<string, Library> | undefined;
        for (const [id, gallery] of Object.entries(libraries ?? {})) {
          gallery.files = (cache.get("$files."+id) as File[] | undefined) ?? gallery.files ?? [];
        }
        window.addEventListener("beforeunload", event => {
          if (!writing && !dirty.size) return;
          event.preventDefault();
          event.returnValue = true;
        });
        resolve();
      };
    };
  });
}

function schedule() {
  if (scheduled || writing || status === "conflict" || status === "quota" || status === "error") return;
  scheduled = true;
  queueMicrotask(() => {
    scheduled = false;
    if (!dirty.size || writing) return;
    publish("saving");
    flush();
  });
}

// Commit all slices changed by a single React update together. Changes arriving
// during the transaction are written by the next batch, even for the same key.
function flush() {
  if (writing || status === "conflict") return;
  const batch = new Map(Array.from(dirty, key => [key, cache.get(key)] as const));
  dirty.clear();
  writing = true;
  function failed(reason: Status) {
    writing = false;
    batch.forEach((_, key) => dirty.add(key));
    publish(reason);
  }
  try {
    const tx = db.transaction(storeName, "readwrite", { durability: "strict" });
    const store = tx.objectStore(storeName);
    const check = store.get(revisionKey);
    let conflict = false;
    check.onsuccess = () => {
      if ((check.result ?? 0) !== revision) {
        conflict = true;
        tx.abort();
        return;
      }
      try {
        batch.forEach((value, key) => {
          if(key !== "libraries") {
            store.put(value,key);
            return;
          }
          const galleries=value as Record<string, Library>;
          store.put(Object.fromEntries(Object.entries(galleries).map(([id,gallery]) =>
            [id,{...gallery,files:[]}])),key);
        });
        store.put(revision + 1, revisionKey);
      } catch { tx.abort(); }
    };
    tx.onabort = () => failed(conflict ? "conflict" :
      tx.error?.name === "QuotaExceededError" ? "quota" : "error");
    tx.oncomplete = () => {
      writing = false;
      revision++;
      if (dirty.size) schedule();
      else publish("saved");
    };
  } catch { failed("error"); }
}

export function retrySave() {
  if (status !== "error" && status !== "quota") return;
  publish("saving");
  flush();
}

function stage(key: string, value: unknown) {
  if (Object.is(cache.get(key), value)) return;
  if (key === "libraries") {
    // Keep binary content separate. Changing a note never rewrites the originals.
    const galleries = value as Record<string, Library>;
    for (const [id, gallery] of Object.entries(galleries)) {
      stage("$files."+id, gallery.files);
    }
  }
  cache.set(key, value);
  dirty.add(key);
  schedule();
}

// null opts out for the legacy app which owns its own storage.
export function useWorkspaceState<T>(key: string | null, initial: T | (() => T)) {
  const state = useState<T>(() => key && cache.has(key)
    ? cache.get(key) as T
    : typeof initial === "function" ? (initial as () => T)() : initial);
  const value = state[0];
  const previous = useRef(value);
  useLayoutEffect(() => {
    if (key && !Object.is(previous.current, value)) {
      stage(key, value);
      previous.current = value;
    }
  }, [key, value]);
  return state;
}

// Draft writes also run when the submitting dialog unmounts in the same event.
export function readDraft<T>(key: string | null): T | undefined {
  return key ? cache.get("draft."+key) as T | undefined : undefined;
}
export function writeDraft(key: string | null, value?: unknown) {
  if (key) stage("draft."+key, value);
}

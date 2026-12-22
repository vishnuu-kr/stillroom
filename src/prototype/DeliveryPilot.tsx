import { EmptyState } from "./EmptyState";
import { useWorkspaceState } from "./workspace";
import { useState } from "react";
import { Tool, printable } from "./Pilot";
import type { Library } from "./DeliveryKit";
import { csv, download } from "./studioExports";
import type { Picture } from "./deliveryExports";
import type { ClientGallery } from "@/types/studio";

type Props = {
  library: Library;
  store: (v: Library) => void;
  gallery: ClientGallery;
  frames: Picture[];
  brand: string;
};
const stem = (name: string) =>
  name
    .replace(/\.[^.]+$/, "")
    .normalize("NFC")
    .trim()
    .toLowerCase();
const accepted =
  /\.(cr[23w]|nef|nrw|arw|sr[2f]|orf|dng|raf|pef|rw2|rwl|raw|iiq|3fr|fff|erf|x3f|mos|mrw|gpr|heic|tiff?|jpe?g|png|webp|avif)$/i;
function Finder({ library, gallery, frames }: Props) {
  const [names, set] = useWorkspaceState<string[]>(gallery.shootId+".names", []);
  const short = [
    ...frames
      .filter((f) => gallery.selectedFrameIds.includes(f.id))
      .map((f) => f.filename),
    ...library.files
      .filter((f) =>
        library.localPicks.includes(
          "file-" + f.name + "-" + f.size + "-" + f.lastModified,
        ),
      )
      .map((f) => f.name),
  ];
  const map = new Map<string, string[]>(),
    count = new Map<string, number>();
  for (const name of names) {
    if (!accepted.test(name)) continue;
    const key = stem(name);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(name);
  }
  short.forEach((n) => count.set(stem(n), (count.get(stem(n)) || 0) + 1));
  const results = short.map((name) => {
    const matches = map.get(stem(name)) || [];
    return {
      name,
      matches,
      status: !matches.length
        ? "Missing"
        : matches.length > 1 || count.get(stem(name))! > 1
          ? "Duplicate"
          : "Matched",
    };
  });
  return (
    <>
      <p>
        Match selected photos by filename without extensions. RAW and image
        files are supported. Only filenames are read. Files stay in place.
      </p>
      <label>
        Choose original files
        <input
          type="file"
          multiple
          onChange={(e) => set(Array.from(e.target.files || [], (f) => f.name))}
        />
      </label>
      <h3>
        {short.length} picks · {names.length} files
      </h3>
      {!short.length && (
        <EmptyState kind="shortlist" title="Waiting for client picks" hint="Submit a gallery selection or import client picks first." />
      )}
      {names.length > 0 && (
        <>
          <p>
            {["Matched", "Missing", "Duplicate"]
              .map(
                (v) => v + " " + results.filter((r) => r.status === v).length,
              )
              .join(" · ")}
          </p>
          <button
            className="solid"
            disabled={!results.length}
            onClick={() =>
              download(
                csv([
                  ["Pick", "Status", "Original filename"],
                  ...results.flatMap((r) =>
                    (r.matches.length ? r.matches : [""]).map((v) => [
                      r.name,
                      r.status,
                      v,
                    ]),
                  ),
                ]),
                "originals-manifest.csv",
              )
            }
          >
            Download manifest
          </button>
          {results.map((r, i) => (
            <section key={i}>
              <strong>
                {r.name} · {r.status}
              </strong>
              <p>{r.matches.join(" · ")}</p>
            </section>
          ))}
        </>
      )}
    </>
  );
}
const stages = ["Requested", "Reviewed", "Sent to lab", "Ready", "Collected"];
function Orders({ library, store, gallery, brand }: Props) {
  const groups = new Map<string, string[]>();
  for (const t of library.tickets || [])
    for (const r of t.prints) {
      if (!groups.has(t.version)) groups.set(t.version, []);
      groups
        .get(t.version)!
        .push(
          [t.filename, r.size, r.finish, "× " + r.qty, r.note]
            .filter(Boolean)
            .join(" · "),
        );
    }
  return (
    <>
      <p>
        Record each step manually. Downloads contain no internal prices. No
        orders are sent.
      </p>
      {!groups.size && (
        <p>Import a proof return with print requests to start a timeline.</p>
      )}
      {[...groups].map(([version, lines]) => {
        const key = JSON.stringify([version, lines]),
          dates = library.timeline?.[key] || [];
        const save = (dates: string[]) =>
          store({
            ...library,
            timeline: { ...library.timeline, [key]: dates },
          });
        return (
          <section key={key}>
            <b>
              {gallery.title} · {version.slice(0, 8)}
            </b>
            {lines.map((v, i) => (
              <p key={i}>{v}</p>
            ))}
            {stages.map((v, i) => (
              <div className="p-row" key={v}>
                <b>{v}</b>
                {dates[i] ? (
                  <small>✓ {new Date(dates[i]).toLocaleString()}</small>
                ) : i === dates.length ? (
                  <button
                    onClick={() => save([...dates, new Date().toISOString()])}
                  >
                    Mark {v.toLowerCase()}
                  </button>
                ) : (
                  <small>Pending</small>
                )}
              </div>
            ))}
            {dates.length > 0 && (
              <button onClick={() => save(dates.slice(0, -1))}>
                Undo last step
              </button>
            )}
            <button
              className="solid"
              onClick={() =>
                printable("packing-slip", "Packing slip", [
                  brand,
                  gallery.title,
                  "Proof " + version,
                  ...lines.map((l) => "☐ " + l),
                  "Packed by __________________",
                  "Collected by __________________",
                ])
              }
            >
              Print packing slip
            </button>
          </section>
        );
      })}
    </>
  );
}
function Policy({ frames, brand, gallery }: Props) {
  const [who, set] = useWorkspaceState(gallery.shootId+".who", "Public"),
    [water, mark] = useWorkspaceState(gallery.shootId+".water", true),
    [download, change] = useWorkspaceState(gallery.shootId+".download", "View only");
  return (
    <>
      <strong>Example only · No access controls are applied</strong>
      <div className="p-tabs">
        {["Public", "Client", "VIP"].map((v, i) => (
          <button
            key={v}
            aria-pressed={who === v}
            onClick={() => {
              set(v);
              mark(i !== 2);
              change(["View only", "Web size", "Full size"][i]);
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <label>
        Download option
        <select value={download} onChange={(e) => change(e.target.value)}>
          <option>View only</option>
          <option>Web size</option>
          <option>Full size</option>
        </select>
      </label>
      <label className="tick">
        <input
          type="checkbox"
          checked={water}
          onChange={(e) => mark(e.target.checked)}
        />
        Preview watermark
      </label>
      <div className="phone">
        <strong>{who} preview</strong>
        <h3>{gallery.title}</h3>
        <div className="policy-preview">
          <img
            alt="Gallery example"
            src={frames[0]?.src || gallery.coverSrc || "/home/meadow.png"}
          />
          {water && <span>{brand}</span>}
        </div>
        <p>
          {who === "Public"
            ? "Explore highlights"
            : who === "VIP"
              ? "Your private collection"
              : "Your selection gallery"}
        </p>
        <button disabled className="solid">
          {download === "View only" ? "View photos" : "Download · " + download}
        </button>
      </div>
      <p>
        These choices do not alter existing galleries, exported proofs or file
        permissions.
      </p>
    </>
  );
}
export function DeliveryPilot(props: Props) {
  const [tab, set] = useState("Originals finder");
  return (
    <Tool title="Delivery tools" art="lab">
      <div className="p-tabs">
        {["Originals finder", "Order timeline", "Policy preview"].map((n) => (
          <button key={n} aria-pressed={tab === n} onClick={() => set(n)}>
            {n}
          </button>
        ))}
      </div>
      <div hidden={tab !== "Originals finder"}>
        <Finder {...props} />
      </div>
      {tab === "Order timeline" && <Orders {...props} />}
      {tab === "Policy preview" && <Policy {...props} />}
    </Tool>
  );
}

import { Label } from "./Pilot";
import { icon } from "./WorkspaceIcons";

const destinations = [
  ["Business", "/business/manager.png", "Clients, quotes and payments"],
  ["Automations", "/automations/wizard.png", "Workflows and color presets"],
] as const;

type Destination = (typeof destinations)[number][0];

export function MoreMenu({ go, current }: {
  go: (name: Destination) => void;
  current?: Destination;
}) {
  return (
    <div className="sr-more">
      {destinations.map(([name, image, hint]) => (
        <button key={name} type="button" onClick={() => go(name)}
          aria-current={current === name ? "page" : undefined}>
          <img src={image} alt="" width={44} height={44} />
          <span><strong><Label name={name} /></strong><small>{hint}</small></span>
          {icon(current === name ? "check" : "next")}
        </button>
      ))}
    </div>
  );
}

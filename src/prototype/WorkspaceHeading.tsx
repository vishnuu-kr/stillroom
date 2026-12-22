import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

type Shortcut = [label: string, icon: LucideIcon, run: () => void];

export function WorkspaceHeading({ title, detail, art, actions }: {
  title: ReactNode;
  detail: ReactNode;
  art: string;
  actions?: Shortcut[];
}) {
  return (
    <div className="workspace-heading">
      <div className="workspace-title">
        <img src={art} alt="" />
        <div>
          <h1>{title}</h1>
          <p>{detail}</p>
        </div>
      </div>
      {!!actions?.length && <div className="workspace-links" role="group" aria-label="Workspace shortcuts">
        {actions.map(([label, Icon, run]) => (
          <button key={label} onClick={run}><Icon aria-hidden size={17} />{label}</button>
        ))}
      </div>}
    </div>
  );
}

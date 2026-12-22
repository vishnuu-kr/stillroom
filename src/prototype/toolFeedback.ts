import type { MouseEvent } from "react";

const gestures: Record<string, string> = {
  Home: "translateY(-3px) scale(1.08)",
  Culling: "scale(.8)",
  Delivery: "translate(2px,-3px) rotate(-10deg)",
  Studio: "rotate(-12deg) scale(1.08)",
  Business: "translateY(-2px) rotate(9deg)",
  Automations: "rotate(18deg)",
};

// Navigation can replace the entire header. Animate the destination icon after commit.
export function acknowledgeTool(event: MouseEvent<HTMLElement>) {
  if (!(event.target instanceof Element) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const button = event.target.closest<HTMLButtonElement>(
    'nav[aria-label="Workspaces"] button, dialog[aria-label="More"] button, header .tools button, .subrow button, .quick-actions button, #shortcuts button, #tools button, .os-menu button, .job-bar button, .kit-actions button, .pilot-open, .setting, .legacy-actions button, .ops-launch',
  );
  if (!button) return;
  const overflow = button.closest('dialog[aria-label="More"]');
  const nav = button.closest("nav");
  const index = nav ? Array.from(nav.querySelectorAll("button")).indexOf(button) : -1;
  const shortcut = button.closest("#shortcuts, #tools, .quick-actions");
  const name = button.textContent?.trim() || "";
  requestAnimationFrame(() => {
    let destination: Element | undefined = button;
    if (nav || overflow) {
      const header = Array.from(document.querySelectorAll('nav[aria-label="Workspaces"]'))
        .find(el => el.getClientRects().length);
      destination = overflow
        ? header?.querySelector("button:last-child") ?? undefined
        : header?.querySelectorAll("button")[index];
    }
    if (shortcut && !button.getClientRects().length) {
      destination = Array.from(document.querySelectorAll('.subrow button[aria-pressed=true], nav button[aria-current=page]'))
        .filter(el => el.getClientRects().length).at(-1);
    }
    const icon = destination?.querySelector("svg, img");
    if (!icon || !icon.isConnected) return;
    icon.getAnimations().filter(a => a.id === "tool-feedback").forEach(a => a.cancel());
    icon.animate([
      { transform: "scale(.92)" },
      { transform: gestures[name] ?? "translateY(-2px) rotate(-8deg)", offset: .42 },
      { transform: "scale(1.035)", offset: .74 },
      { transform: "none" },
    ], { id: "tool-feedback", duration: 350, easing: "ease-out" });
  });
}

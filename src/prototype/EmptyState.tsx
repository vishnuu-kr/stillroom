import { Bell, CalendarDays, Check, Heart, Images, Inbox, Search, WandSparkles, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

const marks = {
  photos: Images, calendar: CalendarDays, inbox: Inbox, notifications: Bell,
  review: Check, shortlist: Heart, search: Search, workflow: WandSparkles,
} satisfies Record<string, LucideIcon>;

export function EmptyState({ title, hint, kind = "inbox", children }: {
  title: string;
  hint?: string;
  kind?: keyof typeof marks;
  children?: ReactNode;
}) {
  const Mark = marks[kind];
  return (
    <div className="sr-empty" data-kind={kind}>
      <span className="sr-symbol" aria-hidden="true"><Mark /></span>
      <div role="status">
        <strong>{title}</strong>
        {hint && <span>{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export function NoResults({ subject, hint, reset }: {
  subject: string;
  hint: string;
  reset: () => void;
}) {
  return (
    <EmptyState kind="search" title={subject === "results" ? "No results found" : "No matching " + subject} hint={hint}>
      <button type="button" className="sr-reset" onClick={event => {
        const field = event.currentTarget.closest("dialog")?.querySelector<HTMLInputElement>(
          '[data-search], input[type="search"], input[aria-label="Search galleries"]',
        );
        reset();
        field?.focus();
      }}>Clear search</button>
    </EmptyState>
  );
}

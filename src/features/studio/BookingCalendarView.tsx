import { useState } from "react";
import { CalendarBlank, CheckCircle, Clock } from "@phosphor-icons/react";
import { formatInr } from "@/lib/studioMath";
import type { BookingSlot } from "@/types/studio";

interface BookingCalendarViewProps {
  slots: BookingSlot[];
  onReserveSlot: (slotId: string, clientName: string) => void;
}

export function BookingCalendarView({
  slots,
  onReserveSlot,
}: BookingCalendarViewProps) {
  const [clientNameInput, setClientNameInput] = useState("");
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);

  const [month, selectMonth] = useState("All");
  const [day, selectDay] = useState(0);
  const visible = slots.filter(
    (s) =>
      month === "All" ||
      (s.dateLabel.includes(month) &&
        (!day || s.dateLabel.endsWith(" " + day))),
  );
  const offset = month === "Dec" ? 2 : 5;
  return (
    <div className="space-y-5">
      <div className="soft-card rounded-2xl px-5 py-3.5">
        <h2 className="text-[16px] font-bold text-[#111214] dark:text-[#F5F5F4]">
          Studio calendar
        </h2>
        <p className="text-[12.5px] text-[#555860] dark:text-zinc-400">
          Reserve studio sessions, collect retainers, and confirm calendar
          holds.
        </p>
      </div>

      {slots.some((s) => s.id === "wedding") && (
        <>
          <div className="projectfilters">
            {["All", "Dec", "Jan"].map((m, i) => (
              <button
                key={m}
                aria-pressed={month === m}
                onClick={() => {
                  selectDay(0);
                  selectMonth(m);
                }}
              >
                {["Agenda", "December 2026", "January 2027"][i]}
              </button>
            ))}
          </div>
          {month !== "All" && (
            <div className="calendar-grid">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <b key={d}>{d}</b>
              ))}
              {Array.from({ length: 31 }, (_, i) => (
                <button
                  key={i}
                  style={i ? {} : { gridColumn: offset + 1 }}
                  aria-pressed={day === i + 1}
                  onClick={() => selectDay(day === i + 1 ? 0 : i + 1)}
                >
                  {i + 1}
                  {slots
                    .filter(
                      (s) =>
                        s.dateLabel.includes(month) &&
                        s.dateLabel.endsWith(" " + (i + 1)),
                    )
                    .map((s) => (
                      <span key={s.id}>{s.title}</span>
                    ))}
                </button>
              ))}
            </div>
          )}
          {!visible.length && <p>No bookings for this date.</p>}
        </>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {visible.map((slot) => (
          <div
            key={slot.id}
            className="soft-card rounded-[22px] p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full studio-well px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#0284C7] dark:text-sky-400">
                  {slot.sessionType}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                    slot.status === "confirmed"
                      ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                      : slot.status === "reserved"
                        ? "bg-amber-500/12 text-amber-700 dark:text-amber-300"
                        : "studio-well text-[#111214] dark:text-white"
                  }`}
                >
                  {slot.status}
                </span>
              </div>

              <h3 className="mt-3 text-[15px] font-bold text-[#111214] dark:text-[#F5F5F4]">
                {slot.title}
              </h3>

              <div className="mt-3 space-y-1 text-[12.5px] text-[#555860] dark:text-zinc-400">
                <p className="flex items-center gap-2">
                  <CalendarBlank className="h-3.5 w-3.5" />
                  {slot.dateLabel}
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5" />
                  {slot.timeLabel} ({slot.durationMin}m)
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center justify-between text-[12px] mb-3">
                <span className="text-[#787C86]">Retainer</span>
                <span className="font-mono font-bold">
                  {slot.depositInr > 0
                    ? formatInr(slot.depositInr)
                    : "Free Consult"}
                </span>
              </div>

              {slot.status === "available" ? (
                activeSlotId === slot.id ? (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={clientNameInput}
                      onChange={(e) => setClientNameInput(e.target.value)}
                      placeholder="Client name"
                      className="flex-1 h-8.5 rounded-full border border-black/[0.12] dark:border-white/[0.15] bg-[#F8F8F6] dark:bg-[#181A20] px-3 text-[12px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onReserveSlot(slot.id, clientNameInput);
                        setActiveSlotId(null);
                        setClientNameInput("");
                      }}
                      className="h-8.5 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] px-3.5 text-[11.5px] font-semibold"
                    >
                      Confirm
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveSlotId(slot.id)}
                    className="w-full h-9 rounded-full bg-[#111214] dark:bg-[#F5F5F4] text-white dark:text-[#111214] text-[12px] font-semibold"
                  >
                    Book Slot
                  </button>
                )
              ) : (
                <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle className="h-3.5 w-3.5" weight="fill" />
                  {slot.clientName}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

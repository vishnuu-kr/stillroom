import { z } from "zod";
import type { BookingSlot, CrmLead, Quotation } from "@/types/studio";
import { computeQuotationTotals } from "../lib/studioMath.ts";

const text = z.string().max(1500),
  name = z.string().trim().min(1).max(300),
  id = z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,160}$/)
    .refine((v) => !(v in Object.prototype));
const money = z.number().finite().min(0).max(1e12),
  count = z.number().int().positive().max(10000);
const date = z.iso.date(),
  time = z.iso.time({ precision: -1 });
export const channels = ["WhatsApp", "Phone", "Email", "Unspecified"] as const;
export const methods = [
  "UPI",
  "Bank transfer",
  "Cash",
  "Card",
  "Other",
] as const;
const contact = z.strictObject({
  received:date.optional(),
  pin: text.optional(),
  preferred: z.enum(channels),
  referrer: text,
  owner: text,
  due: z.union([date, z.literal("")]),
  next: text,
  notes: text,
  history: z.array(text),
});
const event = z.strictObject({
  id,
  title: name,
  date,
  time,
  minutes: z.number().int().min(1).max(1440),
  setup: z.number().int().min(0).max(480).optional(),
  category: text.optional(),
  buffer: z.number().int().min(0).max(480),
  venue: text,
  crew: z.number().int().min(1).max(500),
  output: text,
  price: money,
});
const entry = z.strictObject({
  id,
  paise: z.number().int().positive().max(1e14),
  date,
  method: z.enum(methods),
  reference: text,
  milestone: text,
  reverses: id.optional(),
});
const service = z.strictObject({
  label: name,
  description: text,
  rate: money,
  unit: name,
});
const milestone = z.strictObject({
  label: name,
  date,
  mode: z.enum(["%", "₹"]),
  value: money,
});
export const stagesOfWork = [
  "Pending",
  "Awaiting files",
  "Editing",
  "Review",
  "Changes",
  "Ready",
  "Delivered",
] as const;
const ingest = z.strictObject({
  card: text,
  path: text,
  operator: text,
  missing: text,
  copied: z.boolean(),
  backup: z.boolean(),
});
export type Ingest = z.infer<typeof ingest>;
const output = z.strictObject({
  hours:z.number().min(0).max(10000).optional(),
  title: text,
  blocked: text.optional(),
  included: z.number().int().min(0).max(99).optional(),
  rounds: z
    .array(z.strictObject({ request: text, decision: text, date }))
    .optional(),
  owner: text,
  due: z.union([date, z.literal("")]),
  status: z.enum(stagesOfWork),
});
const revision = z.strictObject({
  saved: z.iso.datetime(),
  request: text,
  events: z.array(event).min(1),
});
export type Service = z.infer<typeof service>;
export type Milestone = z.infer<typeof milestone>;
export type Output = z.infer<typeof output>;
export type Revision = z.infer<typeof revision>;
const journal = z.strictObject({
  opening: z.number().int().min(0).max(1e14),
  entries: z.array(entry),
  due: z.union([date, z.literal("")]),
});
export type Contact = z.infer<typeof contact>;
export type FunctionPlan = z.infer<typeof event>;
export type Journal = z.infer<typeof journal>;
export type Entry = z.infer<typeof entry>;
const leads = z
  .array(
    z.strictObject({
      id,
      clientName: name,
      email: text,
      phone: text,
      eventType: name,
      eventDate: z.union([date, z.literal("")]),
      budgetInr: money,
      stage: z.enum(["inquiry", "quoted", "booked", "delivered"]),
      source: name,
      assignedCrewIds: z.array(id),
      contact: contact.optional(),
    }),
  )
  .min(1);
const quotations = z.array(
  z.strictObject({
    id,
    leadId: id,
    quoteNumber: name,
    clientName: name,
    title: name,
    items: z
      .array(
        z.strictObject({
          id,
          description: text.min(1),
          qty: count,
          unitPriceInr: money,
        }),
      )
      .min(1),
    discountInr: money,
    taxPercent: z.number().min(0).max(100),
    paidInr: money,
    status: z.enum(["draft", "sent", "accepted"]),
    createdAt: date,
    events: z.array(event).min(1).optional(),
    journal: journal.optional(),
    schedule: z.array(milestone).optional(),
    outputs: z.array(output).optional(),
    ingest: z.array(ingest).optional(),
    versions: z.array(revision).optional(),
    request: text.optional(),
  }),
);
const slots = z
  .array(
    z.strictObject({
      id,
      title: name,
      sessionType: z.enum([
        "Mini-Session",
        "Pre-Wedding Consult",
        "Portrait Studio",
        "Event Walkthrough",
      ]),
      dateLabel: name,
      timeLabel: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d( – ([01]\d|2[0-3]):[0-5]\d)?$/),
      durationMin: z.number().int().min(1).max(1440),
      depositInr: money,
      status: z.enum(["available", "reserved", "confirmed"]),
      clientName: text.optional(),
      quoteId: id.optional(),
      eventId: id.optional(),
      buffer: z.number().int().min(0).max(480).optional(),
      override: text.optional(),
      setup: z.number().int().min(0).max(480).optional(),
      category: text.optional(),
      expires: z.iso.datetime().optional(),
      confirmedAt: z.iso.datetime().optional(),
      venue: text.optional(),
    }),
  )
  .min(1);
export const paise = (v: number) => Math.round(v * 100);
export const rupees = (v: number) =>
  v.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
    maximumFractionDigits: 2,
  });
export function dayKey(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const dayAfter = (s: string, n = 1) => {
  const d = new Date(s + "T12:00:00");
  d.setDate(d.getDate() + n);
  return dayKey(d);
};
export const pretty = (s: string) =>
  new Date(s + "T12:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export function dateOf(slot: BookingSlot) {
  const [, mon, day, year] = slot.dateLabel.replaceAll(",", "").split(" ");
  const m = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec"
    .split(" ")
    .indexOf(mon);
  return new Date(year ? Number(year) : m === 0 ? 2027 : 2026, m, Number(day));
}
export function sessionStart(slot: BookingSlot) {
  const [hour, minute] = slot.timeLabel.slice(0, 5).split(":").map(Number);
  return dateOf(slot).setHours(hour, minute);
}

export function isUpcoming(slot: BookingSlot, now: number) {
  return !expired(slot, now) && sessionStart(slot) + slot.durationMin * 60000 > now;
}

export function paid(j: Journal) {
  return j.entries.reduce(
    (a, r) => a + (r.reverses ? -r.paise : r.paise),
    j.opening,
  );
}
export function balance(q: Quotation) {
  return paise(computeQuotationTotals(q).grandTotal) - paise(q.paidInr);
}
export const getJournal = (q: Quotation): Journal =>
  q.journal ?? { opening: paise(q.paidInr), entries: [], due: "" };
export function newEvent(title: string, date: string, price = 0): FunctionPlan {
  return {
    id: crypto.randomUUID(),
    title,
    date: date || dayKey(),
    time: "10:00",
    minutes: 120,
    buffer: 0,
    venue: "",
    crew: 1,
    output: "Edited photos",
    price,
  };
}
export function planned(e: FunctionPlan, q: Quotation): BookingSlot {
  return {
    id: "session-" + e.id,
    title: e.title,
    sessionType: "Event Walkthrough",
    dateLabel: new Date(e.date + "T12:00:00").toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    timeLabel: e.time,
    durationMin: e.minutes,
    setup: e.setup,
    category: e.category,
    buffer: e.buffer,
    depositInr: 0,
    status: "confirmed",
    clientName: q.clientName,
    venue: e.venue,
    quoteId: q.id,
    eventId: e.id,
  };
}
function start(s: BookingSlot) {
  return (
    Date.parse(dayKey(dateOf(s)) + "T" + s.timeLabel.slice(0, 5) + ":00Z") /
    60000
  );
}
export function conflicts(slot: BookingSlot, all: BookingSlot[]) {
  const a = start(slot),
    b = a + slot.durationMin;
  return all.filter(
    (s) =>
      s.id !== slot.id &&
      s.status !== "available" &&
      !expired(s) &&
      a - (slot.buffer || 0) - (slot.setup || 0) <
        start(s) + s.durationMin + (s.buffer || 0) &&
      b + (slot.buffer || 0) > start(s) - (s.buffer || 0) - (s.setup || 0),
  );
}
export function nextGap(s: BookingSlot, all: BookingSlot[]) {
  let candidate = s;
  for (let i = 0; i <= all.length; i++) {
    const hits = conflicts(candidate, all);
    if (!hits.length) return candidate;
    const minutes = Math.max(
      ...hits.map(
        (h) =>
          start(h) +
          h.durationMin +
          (h.buffer || 0) +
          (s.buffer || 0) +
          (s.setup || 0),
      ),
    );
    const iso = new Date(minutes * 60000).toISOString();
    candidate = {
      ...s,
      timeLabel: iso.slice(11, 16),
      dateLabel: new Date(iso.slice(0, 10) + "T12:00:00").toLocaleDateString(
        "en-US",
        { weekday: "short", month: "short", day: "numeric", year: "numeric" },
      ),
    };
  }
  return candidate;
}
export type Jobs = {
  leads: CrmLead[];
  quotations: Quotation[];
  bookingSlots: BookingSlot[];
};
import {opsSchema} from "./opsModel.ts";
import { extras } from "./proofOrders.ts";
const field=z.string().max(2000).refine(k=>!(k in Object.prototype));
const deliveryRecord=z.strictObject({
  shootId:id,shootName:text,title:text,picks:z.array(text),status:z.enum(["draft","proofing","approved","delivered"]),
  library:z.strictObject({
    quoteId:id.optional(),timeline:z.record(field,z.array(z.iso.datetime())).optional(),
    due:text.optional(),prices:z.strictObject({"4×6":money,"5×7":money,"8×10":money,"12×18":money}).optional(),
    tickets:z.array(extras.extend({id:text,filename:text,version:text}).strict()).optional(),
    resolved:z.array(text).optional(),preset:z.enum(["Wedding","School","Sports","Corporate"]).optional(),
    intro:text.optional(),tags:z.record(field,text),notes:z.record(field,text),localPicks:z.array(text)
  })
});
const schema = z.strictObject({
  delivery:z.array(deliveryRecord).optional(),
  ops:opsSchema.optional(),
  format: z.literal("StillRoom jobs"),
  version: z.literal(1),
  saved: z.iso.datetime(),
  leads,
  quotations,
  bookingSlots: slots,
  services: z.array(service).optional(),
  expenses: z.array(z.tuple([text, money])),
  done: z.array(name),
  checks: z
    .record(
      name.refine((k) => !(k in Object.prototype)),
      z.array(text),
    )
    .default({}),
});
function validate(ok: unknown, msg: string) {
  if (!ok) throw Error(msg);
}
export function parseBackup(input: unknown) {
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    throw Error(
      "Invalid or unsupported StillRoom jobs file. Choose a version 1 backup.",
    );
  const data = parsed.data;
  for (const rows of [data.leads, data.quotations, data.bookingSlots])
    validate(
      new Set(rows.map((r) => r.id)).size === rows.length,
      "Duplicate record ID.",
    );
  if(data.delivery){
    validate(new Set(data.delivery.map(r=>r.shootId)).size===data.delivery.length,"Duplicate gallery.");
    for(const {library} of data.delivery)validate(!library.quoteId||data.quotations.some(q=>q.id===library.quoteId&&q.status==="accepted"),"Gallery without a booking.");
  }
  const eventIds = new Set<string>();
  for (const q of data.quotations) {
    validate(
      data.leads.some((l) => l.id === q.leadId),
      "Quote without a client.",
    );
    validate(balance(q) >= 0, "Payment exceeds quote total.");
    if (q.events) {
      for (const e of q.events) {
        validate(!eventIds.has(e.id), "Duplicate function.");
        eventIds.add(e.id);
      }
      validate(
        (q.events.length === 1 &&
          paise(q.events[0].price) ===
            paise(computeQuotationTotals(q).grandTotal)) ||
          (q.events.length === q.items.length &&
            q.events.every(
              (e, i) =>
                paise(e.price) ===
                paise(q.items[i].unitPriceInr * q.items[i].qty),
            )),
        "Function amounts do not match the quote.",
      );
    }
    if (q.schedule)
      validate(
        installments(q).remainder >= 0 && q.schedule.every((m) => m.value > 0),
        "Invalid payment schedule.",
      );
    if (q.journal) {
      const seen = new Map<string, Entry>(),
        reversed = new Set<string>();
      let running = q.journal.opening;
      for (const e of q.journal.entries) {
        validate(!seen.has(e.id), "Duplicate transaction.");
        if (e.reverses) {
          const original = seen.get(e.reverses);
          validate(
            original &&
              !original.reverses &&
              original.paise === e.paise &&
              !reversed.has(e.reverses),
            "Invalid reversal.",
          );
          reversed.add(e.reverses);
        }
        seen.set(e.id, e);
        running += e.reverses ? -e.paise : e.paise;
        validate(
          running >= 0 &&
            running <= paise(computeQuotationTotals(q).grandTotal),
          "Invalid running balance.",
        );
      }
      validate(
        paid(q.journal) === paise(q.paidInr),
        "Payment totals do not match.",
      );
    }
  }
  const booked = new Set<string>();
  for (const s of data.bookingSlots) {
    validate(
      !["sample-booking", "wedding"].includes(s.id),
      "Reserved session ID.",
    );
    const day = dateOf(s);
    validate(
      Number.isFinite(+day) &&
        /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), [A-Z][a-z]{2} \d{1,2}(, \d{4})?$/.test(
          s.dateLabel,
        ) &&
        day.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: s.dateLabel.split(",").length === 3 ? "numeric" : undefined,
        }) === s.dateLabel,
      "Invalid session date.",
    );
    if (s.quoteId || s.eventId) {
      const q = data.quotations.find((q) => q.id === s.quoteId),
        e = q?.events?.find((e) => e.id === s.eventId);
      validate(
        q &&
          q.status === "accepted" &&
          e &&
          !booked.has(e.id) &&
          dayKey(day) === e.date &&
          s.timeLabel === e.time &&
          s.durationMin === e.minutes,
        "Missing or inconsistent session link.",
      );
      booked.add(s.eventId!);
    }
  }
  for (const q of data.quotations)
    if (q.status === "accepted" && q.events)
      validate(
        q.events.every((e) => booked.has(e.id)),
        "A booked function is missing.",
      );
  return data;
}

// Floating wall times match the local studio schedule, including overnight events.
export function calendarFile(q: Quotation) {
  const clean = (value: string) =>
    value.replace(/([\\,;])/g, "\\$1").replace(/\r\n?|\n/g, "\\n");
  const stamp = (d: Date) => d.toISOString().slice(0, 19).replace(/[-:]/g, "");
  const generated = stamp(new Date()) + "Z";
  const encoder = new TextEncoder();
  const fold = (line: string) => {
    let size = 0,
      result = "";
    for (const c of line) {
      const n = encoder.encode(c).length;
      if (size + n > 75) {
        result += "\r\n ";
        size = 1;
      }
      result += c;
      size += n;
    }
    return result;
  };
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//StillRoom//Studio//EN",
  ];
  for (const e of q.events ?? []) {
    const start = new Date(e.date + "T" + e.time + ":00Z");
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + e.id + "@stillroom.local",
      "DTSTAMP:" + generated,
      "DTSTART:" + stamp(start),
      "DTEND:" + stamp(new Date(+start + 60000 * e.minutes)),
      "SUMMARY:" + clean(q.clientName + " · " + e.title),
      "LOCATION:" + clean(e.venue),
      "DESCRIPTION:" +
        clean(
          [
            q.quoteNumber,
            e.crew + " crew",
            e.output,
            e.buffer + " min buffer each side",
          ].join(" · "),
        ),
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR", "");
  return new Blob([lines.map(fold).join("\r\n")], {
    type: "text/calendar;charset=utf-8",
  });
}

export const expired = (s: BookingSlot, now = Date.now()) =>
  s.status === "reserved" && !!s.expires && Date.parse(s.expires) <= now;
export function finish(time: string, min: number) {
  const [h, m] = time.slice(0, 5).split(":").map(Number),
    n = h * 60 + m + min;
  return time
    ? String(Math.floor(n / 60) % 24).padStart(2, "0") +
        ":" +
        String(n % 60).padStart(2, "0") +
        (n >= 1440 ? " · next day" : "")
    : "—";
}
export function installments(q: Quotation) {
  const total = paise(computeQuotationTotals(q).grandTotal);
  let allocated = 0,
    percent = 0,
    credit = paise(q.paidInr);
  const rows = (q.schedule || [])
    .map((m) => {
      const prev = percent;
      if (m.mode === "%") percent += paise(m.value);
      const amount =
        m.mode === "%"
          ? Math.round((total * percent) / 10000) -
            Math.round((total * prev) / 10000)
          : paise(m.value);
      allocated += amount;
      return { ...m, amount, left: amount };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  const remainder = total - allocated;
  if (remainder > 0)
    rows.push({
      label: rows.length ? "Unallocated" : "Balance",
      mode: "₹",
      value: remainder / 100,
      date: q.journal?.due || "",
      amount: remainder,
      left: remainder,
    });
  for (const row of rows) {
    const used = Math.min(row.amount, credit);
    row.left -= used;
    credit -= used;
  }
  return { rows, remainder };
}

import { z } from "zod";
import type { BookingSlot } from "@/types/studio";
const text = z.string().max(2000),
  id = z
    .string()
    .regex(/^[\w-]+$/)
    .refine((k) => !(k in Object.prototype)),
  money = z.number().min(0).max(1e10),
  date = z.union([z.iso.date(), z.literal("")]);
const person = z.strictObject({ role: text, name: text, contact: text });
const plan = z.strictObject({
  hours: money,
  price: money,
  title: text,
  outputs: text,
  turnaround: text,
});
const file = z.strictObject({
  root: id.optional(),
  people: z.array(person),
  state: z.enum(["Active", "Paused", "Lost"]),
  reason: text,
  other: text,
  revisit: date,
  history: z.array(text),
  scope: z.record(text, text),
  terms: z.record(text, text),
  offers: z.array(plan).max(3),
  chosen: z.number().int().min(0).max(2),
  expenses: z.array(z.strictObject({ label: text, cost: money })),
});
const gear = z.strictObject({
  id,
  label: text.trim().min(1),
  type: text,
  owner: text,
  serial: text,
  condition: text,
  available: z.boolean(),
  servicing:z.boolean().optional(),serviceLog:z.array(z.strictObject({at:date,note:text,next:date,offline:z.boolean()})).optional(),
});
const call = z.strictObject({
  name: text,
  role: text,
  start: z.iso.datetime({ local: true }),
  end: z.iso.datetime({ local: true }),
  status: text,
  fee: money,
  extra: money,
  adjust: z.number().min(-1e10).max(1e10),
  payouts: z.array(z.strictObject({ amount: money, date: z.iso.date() })),
});
const role = z.strictObject({
  role: text,
  count: z.number().int().min(1).max(100),
});
const sheet = z.strictObject({
  location: text,
  map: text,
  parking: text,
  contact: text,
  access: text,
  rules: text,
  order: text,
  include: z.array(text),
  roles: z.array(role),
  crew: z.array(call),
  kit: z.array(
    z.strictObject({
      id,
      custodian: text,
      due: text,
      status: text,
      condition: text,
      history: z.array(text),
    }),
  ),
});
export const opsSchema = z
  .strictObject({
    files: z.record(id, file),
    locale:z.enum(["en","hi","ml"]).optional(),
    brief:z.array(text).max(10).optional(),
    requests:z.array(z.strictObject({id,slot:id,name:text,contact:text,kind:text,when:text,status:z.enum(["Requested","Declined","Confirmed"])})).optional(),
    invoices:z.record(id,z.record(text,text)).optional(),
    outreach:z.record(id,z.strictObject({consent:z.boolean(),exclude:z.boolean(),stop:z.boolean(),last:date,anniversary:date})).optional(),
    gear: z.array(gear),
    sheets: z.record(id, sheet),
    patterns: z.record(text, z.array(role)),
    terms: z.record(text, text),
  })
  .refine(
    (v) =>
      new Set(v.gear.map((g) => g.label.toLowerCase())).size ===
        v.gear.length &&
      new Set(v.gear.map((g) => g.id)).size === v.gear.length &&
      Object.values(v.sheets).every((s) =>
        s.kit.every((k) => v.gear.some((g) => g.id === k.id)),
      ),
  );
export type Ops = z.infer<typeof opsSchema>;
export type FileData = z.infer<typeof file>;
export type SheetData = z.infer<typeof sheet>;
export type Call = z.infer<typeof call>;
export const emptyOps: Ops = {
  files: {},
  gear: [],
  sheets: {},
  terms: {},
  patterns: {
    Wedding: [
      { role: "Photographer", count: 2 },
      { role: "Videographer", count: 1 },
    ],
    Portrait: [{ role: "Photographer", count: 1 }],
    Commercial: [
      { role: "Photographer", count: 1 },
      { role: "Assistant", count: 1 },
    ],
  },
};
export const blankFile: FileData = {
  people: [],
  state: "Active",
  reason: "",
  other: "",
  revisit: "",
  history: [],
  scope: {},
  terms: {},
  offers: [],
  chosen: 0,
  expenses: [],
};
export function blankSheet(slot: BookingSlot): SheetData {
  return {
    location: slot.venue || "",
    map: "",
    parking: "",
    contact: "",
    access: "",
    rules: "",
    order: slot.title,
    include: ["Parking", "Access time"],
    roles: [],
    crew: [],
    kit: [],
  };
}
export const owed = (c: Call) =>
  Math.round(
    (c.fee + c.extra + c.adjust - c.payouts.reduce((s, p) => s + p.amount, 0)) *
      100,
  ) / 100;
export const overlap = (c: Call, v: Call) =>
  c !== v &&
  !!c.name.trim() &&
  c.name.trim().toLowerCase() === v.name.trim().toLowerCase() &&
  v.start < c.end &&
  c.start < v.end;

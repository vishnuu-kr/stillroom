import assert from "node:assert/strict";
import test from "node:test";
import type { Quotation } from "@/types/studio";
import {
  isUpcoming,
  installments,
  expired,
  finish,
  conflicts,
  nextGap,
  calendarFile,
  newEvent,
  planned,
  parseBackup,
  paid,
  paise,
} from "./jobModel.ts";

const event = {
  ...newEvent("Reception", "2027-02-28", 100.25),
  time: "23:30",
  buffer: 15,
};
const quote: Quotation = {
  id: "q",
  leadId: "l",
  clientName: "Jo",
  title: "Wedding",
  quoteNumber: "SR1",
  createdAt: "2027-02-01",
  status: "accepted",
  items: [
    {
      id: event.id,
      description: event.title,
      qty: 1,
      unitPriceInr: event.price,
    },
  ],
  events: [event],
  paidInr: 0,
  discountInr: 0,
  taxPercent: 0,
};
const slot = planned(event, quote);
test("overnight conflict accounts for both buffers and permits exact boundaries", () => {
  const candidate = planned(
    { ...newEvent("Portrait", "2027-03-01"), time: "01:50", buffer: 10 },
    quote,
  );
  assert.equal(conflicts(candidate, [slot]).length, 1);
  const gap = nextGap(candidate, [slot]);
  assert.equal(gap.timeLabel, "01:55");
  assert.deepEqual(conflicts(gap, [slot]), []);
  assert.deepEqual(
    conflicts(candidate, [{ ...slot, status: "available" }]),
    [],
  );
});
test("calendar carries end to next month", async () => {
  const calendar = await calendarFile(quote).text();
  assert.match(calendar, /DTEND:20270301T013000/);
});
test("reversals preserve the opening balance and invalid links cannot be restored", () => {
  const payment = {
    id: "p",
    date: event.date,
    method: "Cash" as const,
    reference: "",
    milestone: "",
    paise: paise(39.99),
  };
  const journal = {
    opening: 0,
    due: "",
    entries: [payment, { ...payment, id: "r", reverses: "p" }],
  };
  assert.equal(paid({ ...journal, opening: 15 }), 15);
  const backup = {
    format: "StillRoom jobs",
    version: 1,
    saved: new Date().toISOString(),
    leads: [
      {
        id: "l",
        clientName: "Jo",
        email: "",
        phone: "",
        eventType: "Wedding",
        eventDate: event.date,
        budgetInr: 100.25,
        stage: "booked",
        source: "Referral",
        assignedCrewIds: [],
      },
    ],
    quotations: [{ ...quote, journal }],
    bookingSlots: [slot],
    expenses: [],
    done: [],
  };
  assert.equal(parseBackup(backup).quotations.length, 1);
  assert.throws(
    () =>
      parseBackup({
        ...backup,
        bookingSlots: [{ ...slot, timeLabel: "22:00" }],
      }),
    /link/,
  );
  journal.entries.push({ ...payment, id: "r2", reverses: "p" });
  assert.throws(() => parseBackup(backup), /reversal/);
});

test("expired holds free the slot while setup time still blocks active bookings", () => {
  const old = {
    ...slot,
    status: "reserved" as const,
    expires: "2001-01-01T00:00:00Z",
  };
  const next = {
    ...slot,
    id: "next",
    setup: 20,
    timeLabel: "21:00",
    durationMin: 120,
  };
  assert.equal(expired(old), true);
  assert.deepEqual(conflicts(next, [old]), []);
  assert.equal(conflicts(next, [{ ...slot, setup: 20 }]).length, 1);
  assert.equal(finish("23:30", 120), "01:30 · next day");
});
test("percentage installments reconcile in paise and partial receipts cover earliest due first", () => {
  const schedule = [33.33, 33.33, 33.34].map((value, i) => ({
    mode: "%" as const,
    label: "Phase " + i,
    date: "2027-02-0" + (i + 1),
    value,
  }));
  const { rows, remainder } = installments({ ...quote, schedule, paidInr: 40 });
  assert.equal(remainder, 0);
  assert.equal(rows[0].left, 0);
  assert.equal(
    rows.reduce((sum, r) => sum + r.left, 0),
    6025,
  );
  const fixed = installments({
    ...quote,
    schedule: [{ ...schedule[0], mode: "₹", value: 50 }],
  });
  assert.equal(fixed.remainder, 5025);
  assert.equal(fixed.rows[1].label, "Unallocated");
});

import {extras} from "./proofOrders.ts";
import {emptyOps, opsSchema, overlap, owed, type Call} from "./opsModel.ts";

test("offline returns reject invalid quantities and out-of-frame anchors",()=>{
 const print={qty:2,finish:"Matte",size:"4×6",note:"Borderless"};
 const pin={id:crypto.randomUUID(),x:0,y:1,spread:1,note:"Edges"};
 assert.ok(extras.safeParse({prints:[print],pins:[pin]}).success);
 for(const qty of [0,-2,2.5,101]){
   assert.equal(extras.safeParse({prints:[{...print,qty}]}).success,false);
 }
 assert.equal(extras.safeParse({pins:[{...pin,x:1.01}]}).success,false);
 assert.equal(extras.safeParse({prints:[{...print,size:"Unknown"}]}).success,false);
});

test("crew identifiers ignore case and space and adjacent calls are allowed",()=>{
 const c:Call={name:"Kai",role:"Camera",status:"Pending",start:"2028-04-01T09:00",end:"2028-04-01T12:00",fee:5000,extra:100,adjust:-50,payouts:[{amount:3000,date:"2028-04-01"}]};
 assert.ok(overlap(c,{...c,name:" kai "}));
 assert.ok(!overlap(c,{...c,start:c.end,end:"2028-04-01T14:00"}));
 assert.equal(owed(c),2050);
});

test("equipment records reject ambiguous labels on restore",()=>{
 const camera={id:"g1",label:"R5 A",type:"Body",serial:"123",owner:"Studio",condition:"Good",available:true};
 assert.equal(opsSchema.safeParse({...emptyOps,gear:[camera,{...camera,id:"g2",label:"r5 a"}]}).success,false);
});

test("upcoming sessions include ongoing overnight shoots and exclude expired holds", () => {
  const midnight = +new Date(2027, 2, 1);
  assert.equal(isUpcoming(slot, midnight), true);
  assert.equal(isUpcoming(slot, +new Date(2027, 2, 1, 1, 30)), false);
  assert.equal(isUpcoming({
    ...slot, status: "reserved", expires: new Date(midnight).toISOString(),
  }, midnight), false);
});

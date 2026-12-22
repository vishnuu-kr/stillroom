import type { BookingSlot, CrmLead, Quotation } from "@/types/studio";
import { computeQuotationTotals, formatInr as money } from "@/lib/studioMath";

export function csv(rows: string[][]) {
  const cell = (s: string) =>
    '"' + (/^\s*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
  return new Blob(
    ["\ufeff" + rows.map((row) => row.map(cell).join(",")).join("\r\n")],
    { type: "text/csv;charset=utf-8" },
  );
}
export function clientsFile(clients: CrmLead[]) {
  download(
    csv([
      [
        "Name",
        "Email",
        "Phone",
        "Event",
        "Date",
        "Budget INR",
        "Stage",
        "Source", "Preferred", "Referrer", "Owner", "Next action", "Follow-up date",
      ],
      ...clients.map((c) => [
        c.clientName,
        c.email,
        c.phone,
        c.eventType,
        c.eventDate,
        String(c.budgetInr),
        c.stage,
        c.source, c.contact?.preferred ?? "", c.contact?.referrer ?? "", c.contact?.owner ?? "", c.contact?.next ?? "", c.contact?.due ?? "",
      ]),
    ]),
    "clients.csv",
  );
}
function escapeHtml(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
export function printQuote(q: Quotation, brand: string, date: string) {
  const totals = computeQuotationTotals(q);
  const rows = [
    ...q.items.map((i) => [
      i.description + " × " + i.qty,
      money(i.qty * i.unitPriceInr),
    ]),
    ["Discount", money(-totals.discount)],
    ["Tax · " + q.taxPercent + "%", money(totals.taxAmount)],
    ["Total", money(totals.grandTotal)],
    ["Paid", money(q.paidInr)],
    ["Balance", money(totals.grandTotal - q.paidInr)],
  ];
  const html =
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Quotation</title><style>body{max-width:700px;margin:6vh auto;font:16px/1.6 system-ui;color:#23201c;padding:20px;overflow-wrap:anywhere}header{padding:30px;background:#fff4dc;border-radius:20px}h1{font:italic 44px Georgia;margin:16px 0}table{border-collapse:collapse;width:100%;margin:35px 0}td{padding:12px;border-bottom:1px solid #ddd}td+td{text-align:right}tr:last-child,tr:nth-last-child(3){font-weight:700}button{background:#181818;color:white;border:0;border-radius:30px;padding:15px 25px;font:inherit;cursor:pointer}@media print{button{display:none}}</style><header><strong>' +
    escapeHtml(brand || "StillRoom") +
    "</strong><h1>" +
    escapeHtml(q.clientName) +
    "</h1>" +
    escapeHtml(q.title + " · " + date) +
    "</header><p>" +
    escapeHtml(q.quoteNumber + " · " + q.status) +
    "</p><table>" +
    rows
      .map(
        (row) =>
          "<tr>" +
          row.map((v) => "<td>" + escapeHtml(v) + "</td>").join("") +
          "</tr>",
      )
      .join("") +
    '</table><button onclick="window.print()">Print or save PDF</button></html>';
  download(
    new Blob([html], { type: "text/html;charset=utf-8" }),
    safe(q.quoteNumber) + ".html",
  );
}
const icsValue = (s: string) =>
  s.replace(/([\\,;])/g, "\\$1").replace(/\r\n?|\n/g, "\\n");
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").slice(0, 15);
function fold(line: string) {
  const encoder = new TextEncoder();
  let size = 0,
    result = "";
  for (const char of line) {
    const n = encoder.encode(char).length;
    if (size + n > 75) {
      result += "\r\n ";
      size = 1;
    }
    result += char;
    size += n;
  }
  return result;
}
export function calendarFile(
  events: { slot: BookingSlot; date: Date }[],
  brand: string,
) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//StillRoom//Studio calendar//EN",
  ];
  for (const { slot, date } of events) {
    const [h, m] = slot.timeLabel.slice(0, 5).split(":").map(Number);
    // Floating local times match the calendar, which has no timezone field.
    const start = new Date(
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), h, m),
    );
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + icsValue(slot.id) + "@stillroom.local",
      "DTSTAMP:" + stamp(new Date()) + "Z",
      "DTSTART:" + stamp(start),
      "DTEND:" + stamp(new Date(+start + slot.durationMin * 60000)),
      "SUMMARY:" +
        icsValue(
          [brand || "StillRoom", slot.clientName, slot.title]
            .filter(Boolean)
            .join(" · "),
        ),
      "STATUS:" + (slot.status === "confirmed" ? "CONFIRMED" : "TENTATIVE"),
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  download(
    new Blob([lines.map(fold).join("\r\n") + "\r\n"], {
      type: "text/calendar;charset=utf-8",
    }),
    "stillroom.ics",
  );
}
export function download(file: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export const safe = (text: string) =>
  text.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 64) || "studio";

export function acknowledgement(q:Quotation,e:import("./jobModel").Entry,brand:string){
 const fields=[["Client",q.clientName],["Quote",q.quoteNumber],["Payment date",e.date],["Method",e.method],["Reference",e.reference||"—"],["Milestone",e.milestone||"—"],["Payment ID",e.id],["Current balance",money(computeQuotationTotals(q).balanceDue)]]
 const html="<!doctype html><meta charset=utf-8><title>Payment acknowledgement</title><style>body{font:16px system-ui;color:#25231f;margin:8% auto;width:86%;max-width:640px;overflow-wrap:anywhere}h1{font:italic 44px Georgia}p{padding:12px 0;border-bottom:1px solid #ddd}b{display:inline-block;width:40%}</style><h2>"+escapeHtml(brand)+"</h2>Payment acknowledgement<h1>"+money(e.paise/100)+"</h1>Manually entered · Unverified payment"+fields.map(([label,value])=>"<p><b>"+label+"</b>"+escapeHtml(value)+"</p>").join("")+"Prepared "+new Date().toLocaleDateString("en-IN")+" · No bank confirmation."
 download(new Blob([html],{type:"text/html"}),"Acknowledgement-"+e.id+".html")
}

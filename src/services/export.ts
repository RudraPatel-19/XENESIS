import type { WorkBook } from "xlsx";
import {
  excelDate,
  groupRows,
  istDay,
  reportData,
  totals,
  type ReportFilter,
  type ReportScope,
} from "./reports";
import { Registration, Snapshot } from "@/types/xenesis";
import { shortDate } from "./events";
type Cell = string | number;
export function rosterRows(data: Snapshot, rows: Registration[]) {
  const { user, games } = data;
  if (!user || user.role === "student") throw Error("Roster access required");
  const allowed = new Set(data.registrations.map((r) => r.id));
  const selected = rows.filter(
    (r) =>
      allowed.has(r.id) &&
      (user.role !== "organizer" || r.gameId === user.gameId),
  );
  const size = Math.max(
    1,
    ...selected.map((r) => r.players.length + 1),
    user.role === "organizer" ? (games[0]?.maxTeamSize ?? 1) : 1,
  );
  return [
    [
      "Registration ID",
      "Game",
      "Squad",
      "Captain",
      "Enrollment",
      ...Array.from({ length: size - 1 }, (_, i) => "Player " + (i + 2)),
      "Substitute",
      "Payment",
      "Registration",
      "Method",
      "Fee (INR)",
      "Date",
    ],
    ...selected.map((r) => [
      r.id,
      games.find((g) => g.id === r.gameId)!.name,
      r.squad || "Solo",
      r.captain,
      r.studentId,
      ...Array.from({ length: size - 1 }, (_, i) => r.players[i] || ""),
      r.substitute,
      r.payment,
      r.status,
      r.method,
      r.amount,
      shortDate(r.date),
    ]),
  ];
}
type SheetJS = typeof import("xlsx");
const currency = '"₹"#,##0;[Red]("₹"#,##0);"₹"0';
const timeFormat = "yyyy-mm-dd hh:mm:ss";
const fileName = (title: string) =>
  "XENESIS-" + title.replace(/[^a-z0-9-]+/gi, "-") + ".xlsx";

function addSheet(
  XLSX: SheetJS,
  book: WorkBook,
  name: string,
  rows: Cell[][],
  options: {
    sectionRows?: number[];
    formats?: Record<number, string>;
    filter?: boolean;
  } = {},
) {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  const widths: number[] = [];
  rows.forEach((row, i) => {
    row.forEach((value, j) => {
      const cell = sheet[XLSX.utils.encode_cell({ r: i, c: j })];
      const fmt = options.formats?.[j];
      if (fmt && cell?.t === "n") cell.z = fmt;
      if (!options.sectionRows?.includes(i)) {
        widths[j] = Math.max(
          widths[j] || 14,
          Math.min(48, String(value).length + 5),
          fmt === timeFormat ? 24 : 0,
        );
      }
    });
  });
  sheet["!cols"] = widths.map((wch) => ({ wch }));
  sheet["!rows"] = [{ hpt: 27 }];
  if (options.filter !== false && rows.length > 1)
    sheet["!autofilter"] = { ref: sheet["!ref"]! };
  if (options.sectionRows) {
    sheet["!merges"] = options.sectionRows.map((r) => ({
      s: { r, c: 0 },
      e: { r, c: widths.length - 1 },
    }));
    for (const i of options.sectionRows) sheet["!rows"][i] = { hpt: 28 };
  }
  XLSX.utils.book_append_sheet(book, sheet, name);
}

// The existing one-sheet downloads stay available for faculty and committee use.
export async function downloadExcel(title: string, rows: Cell[][]) {
  const XLSX = await import("xlsx");
  const book = XLSX.utils.book_new();
  addSheet(XLSX, book, "XENESIS", rows);
  XLSX.writeFile(book, fileName(title), { compression: true });
}
type Selection = ReturnType<typeof reportData>;
function appendRoster(
  XLSX: SheetJS,
  book: WorkBook,
  { rows, games }: Selection,
) {
  const size = rows.reduce((max, r) => Math.max(max, r.players.length + 1), 4);
  const others = Array.from(
    { length: size - 1 },
    (_, i) => "Player " + (i + 2),
  );
  const header = [
    "Registration ID",
    "Game",
    "Date & Time (IST)",
    "Squad Name",
    "Captain Name",
    "Enrollment No.",
    "Phone",
    ...others,
    "Substitute",
    "Registration Status",
    "Payment Mode",
    "Payment Status",
    "Fee Amount (₹)",
    "Paid At (IST)",
  ];
  const grid: Cell[][] = [
    header,
    ...rows.map((r) => [
      r.id,
      games.get(r.gameId)!,
      excelDate(r.date),
      r.squad || "Solo",
      r.captain,
      r.studentId,
      r.phone || "",
      ...others.map((_, j) => r.players[j] || ""),
      r.substitute || "",
      r.status,
      r.method.toUpperCase(),
      r.payment,
      r.amount,
      r.payment === "Paid" && r.paidAt ? excelDate(r.paidAt) : "",
    ]),
  ];
  addSheet(XLSX, book, "Roster & Payments", grid, {
    formats: {
      2: timeFormat,
      [header.length - 2]: currency,
      [header.length - 1]: timeFormat,
    },
  });
}
function appendDaily(XLSX: SheetJS, book: WorkBook, selection: Selection) {
  const groups = groupRows(selection.rows, (r) => istDay(r.date));
  if (!groups.size && selection.from && selection.from === selection.to)
    groups.set(selection.from, []);
  const grid: Cell[][] = [
    [
      "Registration Date (IST)",
      "Total Registrations",
      "Confirmed Teams",
      "Paid Count",
      "Pending Count",
      "Total Revenue (₹)",
      "Failed Count",
      "Pending Registrations",
    ],
  ];
  for (const date of Array.from(groups.keys()).sort()) {
    const t = totals(groups.get(date)!);
    grid.push([
      date,
      t.count,
      t.confirmed,
      t.paid,
      t.pending,
      t.revenue,
      t.failed,
      t.count - t.confirmed,
    ]);
  }
  addSheet(XLSX, book, "Daily Summary", grid, { formats: { 5: currency } });
}
function appendMaster(
  XLSX: SheetJS,
  book: WorkBook,
  { rows, games, receipts, from, to }: Selection,
  filter: ReportFilter,
) {
  const grid: Cell[][] = [],
    sections: number[] = [];
  function section(title: string) {
    sections.push(grid.length);
    grid.push([title]);
  }
  const period = from ? from + " to " + to : "All dates";
  section(
    "XENESIS   /   MASTER FINANCIAL & REGISTRATION SUMMARY   •   " +
      period +
      "   •   IST",
  );
  section(
    [
      games.get(filter.gameId) ?? "All games",
      filter.status + " status",
      filter.method,
      filter.payment,
      filter.query && "Search · " + filter.query,
    ]
      .filter(Boolean)
      .join("   /   "),
  );
  const header = [
    "Registrations",
    "Unique Students",
    "Confirmed",
    "Paid Count",
    "Online (₹)",
    "Offline (₹)",
    "Collected (₹)",
    "Pending Dues (₹)",
    "Failed Count",
  ];
  function summarize(label: string, list: Registration[]) {
    const t = totals(list);
    grid.push([
      label,
      t.count,
      t.students,
      t.confirmed,
      t.paid,
      t.online,
      t.offline,
      t.revenue,
      t.dues,
      t.failed,
    ]);
  }
  const byDay = groupRows(rows, (r) => istDay(r.date));
  grid.push(["Registration Date (IST)", ...header]);
  for (const date of Array.from(byDay.keys()).sort())
    summarize(date, byDay.get(date)!);
  summarize("All registrations", rows);
  grid.push([]);
  section(
    "GAME-WISE REVENUE   /   Matches the registration dates and filters on the roster",
  );
  grid.push(["Game", ...header]);
  const byGame = groupRows(rows, (r) => r.gameId);
  for (const id of Array.from(byGame.keys()).sort((a, b) =>
    games.get(a)!.localeCompare(games.get(b)!),
  ))
    summarize(games.get(id)!, byGame.get(id)!);
  summarize("All games in scope", rows);
  grid.push([]);
  section(
    "DAILY COLLECTIONS   /   By payment date, including payments for earlier registrations",
  );
  grid.push([
    "Payment Date (IST)",
    "Payments",
    "Unique Students",
    "Online Count",
    "Offline Count",
    "Online (₹)",
    "Offline (₹)",
    "Collected (₹)",
  ]);
  const collected = groupRows(receipts, (r) => istDay(r.paidAt || r.date));
  function cash(label: string, list: Registration[]) {
    const t = totals(list),
      online = list.filter((r) => r.method === "Online").length;
    grid.push([
      label,
      t.count,
      t.students,
      online,
      t.paid - online,
      t.online,
      t.offline,
      t.revenue,
    ]);
  }
  for (const date of Array.from(collected.keys()).sort())
    cash(date, collected.get(date)!);
  cash("All collections", receipts);
  if (receipts.some((r) => !r.paidAt))
    section(
      "Records without a payment timestamp use their registration date for the collections table.",
    );
  section(
    "Pending dues cover pending payments. Failed transactions are reported separately. Each registration counts one solo player or team.",
  );
  addSheet(XLSX, book, "Master Summary", grid, {
    sectionRows: sections,
    filter: false,
    formats: { 5: currency, 6: currency, 7: currency, 8: currency },
  });
}

export async function buildReport(
  data: Snapshot,
  scope: ReportScope,
  filter: ReportFilter,
  now = Date.now(),
) {
  // Re-scope at the export boundary and never accept an arbitrary roster from the UI.
  const selection = reportData(data, scope, filter, now);
  const XLSX = await import("xlsx");
  const book = XLSX.utils.book_new();
  book.Props = {
    Title: "XENESIS • Registration and payment report",
    Author: "LDRP-ITR",
  };
  appendRoster(XLSX, book, selection);
  appendDaily(XLSX, book, selection);
  if (scope !== "organizer") appendMaster(XLSX, book, selection, filter);
  const game =
    selection.games.get(data.user?.gameId || filter.gameId) || "All-games";
  const range = selection.from
    ? selection.from === selection.to
      ? selection.from
      : selection.from + "-to-" + selection.to
    : "All-dates";
  return {
    book,
    filename: fileName(
      [game, range, filter.status, filter.method, filter.payment]
        .filter(Boolean)
        .join("-"),
    ),
    count: selection.rows.length,
  };
}
export async function downloadReport(
  data: Snapshot,
  scope: ReportScope,
  filter: ReportFilter,
) {
  const result = await buildReport(data, scope, filter);
  const XLSX = await import("xlsx");
  XLSX.writeFile(result.book, result.filename, { compression: true });
  return result.count;
}

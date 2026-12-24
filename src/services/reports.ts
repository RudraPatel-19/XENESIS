import type { Registration, Snapshot } from "@/types/xenesis";

export const presets = [
  "All Dates",
  "Today's Registrations",
  "Yesterday",
  "Custom range",
] as const;
export const statuses = [
  "All",
  "Confirmed",
  "Pending",
  "Paid",
  "Unpaid",
] as const;
export type ReportScope =
  | "registrations"
  | "payments"
  | "reports"
  | "organizer";
export interface ReportFilter {
  preset: (typeof presets)[number];
  from: string;
  to: string;
  status: (typeof statuses)[number];
  gameId: string;
  query: string;
  method: string;
  payment: string;
}
export const defaultFilter: ReportFilter = {
  preset: "All Dates",
  from: "",
  to: "",
  status: "All",
  gameId: "",
  query: "",
  method: "",
  payment: "",
};

// India observes UTC+05:30 all year. Avoid the computer's local timezone for
// both the day keys and the wall-clock values written to Excel.
const offset = 330 * 60 * 1000;
const dayMs = 86400000;
export const istDay = (date: string | number) =>
  new Date(new Date(date).getTime() + offset).toISOString().slice(0, 10);
export const excelDate = (date: string) =>
  (Date.parse(date) + offset) / dayMs + 25569;
export function presetRange(preset: ReportFilter["preset"], now = Date.now()) {
  if (preset === "Today's Registrations" || preset === "Yesterday") {
    const date = istDay(now - (preset === "Yesterday" ? dayMs : 0));
    return { from: date, to: date };
  }
  return { from: "", to: "" };
}
function validDate(s: string) {
  const date = new Date(s + "T00:00:00Z");
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === s
  );
}
export function rangeError(f: ReportFilter) {
  if (f.preset !== "Custom range") return "";
  if (!f.from || !f.to) return "Select both dates to export a custom range.";
  if (!validDate(f.from) || !validDate(f.to))
    return "Enter valid calendar dates.";
  if (f.from > f.to) return "From Date must be on or before To Date.";
  return "";
}
export function reportGames(data: Snapshot, scope: ReportScope) {
  const organizer = data.user?.role === "organizer";
  const games = new Map(
    data.games
      .filter((g) => !organizer || g.id === data.user?.gameId)
      .map((g) => [g.id, g.name]),
  );
  if (
    data.user?.role === "admin" &&
    (scope === "payments" || scope === "reports")
  ) {
    for (const row of data.historicalPayments)
      games.set(row.gameId, row.removedGame + " (removed)");
  }
  return games;
}
export function reportData(
  data: Snapshot,
  scope: ReportScope,
  f: ReportFilter,
  now = Date.now(),
) {
  const { user } = data;
  const restricted = scope === "organizer";
  if (
    restricted
      ? user?.role !== "organizer" || !user.gameId || !data.settings.isSiteLive
      : user?.role !== "admin"
  )
    throw Error("Report access required.");
  const games = reportGames(data, scope);
  if (restricted && ((f.gameId && f.gameId !== user?.gameId) || !games.size))
    throw Error("Outside assigned game.");
  const error = rangeError(f);
  if (error) throw Error(error);
  const { from, to } =
    f.preset === "Custom range" ? f : presetRange(f.preset, now);
  const query = f.query.trim().toLowerCase();
  const source =
    scope === "payments" || scope === "reports"
      ? [...data.registrations, ...data.historicalPayments]
      : data.registrations;
  const matched = source.filter((r) => {
    if (
      !games.has(r.gameId) ||
      (restricted && r.gameId !== user?.gameId) ||
      (f.gameId && r.gameId !== f.gameId)
    )
      return false;
    if (
      (f.method && f.method !== r.method) ||
      (f.payment && f.payment !== r.payment)
    )
      return false;
    if (f.status === "Confirmed" || f.status === "Pending") {
      if (r.status !== f.status) return false;
    }
    if (
      (f.status === "Paid" && r.payment !== "Paid") ||
      (f.status === "Unpaid" && r.payment === "Paid")
    )
      return false;
    return (
      !query ||
      [
        r.id,
        "TXN-" + r.id.slice(4),
        games.get(r.gameId),
        r.captain,
        r.squad,
        r.studentId,
        r.phone,
        ...r.players,
        r.substitute,
        r.method,
        r.status,
        r.payment,
        r.date,
        r.amount,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  });
  const includes = (date: string) => {
    if (!from) return true;
    const day = istDay(date);
    return day >= from && day <= to;
  };
  const rows = matched.filter((r) => includes(r.date));
  // A previous day's offline registration may have been collected today.
  const receipts = matched.filter(
    (r) => r.payment === "Paid" && includes(r.paidAt || r.date),
  );
  return { rows, receipts, from, to, games };
}
export function totals(rows: Registration[]) {
  let confirmed = 0,
    paid = 0,
    pending = 0,
    online = 0,
    offline = 0,
    dues = 0,
    failed = 0;
  const students = new Set<string>();
  for (const r of rows) {
    students.add(r.studentId);
    if (r.status === "Confirmed") confirmed++;
    if (r.payment === "Paid") {
      paid++;
      if (r.method === "Online") online += r.amount;
      else offline += r.amount;
    } else if (r.payment === "Pending") {
      pending++;
      dues += r.amount;
    } else failed++;
  }
  return {
    count: rows.length,
    students: students.size,
    confirmed,
    paid,
    pending,
    failed,
    dues,
    online,
    offline,
    revenue: online + offline,
  };
}
export function groupRows(
  rows: Registration[],
  key: (r: Registration) => string,
) {
  const groups = new Map<string, Registration[]>();
  for (const row of rows) {
    const k = key(row);
    const group = groups.get(k) ?? [];
    group.push(row);
    groups.set(k, group);
  }
  return groups;
}

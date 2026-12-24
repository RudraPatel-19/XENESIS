"use client";
import { useState, useEffect } from "react";
import { FileSpreadsheet, Download, RotateCcw } from "lucide-react";
import { downloadReport } from "@/services/export";
import { money } from "@/services/events";
import {
  defaultFilter,
  presets,
  statuses,
  presetRange,
  reportData,
  totals,
  rangeError,
  istDay,
  type ReportFilter,
  type ReportScope,
} from "@/services/reports";
import { useStore } from "./Store";
import { SearchBox } from "./UI";

export function useReport(scope: ReportScope) {
  const { data } = useStore();
  const [filter, set] = useState<ReportFilter>(defaultFilter);
  const [today, refresh] = useState(() => istDay(Date.now()));
  useEffect(() => {
    const timer = window.setInterval(() => refresh(istDay(Date.now())), 30000);
    return () => window.clearInterval(timer);
  }, []);
  const patch = (change: Partial<ReportFilter>) =>
    set((old) => ({ ...old, ...change }));
  const clear = () => set(defaultFilter);
  const error = rangeError(filter);
  const enabled =
    data.user?.role === "admin" || data.user?.role === "organizer";
  // Keep the game options available while one end of a date range is incomplete.
  const selection = enabled
    ? reportData(data, scope, error ? defaultFilter : filter, Date.now())
    : null;
  const rows = error ? [] : (selection?.rows ?? data.registrations);
  return {
    scope,
    filter,
    patch,
    clear,
    error,
    rows,
    selection,
    key: JSON.stringify([filter, today]),
  };
}
export function ReportBuilder({
  report,
}: {
  report: ReturnType<typeof useReport>;
}) {
  const { data, notify } = useStore();
  const [busy, setBusy] = useState(false);
  const { filter: f, patch, scope, clear, error, selection, rows } = report;
  if (!selection) return null;
  const admin = scope !== "organizer";
  const stats = totals(rows);
  const dates = f.preset === "Custom range" ? f : presetRange(f.preset);
  const changeDate = (key: "from" | "to", value: string) =>
    patch({
      preset: "Custom range",
      from: dates.from,
      to: dates.to,
      [key]: value,
    });
  const dirty = Object.keys(f).some(
    (k) =>
      f[k as keyof ReportFilter] !== defaultFilter[k as keyof ReportFilter],
  );
  async function save() {
    if (busy || error) return;
    setBusy(true);
    try {
      const count = await downloadReport(data, scope, f);
      notify(
        "Excel report exported · " +
          count +
          (count === 1 ? " registration" : " registrations"),
      );
    } catch (e) {
      notify(
        e instanceof Error ? e.message : "Could not prepare this report.",
        true,
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel reportBuilder" aria-label="Excel export">
      <header>
        <div>
          <FileSpreadsheet size={20} />
          <h2>Excel export</h2>
          <span>IST</span>
        </div>
        <div className="reportPresets">
          {presets.slice(0, 3).map((p) => (
            <button
              key={p}
              aria-pressed={f.preset === p}
              onClick={() => patch({ preset: p, from: "", to: "" })}
            >
              {p}
            </button>
          ))}
        </div>
      </header>
      <div className={"reportDates" + (admin ? " masterDates" : "")}>
        <label>
          From Date
          <input
            type="date"
            value={dates.from}
            onChange={(e) => changeDate("from", e.target.value)}
          />
        </label>
        <label>
          To Date
          <input
            type="date"
            value={dates.to}
            onChange={(e) => changeDate("to", e.target.value)}
          />
        </label>
        {admin && (
          <label>
            Game
            <select
              value={f.gameId}
              onChange={(e) => patch({ gameId: e.target.value })}
            >
              <option value="">All games</option>
              {Array.from(selection.games, ([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Status
          <select
            value={f.status}
            onChange={(e) =>
              patch({ status: e.target.value as ReportFilter["status"] })
            }
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="reportSearch">
        <SearchBox
          value={f.query}
          set={(query) => patch({ query })}
          placeholder={admin ? "Name, ID or game…" : "Find participant…"}
        />
        {admin && (
          <>
            <select
              aria-label="Filter Method"
              value={f.method}
              onChange={(e) => patch({ method: e.target.value })}
            >
              <option value="">All methods</option>
              <option>Online</option>
              <option>Offline</option>
            </select>
            <select
              aria-label="Filter Payment"
              value={f.payment}
              onChange={(e) => patch({ payment: e.target.value })}
            >
              <option value="">All payments</option>
              <option>Paid</option>
              <option>Pending</option>
              <option>Failed</option>
            </select>
          </>
        )}
        {dirty && (
          <button className="resetReport" onClick={clear}>
            <RotateCcw size={14} />
            Reset
          </button>
        )}
      </div>
      <div className="reportOutput">
        <div aria-live="polite">
          {error ? (
            <p role="alert">{error}</p>
          ) : (
            <>
              <strong>
                {stats.count.toLocaleString("en-IN")}{" "}
                {stats.count === 1 ? "registration" : "registrations"} <i>·</i>{" "}
                {money(stats.revenue)} paid
              </strong>
              {dates.from && (
                <p className="selectedDates">
                  {dates.from === dates.to
                    ? dates.from
                    : dates.from + " → " + dates.to}{" "}
                  IST
                </p>
              )}
              <p>
                {admin
                  ? "Roster, daily summary and master summary"
                  : "Roster & payments, daily summary"}{" "}
                · All matching pages
              </p>
            </>
          )}
        </div>
        <button
          className="btn"
          disabled={
            busy ||
            !!error ||
            (!rows.length &&
              !dates.from &&
              !(admin && selection.receipts.length))
          }
          onClick={save}
        >
          <Download size={17} />
          {busy ? "EXPORTING…" : "EXPORT EXCEL (.XLSX)"}
        </button>
      </div>
      {admin && (
        <p className="reportNote">
          Registration dates are inclusive. The master summary also groups
          collections by payment date.
        </p>
      )}
    </section>
  );
}
export function AdminReportBuilder() {
  const report = useReport("reports");
  return <ReportBuilder report={report} />;
}

"use client";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import {
  Clock,
  Download,
  Gamepad2,
  IndianRupee,
  Layers,
  Receipt,
  Ticket,
  Users,
  Wallet,
  Calendar,
  Filter,
  X,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { categories } from "@/types/xenesis";
import {
  playerCount,
  money,
  range,
  shortDate,
  timestamp,
} from "@/services/events";
import { downloadExcel, rosterRows } from "@/services/export";
import { PageTitle } from "./DashboardShell";
import { StatCard, StatusBadge } from "./UI";
import { useStore } from "./Store";

export function Analytics({
  page,
  reportBuilder,
}: {
  page: string;
  reportBuilder?: ReactNode;
}) {
  const { data, notify } = useStore();
  const { registrations: rows, games, accounts, coupons, settings } = data;
  const teachers = data.user?.role === "teacher";
  const students = accounts.filter((a) => a.role === "student");

  // Date range filter state
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const filteredRows = rows.filter((r) => {
    const d = new Date(new Date(r.date).getTime() + 19800000)
      .toISOString()
      .slice(0, 10);
    if (startDate && d < startDate) return false;
    if (endDate && d > endDate) return false;
    return true;
  });

  const ledger = [...rows, ...data.historicalPayments];
  const filteredLedger = ledger.filter((r) => {
    const d = new Date(new Date(r.date).getTime() + 19800000)
      .toISOString()
      .slice(0, 10);
    if (startDate && d < startDate) return false;
    if (endDate && d > endDate) return false;
    return true;
  });

  const paid = filteredLedger.filter((r) => r.payment === "Paid");
  const online = paid.filter((r) => r.method === "Online");
  const revenue = paid.reduce((n, r) => n + r.amount, 0);
  const pending = filteredRows.filter((r) => r.payment === "Pending");
  const participants = filteredRows.reduce(
    (n, r) => n + r.players.length + 1,
    0,
  );
  const teams = filteredRows.filter((r) => r.squad);

  const byDay: Record<string, number> = {};
  filteredRows.forEach((r) => {
    const key = new Date(new Date(r.date).getTime() + 19800000)
      .toISOString()
      .slice(0, 10);
    byDay[key] = (byDay[key] || 0) + 1;
  });
  const dates = Object.keys(byDay).sort();

  const trendData = dates.map((d) => ({
    date: shortDate(d).slice(0, -5),
    fullDate: d,
    entries: byDay[d],
  }));

  const colors = ["#f97316", "#a855f7", "#10b981", "#f9bc63"];
  const split = categories.map((c) => ({
    name: c,
    value: filteredRows
      .filter((r) => games.find((g) => g.id === r.gameId)?.category === c)
      .length,
  }));

  const categoryData = split.map((c, i) => ({
    name: c.name,
    value: c.value,
    color: colors[i % colors.length],
  }));

  const gameCounts: Record<string, number> = {};
  filteredRows.forEach((r) => {
    gameCounts[r.gameId] = (gameCounts[r.gameId] || 0) + 1;
  });

  const totals = games
    .slice()
    .sort(
      (a, b) => (gameCounts[b.id] || 0) - (gameCounts[a.id] || 0),
    );

  const gameChartData = totals.slice(0, 8).map((g) => ({
    name: g.name.length > 14 ? g.name.slice(0, 14) + "..." : g.name,
    fullName: g.name,
    registrations: gameCounts[g.id] || 0,
    capacity: g.capacity,
  }));

  const deptData = Array.from(new Set(students.map((s) => s.department))).map(
    (d) => ({
      department: d,
      students: students.filter((s) => s.department === d).length,
    }),
  );

  const [working, work] = useState("");
  if (page === "reports") {
    const reports = [
      {
        name: "Registration roster",
        desc: "Player details, squads and payment status",
        get: () => rosterRows(data, filteredRows),
      },
      {
        name: "Participation by game",
        desc: "Game capacity, teams and confirmed entries",
        get: () => [
          ["Game", "Category", "Capacity", "Entries", "Players", "Confirmed"],
          ...games.map((g) => [
            g.name,
            g.category,
            g.capacity,
            gameCounts[g.id] || 0,
            playerCount(filteredRows, g.id),
            filteredRows.filter(
              (r) => r.gameId === g.id && r.status === "Confirmed",
            ).length,
          ]),
        ],
      },
      {
        name: "Student directory",
        desc: "Enrollment numbers, departments and email addresses",
        get: () => [
          ["Enrollment", "Student", "Department", "Email"],
          ...students.map((a) => [a.id, a.name, a.department, a.email]),
        ],
      },
      {
        name: "Payment ledger",
        desc: "All payment methods, fees and statuses",
        get: () => [
          [
            "ID",
            "Enrollment",
            "Student",
            "Amount (INR)",
            "Method",
            "Status",
            "Date",
          ],
          ...filteredLedger.map((r) => [
            r.id,
            r.studentId,
            r.captain,
            r.amount,
            r.method,
            r.payment,
            shortDate(r.date),
          ]),
        ],
      },
      {
        name: "Food redemptions",
        desc: "Coupon eligibility and daily timestamps",
        get: () => [
          ["Coupon", "Enrollment", "Student", "Payment", "Day 1", "Day 2"],
          ...coupons.map((c) => [
            c.id,
            c.studentId,
            c.name,
            c.payment,
            c.used[1] || "",
            c.used[2] || "",
          ]),
        ],
      },
    ];
    return (
      <>
        <PageTitle
          title="Reports"
          subtitle="Download the latest event records as Excel workbooks."
        />
        {!teachers && reportBuilder}
        {!teachers && (
          <h2 className="panelTitle mb-3">Full event reports · All dates</h2>
        )}
        <div className="panel pad">
          {reports.map((r) => (
            <article className="report" key={r.name}>
              <div>
                <h2 className="font-bold">{r.name}</h2>
                <p>{r.desc}</p>
              </div>
              <button
                className="btn secondary small"
                disabled={!!working}
                onClick={async () => {
                  work(r.name);
                  try {
                    await downloadExcel(r.name, r.get());
                    notify("Report exported");
                  } catch {
                    notify("Export failed.", true);
                  } finally {
                    work("");
                  }
                }}
              >
                <Download size={16} />
                {working === r.name ? "Preparing…" : "Excel"}
              </button>
            </article>
          ))}
        </div>
      </>
    );
  }

  const analysis = page === "analytics";
  return (
    <>
      <PageTitle
        title={analysis ? "Participation analytics" : "Event overview"}
        subtitle={"Xenesis · " + range(settings.date) + " · LDRP-ITR"}
      >
        <Link
          href={teachers ? "/teacher/reports" : "/admin/reports"}
          className="btn secondary"
        >
          <Download size={17} />
          Reports
        </Link>
      </PageTitle>

      {/* Date Range Filter Bar */}
      <div className="panel pad mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Filter size={18} className="text-[#ff781e]" />
          <span className="font-bold text-sm text-white">Date Range Filter:</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">From:</span>
            <input
              type="date"
              className="bg-[#141821] border border-[rgba(255,255,255,0.12)] rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:border-[#ff781e]"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">To:</span>
            <input
              type="date"
              className="bg-[#141821] border border-[rgba(255,255,255,0.12)] rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:border-[#ff781e]"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          {(startDate || endDate) && (
            <button
              onClick={() => {
                setStartDate("");
                setEndDate("");
              }}
              className="btn secondary small flex items-center gap-1 text-xs"
              title="Clear date filter"
            >
              <X size={14} /> Clear
            </button>
          )}
        </div>
      </div>

      <div className="stats">
        <StatCard icon={Users} label="Total students" value={students.length} />
        <StatCard
          icon={Receipt}
          label="Registrations"
          value={filteredRows.length}
          hint={participants.toLocaleString("en-IN") + " player entries"}
        />
        <StatCard icon={Gamepad2} label="Games" value={games.length} />
        <StatCard icon={Layers} label="Teams" value={teams.length} />
        {!analysis && (
          <>
            <StatCard
              icon={IndianRupee}
              label="Total revenue"
              value={revenue}
              prefix="₹"
              hint="Verified payments"
            />
            <StatCard
              icon={Clock}
              label="Pending payments"
              value={pending.length}
              hint={
                money(pending.reduce((n, r) => n + r.amount, 0)) +
                " outstanding"
              }
            />
            <StatCard
              icon={Wallet}
              label="Online / Offline"
              value={online.length + " / " + (paid.length - online.length)}
              hint="Paid entries"
            />
            <StatCard
              icon={Ticket}
              label="Active coupons"
              value={coupons.filter((c) => c.paymentVerified).length}
              hint={
                coupons.filter((c) => c.used[1]).length +
                " Day 1 · " +
                coupons.filter((c) => c.used[2]).length +
                " Day 2 used"
              }
            />
          </>
        )}
      </div>

      {/* Recharts Visual Graphs */}
      <div className="dual charts mt-6">
        <section className="panel pad" style={{ minHeight: 380 }}>
          <h2 className="panelTitle">Registration trend</h2>
          <p className="text-sm mt-1 text-gray-400">
            {startDate || endDate
              ? `Filtered entries (${startDate || "Start"} to ${endDate || "End"})`
              : "Entries by registration date · IST"}
          </p>
          <div className="w-full h-72 mt-4">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="colorEntries" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ff5500" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#ff5500" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a2e39" />
                  <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} />
                  <YAxis stroke="#9ca3af" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#141821",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "8px",
                      color: "#f4f4f6",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="entries"
                    stroke="#ff781e"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorEntries)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 text-sm">
                No registrations found in the selected date range.
              </div>
            )}
          </div>
        </section>

        <section className="panel pad" style={{ minHeight: 380 }}>
          <h2 className="panelTitle">Registrations by category</h2>
          <p className="text-sm mt-1 text-gray-400">Distribution across event genres</p>
          <div className="w-full h-72 mt-4">
            {categoryData.some((c) => c.value > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ name, percent }) =>
                      `${name} (${(((percent ?? 0)) * 100).toFixed(0)}%)`
                    }
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#141821",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "8px",
                      color: "#f4f4f6",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 text-sm">
                No category data for this date range.
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="dual mt-6">
        <section className="panel pad" style={{ minHeight: 380 }}>
          <h2 className="panelTitle mb-2">
            {analysis ? "Game occupancy & entries" : "Top games by registrations"}
          </h2>
          <p className="text-sm text-gray-400 mb-4">Filtered entries vs capacity</p>
          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={gameChartData}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2e39" />
                <XAxis type="number" stroke="#9ca3af" fontSize={12} allowDecimals={false} />
                <YAxis dataKey="name" type="category" stroke="#9ca3af" fontSize={12} width={100} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#141821",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "8px",
                    color: "#f4f4f6",
                  }}
                />
                <Bar dataKey="registrations" fill="#ff781e" radius={[0, 4, 4, 0]} name="Registrations" />
                <Bar dataKey="capacity" fill="#32343d" radius={[0, 4, 4, 0]} name="Capacity" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel pad" style={{ minHeight: 380 }}>
          <h2 className="panelTitle mb-2">
            {analysis ? "Student participation by department" : "Latest registrations"}
          </h2>
          <p className="text-sm text-gray-400 mb-4">
            {analysis ? "Active participants per department" : "Recent team registrations"}
          </p>
          <div className="w-full h-72">
            {analysis ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData} margin={{ top: 5, right: 20, left: 10, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a2e39" />
                  <XAxis dataKey="department" stroke="#9ca3af" fontSize={11} angle={-25} textAnchor="end" />
                  <YAxis stroke="#9ca3af" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#141821",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "8px",
                      color: "#f4f4f6",
                    }}
                  />
                  <Bar dataKey="students" fill="#a855f7" radius={[4, 4, 0, 0]} name="Students" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col gap-3 mt-2">
                {filteredRows
                  .slice()
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .slice(0, 5)
                  .map((r) => (
                    <div
                      key={r.id}
                      className="scanRow p-2 rounded bg-[#0e1117] border border-[rgba(255,255,255,0.06)] flex items-center justify-between"
                    >
                      <div>
                        <b className="text-white">{r.captain}</b>
                        <small className="block text-gray-400">
                          {games.find((g) => g.id === r.gameId)?.name} ·{" "}
                          {timestamp(r.date)}
                        </small>
                      </div>
                      <StatusBadge value={r.status} />
                    </div>
                  ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}

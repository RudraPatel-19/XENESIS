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
} from "lucide-react";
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
  const teams = rows.filter((r) => r.squad);
  const ledger = [...rows, ...data.historicalPayments];
  const paid = ledger.filter((r) => r.payment === "Paid");
  const online = paid.filter((r) => r.method === "Online");
  const revenue = paid.reduce((n, r) => n + r.amount, 0);
  const pending = rows.filter((r) => r.payment === "Pending");
  const participants = rows.reduce((n, r) => n + r.players.length + 1, 0);
  const totals = games.slice().sort((a, b) => b.filled - a.filled);
  const byDay: Record<string, number> = {};
  rows.forEach((r) => {
    const key = new Date(new Date(r.date).getTime() + 19800000)
      .toISOString()
      .slice(0, 10);
    byDay[key] = (byDay[key] || 0) + 1;
  });
  const dates = Object.keys(byDay).sort().slice(-12);
  const maximum = Math.max(1, ...Object.values(byDay));
  const points = dates
    .map((d, i) =>
      [
        dates.length === 1 ? 250 : (i * 500) / (dates.length - 1),
        162 - (146 * byDay[d]) / maximum,
      ].join(","),
    )
    .join(" ");
  const split = categories.map((c) => ({
    name: c,
    value: games
      .filter((g) => g.category === c)
      .reduce((n, g) => n + g.filled, 0),
  }));
  const colors = ["#f97316", "#a855f7", "#10b981", "#f9bc63"];
  let offset = 0;
  const gradient = split
    .map(({ value }, i) => {
      const a = offset;
      offset += (100 * value) / Math.max(1, rows.length);
      return colors[i] + " " + a + "% " + offset + "%";
    })
    .join(",");
  const [working, work] = useState("");
  if (page === "reports") {
    const reports = [
      {
        name: "Registration roster",
        desc: "Player details, squads and payment status",
        get: () => rosterRows(data, rows),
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
            g.filled,
            playerCount(rows, g.id),
            rows.filter((r) => r.gameId === g.id && r.status === "Confirmed")
              .length,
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
          ...ledger.map((r) => [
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
      <div className="stats">
        <StatCard icon={Users} label="Total students" value={students.length} />
        <StatCard
          icon={Receipt}
          label="Registrations"
          value={rows.length}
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
      <div className="dual charts">
        <section className="panel pad">
          <h2 className="panelTitle">Registration trend</h2>
          <p className="text-sm mt-1">Entries by registration date · IST</p>
          <svg
            className="lineChart"
            viewBox="-6 -4 512 175"
            role="img"
            aria-label={dates.map((d) => d + " " + byDay[d]).join(", ")}
          >
            <defs>
              <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="#ff5500" stopOpacity=".38" />
                <stop offset="100%" stopColor="#ff5500" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[15, 64, 113, 162].map((y) => (
              <path
                d={"M0 " + y + "H500"}
                key={y}
                stroke="#32343d"
                strokeDasharray="5 5"
              />
            ))}
            <polygon
              points={"0,162 " + points + " 500,162"}
              fill="url(#fill)"
            />
            <polyline
              points={points}
              fill="none"
              stroke="#ff781e"
              strokeLinejoin="round"
              strokeWidth={3}
            />
            {points.split(" ").map((p, i) => (
              <circle
                key={p}
                cx={p.split(",")[0]}
                cy={p.split(",")[1]}
                r="4.5"
                fill="#ffab70"
              >
                <title>
                  {dates[i]} · {byDay[dates[i]]} entries
                </title>
              </circle>
            ))}
          </svg>
          <div className="chartLegend">
            {dates
              .filter((_, i) => i % 3 === 0 || i === dates.length - 1)
              .map((d) => (
                <small key={d}>
                  {shortDate(d).slice(0, -5)}
                  <b>{byDay[d]}</b>
                </small>
              ))}
          </div>
        </section>
        <section className="panel pad">
          <h2 className="panelTitle">Registrations by category</h2>
          <div className="donutBox">
            <div
              className="donut"
              style={{ background: "conic-gradient(" + gradient + ")" }}
            >
              <b>{rows.length}</b>
            </div>
            <div>
              {split.map((c, i) => (
                <div key={c.name} className="keyRow">
                  <i style={{ background: colors[i] }} />
                  {c.name}
                  <b>{c.value}</b>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
      <div className="dual">
        <section className="panel pad">
          <h2 className="panelTitle mb-5">
            {analysis ? "Game occupancy" : "Most popular games"}
          </h2>
          {totals.slice(0, analysis ? undefined : 5).map((g) => (
            <div className="barRow" key={g.id}>
              <div>
                {g.name}
                <small>
                  {g.filled}/{g.capacity}
                </small>
              </div>
              <div className="progress">
                <div style={{ width: (g.filled / g.capacity) * 100 + "%" }} />
              </div>
            </div>
          ))}
        </section>
        <section className="panel pad">
          <h2 className="panelTitle mb-4">
            {analysis ? "Students by department" : "Latest registrations"}
          </h2>
          {analysis
            ? Array.from(new Set(students.map((s) => s.department))).map(
                (d) => {
                  const n = students.filter((s) => s.department === d).length;
                  return (
                    <div key={d} className="barRow">
                      <div>
                        {d}
                        <small>{n}</small>
                      </div>
                      <div className="progress">
                        <div
                          style={{ width: (100 * n) / students.length + "%" }}
                        />
                      </div>
                    </div>
                  );
                },
              )
            : rows
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, 5)
                .map((r) => (
                  <div key={r.id} className="scanRow">
                    <div>
                      <b>{r.captain}</b>
                      <small>
                        {games.find((g) => g.id === r.gameId)?.name} ·{" "}
                        {timestamp(r.date)}
                      </small>
                    </div>
                    <StatusBadge value={r.status} />
                  </div>
                ))}
        </section>
      </div>
    </>
  );
}

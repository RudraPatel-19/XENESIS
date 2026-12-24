"use client";
import { useState } from "react";
import { BadgeCheck, CalendarDays, Clock3, Layers3, Users } from "lucide-react";
import { Registration } from "@/types/xenesis";
import { ReportBuilder, useReport } from "./ReportBuilder";
import { dayDate, shortDate } from "@/services/events";
import { Column, DataTable, Modal, StatCard, StatusBadge } from "./UI";
import { PageTitle } from "./DashboardShell";
import { useStore } from "./Store";
export function Organizer({ page }: { page: string }) {
  const { data, run } = useStore(),
    g = data.games[0],
    rows = data.registrations;
  const report = useReport("organizer");
  const [detail, select] = useState("");
  const selected = rows.find((r) => r.id === detail);
  const visible = report.rows;
  const confirmed = rows.filter((r) => r.status === "Confirmed").length,
    team = g.maxTeamSize > 1;
  const columns: Column<Registration>[] = [
    ...(team
      ? [{ label: "Squad name", value: (r: Registration) => r.squad }]
      : []),
    {
      label: team ? "Team captain" : "Player",
      value: (r) => r.captain,
      render: (r) => (
        <button className="link text-left" onClick={() => select(r.id)}>
          {r.captain}
        </button>
      ),
    },
    { label: "Enrollment", value: (r) => r.studentId },
    ...Array.from({ length: g.maxTeamSize - 1 }, (_, i) => ({
      label: "Player " + (i + 2),
      value: (r: Registration) => r.players[i] || "—",
    })),
    ...(team
      ? [
          {
            label: "Substitute",
            value: (r: Registration) => r.substitute || "—",
          },
        ]
      : []),
    {
      label: "Payment",
      value: (r) => r.payment,
      render: (r) => <StatusBadge value={r.payment} />,
    },
    {
      label: "Registration",
      value: (r) => r.status,
      render: (r) => <StatusBadge value={r.status} />,
    },
  ];
  return (
    <>
      <PageTitle
        title={g.name + (page ? " roster" : " overview")}
        subtitle={
          shortDate(dayDate(data.settings.date, g.day)) +
          " · " +
          g.time +
          " IST · " +
          g.venue
        }
      />
      {!page && (
        <div className="stats five">
          <StatCard
            icon={Users}
            label="Participants"
            value={rows.reduce((n, r) => n + 1 + r.players.length, 0)}
            hint="Excludes substitutes"
          />
          <StatCard
            icon={Layers3}
            label="Total squads"
            value={team ? rows.length : 0}
            hint={
              team
                ? (g.minTeamSize === g.maxTeamSize
                    ? g.maxTeamSize
                    : g.minTeamSize + "–" + g.maxTeamSize) + " players each"
                : "Solo event"
            }
          />
          <StatCard icon={BadgeCheck} label="Confirmed" value={confirmed} />
          <StatCard
            icon={Clock3}
            label="Pending"
            value={rows.length - confirmed}
          />
          <StatCard
            icon={CalendarDays}
            label="Remaining slots"
            value={g.capacity - g.filled}
            hint={g.capacity + " total"}
          />
        </div>
      )}
      <ReportBuilder report={report} />
      <div className="rosterHead">
        <h2 className="panelTitle">
          {team ? "Squad management" : "Player roster"} · {visible.length}
        </h2>
      </div>
      <DataTable
        key={report.key}
        rows={visible}
        columns={columns}
        externalSearch
        clearExternal={report.clear}
      />
      {selected && (
        <Modal
          title={selected.squad || selected.captain}
          close={() => select("")}
        >
          <div className="space-y-4">
            <p>
              {selected.id} · {selected.studentId}
            </p>
            <b>
              {selected.captain} {team ? " · Captain" : ""}
            </b>
            {selected.players.map((p, i) => (
              <p key={i}>
                Player {i + 2} · {p}
              </p>
            ))}
            {selected.substitute && <p>Substitute · {selected.substitute}</p>}
            <div className="flex gap-3">
              <StatusBadge value={selected.payment} />
              <StatusBadge value={selected.status} />
            </div>
            {selected.status === "Pending" &&
              (selected.payment === "Paid" ? (
                <button
                  className="btn"
                  onClick={async () => {
                    if (
                      await run(
                        { type: "confirm", id: selected.id },
                        "Registration confirmed",
                      )
                    )
                      select("");
                  }}
                >
                  Confirm registration
                </button>
              ) : (
                <p>Waiting for payment verification by the admin.</p>
              ))}
          </div>
        </Modal>
      )}
    </>
  );
}

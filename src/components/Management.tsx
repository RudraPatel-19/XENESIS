"use client";
import Link from "next/link";
import { ReportBuilder, useReport } from "./ReportBuilder";
import { useState } from "react";
import {
  BadgeCheck,
  Bell,
  Trash2,
  Ban,
  Clock,
  Landmark,
  MoreHorizontal,
  Plus,
  Radio,
  ScanLine,
  Smartphone,
  Ticket,
  Users,
} from "lucide-react";
import {
  Account,
  categories,
  Coupon,
  Game,
  Registration,
} from "@/types/xenesis";
import { Toggle, LockdownControls, CreateGame, GameControl } from "./Controls";
import {
  playerCount,
  gameStatus,
  money,
  shortDate,
  timestamp,
} from "@/services/events";
import { Column, DataTable, fields, Modal, StatCard, StatusBadge } from "./UI";
import { useStore } from "./Store";
import { PageTitle } from "./DashboardShell";
import { teamLabel } from "./Games";

function Actions({ name, open }: { name: string; open: () => void }) {
  return (
    <button
      className="iconbtn"
      onClick={open}
      aria-label={"Actions for " + name}
    >
      <MoreHorizontal />
    </button>
  );
}
function Games() {
  const { data, run } = useStore(),
    { games, user, settings, registrations } = data;
  const [selected, set] = useState(""),
    [mode, choose] = useState<"alert" | "delete">("alert");
  const game = games.find((g) => g.id === selected);
  const admin = user?.role === "admin";
  const close = () => set("");
  const columns: Column<Game>[] = [
    {
      label: "Game",
      value: (g) => g.name,
      render: (g) => (
        <div className="cellGame">
          <img alt="" referrerPolicy="no-referrer" src={g.art} />
          <b>{g.name}</b>
        </div>
      ),
    },
    { label: "Category", value: (g) => g.category, filter: true },
    {
      label: "Slots",
      value: (g) => g.filled,
      render: (g) => (
        <>
          {g.filled}/{g.capacity}
        </>
      ),
    },
    { label: "Players", value: (g) => playerCount(registrations, g.id) },
    {
      label: "Team size",
      value: (g) => g.maxTeamSize,
      render: (g) => teamLabel(g.maxTeamSize, g.minTeamSize),
    },
    { label: "Fee", value: (g) => g.fee, render: (g) => money(g.fee) },
    { label: "Venue", value: (g) => g.venue },
    { label: "Day", value: (g) => g.day, filter: true },
    {
      label: "Status",
      value: (g) => gameStatus(g, settings),
      filter: true,
      render: (g) => <StatusBadge value={gameStatus(g, settings)} />,
    },
  ];
  return (
    <>
      <PageTitle
        title={admin ? "Games" : "Game statistics"}
        subtitle={
          games.length + " events across " + categories.length + " categories."
        }
      >
        {admin && (
          <button className="btn" onClick={() => set("add")}>
            <Plus size={18} />
            Add game
          </button>
        )}
      </PageTitle>
      {admin && (
        <p className="tableHint">
          Use each switch to open or close registration. Select the bell to
          manage a live announcement.
        </p>
      )}
      {!settings.registrationOpen && (
        <p className="impact mb-4">
          All game registrations are paused in event settings.
        </p>
      )}
      <DataTable
        rows={games}
        columns={columns}
        placeholder="Search games…"
        actions={
          admin
            ? (g) => (
                <div className="gameActions">
                  <Toggle
                    label={"Registration for " + g.name}
                    active={g.registrationOpen}
                    change={() =>
                      run(
                        { type: "toggle", id: g.id },
                        g.registrationOpen
                          ? "Registration turned off"
                          : "Registration enabled for " + g.name,
                      )
                    }
                  />
                  <button
                    className={
                      "iconbtn " + (g.announcementActive ? "alertLive" : "")
                    }
                    title={
                      g.announcementActive
                        ? g.liveAnnouncement
                        : "Manage announcement"
                    }
                    aria-label={"Announcement for " + g.name}
                    onClick={() => {
                      choose("alert");
                      set(g.id);
                    }}
                  >
                    <Bell />
                  </button>
                  <button
                    className="iconbtn danger"
                    title="Delete game"
                    aria-label={"Delete " + g.name}
                    onClick={() => {
                      choose("delete");
                      set(g.id);
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              )
            : undefined
        }
      />
      {admin && selected === "add" && <CreateGame close={close} />}
      {admin && game && (
        <GameControl key={game.id} game={game} mode={mode} close={close} />
      )}
    </>
  );
}
function People({ organizers }: { organizers: boolean }) {
  const {
      data: { games, accounts, registrations, coupons },
      run,
    } = useStore(),
    [selected, set] = useState("");
  const rows = accounts.filter(
      (a) => a.role === (organizers ? "organizer" : "student"),
    ),
    person = rows.find((a) => a.id === selected);
  const entries = registrations.filter((r) => r.studentId === selected);
  const assigned = (p: Account) =>
    games.find((g) => g.id === p.gameId)?.name || "Unassigned";
  const columns: Column<Account>[] = [
    { label: "Name", value: (r) => r.name },
    { label: organizers ? "Account ID" : "Enrollment", value: (r) => r.id },
    organizers
      ? { label: "Game", value: assigned, filter: true }
      : { label: "Department", value: (r) => r.department, filter: true },
    { label: "Email", value: (r) => r.email },
    {
      label: "Registrations",
      value: (r) =>
        registrations.filter((a) =>
          organizers ? a.gameId === r.gameId : a.studentId === r.id,
        ).length,
    },
  ];
  return (
    <>
      <PageTitle
        title={organizers ? "Organizers" : "Students"}
        subtitle={rows.length + " accounts"}
      >
        {organizers && (
          <button onClick={() => set("new")} className="btn">
            <Plus size={18} />
            Add organizer
          </button>
        )}
      </PageTitle>
      <DataTable
        rows={rows}
        columns={columns}
        placeholder="Search name or ID…"
        actions={(r) => (
          <button className="link" onClick={() => set(r.id)}>
            Details
          </button>
        )}
      />
      {person && (
        <Modal title={person.name} close={() => set("")}>
          <div className="space-y-3">
            <p>
              {person.id} · {person.email}
            </p>
            {organizers ? (
              <>
                <h3>Assigned game · {assigned(person)}</h3>
                <p>Access is limited to this game’s roster and exports.</p>
                <small>Demo login password · xenesis26</small>
              </>
            ) : (
              <>
                <p>{person.department}</p>
                <p>
                  Coupon ·{" "}
                  {coupons.find((c) => c.studentId === selected)?.id || "None"}
                </p>
                {entries.map((r) => (
                  <div className="scanRow" key={r.id}>
                    <div>
                      <b>{games.find((g) => g.id === r.gameId)?.name}</b>
                      <small>{r.id}</small>
                    </div>
                    <StatusBadge value={r.status} />
                  </div>
                ))}
                {!entries.length && <p>No game entries yet.</p>}
              </>
            )}
          </div>
        </Modal>
      )}
      {organizers && selected === "new" && (
        <Modal title="New organizer" close={() => set("")}>
          <form
            className="form"
            onSubmit={async (e) => {
              const f = fields(e);
              if (
                await run(
                  {
                    type: "organizer",
                    gameId: f("game"),
                    email: f("email"),
                    name: f("name"),
                  },
                  "Organizer added",
                )
              )
                set("");
            }}
          >
            <label>
              Full name
              <input required name="name" maxLength={60} />
            </label>
            <label>
              Email
              <input type="email" required name="email" maxLength={90} />
            </label>
            <label>
              Assigned game
              <select name="game">
                {games.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <small>
              Log in with this email and the demo password xenesis26.
            </small>
            <button className="btn">Add organizer</button>
          </form>
        </Modal>
      )}
    </>
  );
}
function Ledger({ payments }: { payments: boolean }) {
  const {
    data: { user, registrations, games, historicalPayments },
    run,
  } = useStore();
  const report = useReport(payments ? "payments" : "registrations");
  const rows: Registration[] = payments
    ? [...registrations, ...historicalPayments]
    : registrations;
  const [id, set] = useState(""),
    r = rows.find((r) => r.id === id);
  const admin = user?.role === "admin";
  const game = (r: Registration) =>
    games.find((g) => g.id === r.gameId)?.name ||
    ("removedGame" in r
      ? String(r.removedGame) + " (removed)"
      : "Removed game");
  const isOffline = (r: Registration) =>
    !("removedGame" in r) && r.payment === "Pending" && r.method === "Offline";
  const columns: Column<Registration>[] = [
    {
      label: payments ? "Transaction" : "Registration ID",
      value: (r) => (payments ? "TXN-" + r.id.slice(4) : r.id),
    },
    {
      label: "Student",
      value: (r) => r.captain + " " + r.studentId,
      render: (r) => (
        <div>
          <b>{r.captain}</b>
          <small className="block">{r.studentId}</small>
        </div>
      ),
    },
    { label: "Game", value: game, filter: true },
    ...(payments
      ? []
      : [{ label: "Squad", value: (r: Registration) => r.squad || "Solo" }]),
    { label: "Method", value: (r) => r.method, filter: true },
    { label: "Amount", value: (r) => r.amount, render: (r) => money(r.amount) },
    {
      label: "Payment",
      value: (r) => r.payment,
      filter: true,
      render: (r) => <StatusBadge value={r.payment} />,
    },
    ...(payments
      ? []
      : [
          {
            label: "Status",
            value: (r: Registration) => r.status,
            filter: true,
            render: (r: Registration) => <StatusBadge value={r.status} />,
          },
        ]),
    { label: "Date", value: (r) => r.date, render: (r) => shortDate(r.date) },
  ];
  function summary(label: string, icon: typeof Clock, list: Registration[]) {
    return (
      <StatCard
        key={label}
        icon={icon}
        label={label}
        value={list.length}
        hint={money(list.reduce((n, a) => n + a.amount, 0))}
      />
    );
  }
  return (
    <>
      <PageTitle
        title={payments ? "Payment ledger" : "Student registrations"}
        subtitle={
          payments
            ? "Review payment attempts and verify campus collections."
            : rows.length + " entries across all games."
        }
      />
      {payments && (
        <div className="stats five">
          {summary(
            "Successful",
            BadgeCheck,
            rows.filter((r) => r.payment === "Paid"),
          )}
          {summary(
            "Pending",
            Clock,
            rows.filter((r) => r.payment === "Pending"),
          )}
          {summary(
            "Failed",
            Ban,
            rows.filter((r) => r.payment === "Failed"),
          )}
          {summary(
            "Online",
            Smartphone,
            rows.filter((r) => r.method === "Online"),
          )}
          {summary(
            "Offline",
            Landmark,
            rows.filter((r) => r.method === "Offline"),
          )}
        </div>
      )}
      {admin && <ReportBuilder report={report} />}
      <DataTable
        key={admin ? report.key : undefined}
        externalSearch={admin}
        clearExternal={admin ? report.clear : undefined}
        rows={admin ? report.rows : rows}
        columns={columns}
        placeholder="Name, ID or game…"
        actions={
          admin
            ? (row) =>
                payments && isOffline(row) ? (
                  <button
                    className="btn small secondary"
                    onClick={() => set(row.id)}
                  >
                    Verify offline payment
                  </button>
                ) : (
                  <Actions name={row.id} open={() => set(row.id)} />
                )
            : undefined
        }
      />
      {admin && r && (
        <Modal
          title={payments ? "Transaction details" : "Registration details"}
          close={() => set("")}
        >
          <div className="space-y-4">
            <p>
              {game(r)} · {r.id}
            </p>
            <h3 className="font-bold">
              {r.captain} · {r.studentId}
            </h3>
            {r.squad && (
              <>
                <p>
                  {r.squad} · {r.players.join(", ")}
                </p>
                <p>Substitute · {r.substitute || "None"}</p>
              </>
            )}
            <p>
              {r.method} · {money(r.amount)} · {shortDate(r.date)}
            </p>
            <div className="flex gap-3">
              <StatusBadge value={r.payment} />
              <StatusBadge value={r.status} />
            </div>
            {"removedGame" in r ? (
              <p>Archived transaction. This game was removed.</p>
            ) : isOffline(r) ? (
              <>
                <p>
                  Verify the campus collection of {money(r.amount)} to confirm
                  this entry and activate the personal food pass.
                </p>
                <button
                  className="btn w-full"
                  onClick={async () => {
                    if (
                      await run(
                        { type: "verify", id: r.id },
                        "Payment verified and coupon active",
                      )
                    )
                      set("");
                  }}
                >
                  Verify offline payment
                </button>
              </>
            ) : r.payment === "Paid" && r.status === "Pending" ? (
              <button
                className="btn"
                onClick={async () => {
                  if (
                    await run({ type: "confirm", id: r.id }, "Entry confirmed")
                  )
                    set("");
                }}
              >
                Confirm registration
              </button>
            ) : r.payment === "Failed" ? (
              <p>The student can retry from My Registrations.</p>
            ) : (
              <p>This entry is confirmed.</p>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
function Coupons() {
  const {
    data: { coupons },
  } = useStore();
  const columns: Column<Coupon>[] = [
    { label: "Coupon ID", value: (r) => r.id },
    { label: "Student", value: (r) => r.name },
    { label: "Enrollment", value: (r) => r.studentId },
    {
      label: "Payment",
      value: (r) => r.payment,
      filter: true,
      render: (r) => <StatusBadge value={r.payment} />,
    },
    ...([1, 2] as const).map((d) => {
      const status = (r: Coupon) =>
        r.used[d] ? "Redeemed" : r.paymentVerified ? "Available" : "Locked";
      return {
        label: "Day " + d,
        value: status,
        filter: true,
        render: (r: Coupon) => (
          <>
            <StatusBadge value={status(r)} />
            {r.used[d] && (
              <small className="block">{timestamp(r.used[d]!)} IST</small>
            )}
          </>
        ),
      };
    }),
  ];
  return (
    <>
      <PageTitle
        title="Food coupons"
        subtitle="One pass per registered student."
      >
        <Link className="btn" href="/admin/qr-redemption">
          <ScanLine size={18} />
          Scan coupon
        </Link>
      </PageTitle>
      <div className="stats">
        <StatCard label="Issued" value={coupons.length} icon={Ticket} />
        <StatCard
          label="Eligible"
          value={coupons.filter((c) => c.paymentVerified).length}
          icon={Users}
        />
        {([1, 2] as const).map((d) => (
          <StatCard
            key={d}
            label={"Day " + d + " redeemed"}
            value={coupons.filter((c) => c.used[d]).length}
            icon={BadgeCheck}
          />
        ))}
      </div>
      <DataTable
        rows={coupons}
        columns={columns}
        placeholder="Coupon or student…"
      />
    </>
  );
}
function Settings() {
  const {
    data: { settings },
    run,
  } = useStore();
  return (
    <>
      <PageTitle
        title="Event settings"
        subtitle="Changes apply to this browser’s demo data."
      />
      <LockdownControls />
      <div className="dual">
        <form
          className="form pad panel"
          onSubmit={(e) => {
            const f = fields(e);
            run(
              {
                type: "settings",
                settings: {
                  contact: f("contact"),
                  date: f("date"),
                  registrationOpen: f("reg") === "yes",
                },
              },
              "Event settings saved",
            );
          }}
        >
          <h2 className="panelTitle">Event details</h2>
          <label>
            First day (IST)
            <input
              type="date"
              name="date"
              required
              defaultValue={settings.date}
            />
          </label>
          <small>
            Day 2 follows automatically. Registration closes the night before
            Day 1.
          </small>
          <label>
            Contact email
            <input
              type="email"
              name="contact"
              required
              defaultValue={settings.contact}
            />
          </label>
          <label>
            Registration
            <select
              name="reg"
              defaultValue={settings.registrationOpen ? "yes" : "no"}
            >
              <option value="yes">Allow open games</option>
              <option value="no">Pause all registrations</option>
            </select>
          </label>
          <button className="btn">Save settings</button>
        </form>
        <form
          className="form pad panel self-start"
          onSubmit={async (e) => {
            const form = e.currentTarget,
              f = fields(e);
            if (
              await run(
                { type: "announce", title: f("title"), body: f("body") },
                "Announcement posted",
              )
            )
              form.reset();
          }}
        >
          <h2 className="panelTitle">Live announcement</h2>
          <p>Visible on the event website and student dashboard.</p>
          <label>
            Headline
            <input name="title" required maxLength={85} />
          </label>
          <label>
            Details
            <textarea rows={4} required name="body" maxLength={450} />
          </label>
          <button className="btn">
            <Radio size={18} />
            Post announcement
          </button>
        </form>
      </div>
    </>
  );
}
export function Management({ page }: { page: string }) {
  if (page === "games") return <Games />;
  if (page === "students" || page === "organizers")
    return <People organizers={page === "organizers"} />;
  if (page === "settings") return <Settings />;
  if (page === "coupons") return <Coupons />;
  return <Ledger payments={page === "payments"} />;
}

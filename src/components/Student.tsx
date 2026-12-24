"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { couponPayload, qrId } from "@/services/coupons";
import { QRCodeSVG } from "qrcode.react";
import {
  CalendarDays,
  Clock,
  Gamepad2,
  GraduationCap,
  LockKeyhole,
  Plus,
  Ticket,
  Wallet,
} from "lucide-react";
import { useStore } from "./Store";
import {
  Column,
  DataTable,
  Empty,
  Feed,
  Modal,
  StatCard,
  StatusBadge,
} from "./UI";
import { PageTitle } from "./DashboardShell";
import { GameModal, Catalog } from "./Games";
import { Registration } from "@/types/xenesis";
import { dayDate, money, range, shortDate, timestamp } from "@/services/events";

export function Student({ page }: { page: string }) {
  const {
    data: { user, registrations: rows, coupons, games, settings },
    run,
  } = useStore();
  const [id, select] = useState("");
  const [requested, request] = useState("");
  useEffect(() => {
    if (!page) {
      const id = new URLSearchParams(location.search).get("game");
      if (id) {
        request(id);
        history.replaceState(history.state, "", location.pathname);
      }
    }
  }, [page]);
  const requestedGame = games.find((g) => g.id === requested);
  const selected = rows.find((r) => r.id === id);
  const game = (r: Registration) => games.find((g) => g.id === r.gameId)!;
  const c = coupons.find((pass) => pass.studentId === user?.id),
    valid = c?.paymentVerified;
  const pending = rows.filter((r) => r.payment !== "Paid").length;
  const paid = rows.filter((r) => r.payment === "Paid").length;
  const start = (r: Registration) =>
    Date.parse(
      dayDate(settings.date, game(r).day).slice(0, 10) +
        "T" +
        game(r).time +
        ":00+05:30",
    );
  const matches = rows
    .filter((r) => r.status === "Confirmed" && start(r) >= Date.now())
    .sort((a, b) => start(a) - start(b));
  const columns: Column<Registration>[] = [
    {
      label: "Game",
      value: (r) => game(r).name,
      render: (r) => <b>{game(r).name}</b>,
    },
    { label: "Registration ID", value: (r) => r.id },
    { label: "Squad", value: (r) => r.squad || "Solo" },
    {
      label: "Payment",
      value: (r) => r.payment,
      filter: true,
      render: (r) => <StatusBadge value={r.payment} />,
    },
    {
      label: "Status",
      value: (r) => r.status,
      filter: true,
      render: (r) => <StatusBadge value={r.status} />,
    },
    { label: "Date", value: (r) => r.date, render: (r) => shortDate(r.date) },
  ];
  if (!user) return null;
  if (page === "games")
    return (
      <>
        <PageTitle
          title="Browse games"
          subtitle="Choose a tournament and register yourself or your squad."
        />
        <Catalog student />
      </>
    );
  if (page === "registrations")
    return (
      <>
        <PageTitle
          title="My registrations"
          subtitle="View your roster, venue and payment details."
        >
          <Link className="btn" href="/student/games">
            <Plus size={18} />
            Register for a game
          </Link>
        </PageTitle>
        {rows.length ? (
          <DataTable
            columns={columns}
            rows={rows}
            actions={(r) => (
              <button className="link" onClick={() => select(r.id)}>
                Details
              </button>
            )}
          />
        ) : (
          <Empty title="No registrations yet">
            <Link href="/student/games" className="btn">
              Browse games
            </Link>
          </Empty>
        )}
        {selected && (
          <Modal title={game(selected).name} close={() => select("")}>
            <div className="space-y-4">
              <p>
                {selected.id} · {shortDate(selected.date)}
              </p>
              <StatusBadge value={selected.status} />
              <h3 className="font-bold">{selected.squad || "Solo entry"}</h3>
              <ol className="space-y-1">
                {[selected.captain, ...selected.players].map((p, i) => (
                  <li key={i}>
                    {i + 1}. {p} {!i && selected.squad ? " • Captain" : ""}
                  </li>
                ))}
                {selected.substitute && (
                  <li>Substitute · {selected.substitute}</li>
                )}
              </ol>
              <p>
                Day {game(selected).day} · {game(selected).time} IST ·{" "}
                {game(selected).venue}
              </p>
              <div className="flex gap-3 items-center">
                {money(selected.amount)} · {selected.method}{" "}
                <StatusBadge value={selected.payment} />
              </div>
              {selected.payment !== "Paid" && (
                <>
                  <p>
                    Pay at the registration desk or complete a demo payment
                    here. No money will be charged.
                  </p>
                  <button
                    className="btn"
                    onClick={() =>
                      run(
                        { type: "pay", id: selected.id },
                        "Payment simulated. Entry confirmed.",
                      )
                    }
                  >
                    Simulate online payment
                  </button>
                </>
              )}
            </div>
          </Modal>
        )}
      </>
    );
  if (page === "coupons")
    return (
      <>
        <PageTitle
          title="VIP digital food pass"
          subtitle="One personal pass. One lunch on each event day."
        />
        <div className="ticketGrid">
          <article className="ticket panel">
            <div className="passTop">
              <div className="eyebrow">Xenesis • 2026</div>
              <h2>VIP FOOD PASS</h2>
              <p>{range(settings.date)}</p>
            </div>
            <div className="passContent">
              <h3>{user.name}</h3>

              {valid ? (
                <>
                  <QRCodeSVG
                    title="Xenesis food coupon"
                    value={couponPayload(c)}
                    size={206}
                    level="M"
                    marginSize={4}
                  />
                </>
              ) : (
                <div className="locked">
                  <LockKeyhole />
                  <b>{c ? "Payment required" : "No pass yet"}</b>

                  <Link
                    href={c ? "/student/registrations" : "/student/games"}
                    className="link"
                  >
                    {c ? "Check payment" : "Register for a game"}
                  </Link>
                </div>
              )}
              <dl className="passIds">
                {c && (
                  <>
                    <div>
                      <dt>Coupon ID</dt>
                      <dd>{c.id}</dd>
                    </div>
                    <div>
                      <dt>Unique QR ID</dt>
                      <dd>{qrId(c)}</dd>
                    </div>
                  </>
                )}
                <div>
                  <dt>Enrollment number</dt>
                  <dd>{user.id}</dd>
                </div>
              </dl>
            </div>
            <div className="passDays">
              {([1, 2] as const).map((d) => (
                <div key={d}>
                  <b>Day {d}</b>
                  <StatusBadge
                    value={
                      !valid ? "Locked" : c.used[d] ? "Redeemed" : "Available"
                    }
                  />
                  <small>
                    {c?.used[d]
                      ? timestamp(c.used[d]!)
                      : shortDate(dayDate(settings.date, d))}
                  </small>
                </div>
              ))}
            </div>
          </article>
          <div className="panel instructions">
            <h2 className="panelTitle">Registered games · {rows.length}</h2>
            {rows.length ? (
              <ul className="passGames">
                {rows.map((r) => (
                  <li key={r.id}>
                    <img src={game(r).art} alt="" />
                    <strong>{game(r).name}</strong>
                    <StatusBadge value={r.payment} />
                  </li>
                ))}
              </ul>
            ) : (
              <p>No active game entries.</p>
            )}
            <hr />
            <h2 className="panelTitle">Collecting lunch</h2>
            <p>
              <Clock />
              12:00 PM – 2:00 PM IST
            </p>
            <p>
              <Ticket />
              Central Lawn · Food counter
            </p>
            <p>
              <GraduationCap />
              Bring your college ID
            </p>
            <hr />
            <p>
              Your first verified game payment unlocks this QR for both days.
              Show it to the counter team before collecting your meal.
            </p>
            <p>
              Each student can redeem once per day, even with multiple game
              entries.
            </p>
          </div>
        </div>
      </>
    );
  return (
    <>
      {requestedGame && (
        <GameModal
          game={requestedGame}
          initialRegister
          close={() => request("")}
        />
      )}
      <PageTitle
        title={"Welcome, " + user.name.split(" ")[0]}
        subtitle={"Xenesis · " + range(settings.date)}
      >
        <Link className="btn" href="/student/games">
          <Gamepad2 size={18} />
          Browse games
        </Link>
      </PageTitle>
      <div className="stats">
        <StatCard
          label="Registered games"
          icon={Gamepad2}
          value={rows.length}
        />
        <StatCard
          label="Upcoming matches"
          icon={CalendarDays}
          value={matches.length}
        />
        <StatCard
          label="Payment status"
          icon={Wallet}
          value={pending ? pending + " due" : paid ? "Paid" : "No entries"}
          hint={paid + " verified"}
        />
        <StatCard
          label="Food coupon"
          icon={Ticket}
          value={
            !valid
              ? "Locked"
              : c.used[1] && c.used[2]
                ? "Redeemed"
                : "Available"
          }
        />
      </div>
      <div className="dual">
        <div className="space-y-5">
          <section className="idCard panel">
            <div className="eyebrow">Xenesis / Student ID</div>
            <h2>{user.name}</h2>
            <b>{user.id}</b>
            <p>{user.department}</p>
            <small>LDRP-ITR · Gandhinagar</small>
          </section>
          <div className="panel pad">
            <div className="flex flex-wrap gap-3 justify-between">
              <h2 className="panelTitle">Next matches</h2>
              <Link href="/student/registrations" className="link text-sm">
                My registrations
              </Link>
            </div>
            {matches.length ? (
              matches.slice(0, 3).map((r) => (
                <div key={r.id} className="match">
                  <img alt="" src={game(r).art} />
                  <div>
                    <b>{game(r).name}</b>
                    <p>
                      Day {game(r).day} · {game(r).time} IST · {game(r).venue}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="mt-4">No confirmed upcoming matches.</p>
            )}
          </div>
        </div>
        <Feed compact />
      </div>
    </>
  );
}

"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  CalendarDays,
  Megaphone,
  CheckCircle2,
  Clock3,
  Gamepad2,
  MapPin,
  Trophy,
  Users,
  Grid2X2,
  Dices,
  Dribbble,
  PartyPopper,
  IndianRupee,
} from "lucide-react";
import { categories, Category, Game, Method } from "@/types/xenesis";
import {
  dayDate,
  deadline,
  gameStatus,
  money,
  shortDate,
} from "@/services/events";
import { Empty, fields, Modal, SearchBox, StatusBadge } from "./UI";
import { useStore } from "./Store";
export type Tab = "All" | Category;
export const categoryIcons = {
  All: Grid2X2,
  Esports: Gamepad2,
  Indoor: Dices,
  Outdoor: Dribbble,
  "Fun Zone": PartyPopper,
};
export function GameAlert({ game }: { game: Game }) {
  if (!game.announcementActive || !game.liveAnnouncement) return null;
  return (
    <span role="status" className="gameAlert">
      <Megaphone size={16} />
      {game.liveAnnouncement}
    </span>
  );
}
export function Availability({
  game,
  registered = false,
}: {
  game: Game;
  registered?: boolean;
}) {
  const { data } = useStore();
  const status = gameStatus(game, data.settings);
  return (
    <StatusBadge
      value={
        status === "Closed"
          ? "REGISTRATION CLOSED"
          : status === "Full"
            ? "Full"
            : registered
              ? "Registered"
              : "Open"
      }
    />
  );
}
export const teamLabel = (size: number, min = size) =>
  min !== size
    ? min + "–" + size + " players"
    : size === 1
      ? "Solo"
      : size === 2
        ? "Duo"
        : size === 4
          ? "Squad of 4"
          : "Team of " + size;
export function SectionTitle({
  first,
  accent,
}: {
  first: string;
  accent: string;
}) {
  return (
    <h2 className="display">
      <i />
      {first} <em>{accent}</em>
    </h2>
  );
}
export function Catalog({
  student = false,
  category = "All",
  onCategory,
}: {
  student?: boolean;
  category?: Tab;
  onCategory?: (c: Tab) => void;
}) {
  const { data } = useStore();
  const [q, search] = useState(""),
    [current, setTab] = useState<Tab>(category),
    [limit, show] = useState(student ? 12 : 8),
    [game, select] = useState(""),
    [register, setReg] = useState(false);
  const tab = onCategory ? category : current;
  useEffect(() => {
    if (student) {
      const id = new URLSearchParams(location.search).get("game");
      if (id) {
        select(id);
        setReg(true);
        history.replaceState(history.state, "", location.pathname);
      }
    }
  }, [student]);
  const games = data.games.filter(
    (g) =>
      (tab === "All" || g.category === tab) &&
      (g.name + " " + g.category + (g.id === "bgmi" ? " pubg" : ""))
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  );
  const chosen = data.games.find((g) => g.id === game);
  function change(c: Tab) {
    setTab(c);
    onCategory?.(c);
    show(student ? 12 : 8);
  }
  return (
    <section
      id="games"
      className={student ? "catalog" : "wrap catalog publicGames"}
    >
      <div className="catalogTop">
        {!student && <SectionTitle first="Explore" accent="Games" />}
        <div className="tabs">
          {(["All", ...categories] as Tab[]).map((c) => {
            const Icon = categoryIcons[c];
            return (
              <button
                key={c}
                aria-pressed={tab === c}
                onClick={() => change(c)}
              >
                <Icon size={16} />
                {c}
              </button>
            );
          })}
        </div>
        <SearchBox
          placeholder="Search games..."
          value={q}
          set={(s) => {
            search(s);
            show(student ? 12 : 8);
          }}
        />
      </div>
      {games.length ? (
        <div className="gameGrid">
          {games.slice(0, limit).map((g, i) => {
            const registered = data.registrations.some(
              (r) => r.studentId === data.user?.id && r.gameId === g.id,
            );
            return (
              <motion.button
                whileHover={{ y: -4 }}
                key={g.id}
                className="gameCard"
                onClick={() => {
                  select(g.id);
                  setReg(false);
                }}
              >
                <div className="gameArt">
                  <img
                    loading={i < 4 ? "eager" : "lazy"}
                    src={g.art}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      if (!e.currentTarget.src.endsWith("/art/banner0.webp"))
                        e.currentTarget.src = "/art/banner0.webp";
                    }}
                    alt=""
                  />
                  <Availability game={g} registered={registered} />
                </div>
                <div className="gameInfo">
                  <GameAlert game={g} />
                  <div className="flex justify-between gap-2 items-center">
                    <h3>{g.name}</h3>
                    <b>{money(g.fee)}</b>
                  </div>
                  <p>
                    <Users size={15} />
                    {teamLabel(g.maxTeamSize, g.minTeamSize)} <span>•</span>{" "}
                    {g.category}
                  </p>
                  {student && (
                    <p>
                      <Clock3 size={15} />
                      Closes{" "}
                      {shortDate(
                        new Date(deadline(data.settings.date)).toISOString(),
                      )}
                    </p>
                  )}
                  <div className="slots">
                    <span>
                      {g.filled}/{g.capacity} Slots
                    </span>
                    <span>{g.capacity - g.filled} left</span>
                  </div>
                  <div className="progress">
                    <div
                      style={{ width: (100 * g.filled) / g.capacity + "%" }}
                    />
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      ) : (
        <Empty title="No games found" text="Try another game or category.">
          <button
            className="btn secondary"
            onClick={() => {
              change("All");
              search("");
            }}
          >
            Clear search
          </button>
        </Empty>
      )}
      {limit < games.length && (
        <div className="text-center mt-7">
          <button className="btn secondary" onClick={() => show(games.length)}>
            View all {games.length} games
          </button>
        </div>
      )}
      {chosen && (
        <GameModal
          game={chosen}
          initialRegister={register}
          close={() => select("")}
        />
      )}
    </section>
  );
}
export function GameModal({
  game: g,
  close,
  initialRegister = false,
}: {
  game: Game;
  close: () => void;
  initialRegister?: boolean;
}) {
  const { data, run } = useStore(),
    { user, settings } = data;
  const existing = data.registrations.find(
    (r) => r.studentId === user?.id && r.gameId === g.id,
  );
  const open = gameStatus(g, settings) === "Open";
  const [register, set] = useState(initialRegister && open && !existing),
    [done, finish] = useState(false),
    [busy, wait] = useState(false);
  const [method, pay] = useState<Method>("Offline");
  const student = user?.role === "student";
  const [count, changeSize] = useState(g.minTeamSize);
  return (
    <Modal
      title={
        done
          ? "Entry submitted"
          : register && open
            ? "Register · " + g.name
            : g.name
      }
      close={close}
    >
      <GameAlert game={g} />
      {!open && !done && (
        <div className="mb-4">
          <Availability game={g} />
        </div>
      )}
      {done && existing ? (
        <div className="space-y-5">
          <CheckCircle2 className="text-emerald-400" size={44} />
          <h3 className="text-xl font-bold">
            {g.name} · {existing.id}
          </h3>
          <StatusBadge value={existing.status} />
          <p>
            {existing.payment === "Pending"
              ? "Pay " +
                money(g.fee) +
                " at the campus registration desk. Give the organizer your registration ID for verification."
              : "Your entry is confirmed. Check your food coupon in the student portal."}
          </p>
          <Link
            href="/student/registrations"
            className="btn w-full"
            onClick={close}
          >
            My registrations
          </Link>
        </div>
      ) : register && open && student && !existing ? (
        <form
          className="form"
          onSubmit={async (e) => {
            const f = fields(e);
            wait(true);
            const ok = await run({
              type: "register",
              entry: {
                gameId: g.id,
                squad: f("squad"),
                phone: f("phone"),
                players: Array.from({ length: count - 1 }, (_, i) =>
                  f("player" + i),
                ),
                substitute: f("sub"),
                method,
              },
            });
            wait(false);
            if (ok) finish(true);
          }}
        >
          <p>
            {teamLabel(g.maxTeamSize, g.minTeamSize)} · {money(g.fee)} per entry
          </p>
          {g.minTeamSize !== g.maxTeamSize && (
            <label>
              Team size including captain
              <select
                value={count}
                onChange={(e) => changeSize(Number(e.target.value))}
              >
                {Array.from(
                  { length: g.maxTeamSize - g.minTeamSize + 1 },
                  (_, i) => (
                    <option key={i} value={g.minTeamSize + i}>
                      {g.minTeamSize + i}
                    </option>
                  ),
                )}
              </select>
            </label>
          )}
          {count > 1 && (
            <label>
              Squad name
              <input name="squad" required maxLength={40} />
            </label>
          )}
          <label>
            {count > 1 ? "Captain" : "Player"}
            <input readOnly value={user.name + " · " + user.id} />
          </label>
          {count > 1 && (
            <div className="formGrid">
              {Array.from({ length: count - 1 }, (_, i) => (
                <label key={i}>
                  Player {i + 2}
                  <input
                    name={"player" + i}
                    required
                    maxLength={60}
                    placeholder="Full name"
                  />
                </label>
              ))}
              <label>
                Substitute (optional)
                <input name="sub" maxLength={60} />
              </label>
            </div>
          )}
          <label>
            {count > 1 ? "Captain phone" : "Phone number"} · Optional
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              name="phone"
              maxLength={10}
              pattern="[0-9]{10}"
              title="Enter a 10-digit mobile number"
              placeholder="10-digit demo number"
            />
          </label>
          {g.fee > 0 && (
            <label>
              Payment method
              <select
                value={method}
                onChange={(e) => pay(e.target.value as Method)}
              >
                <option value="Offline">Offline · Pay at campus desk</option>
                <option value="Online">Online · Simulate payment</option>
              </select>
            </label>
          )}
          <small>
            {!g.fee
              ? "Free event. Your entry will be confirmed immediately."
              : method === "Offline"
                ? "Entry stays pending until the admin verifies payment."
                : "Demo checkout. No real money will be charged."}
          </small>
          <button className="btn" disabled={busy}>
            {!g.fee || method === "Offline"
              ? "Submit registration"
              : "Simulate payment"}{" "}
            · {money(g.fee)}
          </button>
        </form>
      ) : (
        <>
          <img
            className="rounded-lg w-full max-h-44 object-cover mb-5"
            src={g.art}
            referrerPolicy="no-referrer"
            onError={(e) => {
              if (!e.currentTarget.src.endsWith("/art/banner0.webp"))
                e.currentTarget.src = "/art/banner0.webp";
            }}
            alt=""
          />
          <div className="details">
            <span>
              <MapPin />
              {g.venue}
            </span>
            <span>
              <Users />
              {teamLabel(g.maxTeamSize, g.minTeamSize)}
            </span>
            <span>
              <CalendarDays />
              {shortDate(dayDate(settings.date, g.day))} · {g.time} IST
            </span>
            <span>
              <IndianRupee />
              {g.fee} per entry
            </span>
          </div>
          <h3 className="mt-5 mb-2 font-bold">Tournament rules</h3>
          <ol className="list-decimal ml-5 space-y-2 text-sm text-slate-300">
            {g.rules.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ol>
          <p className="my-5 text-sm">
            Registration closes{" "}
            {shortDate(new Date(deadline(settings.date)).toISOString())} · 11:59
            PM IST
          </p>
          {existing ? (
            <Link
              className="btn w-full"
              href="/student/registrations"
              onClick={close}
            >
              View registration
            </Link>
          ) : !open ? (
            <button className="btn w-full" disabled>
              Register now
            </button>
          ) : student ? (
            <button className="btn w-full" onClick={() => set(true)}>
              <Trophy size={18} />
              Register now
            </button>
          ) : (
            <Link className="btn w-full" href={"/register/?game=" + g.id}>
              Register as a student
            </Link>
          )}
        </>
      )}
    </Modal>
  );
}

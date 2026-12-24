import { resolveCoupon, syncPass } from "./coupons";
import { categories } from "@/types/xenesis";
import {
  Account,
  Action,
  Database,
  Day,
  Game,
  Registration,
  Scan,
  Snapshot,
} from "@/types/xenesis";
export const money = (n: number) => "₹" + n.toLocaleString("en-IN");
export const shortDate = (s: string) =>
  new Date(s).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
export const timestamp = (s: string) =>
  new Date(s).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
export const eventStart = (date: string) =>
  Date.parse(date + "T08:00:00+05:30");
export const deadline = (date: string) =>
  Date.parse(date + "T00:00:00+05:30") - 1;
export const dayDate = (date: string, day: Day) =>
  new Date(eventStart(date) + (day - 1) * 86400000).toISOString();
export function range(date: string) {
  const a = new Date(eventStart(date)),
    b = new Date(eventStart(date) + 86400000);
  return (
    (a.getUTCMonth() === b.getUTCMonth()
      ? a.getUTCDate()
      : shortDate(a.toISOString()).slice(0, -5)) +
    "–" +
    shortDate(b.toISOString())
  );
}
export function gameStatus(g: Game, s: Snapshot["settings"]) {
  if (
    !s.registrationOpen ||
    !g.registrationOpen ||
    Date.now() > deadline(s.date)
  )
    return "Closed";
  return g.filled >= g.capacity ? "Full" : "Open";
}
export function project(db: Database, user: Account | null): Snapshot {
  const role = user?.role,
    wide = role === "admin" || role === "teacher";
  if (!db.settings.isSiteLive && role !== "admin") {
    return {
      user,
      settings: db.settings,
      games: [],
      accounts: [],
      registrations: [],
      historicalPayments: [],
      coupons: [],
      announcements: [],
      scans: [],
    };
  }
  const games =
    role === "organizer"
      ? db.games.filter((g) => g.id === user?.gameId)
      : db.games;
  const registrations = wide
    ? db.registrations
    : db.registrations.filter((r) =>
        role === "organizer"
          ? r.gameId === user?.gameId
          : r.studentId === user?.id,
      );
  return {
    user,
    games,
    registrations,
    historicalPayments: wide ? db.historicalPayments : [],
    announcements: role === "organizer" ? [] : db.announcements,
    accounts: wide ? db.accounts : [],
    coupons: wide
      ? db.coupons
      : db.coupons.filter((c) => c.studentId === user?.id),
    scans: role === "admin" ? db.scans : [],
    settings: db.settings,
  };
}
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
export function validArt(art: string) {
  if (/^\/art\/game(?:[0-9]|1[0-9]|2[0-3])\.webp$/.test(art)) return true;
  try {
    const url = new URL(art);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      art.length <= 2048
    );
  } catch {
    return false;
  }
}
export function playerCount(rows: Registration[], gameId: string) {
  return rows.reduce(
    (total, r) => total + (r.gameId === gameId ? r.players.length + 1 : 0),
    0,
  );
}
function redeem(db: Database, input: string, day: Day): Scan {
  const code = input.trim();
  check(code && [1, 2].includes(day), "Enter a coupon or enrollment number.");
  const c = resolveCoupon(db.coupons, code);
  const previous = c?.used[day];
  const result = !c
    ? "Invalid coupon"
    : !c.paymentVerified
      ? "Pending payment"
      : previous
        ? "Already used"
        : "Valid scan";
  const time = new Date().toISOString();
  if (result === "Valid scan" && c) c.used[day] = time;
  const scan = {
    id: crypto.randomUUID(),
    name: c?.name || "Unknown coupon",
    couponId:
      c?.id ??
      (/^[a-z0-9-]{1,32}$/i.test(code)
        ? code.toUpperCase()
        : "Unrecognized QR"),
    enrollmentNo: c?.studentId,
    payment: c?.payment,
    result,
    previous,
    day,
    time,
  } satisfies Scan;
  db.scans.unshift(scan);
  return scan;
}
export function mutate(
  db: Database,
  user: Account | null,
  a: Action,
): Scan | undefined {
  check(
    user && user.role !== "teacher",
    "Read-only session. Sign in with the required role.",
  );
  const admin = user.role === "admin";
  check(admin || db.settings.isSiteLive, "The site is under maintenance.");
  if (a.type === "register") {
    check(user.role === "student", "Use a student account.");
    const e = a.entry,
      g = db.games.find((g) => g.id === e.gameId);
    check(
      g && gameStatus(g, db.settings) === "Open",
      "Registration is closed or full.",
    );
    check(
      !db.registrations.some(
        (r) => r.studentId === user.id && r.gameId === g.id,
      ),
      "Already registered.",
    );
    const squad = e.squad.trim(),
      players = e.players.map((p) => p.trim()),
      substitute = e.substitute.trim();
    check(
      players.length + 1 >= g.minTeamSize &&
        players.length + 1 <= g.maxTeamSize &&
        players.every(Boolean) &&
        (players.length === 0 ? !squad && !substitute : !!squad),
      "Complete your squad roster.",
    );
    const names = [user.name, ...players, substitute]
      .filter(Boolean)
      .map((n) => n.toLowerCase());
    check(
      new Set(names).size === names.length,
      "Use a different name for every player.",
    );
    check(
      !squad ||
        !db.registrations.some(
          (r) =>
            r.gameId === g.id && r.squad.toLowerCase() === squad.toLowerCase(),
        ),
      "That squad name is taken.",
    );
    const paid = e.method === "Online" || !g.fee;
    const phone = e.phone?.trim() || undefined;
    check(!phone || /^\d{10}$/.test(phone), "Enter a 10-digit mobile number.");
    const date = new Date().toISOString();
    const record: Registration = {
      id:
        "XEN-2026-" +
        (1001 + db.registrations.length + db.historicalPayments.length),
      date,
      phone,
      paidAt: paid ? date : undefined,
      gameId: g.id,
      studentId: user.id,
      captain: user.name,
      squad,
      players,
      substitute,
      method: e.method,
      payment: paid ? "Paid" : "Pending",
      status: paid ? "Confirmed" : "Pending",
      amount: g.fee,
    };
    db.registrations.unshift(record);
    g.filled++;
    syncPass(db, record);
  } else if (a.type === "confirm" || a.type === "verify" || a.type === "pay") {
    const r = db.registrations.find((r) => r.id === a.id);
    check(r, "Registration not found.");
    if (a.type === "confirm") {
      check(
        admin || (user.role === "organizer" && user.gameId === r.gameId),
        "Outside assigned game.",
      );
      check(r.payment === "Paid", "Verify payment first.");
    } else {
      if (a.type === "pay")
        check(
          user.role === "student" &&
            r.studentId === user.id &&
            r.payment !== "Paid",
          "Cannot pay for this entry.",
        );
      else
        check(
          admin && r.method === "Offline" && r.payment === "Pending",
          "Only pending offline payments can be verified.",
        );
      if (a.type === "pay") r.method = "Online";
      r.payment = "Paid";
      r.paidAt = new Date().toISOString();
      syncPass(db, r);
    }
    r.status = "Confirmed";
  } else {
    check(admin, "Admin access required.");
    if (a.type === "scan") return redeem(db, a.input, a.day);
    if (a.type === "toggle") {
      const g = db.games.find((g) => g.id === a.id);
      check(g, "Unknown game.");
      g.registrationOpen = !g.registrationOpen;
    } else if (a.type === "site") {
      db.settings.isSiteLive = a.live;
    } else if (a.type === "lockdown") {
      check(a.message.length <= 500, "Use 500 characters or fewer.");
      check(
        !a.reopenAt ||
          (/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(a.reopenAt) &&
            Number.isFinite(Date.parse(a.reopenAt + ":00+05:30"))),
        "Choose a valid reopening time.",
      );
      db.settings.lockdownMessage = a.message.trim();
      db.settings.reopenAt = a.reopenAt || undefined;
    } else if (a.type === "gameAlert") {
      const g = db.games.find((g) => g.id === a.id);
      check(g, "Game no longer exists.");
      check(
        (!a.active || a.message.trim()) && a.message.length <= 180,
        "Add an announcement of up to 180 characters.",
      );
      g.liveAnnouncement = a.message.trim();
      g.announcementActive = a.active;
    } else if (a.type === "removeGame") {
      const g = db.games.find((g) => g.id === a.id);
      check(g, "Game no longer exists.");
      db.historicalPayments.push(
        ...db.registrations
          .filter((r) => r.gameId === g.id)
          .map((r) => ({ ...r, removedGame: g.name })),
      );
      db.games = db.games.filter((x) => x.id !== g.id);
      db.registrations = db.registrations.filter((r) => r.gameId !== g.id);
      for (const account of db.accounts)
        if (account.role === "organizer" && account.gameId === g.id)
          delete account.gameId;
    } else if (a.type === "addGame") {
      const g = a.game;
      check(
        g.minTeamSize <= g.maxTeamSize,
        "Minimum team size cannot exceed maximum team size.",
      );
      check(validArt(g.art), "Select a thumbnail or use an HTTPS image URL.");
      check(
        g.name.trim() &&
          g.venue.trim() &&
          g.capacity > 0 &&
          Number.isInteger(g.capacity) &&
          g.capacity <= 10000 &&
          Number.isInteger(g.minTeamSize) &&
          Number.isInteger(g.maxTeamSize) &&
          g.minTeamSize >= 1 &&
          g.minTeamSize <= g.maxTeamSize &&
          g.maxTeamSize <= 12 &&
          categories.includes(g.category) &&
          (g.day === 1 || g.day === 2) &&
          /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(g.time) &&
          Number.isInteger(g.fee) &&
          g.fee <= 50000 &&
          g.fee >= 0 &&
          g.rules[0]?.trim(),
        "Check all game fields.",
      );
      check(
        !db.games.some(
          (x) => x.name.toLowerCase() === g.name.trim().toLowerCase(),
        ),
        "This game already exists.",
      );
      db.games.unshift({
        ...g,
        name: g.name.trim(),
        id: crypto.randomUUID(),
        filled: 0,
        registrationOpen: true,
        announcementActive: false,
      });
    } else if (a.type === "organizer") {
      check(
        a.name.trim() &&
          db.games.some((g) => g.id === a.gameId) &&
          !db.accounts.some((p) => p.email === a.email.toLowerCase()),
        "Check your game and use a unique email.",
      );
      db.accounts.push({
        name: a.name.trim(),
        role: "organizer",
        id: "ORG" + (db.accounts.length + 1),
        gameId: a.gameId,
        email: a.email.toLowerCase(),
        department: "Event committee",
      });
    } else if (a.type === "announce") {
      check(
        a.body.trim() && a.title.trim(),
        "Please enter a title and details.",
      );
      db.announcements.unshift({
        id: crypto.randomUUID(),
        title: a.title,
        body: a.body,
        date: new Date().toISOString(),
      });
    } else if (a.type === "settings") {
      check(
        Number.isFinite(eventStart(a.settings.date)) && a.settings.contact,
        "Enter a date and contact.",
      );
      const { date, contact, registrationOpen } = a.settings;
      Object.assign(db.settings, { date, contact, registrationOpen });
    }
  }
}

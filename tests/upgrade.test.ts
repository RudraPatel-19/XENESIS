import test from "node:test";
import assert from "node:assert/strict";
import { demoAccounts, seed, STORAGE_KEY } from "../src/data/mockStore";
import { routeAccess } from "../src/services/access";
import {
  mutate,
  project,
  gameStatus,
  playerCount,
} from "../src/services/events";
import { upgrade } from "../src/services/migration";
import {
  authenticate,
  fetchSnapshot,
  submitAction,
} from "../src/services/store";
import type { Action, Day, Method } from "../src/types/xenesis";

const [student, organizer, , , , teacher, admin] = demoAccounts;
const create: Action = {
  type: "addGame",
  game: {
    name: "Campus Clash",
    category: "Esports",
    venue: "Lab 5",
    time: "15:00",
    day: 2,
    capacity: 12,
    fee: 100,
    rules: ["Two to four people."],
    minTeamSize: 2,
    maxTeamSize: 4,
    art: "/art/game10.webp",
  },
};
const entry = (
  gameId: string,
  method: Method = "Offline",
  players: string[] = [],
): Action => ({
  type: "register",
  entry: {
    gameId,
    method,
    players,
    squad: players.length ? "Test team" : "",
    substitute: "",
  },
});
function setup() {
  const db = seed();
  db.settings.date = "2099-12-28";
  return db;
}
test("root routing, lockdown precedence, private recovery and all portal roles", () => {
  const db = setup();
  assert.equal(routeAccess("/", undefined, db.settings), "/login");
  for (const u of demoAccounts)
    assert.equal(routeAccess("/", u.role, db.settings), "/" + u.role);
  for (const who of [student, organizer, teacher, null])
    assert.throws(() => mutate(db, who, { type: "site", live: false }));
  mutate(db, admin, {
    type: "lockdown",
    message: "First message",
    reopenAt: "2099-09-20T20:00",
  });
  mutate(db, admin, { type: "site", live: false });
  for (const path of [
    "/",
    "/login",
    "/home/",
    "/register",
    "/scanner",
    "/organizer/roster/",
    "/student/games",
    "/student",
    "/teacher/reports",
    "/admin",
    "/admin/settings",
    "/admin-access/other",
  ]) {
    for (const role of [
      undefined,
      student.role,
      organizer.role,
      teacher.role,
    ]) {
      assert.equal(routeAccess(path, role, db.settings), "maintenance", path);
    }
  }
  assert.equal(routeAccess("/admin-access/", undefined, db.settings), "allow");
  assert.equal(
    routeAccess("/admin/settings/", admin.role, db.settings),
    "allow",
  );
  assert.equal(routeAccess("/scanner", admin.role, db.settings), "maintenance");
  assert.deepEqual(project(db, student).games, []);
  assert.throws(() => mutate(db, student, entry("chess")));
  assert.throws(() =>
    mutate(db, organizer, { type: "confirm", id: "XEN-2026-1001" }),
  );
  mutate(db, admin, { type: "lockdown", message: "Updated" });
  assert.equal(project(db, student).settings.lockdownMessage, "Updated");
  mutate(db, admin, { type: "lockdown", message: "" });
  assert.equal(db.settings.reopenAt, undefined);
  assert.equal(db.settings.lockdownMessage, "");
  mutate(db, admin, { type: "site", live: true });
  assert.equal(routeAccess("/home/", student.role, db.settings), "allow");
});
test("game publishing, ranges, closing an open form, alert revisions and permanent removal", () => {
  const db = setup();
  assert.throws(() => mutate(db, student, create));
  assert.throws(() =>
    mutate(db, admin, { ...create, game: { ...create.game, minTeamSize: 5 } }),
  );
  assert.throws(() =>
    mutate(db, admin, {
      ...create,
      game: { ...create.game, art: "javascript:void(0)" },
    }),
  );
  mutate(db, admin, create);
  const g = db.games[0];
  const id = g.id;
  assert.equal(g.art, create.game.art);
  mutate(db, admin, { type: "toggle", id });
  assert.equal(gameStatus(g, db.settings), "Closed");
  assert.throws(() => mutate(db, student, entry(id, "Offline", ["A"])));
  mutate(db, admin, {
    type: "gameAlert",
    id,
    message: "Registration is full",
    active: true,
  });
  assert.equal(
    project(db, student).games[0].liveAnnouncement,
    "Registration is full",
  );
  mutate(db, admin, {
    type: "gameAlert",
    id,
    message: "Updated",
    active: false,
  });
  assert.equal(project(db, student).games[0].announcementActive, false);
  mutate(db, admin, { type: "toggle", id });
  for (const invalid of [[], ["a", "b", "c", "d"]])
    assert.throws(() => mutate(db, student, entry(id, "Offline", invalid)));
  mutate(db, student, entry(id, "Online", ["A", "B"]));
  assert.equal(playerCount(db.registrations, id), 3);
  const r = db.registrations[0];
  assert.throws(() => mutate(db, teacher, { type: "removeGame", id }));
  mutate(db, admin, { type: "removeGame", id });
  assert.equal(
    db.games.some((game) => game.id === id),
    false,
  );
  assert.equal(
    db.registrations.some((row) => row.gameId === id),
    false,
  );
  assert.equal(db.historicalPayments[0].id, r.id);
  mutate(db, student, entry("chess"));
  assert.notEqual(db.registrations[0].id, r.id);
  mutate(db, admin, { type: "removeGame", id: "bgmi" });
  assert.equal(
    project(db, db.accounts.find((a) => a.id === organizer.id)!).games.length,
    0,
  );
});
test("five games, one QR, one verified payment, two durable redemption timestamps", () => {
  const db = setup(),
    who = { ...student, id: "23TEST0001", name: "Bhavik" };
  db.accounts.push(who);
  const scan = (day: Day) =>
    mutate(db, admin, { type: "scan", input: who.id, day })!;
  mutate(db, who, entry("chess"));
  const first = db.coupons[0];
  assert.match(first.id, /^XEN-FOOD-\d{4}$/);
  assert.equal(first.paymentVerified, false);
  assert.equal(scan(1).result, "Pending payment");
  mutate(db, who, entry("tt", "Online"));
  assert.equal(first.paymentVerified, true);
  const day1 = scan(1);
  mutate(db, who, entry("cube"));
  const day2 = scan(2);
  mutate(db, who, entry("darts"));
  mutate(db, who, entry("sprint"));
  assert.equal(project(db, who).registrations.length, 5);
  for (const user of [admin, who]) {
    const passes = project(db, user).coupons.filter(
      (c) => c.studentId === who.id,
    );
    assert.equal(passes.length, 1);
    assert.equal(passes[0].id, first.id);
    assert.equal(passes[0].paymentVerified, true);
    assert.deepEqual(passes[0].used, { 1: day1.time, 2: day2.time });
  }
  assert.equal(scan(1).result, "Already used");
  assert.equal(scan(2).result, "Already used");
});
test("upgrade old coupons and preserve the earliest usage of each day and legacy QR compatibility", () => {
  const db = setup(),
    c = db.coupons[0];
  c.id = "XEN-FC-5001";
  c.used[1] = "2026-12-28T08:30:00.000Z";
  db.coupons.push({
    ...c,
    id: "XEN-FC-9999",
    payment: "Pending",
    used: { 1: "2026-12-28T08:00:00.000Z", 2: "2026-12-29T08:00:00.000Z" },
  });
  const game = db.games[0];
  Object.assign(game, { size: 4, open: false });
  Reflect.deleteProperty(game, "registrationOpen");
  Reflect.deleteProperty(game, "minTeamSize");
  Reflect.deleteProperty(game, "maxTeamSize");
  upgrade(db);
  assert.equal(db.games[0].minTeamSize, 4);
  assert.equal(db.games[0].registrationOpen, false);
  const list = project(db, student).coupons;
  assert.equal(list.length, 1);
  assert.equal(list[0].paymentVerified, true);
  assert.equal(list[0].id, "XEN-FOOD-5001");
  assert.equal(list[0].used[1], "2026-12-28T08:00:00.000Z");
  assert.equal(
    mutate(db, admin, { type: "scan", input: "XEN-FC-5001", day: 2 })?.result,
    "Already used",
  );
});
test("persistent lock rejects demo switches, ordinary login and student IDs at admin recovery", async () => {
  function storage() {
    const data = new Map<string, string>();
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => data.set(k, v),
      removeItem: (k: string) => data.delete(k),
    };
  }
  const old = ["localStorage", "sessionStorage", "navigator"].map(
    (k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)] as const,
  );
  try {
    for (const [key] of old)
      Object.defineProperty(globalThis, key, {
        value: key === "navigator" ? {} : storage(),
        configurable: true,
      });
    await authenticate({ type: "switch", id: admin.id });
    await submitAction({ type: "site", live: false });
    await authenticate({ type: "logout" });
    assert.equal((await fetchSnapshot()).settings.isSiteLive, false);
    await assert.rejects(authenticate({ type: "switch", id: admin.id }));
    await assert.rejects(
      authenticate({ type: "login", login: student.id, password: "xenesis26" }),
    );
    await assert.rejects(
      authenticate({
        type: "adminLogin",
        login: student.id,
        password: "xenesis26",
      }),
    );
    await assert.rejects(
      authenticate({
        type: "adminLogin",
        login: admin.id,
        password: "incorrect",
      }),
    );
    await assert.rejects(
      authenticate({
        type: "signup",
        id: "22NEWUSER",
        email: "new@example.test",
        name: "Demo",
        department: "IT",
        password: "sample-example",
      }),
    );
    assert.equal(
      (
        await authenticate({
          type: "adminLogin",
          login: admin.id,
          password: "xenesis26",
        })
      ).user?.role,
      "admin",
    );
    await submitAction({ type: "site", live: true });
    assert.ok(
      JSON.parse(localStorage.getItem(STORAGE_KEY)!).settings.isSiteLive,
    );
  } finally {
    for (const [key, prev] of old) {
      if (prev) Object.defineProperty(globalThis, key, prev);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});

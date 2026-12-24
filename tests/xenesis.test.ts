import { test } from "node:test";
import assert from "node:assert/strict";
import { seed, demoAccounts } from "../src/data/mockStore";
import { mutate, project, gameStatus } from "../src/services/events";
import { rosterRows } from "../src/services/export";
import { Entry } from "../src/types/xenesis";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QRCodeSVG } from "qrcode.react";
import jsQR from "jsqr";

const [student, bgmi, fire, cricket, chess, faculty, admin] = demoAccounts;
const squad: Entry = {
  gameId: "bgmi",
  players: ["One", "Two", "Three"],
  squad: "Demo rivals",
  substitute: "Four",
  method: "Offline",
};
function setup() {
  const db = seed();
  db.settings.date = "2099-12-28";
  return db;
}
test("seed is consistent, games have correct slot totals, no records in public view", () => {
  const db = setup();
  assert.ok(db.games.length >= 24);
  for (const g of db.games) {
    const list = db.registrations.filter((r) => r.gameId === g.id);
    assert.equal(g.filled, list.length);
    assert.ok(list.every((r) => r.players.length === g.maxTeamSize - 1));
  }
  assert.equal(
    new Set(db.coupons.map((c) => c.studentId)).size,
    db.coupons.length,
  );
  const publicEvent = project(db, null);
  assert.equal(
    publicEvent.registrations.length +
      publicEvent.coupons.length +
      publicEvent.accounts.length,
    0,
  );
});
test("all four organizer snapshots and exported rows isolate games, even with a mixed input", () => {
  const db = setup();
  for (const account of [bgmi, fire, cricket, chess]) {
    const view = project(db, account);
    assert.deepEqual(
      view.games.map((g) => g.id),
      [account.gameId],
    );
    assert.ok(view.registrations.every((r) => r.gameId === account.gameId));
    assert.equal(
      view.accounts.length + view.scans.length + view.announcements.length,
      0,
    );
    const rows = rosterRows(
      view,
      db.registrations.filter((r) => r.payment !== "Paid"),
    ).slice(1);
    assert.ok(
      rows.length > 0 && rows.every((r) => r[1] === view.games[0].name),
    );
    assert.equal(
      rows.length,
      view.registrations.filter((r) => r.payment !== "Paid").length,
    );
    const other = db.registrations.find(
      (r) => r.gameId !== account.gameId && r.payment === "Paid",
    )!;
    assert.throws(() => mutate(db, account, { type: "confirm", id: other.id }));
    assert.throws(() =>
      mutate(db, account, { type: "scan", input: "XEN-FOOD-5001", day: 1 }),
    );
  }
});
test("faculty can read statistics but cannot mutate data", () => {
  const db = setup();
  const before = JSON.stringify(db);
  assert.equal(project(db, faculty).games.length, 24);
  assert.throws(() => mutate(db, faculty, { type: "register", entry: squad }));
  assert.throws(() =>
    mutate(db, faculty, { type: "confirm", id: db.registrations[0].id }),
  );
  assert.throws(() => mutate(db, faculty, { type: "toggle", id: "chess" }));
  assert.throws(() =>
    mutate(db, faculty, { type: "scan", input: "XEN-FOOD-5001", day: 1 }),
  );
  assert.equal(JSON.stringify(db), before);
});
test("validate team size, unique players, existing entries, capacity, deadline and game toggles", () => {
  const db = setup(),
    g = db.games[0],
    n = g.filled;
  for (const names of [["One"], ["One", "Two", "Two"]])
    assert.throws(() =>
      mutate(db, student, {
        type: "register",
        entry: { ...squad, players: names },
      }),
    );
  mutate(db, student, { type: "register", entry: squad });
  assert.equal(db.registrations[0].payment, "Pending");
  assert.equal(db.registrations[0].players.length, 3);
  assert.equal(g.filled, n + 1);
  assert.throws(() => mutate(db, student, { type: "register", entry: squad }));
  assert.equal(project(db, student).coupons.length, 1);
  assert.equal(project(db, student).coupons[0].payment, "Paid");
  assert.equal(gameStatus({ ...g, filled: g.capacity }, db.settings), "Full");
  mutate(db, admin, { type: "toggle", id: g.id });
  assert.equal(gameStatus(g, db.settings), "Closed");
  assert.equal(
    gameStatus(db.games[1], { ...db.settings, date: "2020-01-01" }),
    "Closed",
  );
});
test("new student, offline verification, four scanner outcomes and independent days", () => {
  const db = setup(),
    user = { ...student, id: "DEMO123" };
  db.accounts.push(user);
  mutate(db, user, { type: "register", entry: squad });
  const r = db.registrations[0],
    pass = db.coupons[0];
  const scan = (day: 1 | 2, input = pass.id) =>
    mutate(db, admin, { type: "scan", input, day })!;
  assert.equal(scan(1, "nope").result, "Invalid coupon");
  assert.equal(scan(1).result, "Pending payment");
  assert.equal(pass.used[1], undefined);
  assert.throws(() => mutate(db, bgmi, { type: "confirm", id: r.id }));
  assert.throws(() => mutate(db, user, { type: "verify", id: r.id }));
  mutate(db, admin, { type: "verify", id: r.id });
  assert.equal(pass.payment, "Paid");
  assert.equal(r.status, "Confirmed");
  const first = scan(1, user.id.toLowerCase());
  assert.equal(first.result, "Valid scan");
  assert.equal(scan(1).result, "Already used");
  assert.equal(scan(1).previous, first.time);
  assert.equal(scan(2).result, "Valid scan");
  assert.equal(db.scans.length, 6);
});
test("online solo entry is confirmed and no duplicate pass is created", () => {
  const db = setup();
  const entry: Entry = {
    gameId: "chess",
    players: [],
    squad: "",
    substitute: "",
    method: "Online",
  };
  mutate(db, student, { type: "register", entry });
  assert.equal(db.registrations[0].status, "Confirmed");
  assert.equal(project(db, student).coupons.length, 1);
});
test("the QR scanner can read the exact SVG modules rendered on a food pass", () => {
  const id = "XEN-FOOD-5001";
  const svg = renderToStaticMarkup(
    createElement(QRCodeSVG, { value: id, level: "M", marginSize: 3 }),
  );
  const scale = 8,
    width = Number(svg.match(/viewBox="0 0 (\d+)/)![1]) * scale;
  const pixels = new Uint8ClampedArray(width * width * 4).fill(255);
  const black = svg.split('fill="#000000"')[1];
  for (const m of black.matchAll(/M(\d+)[ ,](\d+)\s*h(\d+)v1H/g)) {
    const [x, y, len] = m.slice(1).map((v) => Number(v) * scale);
    for (let j = y; j < y + scale; j++)
      for (let i = x; i < x + len; i++)
        pixels.fill(0, 4 * (j * width + i), 4 * (j * width + i) + 3);
  }
  assert.equal(jsQR(pixels, width, width)?.data, id);
});

test("new game appears in public listings and can be assigned to a new organizer", () => {
  const db = setup();
  mutate(db, admin, {
    type: "addGame",
    game: {
      name: "Relay",
      minTeamSize: 4,
      maxTeamSize: 4,
      art: "/art/game4.webp",
      day: 2,
      time: "09:40",
      capacity: 12,
      fee: 200,
      category: "Outdoor",
      venue: "Athletics Track",
      rules: ["Stay inside your lane."],
    },
  });
  const game = project(db, null).games[0];
  assert.equal(game.name, "Relay");
  mutate(db, admin, {
    type: "organizer",
    name: "Demo organizer",
    email: "organizer@example.test",
    gameId: game.id,
  });
  const organizer = db.accounts.at(-1)!;
  assert.equal(project(db, organizer).games[0].id, game.id);
  assert.equal(project(db, organizer).registrations.length, 0);
  mutate(db, admin, {
    type: "announce",
    title: "Relay now open",
    body: "See the Day 2 schedule.",
  });
  assert.equal(project(db, student).announcements[0].title, "Relay now open");
  mutate(db, admin, {
    type: "settings",
    settings: { ...db.settings, registrationOpen: false },
  });
  assert.equal(gameStatus(game, db.settings), "Closed");
});

test("the browser adapter persists new students and restores the correct session", async () => {
  function memory() {
    const data = new Map<string, string>();
    return {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
      removeItem: (key: string) => data.delete(key),
    };
  }
  const old = ["sessionStorage", "localStorage", "navigator"].map(
    (k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)] as const,
  );
  try {
    for (const [key] of old)
      Object.defineProperty(globalThis, key, {
        value: key === "navigator" ? {} : memory(),
        configurable: true,
      });
    const { authenticate, fetchSnapshot } = await import(
      "../src/services/store"
    );
    const account = {
      type: "signup" as const,
      id: "23CE99901",
      name: "Ravi Demo",
      email: "ravi@example.test",
      password: "sample-only",
      department: "IT",
    };
    await authenticate(account);
    assert.equal((await fetchSnapshot()).user?.id, account.id);
    await assert.rejects(authenticate(account));
    await authenticate({ type: "logout" });
    assert.equal((await fetchSnapshot()).user, null);
    await assert.rejects(
      authenticate({
        type: "login",
        login: account.email,
        password: "incorrect",
      }),
    );
    assert.equal(
      (
        await authenticate({
          type: "login",
          login: account.email,
          password: account.password,
        })
      ).user?.id,
      account.id,
    );
  } finally {
    for (const [key, descriptor] of old) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});

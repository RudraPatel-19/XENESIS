import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QRCodeSVG } from "qrcode.react";
import jsQR from "jsqr";
import * as XLSX from "xlsx";
import { demoAccounts, seed } from "../src/data/mockStore";
import { project, mutate } from "../src/services/events";
import { couponPayload, qrId, resolveCoupon } from "../src/services/coupons";
import { buildReport } from "../src/services/export";
import {
  defaultFilter,
  istDay,
  presetRange,
  reportData,
  totals,
  type ReportFilter,
} from "../src/services/reports";
import type { Day, Registration } from "../src/types/xenesis";
import { statSync, readFileSync } from "node:fs";

const [student, bgmi, fire, cricket, chess, faculty, admin] = demoAccounts;
const now = Date.parse("2026-12-20T18:30:00Z");
const today: ReportFilter = {
  ...defaultFilter,
  preset: "Today's Registrations",
};
function reopen(book: XLSX.WorkBook) {
  const bytes = XLSX.write(book, {
    bookType: "xlsx",
    type: "buffer",
    compression: true,
  });
  return XLSX.read(bytes, { type: "buffer", cellNF: true });
}
function sheet(book: XLSX.WorkBook, name: string) {
  return XLSX.utils.sheet_to_json<(string | number)[]>(book.Sheets[name], {
    header: 1,
    defval: "",
  });
}

test("Campus cover fits 50 KB and the authentication layout no longer requests character art", () => {
  assert.ok(statSync("public/art/campus.webp").size < 50000);
  const css = readFileSync("src/app/globals.css", "utf8").split(
    ".maintenance {",
  )[0];
  assert.match(css, /campus\.webp/);
  assert.doesNotMatch(css, /entry\.webp/);
  assert.match(
    readFileSync("src/components/Auth.tsx", "utf8"),
    /LDRP INSTITUTE OF TECHNOLOGY AND RESEARCH.*• KSV UNIVERSITY, GANDHINAGAR/s,
  );
});

test("A rendered, camera-decoded JSON pass, both manual IDs, and enrollment all share the same redemptions", () => {
  const db = seed(),
    pass = db.coupons.find((c) => c.studentId === student.id)!;
  pass.used = {};
  const value = couponPayload(pass);
  assert.deepEqual(JSON.parse(value), {
    couponCode: pass.id,
    enrollmentNo: student.id,
    uniqueQrId: qrId(pass),
  });
  const svg = renderToStaticMarkup(
    createElement(QRCodeSVG, { value, level: "M", marginSize: 4, size: 206 }),
  );
  const scale = 6,
    width = Number(svg.match(/viewBox="0 0 (\d+)/)![1]) * scale;
  const bitmap = new Uint8ClampedArray(width * width * 4).fill(255);
  for (const m of svg
    .split('fill="#000000"')[1]
    .matchAll(/M(\d+)[ ,](\d+)\s*h(\d+)v1H/g)) {
    const [x, y, w] = m.slice(1).map((n) => Number(n) * scale);
    for (let j = y; j < y + scale; j++)
      for (let i = x; i < x + w; i++)
        bitmap.fill(0, 4 * (j * width + i), 4 * (j * width + i) + 3);
  }
  const payload = jsQR(bitmap, width, width)?.data;
  assert.equal(payload, value);
  const scan = (input: string, day: Day) =>
    mutate(db, admin, { type: "scan", day, input })!;
  const first = scan(payload, 1);
  assert.equal(first.result, "Valid scan");
  assert.equal(scan(qrId(pass).toLowerCase(), 1).previous, first.time);
  assert.equal(scan(pass.id, 1).result, "Already used");
  assert.equal(
    scan(" " + student.id.toLowerCase() + " ", 2).result,
    "Valid scan",
  );
  assert.equal(scan(payload, 2).result, "Already used");
  assert.equal(scan(pass.id.replace("FOOD", "FC"), 2).couponId, pass.id);
});
test("Mismatched, incomplete and malformed QR data never consumes a meal or records raw payloads", () => {
  const db = seed(),
    [pass, other] = db.coupons;
  const scan = (input: string) =>
    mutate(db, admin, { type: "scan", day: 1, input })!;
  const parts = JSON.parse(couponPayload(pass));
  const before = JSON.stringify(db.coupons);
  for (const corrupt of [
    "{",
    "{}",
    "x".repeat(800),
    JSON.stringify({ ...parts, enrollmentNo: other.studentId }),
    JSON.stringify({ ...parts, uniqueQrId: qrId(other) }),
    JSON.stringify({ couponCode: pass.id }),
    JSON.stringify({ couponCode: [], enrollmentNo: pass.studentId }),
  ]) {
    const result = scan(corrupt);
    assert.equal(result.result, "Invalid coupon");
    assert.ok(result.couponId.length <= 32 && !result.couponId.includes("{"));
  }
  assert.equal(
    resolveCoupon(
      db.coupons,
      JSON.stringify({ couponCode: pass.id, enrollmentNo: pass.studentId }),
    ),
    pass,
  );
  const unpaid = db.coupons.find((p) => !p.paymentVerified)!;
  for (const key of [
    unpaid.id,
    unpaid.studentId,
    qrId(unpaid),
    couponPayload(unpaid),
  ])
    assert.equal(scan(key).result, "Pending payment");
  assert.equal(JSON.stringify(db.coupons), before);
});
function ledger() {
  const db = seed();
  const row = (id: string, changes: Partial<Registration>): Registration => ({
    ...db.registrations[0],
    id,
    gameId: "bgmi",
    amount: 100,
    phone: "0123456789",
    squad: "Orbit",
    players: ["A", "B", "C"],
    substitute: "D",
    date: "2026-12-20T18:30:00.000Z",
    status: "Confirmed",
    payment: "Paid",
    method: "Online",
    ...changes,
  });
  db.registrations = [
    row("a", {
      date: "2026-12-20T18:29:59.999Z",
      method: "Offline",
      paidAt: "2026-12-21T04:30:00Z",
      amount: 50,
    }),
    row("b", {}),
    row("c", {
      date: "2026-12-21T18:29:59.999Z",
      method: "Offline",
      amount: 200,
      studentId: "ANOTHER",
    }),
    row("d", {
      payment: "Pending",
      method: "Offline",
      status: "Pending",
      amount: 150,
    }),
    row("e", { payment: "Failed", status: "Pending", amount: 120 }),
    row("f", { gameId: "chess", amount: 70 }),
    row("g", { date: "2026-12-21T18:30:00Z", amount: 40 }),
  ];
  return db;
}
test("IST daily presets and inclusive custom ranges reject invalid dates and combine with every status", () => {
  const data = project(ledger(), admin);
  assert.equal(istDay(now - 1), "2026-12-20");
  assert.deepEqual(presetRange("Yesterday", now), {
    from: "2026-12-20",
    to: "2026-12-20",
  });
  const ids = (f: Partial<ReportFilter>) =>
    reportData(data, "registrations", { ...today, ...f }, now)
      .rows.map((r) => r.id)
      .join("");
  assert.equal(ids({}), "bcdef");
  assert.equal(ids({ preset: "Yesterday" }), "a");
  assert.equal(ids({ preset: "All Dates" }), "abcdefg");
  assert.equal(
    ids({ preset: "Custom range", from: "2026-12-20", to: "2026-12-21" }),
    "abcdef",
  );
  assert.equal(ids({ gameId: "bgmi", status: "Confirmed" }), "bc");
  assert.equal(ids({ status: "Pending" }), "de");
  assert.equal(ids({ status: "Paid" }), "bcf");
  assert.equal(ids({ status: "Unpaid" }), "de");
  assert.equal(
    ids({ query: "another", method: "Offline", payment: "Paid" }),
    "c",
  );
  for (const from of ["", "2026-12-22", "2026-02-31"])
    assert.throws(() =>
      ids({ preset: "Custom range", from, to: "2026-12-21" }),
    );
});
test("Organizer workbooks round-trip as two sheets, scope mixed inputs and retain every matching page", async () => {
  const db = seed();
  for (const account of [bgmi, fire, cricket, chess]) {
    const view = project(db, account);
    view.registrations = db.registrations;
    view.games = db.games;
    const result = await buildReport(view, "organizer", defaultFilter);
    const book = reopen(result.book);
    assert.deepEqual(book.SheetNames, ["Roster & Payments", "Daily Summary"]);
    const rows = sheet(book, book.SheetNames[0]).slice(1);
    const g = db.games.find((g) => g.id === account.gameId)!;
    assert.equal(rows.length, g.filled);
    assert.ok(rows.every((r) => r[1] === g.name));
    const total = sheet(book, book.SheetNames[1])
      .slice(1)
      .reduce((n, r) => n + Number(r[5]), 0);
    assert.equal(
      total,
      totals(db.registrations.filter((r) => r.gameId === g.id)).revenue,
    );
    await assert.rejects(buildReport(view, "reports", defaultFilter));
    await assert.rejects(
      buildReport(view, "organizer", { ...today, gameId: "foreign" }),
    );
  }
  db.settings.isSiteLive = false;
  await assert.rejects(
    buildReport(project(db, bgmi), "organizer", defaultFilter),
  );
  for (const role of [faculty, student, null])
    await assert.rejects(
      buildReport(project(db, role), "reports", defaultFilter),
    );
});
test("All admin workbooks preserve fees, timestamps, phone numbers, and daily versus collection totals", async () => {
  const db = ledger(),
    view = project(db, admin);
  for (const scope of ["reports", "payments", "registrations"] as const) {
    const { book, filename } = await buildReport(view, scope, today, now);
    const opened = reopen(book);
    assert.match(filename, /2026-12-21.*\.xlsx$/);
    assert.deepEqual(opened.SheetNames, [
      "Roster & Payments",
      "Daily Summary",
      "Master Summary",
    ]);
    const [header, ...rows] = sheet(opened, "Roster & Payments");
    assert.equal(rows.length, 5);
    assert.equal(rows[0][6], "0123456789");
    assert.deepEqual(rows[0].slice(7, 15), [
      "A",
      "B",
      "C",
      "D",
      "Confirmed",
      "ONLINE",
      "Paid",
      100,
    ]);
    assert.match(
      opened.Sheets["Roster & Payments"].C2.z as string,
      /yyyy-mm-dd/,
    );
    assert.match(opened.Sheets["Roster & Payments"].O2.z as string, /₹/);
    assert.equal(header.length, 16);
    assert.deepEqual(sheet(opened, "Daily Summary")[1], [
      "2026-12-21",
      5,
      3,
      3,
      1,
      370,
      1,
      2,
    ]);
    const master = sheet(opened, "Master Summary");
    assert.deepEqual(
      master.find((r) => r[0] === "All registrations"),
      ["All registrations", 5, 2, 3, 3, 170, 200, 370, 150, 1],
    );
    assert.deepEqual(
      master.find((r) => r[0] === "BGMI")?.slice(5, 9),
      [100, 200, 300, 150],
    );
    assert.deepEqual(
      master.find((r) => r[0] === "All collections")?.slice(5, 8),
      [170, 250, 420],
    );
  }
});
test("Only admin financial ledgers retain removed games, and new verified payments get collection times", async () => {
  const db = seed();
  db.settings.date = "2099-12-28";
  const entry = {
    gameId: "chess",
    squad: "",
    players: [],
    substitute: "",
    method: "Offline" as const,
    phone: "0123456789",
  };
  assert.throws(() =>
    mutate(db, student, {
      type: "register",
      entry: { ...entry, phone: "123" },
    }),
  );
  mutate(db, student, { type: "register", entry });
  const record = db.registrations[0];
  assert.equal(record.phone, entry.phone);
  assert.equal(record.paidAt, undefined);
  mutate(db, admin, { type: "verify", id: record.id });
  assert.ok(record.paidAt);
  mutate(db, admin, { type: "removeGame", id: "chess" });
  const snapshot = project(db, admin);
  const filter = { ...defaultFilter, gameId: "chess" };
  assert.equal(reportData(snapshot, "registrations", filter).rows.length, 0);
  const file = await buildReport(snapshot, "payments", filter);
  assert.equal(
    sheet(reopen(file.book), "Roster & Payments")[1][1],
    "Chess (removed)",
  );
});
test("A quiet day exports a zero daily summary and no other day's students", async () => {
  const db = ledger();
  const report = await buildReport(
    project(db, bgmi),
    "organizer",
    today,
    Date.parse("2026-12-25T10:00:00Z"),
  );
  const book = reopen(report.book);
  assert.equal(sheet(book, "Roster & Payments").length, 1);
  assert.deepEqual(sheet(book, "Daily Summary")[1], [
    "2026-12-25",
    0,
    0,
    0,
    0,
    0,
    0,
    0,
  ]);
});

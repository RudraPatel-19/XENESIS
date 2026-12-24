import type {
  Database,
  FoodCoupon,
  Registration,
  Payment,
} from "@/types/xenesis";

// A pass belongs to the enrollment, independent of the number or order of entries.
export function paymentFor(entries: Registration[]): Payment {
  return entries.some((r) => r.payment === "Paid")
    ? "Paid"
    : entries.some((r) => r.payment === "Pending")
      ? "Pending"
      : "Failed";
}

export function syncPass(db: Database, record: Registration) {
  const studentId = record.studentId;
  const entries = [...db.registrations, ...db.historicalPayments].filter(
    (r) => r.studentId === studentId,
  );
  const payment = paymentFor(entries);
  const pass = db.coupons.find((c) => c.studentId === studentId);
  if (pass) {
    pass.payment = payment;
    pass.paymentVerified = payment === "Paid";
    return;
  }
  const last = db.coupons.reduce(
    (n, c) => Math.max(n, Number(c.id.split("-").at(-1)) || 0),
    5000,
  );
  db.coupons.unshift({
    id: "XEN-FOOD-" + (last + 1),
    studentId,
    name: record.captain,
    payment,
    paymentVerified: payment === "Paid",
    used: {},
  });
}

export function normalizeCode(code: string) {
  return code
    .trim()
    .toUpperCase()
    .replace(/^XEN-FC-/, "XEN-FOOD-");
}

// Merge both days independently, keeping the earliest time if legacy records disagree.
export function upgradePasses(db: Database) {
  const passes = new Map<string, FoodCoupon>();
  const groups = new Map<string, Registration[]>();
  const ids = new Set<string>();
  let last = db.coupons.reduce(
    (n, c) => Math.max(n, Number(c.id.split("-").at(-1)) || 0),
    5000,
  );
  for (const r of [...db.registrations, ...db.historicalPayments]) {
    const key = r.studentId;
    const list = groups.get(key) ?? [];
    list.push(r);
    groups.set(key, list);
  }
  for (const old of db.coupons) {
    const key = old.studentId.trim().toUpperCase();
    let pass = passes.get(key);
    if (!pass) {
      let id = normalizeCode(old.id);
      if (!/^XEN-FOOD-\d{4,}$/.test(id) || ids.has(id))
        id = "XEN-FOOD-" + ++last;
      ids.add(id);
      pass = { ...old, studentId: key, id, used: {} };
      passes.set(key, pass);
    }
    for (const day of [1, 2] as const) {
      const stamp = old.used?.[day];
      if (stamp && (!pass.used[day] || stamp < pass.used[day]!))
        pass.used[day] = stamp;
    }
  }
  for (const [studentId, entries] of groups) {
    if (!passes.has(studentId))
      passes.set(studentId, {
        studentId,
        id: "XEN-FOOD-" + ++last,
        name: entries[0].captain,
        used: {},
        payment: "Pending",
        paymentVerified: false,
      });
  }
  for (const pass of passes.values()) {
    const entries = groups.get(pass.studentId);
    if (entries) pass.payment = paymentFor(entries);
    pass.paymentVerified = pass.payment === "Paid";
  }
  db.coupons = Array.from(passes.values());
  for (const scan of db.scans) scan.couponId = normalizeCode(scan.couponId);
}

// The QR alias derives from the permanent pass ID, not from a registration.
// Existing printed coupon codes therefore remain valid without a data rewrite.
export function qrId(coupon: Pick<FoodCoupon, "id">) {
  return normalizeCode(coupon.id).replace(/^XEN-FOOD-/, "XEN-QR-");
}
export function couponPayload(coupon: FoodCoupon) {
  return JSON.stringify({
    couponCode: coupon.id,
    enrollmentNo: coupon.studentId,
    uniqueQrId: qrId(coupon),
  });
}
export function resolveCoupon(
  coupons: FoodCoupon[],
  input: string,
): FoodCoupon | undefined {
  const raw = input.trim();
  if (!raw || raw.length > 512) return;
  if (raw.startsWith("{")) {
    try {
      const fields: Record<string, unknown> = JSON.parse(raw);
      const { couponCode, enrollmentNo, uniqueQrId } = fields;
      if (
        typeof couponCode !== "string" ||
        (enrollmentNo === undefined && uniqueQrId === undefined)
      )
        return;
      // Never fall back to a single identifier for an inconsistent structured QR.
      const pass = coupons.find((c) => c.id === normalizeCode(couponCode));
      if (!pass) return;
      if (
        enrollmentNo !== undefined &&
        (typeof enrollmentNo !== "string" ||
          pass.studentId !== enrollmentNo.trim().toUpperCase())
      )
        return;
      if (
        uniqueQrId !== undefined &&
        (typeof uniqueQrId !== "string" ||
          qrId(pass) !== uniqueQrId.trim().toUpperCase())
      )
        return;
      return pass;
    } catch {
      return;
    }
  }
  const key = normalizeCode(raw);
  return coupons.find(
    (c) => c.id === key || qrId(c) === key || c.studentId === key,
  );
}

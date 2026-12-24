import { upgrade } from "./migration";
import { demoAccounts, seed, SESSION_KEY, STORAGE_KEY } from "@/data/mockStore";
import type {
  Account,
  Action,
  AuthAction,
  Database,
  Snapshot,
} from "@/types/xenesis";
import { mutate, project } from "./events";

// Local demo adapter. Replace these async entry points with authenticated API requests.
function load(): Database {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    const db = JSON.parse(raw) as Database;
    if (db.schemaVersion === 3) return db;
    upgrade(db);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    return db;
  }
  const db = seed();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  return db;
}
const session = (db: Database) =>
  db.accounts.find((u) => u.id === sessionStorage.getItem(SESSION_KEY)) || null;
async function serial<T>(fn: () => Promise<T>): Promise<T> {
  return navigator.locks ? navigator.locks.request(STORAGE_KEY, fn) : fn();
}
export async function fetchSnapshot(): Promise<Snapshot> {
  const db = load();
  return project(db, session(db));
}
async function digest(id: string, password: string) {
  const data = new TextEncoder().encode(id + "|" + password);
  const bytes = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(bytes)).join("-");
}
export async function fetchPublicEvent() {
  const db = load();
  return project(db, null);
}
export async function authenticate(a: AuthAction): Promise<Snapshot> {
  return serial(async () => {
    const db = load();
    if (a.type === "logout") {
      sessionStorage.removeItem(SESSION_KEY);
      return project(db, null);
    }
    if (!db.settings.isSiteLive && a.type !== "adminLogin")
      throw new Error("Site access is paused.");
    let next: Account | undefined;
    if (a.type === "switch") {
      if (demoAccounts.some((u) => u.id === a.id))
        next = db.accounts.find((u) => u.id === a.id);
    } else if (a.type === "login" || a.type === "adminLogin") {
      const login = a.login.trim().toLowerCase();
      next = db.accounts.find(
        (u) => u.id.toLowerCase() === login || u.email === login,
      );
      if (
        !next ||
        (a.type === "adminLogin" && next.role !== "admin") ||
        (db.passwords[next.id]
          ? (await digest(next.id, a.password)) !== db.passwords[next.id]
          : a.password !== "xenesis26")
      )
        throw new Error("Check your account ID and password.");
    } else {
      const id = a.id.trim().toUpperCase(),
        email = a.email.toLowerCase().trim();
      if (
        !a.name.trim() ||
        !/^[A-Z0-9]{6,20}$/.test(id) ||
        a.password.length < 6
      )
        throw new Error(
          "Use your name, a 6–20 character enrollment number and at least 6 password characters.",
        );
      if (db.accounts.some((u) => u.id === id || u.email === email))
        throw new Error("This account already exists. Log in instead.");
      next = {
        id,
        email,
        department: a.department,
        name: a.name.trim(),
        role: "student",
      };
      db.accounts.push(next);
      db.passwords[id] = await digest(id, a.password);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    }
    if (!next) throw new Error("Account not found.");
    sessionStorage.setItem(SESSION_KEY, next.id);
    return project(db, next);
  });
}
export async function submitAction(action: Action) {
  return serial(async () => {
    const db = load(),
      user = session(db);
    const scan = mutate(db, user, action);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    return { data: project(db, user), scan };
  });
}

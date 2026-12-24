export const categories = ["Esports", "Indoor", "Outdoor", "Fun Zone"] as const;
export type Category = (typeof categories)[number];
export type Role = "student" | "admin" | "organizer" | "teacher";
export type Day = 1 | 2;
export type Payment = "Paid" | "Pending" | "Failed";
export type Method = "Online" | "Offline";
export type Status = "Confirmed" | "Pending";
export interface Account {
  id: string;
  name: string;
  role: Role;
  gameId?: string;
  email: string;
  department: string;
}
export interface Game {
  id: string;
  name: string;
  category: Category;
  minTeamSize: number;
  maxTeamSize: number;
  fee: number;
  venue: string;
  capacity: number;
  filled: number;
  registrationOpen: boolean;
  liveAnnouncement?: string;
  announcementActive: boolean;
  day: Day;
  time: string;
  rules: string[];
  art: string;
}
export interface Registration {
  phone?: string;
  paidAt?: string;
  id: string;
  gameId: string;
  studentId: string;
  captain: string;
  squad: string;
  players: string[];
  substitute: string;
  method: Method;
  payment: Payment;
  status: Status;
  date: string;
  amount: number;
}
export interface FoodCoupon {
  paymentVerified: boolean;
  id: string;
  studentId: string;
  name: string;
  payment: Payment;
  used: Partial<Record<Day, string>>;
}
export type Coupon = FoodCoupon;
export type Result =
  | "Valid scan"
  | "Already used"
  | "Pending payment"
  | "Invalid coupon";
export interface Scan {
  id: string;
  couponId: string;
  enrollmentNo?: string;
  payment?: Payment;
  name: string;
  day: Day;
  time: string;
  result: Result;
  previous?: string;
}
export interface Notice {
  id: string;
  title: string;
  body: string;
  date: string;
}
export interface Settings {
  isSiteLive: boolean;
  lockdownMessage: string;
  reopenAt?: string;
  date: string;
  contact: string;
  registrationOpen: boolean;
}
export type HistoricalPayment = Registration & { removedGame: string };
export interface Data {
  historicalPayments: HistoricalPayment[];
  accounts: Account[];
  games: Game[];
  registrations: Registration[];
  coupons: Coupon[];
  announcements: Notice[];
  scans: Scan[];
  settings: Settings;
}
export interface Database extends Data {
  schemaVersion: 3;
  passwords: Record<string, string>;
}
export interface Snapshot extends Data {
  user: Account | null;
}
export interface Entry {
  phone?: string;
  gameId: string;
  squad: string;
  players: string[];
  substitute: string;
  method: Method;
}
export type Action =
  | { type: "register"; entry: Entry }
  | { type: "verify" | "confirm" | "pay" | "toggle"; id: string }
  | { type: "scan"; input: string; day: Day }
  | {
      type: "addGame";
      game: Omit<
        Game,
        | "filled"
        | "registrationOpen"
        | "id"
        | "liveAnnouncement"
        | "announcementActive"
      >;
    }
  | { type: "removeGame"; id: string }
  | { type: "gameAlert"; id: string; message: string; active: boolean }
  | { type: "site"; live: boolean }
  | { type: "lockdown"; message: string; reopenAt?: string }
  | { type: "organizer"; name: string; gameId: string; email: string }
  | {
      type: "settings";
      settings: Pick<Settings, "date" | "contact" | "registrationOpen">;
    }
  | { type: "announce"; title: string; body: string };
export type AuthAction =
  | { type: "login"; login: string; password: string }
  | { type: "adminLogin"; login: string; password: string }
  | {
      type: "signup";
      name: string;
      id: string;
      email: string;
      password: string;
      department: string;
    }
  | { type: "switch"; id: string }
  | { type: "logout" };

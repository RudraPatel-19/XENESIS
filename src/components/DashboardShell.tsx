"use client";
import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  ChartColumn,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  FileSpreadsheet,
  Gamepad2,
  GraduationCap,
  LogOut,
  LucideIcon,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ScanLine,
  Settings,
  Shield,
  Ticket,
  Users,
  Wallet,
  X,
  LockKeyhole,
  ArrowLeftRight,
  House,
} from "lucide-react";
import { Role } from "@/types/xenesis";
import { Logo, Modal } from "./UI";
import { useStore } from "./Store";
import { DemoList } from "./Auth";
type NavItem = [string, string, LucideIcon];
const overview: NavItem = ["", "Overview", LayoutDashboard],
  analytics: NavItem = ["analytics", "Analytics", ChartColumn],
  reports: NavItem = ["reports", "Reports", FileSpreadsheet];
const menu: Record<Role, NavItem[]> = {
  admin: [
    overview,
    ["games", "Games", Gamepad2],
    ["students", "Students", GraduationCap],
    ["organizers", "Organizers", Shield],
    ["registrations", "Registrations", ClipboardList],
    ["payments", "Payments", Wallet],
    ["coupons", "Food Coupons", Ticket],
    ["qr-redemption", "QR Redemption", ScanLine],
    analytics,
    reports,
    ["settings", "Settings", Settings],
  ],
  student: [
    ["", "Dashboard", LayoutDashboard],
    ["games", "Browse Games", Gamepad2],
    ["registrations", "My Registrations", ClipboardList],
    ["coupons", "Food Coupons", Ticket],
  ],
  organizer: [overview, ["roster", "Roster", Users]],
  teacher: [
    overview,
    ["games", "Game Statistics", Gamepad2],
    ["registrations", "Registrations", ClipboardList],
    analytics,
    reports,
  ],
};
const labels = {
  student: "Student",
  admin: "Super Admin",
  teacher: "Faculty",
  organizer: "Organizer",
};
export function DashboardShell({
  role,
  children,
  standalone = false,
}: {
  role: Role;
  children: ReactNode;
  standalone?: boolean;
}) {
  const {
      data: { user, games, settings },
      auth,
    } = useStore(),
    path = usePathname().replace(/\/$/, "");
  const [small, setSmall] = useState(false),
    [drawer, setDrawer] = useState(false),
    [switching, setSwitch] = useState(false);
  useEffect(() => {
    setDrawer(false);
    setSwitch(false);
    window.scrollTo(0, 0);
  }, [path]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawer(false);
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  if (!user || role !== user.role)
    return (
      <main className="centerPage">
        <Logo />
        <LockKeyhole className="text-accent" size={42} />
        <h1>{labels[role]} access required</h1>
        <p>Select an authorized account to open this portal.</p>
        <DemoList only={role} destination={path} />
        {user && (
          <Link href={"/" + user.role} className="link">
            My portal
          </Link>
        )}
        <Link className="link" href="/login">
          Log in
        </Link>
      </main>
    );
  const scope =
    role === "organizer" ? (games[0]?.name ?? "Unassigned") + " • " : "";
  return (
    <div
      className={
        "dash " +
        (small ? "collapsed " : "") +
        (drawer ? "drawer " : "") +
        (standalone ? "standalone" : "")
      }
    >
      {drawer && (
        <button
          aria-label="Close navigation"
          className="scrim"
          onClick={() => setDrawer(false)}
        />
      )}
      {!standalone && (
        <aside>
          <div className="sideTop">
            <Logo />
            <button
              className="mobile iconbtn"
              aria-label="Close menu"
              onClick={() => setDrawer(false)}
            >
              <X />
            </button>
          </div>
          <div className="sideLabel">
            {scope}
            {labels[role]} portal
          </div>
          <nav>
            {menu[role].map(([slug, name, Icon]) => {
              const url = "/" + role + (slug ? "/" + slug : "");
              return (
                <Link
                  key={url}
                  className={path === url ? "selected" : ""}
                  title={name}
                  href={url}
                  onClick={() => setDrawer(false)}
                >
                  <Icon />
                  <span>{name}</span>
                </Link>
              );
            })}
          </nav>
          <div className="bottomNav">
            <Link title="Event home" href="/home">
              <House />
              <span>Event home</span>
            </Link>
            <button title="Log out" onClick={() => auth({ type: "logout" })}>
              <LogOut />
              <span>Log out</span>
            </button>
          </div>
        </aside>
      )}
      <div className="dashBody">
        <header className="dashTop">
          {standalone ? (
            <Link href="/admin" className="link">
              Admin portal
            </Link>
          ) : (
            <>
              <button
                aria-label="Open navigation"
                className="mobile iconbtn"
                onClick={() => setDrawer(true)}
              >
                <Menu />
              </button>
              <button
                aria-label="Toggle sidebar"
                className="desktop iconbtn"
                onClick={() => setSmall(!small)}
              >
                {small ? <PanelLeftOpen /> : <PanelLeftClose />}
              </button>
            </>
          )}
          <b className="portalTitle">
            {scope}
            {labels[role]}
          </b>
          {role === "teacher" && (
            <span className="badge violet">
              <LockKeyhole size={14} />
              Read only
            </span>
          )}
          {!settings.isSiteLive ? (
            <Link className="profile" href="/admin/settings">
              <LockKeyhole size={17} />
              Site offline
            </Link>
          ) : (
            <button
              className="profile"
              onClick={() => setSwitch(true)}
              aria-label="Switch demo portal"
            >
              <ArrowLeftRight size={16} />
              <span>Switch portal</span>
              <i>
                {user.name
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")}
              </i>
              <ChevronDown size={16} />
            </button>
          )}
        </header>
        <motion.main
          key={path + user.id}
          initial={{ opacity: 0.5, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="dashMain"
        >
          {role === "organizer" && !games.length ? (
            <div className="panel pad">
              <h1 className="panelTitle">No assigned game</h1>
              <p>
                Your previous game has been removed. Contact the event
                administrator.
              </p>
            </div>
          ) : (
            children
          )}
        </motion.main>
      </div>
      {switching && settings.isSiteLive && (
        <Modal
          title="Instant demo portal switcher"
          close={() => setSwitch(false)}
        >
          <DemoList onSelect={() => setSwitch(false)} />
        </Modal>
      )}
    </div>
  );
}
export function PageTitle({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <div className="pageTitle">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

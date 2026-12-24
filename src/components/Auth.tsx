"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  GraduationCap,
  ShieldCheck,
  UserRound,
  Eye,
  EyeOff,
  Gamepad2,
  IdCard,
  LockKeyhole,
  Landmark,
  LogIn,
  Zap,
  UserPlus,
} from "lucide-react";
import { demoAccounts, demoTitles, departments } from "@/data/mockStore";
import { Role } from "@/types/xenesis";
import { useStore } from "./Store";
import { fields, Logo } from "./UI";
export function DemoList({
  only,
  destination,
  onSelect,
}: {
  only?: Role;
  destination?: string;
  onSelect?: () => void;
}) {
  const { auth } = useStore();
  return (
    <div className="demoList">
      {demoAccounts.map((a, i) => {
        const Icon = {
          student: UserRound,
          organizer: Gamepad2,
          teacher: GraduationCap,
          admin: ShieldCheck,
        }[a.role];
        return only && only !== a.role ? null : (
          <button
            key={a.id}
            onClick={() => {
              onSelect?.();
              auth(
                { type: "switch", id: a.id },
                a.role === "student" || only ? destination : undefined,
              );
            }}
          >
            <Icon />
            <span>
              <b>{demoTitles[i]}</b>
              <small>
                {a.name} · {a.id}
              </small>
            </span>
          </button>
        );
      })}
    </div>
  );
}
function QuickAccess({ destination }: { destination?: string }) {
  const { auth } = useStore();
  return (
    <section className="quickAccess" aria-label="Instant demo portal switcher">
      <div className="quickHeading">
        <span />
        <Zap size={15} fill="currentColor" />
        Quick demo access
        <span />
      </div>
      <div className="quickRoles">
        {[0, 5, 6].map((i, j) => {
          const Icon = [UserRound, GraduationCap, ShieldCheck][j],
            a = demoAccounts[i];
          return (
            <button
              type="button"
              key={a.id}
              aria-label={demoTitles[i] + " · " + a.name}
              title={a.name + " · " + a.id}
              onClick={() =>
                auth(
                  { type: "switch", id: a.id },
                  i === 0 ? destination : undefined,
                )
              }
            >
              <Icon size={19} />
              {["Student", "Faculty", "Super Admin"][j]}
            </button>
          );
        })}
      </div>
      <div className="quickOrg">
        <span>Organizers</span>
        <div>
          {demoAccounts.slice(1, 5).map((a, i) => (
            <button
              type="button"
              key={a.id}
              aria-label={demoTitles[i + 1]}
              title={demoTitles[i + 1] + " · " + a.name}
              onClick={() => auth({ type: "switch", id: a.id })}
            >
              <i aria-hidden="true" />
              {["BGMI", "Free Fire", "Cricket", "Chess"][i]}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Auth({
  signup = false,
  adminOnly = false,
}: {
  signup?: boolean;
  adminOnly?: boolean;
}) {
  const { auth } = useStore();
  const [show, toggle] = useState(false),
    [game, setGame] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!adminOnly)
      setGame(new URLSearchParams(location.search).get("game") || "");
  }, [adminOnly]);
  const query = game ? "?game=" + encodeURIComponent(game) : "",
    destination = game ? "/student/" + query : undefined;
  return (
    <main className="authPage">
      <section
        className="authPoster"
        aria-label="Xenesis at LDRP-ITR, Gandhinagar"
      >
        <div className="campusIdentity">
          <Logo staticMark />
          <p>
            LDRP INSTITUTE OF TECHNOLOGY AND RESEARCH{" "}
            <span>• KSV UNIVERSITY, GANDHINAGAR</span>
          </p>
        </div>
        <div className="campusCaption">
          <h2>
            Play. Compete.
            <br />
            <em>Connect.</em>
          </h2>
        </div>
      </section>
      <section className="authPane">
        <div className="authContent">
          <div className="eyebrow">
            {adminOnly ? <ShieldCheck size={17} /> : <Landmark size={17} />}
            {adminOnly ? "Super Admin" : "Xenesis"} <i />{" "}
            {adminOnly ? "LDRP-ITR" : "Event portal"}
          </div>
          <h1>
            {signup
              ? "Create account"
              : adminOnly
                ? "Admin access"
                : "Welcome back"}
            <em>.</em>
          </h1>
          <p>
            {signup
              ? "Register for Xenesis with your student details."
              : adminOnly
                ? "Sign in with your Super Admin credentials."
                : "Log in to your Xenesis account."}
          </p>
          <form
            className="form authForm"
            onSubmit={async (e) => {
              const f = fields(e);
              setBusy(true);
              await auth(
                signup
                  ? {
                      type: "signup",
                      email: f("email"),
                      id: f("id"),
                      name: f("name"),
                      password: f("pass"),
                      department: f("department"),
                    }
                  : {
                      type: adminOnly ? "adminLogin" : "login",
                      login: f("id"),
                      password: f("pass"),
                    },
                destination,
              );
              setBusy(false);
            }}
          >
            {signup && (
              <label>
                Full name
                <input
                  name="name"
                  placeholder="Your full name"
                  autoComplete="name"
                  required
                  maxLength={65}
                />
              </label>
            )}
            <label>
              {signup
                ? "Enrollment number"
                : adminOnly
                  ? "Admin ID or email"
                  : "Enrollment number or email"}
              <div className="withIcon">
                <IdCard size={19} />
                <input
                  name="id"
                  placeholder={
                    signup
                      ? "22BECE30142"
                      : adminOnly
                        ? "Enter your admin ID or email"
                        : "Enrollment, ID or email"
                  }
                  autoComplete="username"
                  required
                  maxLength={90}
                />
              </div>
            </label>
            {signup && (
              <>
                <label>
                  College email
                  <input
                    name="email"
                    placeholder="name@college.edu"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={90}
                  />
                </label>
                <label>
                  Department
                  <select name="department">
                    {departments.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <label>
              Password
              <div className="withIcon">
                <LockKeyhole size={18} />
                <input
                  name="pass"
                  placeholder={
                    signup ? "6+ characters for demo" : "Enter your password"
                  }
                  type={show ? "text" : "password"}
                  autoComplete={signup ? "new-password" : "current-password"}
                  required
                  minLength={6}
                  maxLength={100}
                />
                <button
                  type="button"
                  aria-label={show ? "Hide password" : "Show password"}
                  onClick={() => toggle(!show)}
                >
                  {show ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </label>
            <button className="btn" disabled={busy}>
              {signup ? <UserPlus size={19} /> : <LogIn size={19} />}
              {busy ? "Please wait…" : signup ? "Create account" : "Log in"}
            </button>
          </form>
          {!adminOnly && (
            <>
              <p className="join">
                {signup ? "Already registered?" : "New to Xenesis?"}{" "}
                <Link
                  className="link"
                  href={(signup ? "/login/" : "/register/") + query}
                >
                  {signup ? "Log in" : "Register now"}
                </Link>
              </p>
              <QuickAccess destination={destination} />
            </>
          )}
        </div>
      </section>
    </main>
  );
}

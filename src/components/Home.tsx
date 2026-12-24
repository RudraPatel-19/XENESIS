"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  MapPin,
  Menu,
  Plus,
  Minus,
  Trophy,
  UserRound,
  Users,
  X,
  Ticket,
  Mail,
  GraduationCap,
  IdCard,
  LockKeyhole,
  Eye,
  EyeOff,
  Zap,
  ShieldCheck,
} from "lucide-react";
import { categories, Day } from "@/types/xenesis";
import { demoAccounts } from "@/data/mockStore";
import {
  deadline,
  eventStart,
  dayDate,
  range,
  shortDate,
} from "@/services/events";
import {
  GameAlert,
  Availability,
  Catalog,
  GameModal,
  categoryIcons,
  SectionTitle,
  Tab,
} from "./Games";
import { Count, Feed, Logo } from "./UI";
import { useStore } from "./Store";

const nav = [
  "Home",
  "About",
  "Games",
  "Tournaments",
  "Schedule",
  "Leaderboard",
  "Results",
  "FAQ",
  "Contact",
];
function Navbar() {
  const [drawer, set] = useState(false),
    [active, activate] = useState("Home");
  const {
    data: { user },
  } = useStore();
  useEffect(() => {
    function scroll() {
      let current = "Home";
      nav.forEach((n) => {
        if (
          (document.getElementById(n.toLowerCase())?.getBoundingClientRect()
            .top ?? Infinity) < 170
        )
          current = n;
      });
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4
      )
        current = "Contact";
      activate(current);
    }
    scroll();
    window.addEventListener("scroll", scroll);
    const hash = location.hash.slice(1);
    if (hash)
      requestAnimationFrame(() =>
        document.getElementById(hash)?.scrollIntoView(),
      );
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  return (
    <header className="navbar">
      <div className="wrap">
        <Logo />
        <nav className={drawer ? "visible" : ""}>
          {nav.map((n) => (
            <a
              className={active === n ? "active" : ""}
              key={n}
              onClick={() => set(false)}
              href={"#" + n.toLowerCase()}
            >
              {n}
            </a>
          ))}
        </nav>
        <Link href={user ? "/" + user.role : "/login"} className="btn navLogin">
          <UserRound size={17} />
          {user ? "My Portal" : "Login"}
        </Link>
        <button
          className="navMenu"
          aria-expanded={drawer}
          aria-label="Navigation"
          onClick={() => set(!drawer)}
        >
          {drawer ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
function Countdown({ date }: { date: string }) {
  const [now, tick] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const seconds = Math.max(0, Math.floor((eventStart(date) - now) / 1000));
  return (
    <div className="eventMeta">
      <div className="dateBadge">
        <CalendarDays />
        <div>
          <span>Event dates</span>
          <b>{range(date)}</b>
        </div>
      </div>
      {seconds ? (
        <div className="timer" aria-label="Countdown to Xenesis">
          {[
            Math.floor(seconds / 86400),
            Math.floor(seconds / 3600) % 24,
            Math.floor(seconds / 60) % 60,
            seconds % 60,
          ].map((v, i) => (
            <div key={i}>
              <b>{String(v).padStart(2, "0")}</b>
              <span>{["Days", "Hrs", "Min", "Sec"][i]}</span>
            </div>
          ))}
        </div>
      ) : (
        <b>
          {now < eventStart(date) + 38 * 3600000
            ? "Event live"
            : "Event complete"}
        </b>
      )}
    </div>
  );
}
const slides = ["arena", "banner0", "banner1"];
function Hero() {
  const {
    data: { user, settings },
    auth,
  } = useStore();
  const [slide, setSlide] = useState(0);
  const [showPass, setShowPass] = useState(false);
  const [loginId, setLoginId] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <section id="home" className={"hero slide" + slide}>
      <AnimatePresence initial={false}>
        <motion.div
          key={slide}
          className="heroArt"
          style={{ backgroundImage: "url(/art/" + slides[slide] + ".webp)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
        />
      </AnimatePresence>
      <div className="wrap heroInner">
        <div className="heroSplit">
          <div>
            <div className="college">
              <GraduationCap size={19} />
              LDRP Institute of Technology and Research <i /> Gandhinagar
            </div>
            <h1 style={{ fontSize: "clamp(4.5rem, 6.8vw, 8.5rem)", margin: "18px 0 0 -0.015em" }}>
              XENESIS
            </h1>
            <h2 style={{ color: "#ff8c40", letterSpacing: "0.18em", marginTop: "8px" }}>
              WHERE CHAMPIONS ARE CREATED.
            </h2>
            <p style={{ marginTop: "12px" }}>
              Compete. Connect. Conquer. Experience the next generation of campus esports across LDRP-ITR.
            </p>
            <div className="heroBtns">
              <Link
                href={user?.role === "student" ? "/student/games" : "/register"}
                className="btn primary"
              >
                <Trophy size={19} />
                Explore Tournaments
              </Link>
              <a href="#games" className="btn secondary">
                <Gamepad2 size={21} />
                Explore Games
              </a>
            </div>
            <Countdown date={settings.date} />
          </div>

          <div className="heroLoginCard">
            <h3>
              Welcome <span style={{ background: "linear-gradient(135deg, #a78bfa 0%, #f97316 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Back!</span>
            </h3>
            <p>Log in to your XENESIS account</p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                await auth({ type: "login", login: loginId, password: loginPass });
                setBusy(false);
              }}
            >
              <label>
                Enrollment, ID or email
                <div className="inputWithIcon">
                  <IdCard size={18} />
                  <input
                    type="text"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="22BECE30142 or email"
                    required
                  />
                </div>
              </label>
              <label>
                Password
                <div className="inputWithIcon">
                  <LockKeyhole size={18} />
                  <input
                    type={showPass ? "text" : "password"}
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    className="eyeBtn"
                    onClick={() => setShowPass(!showPass)}
                    aria-label="Toggle password visibility"
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>
              <button type="submit" disabled={busy}>
                {busy ? "Signing in..." : "Log In →"}
              </button>
            </form>
            <div style={{ marginTop: "14px", textAlign: "center", fontSize: "0.83rem" }}>
              <span style={{ color: "#9ca3af" }}>New to XENESIS? </span>
              <Link href="/register" style={{ color: "#ff8c40", fontWeight: "650" }}>
                Register now →
              </Link>
            </div>

            </div>
        </div>

        <div className="slides" style={{ position: "relative", marginTop: "30px", justifyContent: "flex-end" }}>
          <div className="indicators">
            {slides.map((s, i) => (
              <button
                key={s}
                aria-label={"Show slide " + (i + 1)}
                aria-pressed={slide === i}
                onClick={() => setSlide(i)}
              />
            ))}
          </div>
          <button
            aria-label="Previous slide"
            className="iconbtn"
            onClick={() => setSlide((slide + 2) % 3)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Next slide"
            className="iconbtn"
            onClick={() => setSlide((slide + 1) % 3)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
    </section>
  );
}
function Schedule() {
  const {
    data: { games, settings },
  } = useStore();
  const [day, set] = useState<Day>(1);
  const entries = [
    {
      time: "08:00",
      name: day === 1 ? "Opening & check-in" : "Day 2 check-in",
      venue: "Main Auditorium",
    },
    ...games.filter((g) => g.day === day),
    { time: "12:00", name: "Lunch • QR collection", venue: "Central Lawn" },
    {
      time: "17:30",
      name:
        day === 1 ? "Results & Day 2 briefing" : "Awards & closing ceremony",
      venue: "Main Auditorium",
    },
  ].sort((a, b) => a.time.localeCompare(b.time));
  return (
    <section id="schedule" className="homeBlock wrap">
      <div className="splitHeading">
        <SectionTitle first="Event" accent="Schedule" />
        <div className="tabs">
          {([1, 2] as const).map((d) => (
            <button key={d} onClick={() => set(d)} aria-pressed={day === d}>
              Day {d} · {shortDate(dayDate(settings.date, d)).slice(0, -5)}
            </button>
          ))}
        </div>
      </div>
      <div className="schedule panel">
        {entries.map((e) => (
          <article key={e.time + e.name}>
            <b>{e.time} IST</b>
            <strong>{e.name}</strong>
            <span>
              <MapPin size={15} />
              {e.venue}
            </span>
          </article>
        ))}
      </div>
    </section>
  );
}
function FAQ() {
  const [active, set] = useState(-1);
  const {
    data: { settings },
  } = useStore();
  const faq = [
    [
      "How do I register?",
      "Create a student account with your enrollment number. Open Browse Games, choose a game, then confirm your team and payment method.",
    ],
    [
      "Can I play more than one game?",
      "Yes. Check the schedule for timing conflicts before you register. Each entry has its own fee.",
    ],
    [
      "Who registers a squad?",
      "The captain signs in and enters each player’s name. The fee is for the full squad. You can also list a substitute.",
    ],
    [
      "When does registration close?",
      "Entries close at 11:59 PM IST on " +
        shortDate(new Date(deadline(settings.date)).toISOString()) +
        ", or earlier if the slots fill up.",
    ],
    [
      "How do food coupons work?",
      "One verified payment unlocks your personal QR pass. Show it at the food counter once per day. Bring your college ID.",
    ],
    [
      "How do I pay offline?",
      "Choose offline payment, then take your registration ID to the campus desk. Your portal updates when the admin verifies payment.",
    ],
  ];
  return (
    <div className="faq">
      {faq.map(([q, a], i) => (
        <article key={q}>
          <button
            onClick={() => set(active === i ? -1 : i)}
            aria-expanded={active === i}
          >
            {q}
            {active === i ? <Minus /> : <Plus />}
          </button>
          {active === i && <p>{a}</p>}
        </article>
      ))}
    </div>
  );
}
export default function Home() {
  const {
    data: { games, settings, user },
  } = useStore();
  const [tab, setTab] = useState<Tab>("All"),
    [chosenId, set] = useState<string>();
  const chosen = games.find((g) => g.id === chosenId);
  const featured = games.filter((g) =>
    ["bgmi", "free-fire", "cricket"].includes(g.id),
  );
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Catalog category={tab} onCategory={setTab} />
        <div className="band">
          <section id="about" className="wrap homeBlock about">
            <div>
              <div className="eyebrow">Play. Compete. Connect.</div>
              <SectionTitle first="About" accent="Xenesis" />
              <p>
                For two days, LDRP-ITR turns its labs, halls and playing fields
                into a campus tournament. Bring your squad to the esports arena,
                face a new opponent across the chessboard or join a challenge on
                the central lawn.
              </p>
            </div>
            <div className="highlights" aria-label="Event highlights">
              {(
                [
                  [games.length, "Games"],
                  [2, "Event days"],
                  [categories.length, "Categories"],
                  [new Set(games.map((g) => g.venue)).size, "Venues"],
                ] as const
              ).map(([v, t]) => (
                <div key={t}>
                  <Count n={v} />
                  <small>{t}</small>
                </div>
              ))}
            </div>
          </section>
        </div>
        <section id="tournaments" className="homeBlock wrap">
          <SectionTitle first="Featured" accent="Tournaments" />
          <div className="featureGrid">
            {featured.map((g) => (
              <button
                key={g.id}
                onClick={() => set(g.id)}
                style={{
                  backgroundImage:
                    "linear-gradient(transparent 10%,#060917 100%),url(" +
                    g.art +
                    ")",
                }}
              >
                <span>
                  Day {g.day} · {g.time} IST
                </span>
                <strong>{g.name}</strong>
                <GameAlert game={g} />
                <Availability game={g} />
              </button>
            ))}
          </div>
          {chosen && <GameModal game={chosen} close={() => set(undefined)} />}
          <h3 className="text-xl font-bold mt-10 mb-4">Gaming categories</h3>
          <div className="categoryGrid">
            {categories.map((c) => {
              const Icon = categoryIcons[c];
              return (
                <a
                  href="#games"
                  key={c}
                  className="panel"
                  onClick={() => setTab(c)}
                >
                  <Icon />
                  <span>{c}</span>
                  <small>
                    {games.filter((g) => g.category === c).length} games
                  </small>
                </a>
              );
            })}
          </div>
        </section>
        <Schedule />
        <div className="band">
          <section className="homeBlock wrap">
            <SectionTitle first="Why" accent="Participate?" />
            <div className="featureGrid why">
              {[
                [
                  Trophy,
                  "Compete on campus",
                  "Test your skills in a live tournament with your classmates cheering you on.",
                ],
                [
                  Users,
                  "Build a squad",
                  "Pick your players, name your squad and keep everyone on the same roster.",
                ],
                [
                  Ticket,
                  "Get a two-day pass",
                  "A verified entry unlocks your personal QR food ticket for both event days.",
                ],
              ].map(([Icon, h, p], i) => {
                const Symbol = Icon as typeof Ticket;
                return (
                  <article key={i}>
                    <Symbol />
                    <h3>{String(h)}</h3>
                    <p>{String(p)}</p>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
        <section id="results" className="wrap homeBlock news">
          <div id="leaderboard">
            <SectionTitle first="Live" accent="Announcements" />
            <Feed />
          </div>
          <div id="faq">
            <SectionTitle first="Event" accent="FAQ" />
            <FAQ />
          </div>
        </section>
        <section id="contact" className="wrap homeBlock">
          <SectionTitle first="Contact" accent="& Venue" />
          <div className="contact panel">
            <div>
              <MapPin />
              <b>LDRP Institute of Technology and Research</b>
              <p>Sector 15, Gandhinagar, Gujarat, India</p>
            </div>
            <a className="link" href={"mailto:" + settings.contact}>
              <Mail size={18} />
              {settings.contact}
            </a>
            <a
              className="btn secondary"
              href="https://www.google.com/maps/search/?api=1&query=LDRP+Institute+of+Technology+and+Research+Gandhinagar"
              target="_blank"
              rel="noreferrer"
            >
              Campus map
            </a>
          </div>
        </section>
      </main>
      <footer>
        <div className="wrap">
          <div>
            <Logo />
            <p>PLAY. COMPETE. CONNECT.</p>
          </div>
          <div>
            <b>Event</b>
            <a href="#about">About</a>
            <a href="#games">Games</a>
            <a href="#schedule">Schedule</a>
          </div>
          <div>
            <b>Participants</b>
            <Link
              href={user?.role === "student" ? "/student/games" : "/register"}
            >
              Register
            </Link>
            <Link href="/student">Student portal</Link>
            <Link href="/student/coupons">Food coupons</Link>
          </div>
          <div>
            <b>Staff</b>
            <Link href="/login">Portal switcher</Link>
            <Link href="/scanner">Food scanner</Link>
            <Link href="/teacher">Faculty</Link>
          </div>
        </div>
        <small className="wrap">
          XENESIS 2026 · LDRP-ITR, Gandhinagar · Demo event and payment data
        </small>
      </footer>
    </>
  );
}

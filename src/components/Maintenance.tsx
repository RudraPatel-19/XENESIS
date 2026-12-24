"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock3, Wrench } from "lucide-react";
import { Settings } from "@/types/xenesis";
import { Logo } from "./UI";
import { shortDate } from "@/services/events";

export function Reopening({ at: local }: { at: string }) {
  const at = local + ":00+05:30";
  const [now, tick] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const remaining = Math.max(0, Math.ceil((Date.parse(at) - now) / 1000));
  const clock = [
    Math.floor(remaining / 3600),
    Math.floor(remaining / 60) % 60,
    remaining % 60,
  ]
    .map((i) => String(i).padStart(2, "0"))
    .join(":");
  const time = new Date(at).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
  return (
    <div className="reopening">
      <Clock3 size={17} />
      <span>
        {remaining
          ? "Expected reopening · " + shortDate(at) + " · " + time + " IST"
          : "Reopening update pending"}
      </span>
      {remaining > 0 && <b>{clock}</b>}
    </div>
  );
}
export function Maintenance({ settings }: { settings: Settings }) {
  const router = useRouter();
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        router.push("/admin-access");
      }
    };
    window.addEventListener("keydown", shortcut, true);
    return () => window.removeEventListener("keydown", shortcut, true);
  }, [router]);
  return (
    <main className="maintenance">
      <div className="wrap">
        <Logo staticMark />
        <section>
          <div className="eyebrow">
            <Wrench size={17} />
            Scheduled maintenance
          </div>
          <h1>
            ARENA <em>OFFLINE.</em>
          </h1>
          <p role="status">
            {settings.lockdownMessage ||
              "Xenesis is temporarily unavailable. Please check back soon."}
          </p>
          {settings.reopenAt && <Reopening at={settings.reopenAt} />}
        </section>
        <small>LDRP-ITR · Gandhinagar</small>
      </div>
    </main>
  );
}

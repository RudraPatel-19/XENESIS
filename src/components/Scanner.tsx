"use client";
import { useEffect, useRef, useState } from "react";
import {
  Ban,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock3,
  Keyboard,
  ScanLine,
  TriangleAlert,
} from "lucide-react";
import { Day, Scan } from "@/types/xenesis";
import { timestamp } from "@/services/events";
import { useStore } from "./Store";
import { PageTitle } from "./DashboardShell";
import { Empty, StatusBadge } from "./UI";
export function Scanner() {
  const {
    data: { coupons, scans },
    run,
  } = useStore();
  const [day, setDay] = useState<Day>(1),
    [input, set] = useState(""),
    [feedback, show] = useState<Scan>();
  const [active, on] = useState(false),
    [cameraError, error] = useState(""),
    [pending, wait] = useState(false);
  const video = useRef<HTMLVideoElement>(null),
    busy = useRef(false);
  const valid = coupons.find((c) => c.paymentVerified && !c.used[day]),
    used = coupons.find((c) => c.used[day]),
    unpaid = coupons.find((c) => !c.paymentVerified);
  async function scan(code: string) {
    if (busy.current || !code.trim()) return;
    busy.current = true;
    wait(true);
    const s = await run({ type: "scan", day, input: code.trim() });
    if (typeof s !== "boolean") {
      show(s);
      set("");
    }
    busy.current = false;
    wait(false);
  }
  const scanFn = useRef(scan);
  scanFn.current = scan;
  useEffect(() => {
    if (!active) return;
    let stream: MediaStream | undefined,
      cancelled = false,
      timer: number;
    const el = video.current!;
    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw Error();
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 960 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        el.srcObject = stream;
        await el.play();
        const { default: decode } = await import("jsqr");
        if (cancelled) return;
        const canvas = document.createElement("canvas"),
          ctx = canvas.getContext("2d", { willReadFrequently: true })!;
        timer = window.setInterval(() => {
          if (el.readyState < 2 || !el.videoWidth || busy.current) return;
          canvas.width = Math.min(800, el.videoWidth);
          canvas.height = (canvas.width * el.videoHeight) / el.videoWidth;
          ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
          const qr = decode(
            ctx.getImageData(0, 0, canvas.width, canvas.height).data,
            canvas.width,
            canvas.height,
            { inversionAttempts: "dontInvert" },
          );
          if (qr?.data) {
            clearInterval(timer);
            on(false);
            scanFn.current(qr.data);
          }
        }, 250);
      } catch {
        if (!cancelled) {
          error(
            "Camera unavailable. Allow camera access in site settings, or use the manual lookup below.",
          );
          on(false);
        }
      }
    }
    start();
    return () => {
      cancelled = true;
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
      el.srcObject = null;
    };
  }, [active]);
  const Icon = feedback
    ? {
        "Valid scan": CheckCircle2,
        "Already used": Ban,
        "Pending payment": Clock3,
        "Invalid coupon": TriangleAlert,
      }[feedback.result]
    : ScanLine;
  return (
    <div className="scanner">
      <PageTitle
        title="QR redemption"
        subtitle="Food counter · Scan once per student, per day."
      />
      <div className="scanGrid">
        <div className="panel pad space-y-4">
          <div className="tabs">
            {([1, 2] as const).map((d) => (
              <button
                key={d}
                aria-pressed={d === day}
                disabled={pending}
                onClick={() => {
                  setDay(d);
                  show(undefined);
                }}
              >
                Day {d}
              </button>
            ))}
          </div>
          {feedback ? (
            <article
              aria-live="polite"
              className={
                "feedback " +
                {
                  "Valid scan": "green",
                  "Already used": "red",
                  "Pending payment": "amber",
                  "Invalid coupon": "invalid",
                }[feedback.result]
              }
            >
              <Icon size={42} />
              <h2>{feedback.result}</h2>
              <b>{feedback.name}</b>
              <span>
                {feedback.couponId} · Day {feedback.day}
              </span>
              {feedback.enrollmentNo && (
                <small>
                  {feedback.enrollmentNo} · Payment{" "}
                  {feedback.payment === "Paid"
                    ? "verified"
                    : feedback.payment?.toLowerCase()}
                </small>
              )}
              <p>
                {feedback.previous
                  ? "Redeemed " + timestamp(feedback.previous) + " IST"
                  : feedback.result === "Valid scan"
                    ? "Meal recorded. Issue lunch now."
                    : feedback.result === "Pending payment"
                      ? "Payment must be verified before collection."
                      : "Check the coupon, QR ID or enrollment number."}
              </p>
              <button
                className="btn small secondary"
                onClick={() => show(undefined)}
              >
                Next scan
              </button>
            </article>
          ) : (
            <div className="camera">
              <video ref={video} autoPlay playsInline muted />
              <div className="frame" />
              {!active && <ScanLine size={50} />}
            </div>
          )}
          <button
            className="btn w-full"
            onClick={() => {
              error("");
              show(undefined);
              on(!active);
            }}
          >
            {active ? <CameraOff size={18} /> : <Camera size={18} />}
            {active ? "Stop camera" : "Start camera"}
          </button>
          <p className={"text-sm " + (cameraError ? "text-amber-300" : "")}>
            {cameraError ||
              "Allow camera access when prompted. Center the QR inside the frame. A scan redeems an eligible meal automatically."}
          </p>
          <form
            className="form manualScan"
            onSubmit={(e) => {
              e.preventDefault();
              on(false);
              scan(input);
            }}
          >
            <h2>
              <Keyboard size={18} />
              Manual lookup
            </h2>
            <label>
              Coupon ID, QR ID or enrollment number
              <input
                value={input}
                maxLength={512}
                autoComplete="off"
                spellCheck={false}
                autoCapitalize="characters"
                onChange={(e) => set(e.target.value)}
                placeholder="XEN-FOOD-5001 or 22BECE30142"
                required
              />
            </label>
            <small>
              You can also enter the QR ID shown below the student’s code.
            </small>
            <button
              className="btn secondary"
              disabled={pending || !input.trim()}
            >
              {pending ? "Checking…" : "Check & redeem · Day " + day}
            </button>
          </form>
          <small className="block">Quick tests · Tap to scan</small>
          <div className="samples">
            {[
              ["Valid", valid?.id],
              ["Used", used?.id],
              ["Unpaid", unpaid?.id],
              ["Invalid", "XEN-FOOD-0000"],
            ].map(
              ([name, code]) =>
                code && (
                  <button
                    key={name}
                    disabled={pending}
                    title={code}
                    onClick={() => {
                      on(false);
                      scan(code);
                    }}
                  >
                    {name} · {code.slice(-4)}
                  </button>
                ),
            )}
          </div>
        </div>
        <div className="panel pad history">
          <h2 className="panelTitle">Recent scans</h2>
          {scans.length ? (
            scans.slice(0, 10).map((s) => (
              <div className="scanRow" key={s.id}>
                <div>
                  <b>{s.name}</b>
                  <small>
                    {s.couponId} · Day {s.day}
                  </small>
                  <small>{timestamp(s.time)} IST</small>
                </div>
                <StatusBadge value={s.result} />
              </div>
            ))
          ) : (
            <Empty title="No scans yet" text="Results will appear here." />
          )}
        </div>
      </div>
    </div>
  );
}

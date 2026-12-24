"use client";
import { useState } from "react";
import {
  Bell,
  BellOff,
  ImageIcon,
  LockKeyhole,
  Radio,
  Trash2,
  ShieldCheck,
  X,
  Check,
} from "lucide-react";
import { categories, Category, Day, Game } from "@/types/xenesis";
import { fields, Modal } from "./UI";
import { useStore } from "./Store";
import { validArt } from "@/services/events";
import { Reopening } from "./Maintenance";

export function Toggle({
  label,
  active,
  change,
}: {
  label: string;
  active: boolean;
  change: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      className="switch"
      aria-label={label}
      aria-checked={active}
      title={label}
      onClick={change}
    >
      <i>{active ? <Check size={12} /> : <X size={12} />}</i>
    </button>
  );
}

export function LockdownControls() {
  const {
    data: { settings: s },
    run,
  } = useStore();
  const [busy, setBusy] = useState(false);
  const live = s.isSiteLive;
  const Icon = live ? ShieldCheck : LockKeyhole;
  return (
    <section className="panel lockdown">
      <div className="lockTop">
        <span className={"lockIcon " + (live ? "green" : "amber")}>
          <Icon />
        </span>
        <div>
          <h2 className="panelTitle">Site lockdown</h2>
          <p>
            {live
              ? "All portals are online."
              : "Maintenance is active. Only Super Admin has access."}
          </p>
        </div>
        <div className="lockSwitch">
          <b>{live ? "Site live" : "Site offline"}</b>
          <Toggle
            label={live ? "Turn website off" : "Turn website on"}
            active={live}
            change={async () => {
              if (busy) return;
              setBusy(true);
              await run(
                { type: "site", live: !live },
                live
                  ? "Site locked. Maintenance screen is active."
                  : "Website is live.",
              );
              setBusy(false);
            }}
          />
        </div>
      </div>
      <form
        key={JSON.stringify([s.lockdownMessage, s.reopenAt])}
        className="form"
        onSubmit={async (e) => {
          const f = fields(e),
            at = f("at");
          await run(
            {
              type: "lockdown",
              message: f("message"),
              reopenAt: at || undefined,
            },
            "Maintenance message saved",
          );
        }}
      >
        <label>
          Maintenance announcement
          <textarea
            rows={3}
            name="message"
            maxLength={500}
            placeholder="Website will open at 8:00 PM tonight. Get your squads ready!"
            defaultValue={s.lockdownMessage}
          />
        </label>
        <div className="lockTime">
          <label>
            Expected reopening (IST) · Optional
            <input
              name="at"
              type="datetime-local"
              defaultValue={s.reopenAt?.slice(0, 16)}
              min="2020-01-01T00:00"
              max="2099-12-31T23:59"
            />
          </label>
          <small>
            Display a countdown. Use the switch to reopen the site manually.
          </small>
        </div>
        <div className="lockActions">
          <button className="btn">
            <Radio size={17} />
            Save announcement
          </button>
          {(s.lockdownMessage || s.reopenAt) && (
            <button
              type="button"
              className="danger btn secondary"
              onClick={() =>
                run(
                  { type: "lockdown", message: "" },
                  "Maintenance announcement deleted",
                )
              }
            >
              <Trash2 size={16} />
              Delete announcement
            </button>
          )}
        </div>
      </form>
      {s.reopenAt && <Reopening at={s.reopenAt} />}
      <small className="recovery">
        <LockKeyhole size={15} />
        For recovery, sign in at /admin-access with your Super Admin
        credentials. Ctrl + Shift + A opens it from maintenance.
      </small>
    </section>
  );
}

export function CreateGame({ close }: { close: () => void }) {
  const { run } = useStore();
  const [art, setArt] = useState("/art/game0.webp"),
    [url, setUrl] = useState("");
  const selected = art === "custom" ? url.trim() : art;
  return (
    <Modal wide title="Add game" close={close}>
      <form
        className="form"
        onSubmit={async (e) => {
          const f = fields(e);
          if (
            await run(
              {
                type: "addGame",
                game: {
                  name: f("name"),
                  category: f("category") as Category,
                  minTeamSize: +f("min"),
                  maxTeamSize: +f("max"),
                  capacity: +f("capacity"),
                  fee: +f("fee"),
                  venue: f("venue"),
                  time: f("time"),
                  day: +f("day") as Day,
                  rules: f("rules")
                    .split("\n")
                    .map((r) => r.trim())
                    .filter(Boolean),
                  art: selected,
                },
              },
              "Game added to catalogue and schedule",
            )
          )
            close();
        }}
      >
        <div className="formGrid">
          <label>
            Game title
            <input
              name="name"
              required
              maxLength={40}
              placeholder="Tournament name"
            />
          </label>
          <label>
            Category
            <select name="category">
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Minimum team size
            <input
              name="min"
              type="number"
              required
              min={1}
              max={12}
              defaultValue={1}
            />
          </label>
          <label>
            Maximum team size
            <input
              name="max"
              type="number"
              required
              min={1}
              max={12}
              defaultValue={1}
            />
          </label>
          <label>
            Max slots
            <input
              name="capacity"
              type="number"
              required
              min={1}
              max={10000}
              defaultValue={32}
            />
          </label>
          <label>
            Entry fee (₹)
            <input
              name="fee"
              type="number"
              required
              defaultValue={50}
              min={0}
              max={50000}
            />
          </label>
          <label>
            Event day
            <select name="day">
              <option value="1">Day 1</option>
              <option value="2">Day 2</option>
            </select>
          </label>
          <label>
            Start time (IST)
            <input name="time" type="time" required defaultValue="10:00" />
          </label>
          <label>
            Venue
            <input
              name="venue"
              placeholder="Building, room or ground"
              required
              maxLength={50}
            />
          </label>
          <label>
            Thumbnail
            <select value={art} onChange={(e) => setArt(e.target.value)}>
              {Array.from({ length: 24 }, (_, i) => (
                <option key={i} value={"/art/game" + i + ".webp"}>
                  game{i}.webp
                </option>
              ))}
              <option value="custom">Custom image URL</option>
            </select>
          </label>
        </div>
        {art === "custom" ? (
          <div className="customArt">
            <label>
              Custom image URL
              <input
                name="url"
                value={url}
                placeholder="https://…"
                pattern="https://.+"
                title="Use an HTTPS thumbnail URL"
                type="url"
                required
                maxLength={2048}
                onChange={(e) => setUrl(e.target.value)}
              />
            </label>
            {validArt(selected) ? (
              <img
                key={selected}
                referrerPolicy="no-referrer"
                src={selected}
                alt="Thumbnail preview"
                onError={(e) => {
                  e.currentTarget.alt = "Preview unavailable";
                }}
              />
            ) : (
              <ImageIcon />
            )}
          </div>
        ) : (
          <div className="artPicker" aria-label="Thumbnail gallery">
            {Array.from({ length: 24 }, (_, i) => {
              const src = "/art/game" + i + ".webp";
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setArt(src)}
                  aria-pressed={art === src}
                  title={src}
                  aria-label={src}
                >
                  <img alt="" src={src} />
                </button>
              );
            })}
          </div>
        )}
        <label>
          Rules · one per line
          <textarea name="rules" maxLength={1000} required rows={2} />
        </label>
        <button className="btn">Add game</button>
      </form>
    </Modal>
  );
}
export function GameControl({
  game: g,
  mode,
  close,
}: {
  game: Game;
  mode: "alert" | "delete";
  close: () => void;
}) {
  const { run, data } = useStore();
  const [message, setMessage] = useState(g.liveAnnouncement || "");
  if (mode === "delete")
    return (
      <Modal title={"Delete " + g.name + "?"} close={close}>
        <div className="space-y-4">
          <p>
            The game will be permanently removed from the catalogue, schedule
            and active rosters. This cannot be undone.
          </p>
          <div className="impact">
            {g.filled} entries will leave the active roster.{" "}
            {
              data.accounts.filter(
                (a) => a.role === "organizer" && a.gameId === g.id,
              ).length
            }{" "}
            organizers will lose this assignment. Payment history, existing food
            passes and redemption times will stay on file.
          </div>
          <div className="lockActions">
            <button className="btn secondary" onClick={close}>
              Cancel
            </button>
            <button
              className="btn remove"
              onClick={async () => {
                if (
                  await run(
                    { type: "removeGame", id: g.id },
                    g.name + " deleted",
                  )
                )
                  close();
              }}
            >
              <Trash2 size={17} />
              Delete game
            </button>
          </div>
        </div>
      </Modal>
    );
  async function save(active: boolean) {
    if (
      await run(
        { type: "gameAlert", id: g.id, message, active },
        active ? "Announcement published" : "Announcement disabled",
      )
    )
      close();
  }
  return (
    <Modal title={"Announcement · " + g.name} close={close}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          save(true);
        }}
      >
        <p>
          {g.venue} · Day {g.day} · {g.time} IST
        </p>
        <p>
          {g.filled}/{g.capacity} slots ·{" "}
          {
            data.registrations.filter(
              (r) => r.gameId === g.id && r.status === "Confirmed",
            ).length
          }{" "}
          confirmed
        </p>
        <label>
          Live game announcement
          <textarea
            rows={4}
            maxLength={180}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Slots almost full — 2 spots left!"
            required
          />
        </label>
        <small>
          {message.length}/180 · Shown on the game card and registration screen.
          Registration availability is controlled separately.
        </small>
        <div className="lockActions">
          <button className="btn" disabled={!message.trim()}>
            <Bell size={17} />
            {g.announcementActive
              ? "Update announcement"
              : "Publish announcement"}
          </button>
          {g.announcementActive && (
            <button
              type="button"
              className="btn secondary"
              onClick={() => save(false)}
            >
              <BellOff size={17} />
              Turn off
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
}

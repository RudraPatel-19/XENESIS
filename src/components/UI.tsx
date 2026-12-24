"use client";
import {
  FormEvent,
  ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { animate, motion, useInView } from "framer-motion";
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Inbox,
  LucideIcon,
  Search,
  X,
  Radio,
} from "lucide-react";
import { useStore } from "./Store";
import { timestamp } from "@/services/events";

export function Logo({ staticMark = false }: { staticMark?: boolean } = {}) {
  const mark = (
    <>
      <svg
        width="46"
        height="38"
        viewBox="0 0 48 40"
        fill="currentColor"
        aria-hidden
      >
        <path d="M0 2h14l10 12L34 2h14L30 22l-5 6zM18 23l6 7-7 8H3zM33 23l14 15H33l-7-8z" />
        <path fill="#ffab5d" d="M0 2h14l10 12-5 6z" />
      </svg>
      XENESIS
    </>
  );
  return staticMark ? (
    <span className="brand">{mark}</span>
  ) : (
    <Link className="brand" href="/home" aria-label="Xenesis home">
      {mark}
    </Link>
  );
}
export function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [error, setError] = useState("");
  useEffect(() => {
    const listener = (e: Event) => setError((e as CustomEvent<string>).detail);
    window.addEventListener("dialog-error", listener);
    return () => window.removeEventListener("dialog-error", listener);
  }, []);
  useEffect(() => {
    const el = ref.current!,
      old = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      className={wide ? "wide" : ""}
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <motion.div initial={{ y: 10 }} animate={{ y: 0 }} className="modalBody">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="text-2xl font-bold" id={titleId}>
            {title}
          </h2>
          <button className="iconbtn" aria-label="Close dialog" onClick={close}>
            <X size={19} />
          </button>
        </div>
        {children}
        {error && (
          <div role="alert" className="formError">
            {error}
          </div>
        )}
      </motion.div>
    </dialog>
  );
}
export function Count({
  n,
  prefix = "",
  suffix = "",
}: {
  n: number;
  prefix?: string;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null),
    view = useInView(ref, { once: true });
  useEffect(() => {
    if (view) {
      const control = animate(0, n, {
        duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 0
          : 0.72,
        ease: "easeOut",
        onUpdate: (v) => {
          if (ref.current)
            ref.current.textContent =
              prefix + Math.round(v).toLocaleString("en-IN") + suffix;
        },
      });
      return () => control.stop();
    }
  }, [view, n, prefix, suffix]);
  return (
    <span ref={ref}>
      {prefix}
      {n.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}
export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  prefix,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  prefix?: string;
}) {
  return (
    <div className="panel stat">
      <div>
        <Icon size={18} />
        {label}
      </div>
      <strong>
        {typeof value === "number" ? (
          <Count n={value} prefix={prefix} />
        ) : (
          value
        )}
      </strong>
      {hint && <small>{hint}</small>}
    </div>
  );
}
export function StatusBadge({ value }: { value: string }) {
  const tone = [
    "Paid",
    "Open",
    "Confirmed",
    "Available",
    "Active",
    "Valid scan",
    "Redeemed",
    "Verified",
  ].includes(value)
    ? "green"
    : ["Pending", "Pending payment", "Full", "Awaiting payment"].includes(value)
      ? "amber"
      : [
            "Failed",
            "Closed",
            "REGISTRATION CLOSED",
            "Already used",
            "Invalid coupon",
            "Locked",
          ].includes(value)
        ? "red"
        : "violet";
  return <span className={"badge " + tone}>{value}</span>;
}
export function Empty({
  title,
  text,
  children,
}: {
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <Inbox />
      <b>{title}</b>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}
export function SearchBox({
  value,
  set,
  placeholder = "Search…",
}: {
  value: string;
  set: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="search">
      <Search size={18} />
      <input
        type="search"
        aria-label={placeholder}
        value={value}
        onChange={(e) => set(e.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}
export function Feed({ compact = false }: { compact?: boolean }) {
  const { data } = useStore();
  return (
    <div className="panel feed">
      {compact && <h2 className="panelTitle">Latest announcements</h2>}
      {data.announcements.slice(0, compact ? 3 : undefined).map((n) => (
        <article key={n.id}>
          <Radio />
          <div>
            <small>{timestamp(n.date)} IST</small>
            <h3>{n.title}</h3>
            <p>{n.body}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
export interface Column<T> {
  label: string;
  value: (row: T) => string | number;
  render?: (row: T) => ReactNode;
  filter?: boolean;
}
export function DataTable<T extends { id: string }>({
  rows,
  columns,
  placeholder,
  actions,
  toolbar,
  initialSort,
  externalSearch = false,
  clearExternal,
  pageSize = 8,
}: {
  rows: T[];
  columns: Column<T>[];
  placeholder?: string;
  actions?: (row: T) => ReactNode;
  toolbar?: ReactNode;
  initialSort?: number;
  externalSearch?: boolean;
  clearExternal?: () => void;
  pageSize?: number;
}) {
  const [query, setQuery] = useState(""),
    [page, setPage] = useState(0),
    [sort, setSort] = useState({ index: initialSort ?? -1, asc: false });
  const [filters, filter] = useState<Record<string, string>>({});
  const visible = rows.filter(
    (r) =>
      columns.every(
        (c) => !filters[c.label] || String(c.value(r)) === filters[c.label],
      ) &&
      [r.id, ...columns.map((c) => c.value(r))]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  if (columns[sort.index]) {
    const c = columns[sort.index];
    visible.sort(
      (a, b) =>
        String(c.value(a)).localeCompare(String(c.value(b)), "en", {
          numeric: true,
        }) * (sort.asc ? 1 : -1),
    );
  }
  const pages = Math.max(1, Math.ceil(visible.length / pageSize)),
    current = Math.min(page, pages - 1);
  return (
    <div className="panel tablePanel">
      {!externalSearch && (
        <div className="tools">
          <SearchBox
            value={query}
            set={(v) => {
              setPage(0);
              setQuery(v);
            }}
            placeholder={placeholder}
          />
          {columns
            .filter((c) => c.filter)
            .map((c) => (
              <select
                key={c.label}
                aria-label={"Filter " + c.label}
                value={filters[c.label] || ""}
                onChange={(e) => {
                  filter({ ...filters, [c.label]: e.target.value });
                  setPage(0);
                }}
              >
                <option value="">All {c.label.toLowerCase()}</option>
                {Array.from(new Set(rows.map((r) => c.value(r))))
                  .sort()
                  .map((v) => (
                    <option key={v}>{v}</option>
                  ))}
              </select>
            ))}
          {toolbar}
        </div>
      )}
      {visible.length ? (
        <>
          <div className="tableScroll">
            <table>
              <thead>
                <tr>
                  {columns.map((c, i) => (
                    <th
                      key={c.label}
                      aria-sort={
                        sort.index === i
                          ? sort.asc
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                    >
                      <button
                        onClick={() => {
                          setPage(0);
                          setSort({
                            index: i,
                            asc: sort.index !== i || !sort.asc,
                          });
                        }}
                      >
                        {c.label}
                        <ArrowDownUp size={13} />
                      </button>
                    </th>
                  ))}
                  {actions && <th className="actionHeading">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {visible
                  .slice(current * pageSize, (current + 1) * pageSize)
                  .map((r) => (
                    <tr key={r.id}>
                      {columns.map((c) => (
                        <td key={c.label} data-label={c.label}>
                          {c.render ? c.render(r) : c.value(r)}
                        </td>
                      ))}
                      {actions && <td data-label="Actions">{actions(r)}</td>}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <span>
              {current * pageSize + 1}–
              {Math.min(visible.length, (current + 1) * pageSize)} of{" "}
              {visible.length}
            </span>
            <div className="flex gap-3 items-center">
              <button
                className="iconbtn"
                aria-label="Previous page"
                disabled={!current}
                onClick={() => setPage(current - 1)}
              >
                <ChevronLeft />
              </button>
              {current + 1} / {pages}
              <button
                className="iconbtn"
                aria-label="Next page"
                disabled={current === pages - 1}
                onClick={() => setPage(current + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </>
      ) : (
        <Empty title="No matching records" text="Try another search or filter.">
          <button
            className="btn secondary"
            onClick={() => {
              clearExternal?.();
              filter({});
              setQuery("");
            }}
          >
            Clear filters
          </button>
        </Empty>
      )}
    </div>
  );
}
export function field(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}
export function fields(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  return (key: string) => field(data, key);
}

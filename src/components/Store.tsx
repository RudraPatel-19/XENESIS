"use client";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { Action, AuthAction, Snapshot, Scan } from "@/types/xenesis";
import {
  authenticate,
  fetchPublicEvent,
  fetchSnapshot,
  submitAction,
} from "@/services/store";
import { STORAGE_KEY } from "@/data/mockStore";
import { CheckCircle, AlertTriangle, X } from "lucide-react";
import { routeAccess } from "@/services/access";
import { Maintenance } from "./Maintenance";
import { MotionConfig } from "framer-motion";
interface Store {
  data: Snapshot;
  run: (action: Action, message?: string) => Promise<Scan | true | false>;
  auth: (action: AuthAction, destination?: string) => Promise<void>;
  notify: (message: string, error?: boolean) => void;
}
const Context = createContext<Store | null>(null);
export const useStore = () => {
  if (typeof window === "undefined") {
    return {
      data: {
        user: undefined,
        settings: { isSiteLive: true, isRegistrationOpen: true },
        games: [],
        registrations: [],
        coupons: [],
        payments: [],
        organizers: [],
        students: [],
        historicalPayments: [],
      } as unknown as Snapshot,
      run: async () => false,
      auth: async () => {},
      notify: () => {},
    };
  }
  const ctx = useContext(Context);
  if (!ctx) {
    return {
      data: {
        user: undefined,
        settings: { isSiteLive: true, isRegistrationOpen: true },
        games: [],
        registrations: [],
        coupons: [],
        payments: [],
        organizers: [],
        students: [],
        historicalPayments: [],
      } as unknown as Snapshot,
      run: async () => false,
      auth: async () => {},
      notify: () => {},
    };
  }
  return ctx;
};
export function Provider({ children }: { children: ReactNode }) {
  const [data, set] = useState<Snapshot>(),
    [failure, fail] = useState(false);
  const [toast, setToast] = useState<{ message: string; error?: boolean }>();
  const router = useRouter(),
    path = usePathname();
  const [publicData, setPublic] = useState<Snapshot>();
  const publicPage =
    path.replace(/\/$/, "") === "/home" &&
    data?.settings.isSiteLive &&
    data.user?.role === "organizer";
  useEffect(() => {
    let active = true;
    if (publicPage)
      fetchPublicEvent()
        .then((d) => {
          if (active) setPublic(d);
        })
        .catch(() => fail(true));
    else setPublic(undefined);
    return () => {
      active = false;
    };
  }, [publicPage, data]);
  function notify(message: string, error = false) {
    if (error && document.querySelector("dialog[open]")) {
      window.dispatchEvent(
        new CustomEvent("dialog-error", { detail: message }),
      );
      return;
    }
    setToast({ message, error });
  }
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => setToast(undefined), 4000);
      return () => clearTimeout(id);
    }
  }, [toast]);
  useEffect(() => {
    const refresh = () =>
      fetchSnapshot()
        .then(set)
        .catch(() => fail(true));
    const sync = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === null) refresh();
    };
    refresh();
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  async function auth(a: AuthAction, destination?: string) {
    try {
      const d = await authenticate(a);
      set(d);
      router.replace(
        ((d.user?.role === "student" || a.type === "switch") && destination) ||
          (d.user ? "/" + d.user.role : "/login"),
      );
    } catch (e) {
      notify((e as Error).message, true);
    }
  }
  async function run(a: Action, message?: string) {
    try {
      const result = await submitAction(a);
      set(result.data);
      if (message) notify(message);
      return result.scan || true;
    } catch (e) {
      notify((e as Error).message, true);
      return false;
    }
  }
  if (failure)
    return (
      <main className="centerPage">
        <h1>Browser storage unavailable</h1>
        <p>Allow site storage to use the demo and reload.</p>
        <button className="btn" onClick={() => location.reload()}>
          Reload
        </button>
      </main>
    );
  if (!data || (publicPage && !publicData)) return <Skeleton />;
  const visible =
    publicPage && publicData ? { ...publicData, user: data.user } : data;
  return (
    <MotionConfig reducedMotion="user">
      <Context.Provider value={{ data: visible, run, auth, notify }}>
        <SiteGuard>{children}</SiteGuard>
        {toast && (
          <div role="alert" className={"toast " + (toast.error ? "error" : "")}>
            {toast.error ? <AlertTriangle /> : <CheckCircle />}
            {toast.message}
            <button aria-label="Dismiss" onClick={() => setToast(undefined)}>
              <X size={18} />
            </button>
          </div>
        )}
      </Context.Provider>
    </MotionConfig>
  );
}
export function SiteGuard({ children }: { children: ReactNode }) {
  const { data } = useStore();
  const router = useRouter();
  const decision = routeAccess(usePathname(), data.user?.role, data.settings);
  useEffect(() => {
    if (decision !== "allow" && decision !== "maintenance")
      router.replace(decision);
  }, [decision, router]);
  if (decision === "maintenance")
    return <Maintenance settings={data.settings} />;
  if (decision !== "allow") return <Skeleton />;
  return <>{children}</>;
}
export function Skeleton() {
  return (
    <div className="skeleton" aria-label="Loading Xenesis" role="status">
      <b>XENESIS</b>
      <div />
    </div>
  );
}

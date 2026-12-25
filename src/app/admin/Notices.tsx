"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { useRouter } from "next/navigation";
import { kinds, type Notice } from "@/lib/notices";
type Desktop = "off" | "on" | "blocked" | "unavailable";
function preference(key: string): Desktop {
  try {
    if (!("Notification" in window)) return "unavailable";
    if (Notification.permission === "denied") return "blocked";
    return Notification.permission === "granted" &&
      localStorage.getItem(key) === "on"
      ? "on"
      : "off";
  } catch {
    return "unavailable";
  }
}
const Alerts = createContext<{
  items: Notice[] | null;
  error: boolean;
  refresh: () => void;
  desktop: Desktop;
  toggle: () => void;
}>({
  items: null,
  error: false,
  desktop: "off",
  toggle: () => {},
  refresh: () => {},
});
export const useNotices = () => useContext(Alerts);
export function Notices({
  children,
  scope,
}: {
  children: React.ReactNode;
  scope: string;
}) {
  const router = useRouter();
  const key = "bt.alerts." + scope;
  const previous = useRef<Set<string> | null>(null);
  const [items, set] = useState<Notice[] | null>(null);
  const [desktop, configure] = useState<Desktop>("off");
  async function toggle() {
    try {
      if (desktop === "on") localStorage.removeItem(key);
      else if ((await Notification.requestPermission()) === "granted")
        localStorage.setItem(key, "on");
      configure(preference(key));
      window.dispatchEvent(new Event("storage"));
    } catch {
      configure("unavailable");
    }
  }
  useEffect(() => {
    const sync = () => configure(preference(key));
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    };
  }, [key]);
  const notify = useCallback(
    (items: Notice[]) => {
      const old = previous.current;
      previous.current = new Set(items.map((n) => n.key));
      if (!old || preference(key) !== "on") return;
      const incoming = items.filter((n) => !n.read && !old.has(n.key));
      if (!incoming.length) return;
      try {
        const alert = new Notification(
          "BarberiaTec · " + kinds[incoming[0].kind],
          {
            body:
              incoming.length === 1
                ? "Hay una actualización en tu panel."
                : incoming.length + " novedades en el panel.",
            tag: key + "." + incoming[0].key,
          },
        );
        alert.onclick = () => {
          window.focus();
          router.push("/admin/avisos");
          alert.close();
        };
      } catch {
        configure("unavailable");
      }
    },
    [router, key],
  );
  const [error, fail] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const refresh = useCallback(() => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    fetch("/api/admin/avisos", { signal: controller.signal, cache: "no-store" })
      .then((r) => {
        if (!r.ok) {
          if (r.status === 401) {
            set(null);
            previous.current = null;
          }
          throw Error();
        }
        return r.json();
      })
      .then((list) => {
        if (!controller.signal.aborted) {
          notify(list);
          set(list);
          fail(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
  }, [notify]);
  useEffect(() => {
    refresh();
    const timer = setInterval(() => {
      if (!document.hidden || preference(key) === "on") refresh();
    }, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      pending.current?.abort();
    };
  }, [refresh, key]);
  return (
    <Alerts.Provider value={{ items, error, refresh, desktop, toggle }}>
      {children}
    </Alerts.Provider>
  );
}
export function Counter() {
  const { items } = useNotices();
  const n = items?.filter((i) => !i.read).length;
  return n ? (
    <b className="notice-count" aria-label={n + " sin leer"}>
      {n > 99 ? "99+" : n}
    </b>
  ) : null;
}

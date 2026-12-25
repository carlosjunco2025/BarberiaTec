"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import type { Notice } from "@/lib/notices";
const Alerts = createContext<{
  items: Notice[] | null;
  error: boolean;
  refresh: () => void;
}>({ items: null, error: false, refresh: () => {} });
export const useNotices = () => useContext(Alerts);
export function Notices({ children }: { children: React.ReactNode }) {
  const [items, set] = useState<Notice[] | null>(null),
    [error, fail] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const refresh = useCallback(() => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    fetch("/api/admin/avisos", { signal: controller.signal, cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((list) => {
        if (!controller.signal.aborted) {
          set(list);
          fail(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
  }, []);
  useEffect(() => {
    refresh();
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      pending.current?.abort();
    };
  }, [refresh]);
  return (
    <Alerts.Provider value={{ items, error, refresh }}>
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

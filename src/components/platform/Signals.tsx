"use client";
import { useEffect } from "react";
const sent = new Set<string>();
export function signalEvent(event: "visits" | "demos" | "errors") {
  const key =
    "bt22:" +
    event +
    ":" +
    new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Lima" }).format(
      new Date(),
    );
  if (sent.has(key)) return;
  sent.add(key);
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {}
  void fetch("/api/public/launch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event }),
    keepalive: true,
  }).catch(() => {});
}
export default function Signals() {
  useEffect(() => {
    const report = () => signalEvent("errors");
    window.addEventListener("error", report);
    window.addEventListener("unhandledrejection", report);
    return () => {
      window.removeEventListener("error", report);
      window.removeEventListener("unhandledrejection", report);
    };
  }, []);
  return null;
}

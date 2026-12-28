"use client";
import { useEffect, useState } from "react";
import { Activity } from "lucide-react";
export default function Pulse() {
  const [state, set] = useState("Consultando…");
  useEffect(() => {
    let live = true;
    async function ping() {
      const start = performance.now();
      try {
        const r = await fetch("/api/health", {
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        const data = await r.json();
        if (live)
          set(
            data.ok && r.ok
              ? "Servidor y base disponibles · " +
                  Math.round(performance.now() - start) +
                  " ms"
              : "Revisar base de datos",
          );
      } catch {
        if (live) set("Servidor sin respuesta");
      }
    }
    void ping();
    const t = setInterval(ping, 30000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, []);
  return (
    <div className="row" role="status">
      <Activity color="#6fe9ce" />
      {state}
      <small>Actualización cada 30 s</small>
    </div>
  );
}

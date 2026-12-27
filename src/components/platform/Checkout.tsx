"use client";
import { useState } from "react";
export function Checkout({ id, live }: { id: string; live: boolean }) {
  const [msg, set] = useState("");
  return (
    <div>
      <button
        className="btButton"
        disabled={msg === "Abriendo…"}
        onClick={async () => {
          set("Abriendo…");
          try {
            const r = await fetch("/api/checkout", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id }),
            });
            if (!r.ok) throw Error();
            const data = await r.json();
            window.location.assign(data.url);
          } catch {
            set("Revisa el estado de la orden antes de volver a intentar.");
          }
        }}
      >
        {live ? "Pagar con Mercado Pago" : "Probar Mercado Pago · simulación"}
      </button>
      <p role="status">{msg}</p>
    </div>
  );
}

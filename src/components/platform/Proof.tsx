"use client";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { resize } from "@/lib/resize-photo";
import { useRouter } from "next/navigation";
import "./pilot.css";
export default function Proof({
  methods,
  order,
  cents,
}: {
  methods: { name: string; qr: string }[];
  order: string;
  cents: number;
}) {
  const [i, set] = useState(0),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    router = useRouter();
  const { name, qr } = methods[i];
  return (
    <div className="pilot">
      <details className="pane">
        <summary>Pago por billetera · S/ {(cents / 100).toFixed(2)}</summary>
        <div className="duo">
          <div>
            <div className="row">
              {methods.map((m, j) => (
                <button
                  key={m.name}
                  aria-pressed={i === j}
                  className={i === j ? "" : "quiet"}
                  onClick={() => set(j)}
                >
                  {m.name}
                </button>
              ))}
            </div>
            <p>
              {qr
                ? "Verifica el beneficiario y el importe en la aplicación antes de pagar."
                : "Simulación local · QR sin valor de pago. No envíes dinero."}
            </p>
            <QRCodeSVG
              marginSize={4}
              value={qr || "DEMO SIN VALOR " + name}
              size={172}
            />
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const f = new FormData(e.currentTarget);
              wait(true);
              say("");
              try {
                const image = await resize(f.get("file") as File, false);
                const r = await fetch("/api/admin/voucher", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    order,
                    method: name,
                    image,
                    ref: f.get("ref"),
                  }),
                });
                say(
                  r.ok
                    ? "En revisión. La activación requiere confirmar el ingreso."
                    : (await r.json()).error,
                );
                if (r.ok) router.refresh();
              } catch {
                say("Comprueba la conexión y el archivo JPG, PNG o WebP.");
              } finally {
                wait(false);
              }
            }}
          >
            <label>
              Número de operación
              <input name="ref" required minLength={4} maxLength={50} />
            </label>
            <label>
              Comprobante privado
              <input
                name="file"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                required
              />
            </label>
            <p>Oculta información ajena al pago.</p>
            <button disabled={busy}>
              {busy ? "Subiendo…" : "Enviar a revisión"}
            </button>
            <p role="status">{msg}</p>
          </form>
        </div>
      </details>
    </div>
  );
}

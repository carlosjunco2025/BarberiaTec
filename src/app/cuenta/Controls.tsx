"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { ShieldCheck, MonitorSmartphone } from "lucide-react";
type Entry = {
  id: string;
  date: string;
  label: string;
  current: boolean;
  alert: string | null;
};
export default function Controls({
  central,
  remaining,
  active,
  log,
}: {
  central: boolean;
  remaining: number;
  active: Entry[];
  log: Entry[];
}) {
  const [setup, set] = useState<{ uri: string; secret: string }>(),
    [codes, save] = useState<string[]>([]),
    [busy, wait] = useState(false),
    [msg, say] = useState("");
  const router = useRouter();
  async function run(action: string, extra: object) {
    if (busy) return;
    wait(true);
    say("");
    try {
      const r = await fetch("/api/admin/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const d = await r.json();
      if (!r.ok) return say(d.error || "No se pudo guardar.");
      if (d.uri) {
        set(d);
        return;
      }
      if (d.codes) {
        save(d.codes);
        set(undefined);
      }
      say(
        action === "revoke"
          ? "Sesión cerrada."
          : "Seguridad actualizada. Las demás sesiones se cerraron.",
      );
      router.refresh();
    } catch {
      say("Comprueba la conexión.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="pilot">
      <section className="pane">
        <div className="row">
          <ShieldCheck />
          <h2>Verificación en dos pasos</h2>
        </div>
        <p>
          {remaining < 0
            ? "Vincula tu app de autenticación para proteger esta cuenta."
            : "Activa · " + remaining + " códigos de recuperación disponibles"}
        </p>
        {codes.length > 0 ? (
          <>
            <h3>Guárdalos ahora en un lugar seguro</h3>
            <p>Solo se muestran una vez. Cada código sirve para un acceso.</p>
            <div className="duo">
              {codes.map((c) => (
                <code key={c}>{c}</code>
              ))}
            </div>
            <button onClick={() => save([])}>Ya guardé los códigos</button>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget,
                action =
                  (
                    (e.nativeEvent as SubmitEvent)
                      .submitter as HTMLButtonElement
                  )?.value || "setup";
              if (
                action === "remove" &&
                !confirm("¿Desactivar la verificación en dos pasos?")
              )
                return;
              void run(action, {
                ...Object.fromEntries(new FormData(form)),
                secret: setup?.secret,
              });
              if (action !== "setup") form.reset();
            }}
          >
            <label>
              Contraseña actual
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
            {setup && (
              <>
                <p>
                  Escanea el QR con tu autenticador o introduce la clave
                  manualmente.
                </p>
                <QRCodeSVG value={setup.uri} size={172} marginSize={4} />
                <details>
                  <summary>Clave manual</summary>
                  <code>{setup.secret}</code>
                </details>
              </>
            )}
            {(setup || remaining >= 0) && (
              <label>
                Código de acceso
                <input
                  required
                  name="code"
                  autoComplete="one-time-code"
                  maxLength={setup ? 6 : 16}
                />
              </label>
            )}
            <div className="row">
              <button
                disabled={busy}
                value={setup ? "confirm" : remaining < 0 ? "setup" : "renew"}
              >
                {setup
                  ? "Confirmar activación"
                  : remaining < 0
                    ? "Configurar autenticador"
                    : "Renovar códigos"}
              </button>
              {!central && remaining >= 0 && (
                <button className="quiet" disabled={busy} value="remove">
                  Desactivar
                </button>
              )}
            </div>
          </form>
        )}
        <p role="status">{msg}</p>
      </section>
      <section className="pane">
        <div className="row">
          <MonitorSmartphone />
          <h2>Sesiones activas</h2>
        </div>
        {active.map((d) => (
          <div key={d.id} className="line">
            <div>
              <strong>{d.label}</strong>
              <p>{d.date}</p>
            </div>
            {d.current ? (
              <small>Esta sesión</small>
            ) : (
              <button
                className="quiet"
                onClick={() => run("revoke", { id: d.id })}
              >
                Cerrar sesión
              </button>
            )}
          </div>
        ))}
        {active.length > 1 && (
          <button onClick={() => run("revoke", { id: "all" })}>
            Cerrar otras sesiones
          </button>
        )}
      </section>
      <section className="pane">
        <h2>Historial de accesos</h2>
        <p>Últimos 15 eventos · Hora de Lima</p>
        {log.map((d) => (
          <div key={d.id} className="line">
            <div>
              {d.label}
              <p>{d.date}</p>
            </div>
            <small style={{ color: d.alert ? "#ffc578" : undefined }}>
              {d.alert || "Acceso correcto"}
            </small>
          </div>
        ))}
      </section>
    </div>
  );
}

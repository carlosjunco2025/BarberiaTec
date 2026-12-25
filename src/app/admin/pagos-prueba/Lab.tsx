"use client";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import { providers, codes, type Provider } from "@/lib/test-payments";
import Image from "next/image";
import { QrCode, Smartphone, ShieldCheck } from "lucide-react";
const labels = {
  completed: "Aprobado",
  declined: "Rechazado",
  cancelled: "Cancelado",
  expired: "Vencido",
  pending: "Pendiente",
};
type Item = { name: string; cents: number };
type Result = {
  id: string;
  reference: string;
  status: keyof typeof labels;
  image?: string;
  cents: number;
};
const price = (n: number) => "S/ " + (n / 100).toFixed(2);
export default function Lab({
  enabled,
  rate,
  configured,
  plan,
  services,
}: {
  enabled: string[];
  rate: number;
  configured: Record<Provider, boolean>;
  plan: Item | null;
  services: (Item & { id: string })[];
}) {
  const router = useRouter();
  const [provider, choose] = useState<Provider>(
    codes.find((p) => enabled.includes(p) && (!providers[p].plan || plan)) ??
      "demo",
  );
  const [remote, setRemote] = useState(false),
    [service, setService] = useState(services[0]?.id),
    [scenario, setScenario] = useState("completed");
  const [result, show] = useState<Result | null>(null),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [attempt, save] = useState("");
  const taypi = providers[provider].qr,
    item = providers[provider].plan
      ? plan
      : services.find((s) => s.id === service);
  const pending = result?.status === "pending";
  function clear() {
    show(null);
    warn("");
    save("");
  }
  async function run() {
    if (busy || !item) return;
    const key = attempt || crypto.randomUUID();
    save(key);
    wait(true);
    warn("");
    try {
      const r = await fetch("/api/admin/pagos-prueba", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          attempt: key,
          service: providers[provider].plan ? undefined : service,
          mode: remote ? "sandbox" : "local",
          scenario: remote ? undefined : scenario,
          payment: pending ? result.id : undefined,
        }),
      });
      const data = await r.json();
      router.refresh();
      if (!r.ok) {
        warn(data.error);
        return;
      }
      show({ ...data, image: data.image || result?.image });
    } catch {
      warn("No hay confirmación. Comprueba la conexión.");
    } finally {
      wait(false);
    }
  }
  if (!enabled.length)
    return <h1>Pasarelas de prueba pausadas por la central</h1>;
  return (
    <section className="peruLab">
      <small>FINANZAS / ENTORNO DE PRUEBAS</small>
      <h1>Pagos de prueba</h1>
      <p>
        <ShieldCheck size={18} /> Sin dinero real. La caja, el saldo y el acceso
        al plan permanecen intactos.
      </p>
      <div className="peruChoices">
        {codes
          .filter((p) => enabled.includes(p))
          .map((p) => (
            <button
              key={p}
              disabled={busy}
              aria-pressed={provider === p}
              onClick={() => {
                clear();
                choose(p);
                setRemote(false);
              }}
            >
              {providers[p].qr ? <QrCode /> : <Smartphone />}
              <span>
                <strong>{providers[p].name}</strong>
                {p === "taypi"
                  ? "Mensualidad de la barbería"
                  : "Pago de un servicio"}
              </span>
            </button>
          ))}
      </div>
      <div className="peruFlow">
        <div>
          <label>
            Entorno
            <select
              disabled={busy}
              value={remote ? "sandbox" : "local"}
              onChange={(e) => {
                clear();
                setRemote(e.target.value === "sandbox");
              }}
            >
              <option value="local">Simulación local</option>
              <option value="sandbox" disabled={!configured[provider]}>
                Sandbox del proveedor
                {!configured[provider] ? " · sin configurar" : ""}
              </option>
            </select>
          </label>
          {providers[provider].plan ? (
            <p>Plan mensual · {plan?.name ?? "Sin asignar"}</p>
          ) : (
            <label>
              Servicio
              <select
                disabled={busy}
                value={service}
                onChange={(e) => {
                  clear();
                  setService(e.target.value);
                }}
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {!remote && (
            <label>
              Resultado simulado
              <select
                disabled={busy}
                value={scenario}
                onChange={(e) => {
                  clear();
                  setScenario(e.target.value);
                }}
              >
                <option value="completed">Aprobación</option>
                <option value="declined">
                  {provider === "taypi" ? "Cancelación" : "Rechazo"}
                </option>
                <option value="expired">Vencimiento</option>
              </select>
            </label>
          )}
          <p>
            {!remote
              ? "El ejemplo se procesa en tu equipo, sin contactar al proveedor."
              : taypi
                ? "Usa el simulador de TAYPI para leer el QR y luego consulta el estado."
                : "Se usará el teléfono ficticio de Culqi y un código aleatorio. No introduzcas datos reales."}
          </p>
          {!providers[provider].plan && (
            <p>Comisión de prueba · {rate / 100} %</p>
          )}
          {provider !== "demo" && !configured[provider] && (
            <details>
              <summary>Activar el sandbox</summary>
              <p>
                En .env.local configura BT_PERU_SANDBOX=on junto con{" "}
                {provider.toUpperCase()}_PUBLIC_KEY y {provider.toUpperCase()}
                _SECRET_KEY de prueba. Reinicia el servidor local.
              </p>
            </details>
          )}
        </div>
        <div aria-live="polite">
          <small>{remote ? "SANDBOX" : "SIMULACIÓN LOCAL"}</small>
          <strong className="peruAmount">
            {result
              ? price(result.cents)
              : item
                ? price(item.cents)
                : "Sin tarifa"}
          </strong>
          <p>
            {result
              ? labels[result.status]
              : taypi
                ? "Pago único mediante QR"
                : "Token de Yape y cargo único"}
          </p>
          {pending && !remote && (
            <figure>
              <QRCodeSVG
                value={
                  "BARBERIATEC-DEMO|" +
                  result.reference +
                  "|PEN|" +
                  result.cents
                }
                size={172}
                marginSize={4}
              />
              <figcaption>Solo demostración · no admite pagos</figcaption>
            </figure>
          )}
          {pending && remote && (
            <>
              {result.image && (
                <Image
                  unoptimized
                  alt="QR de prueba TAYPI"
                  src={result.image}
                  width={210}
                  height={210}
                />
              )}
              <a
                target="_blank"
                rel="noreferrer"
                href="https://sandbox.taypi.pe/simulator"
              >
                Abrir simulador de TAYPI ↗
              </a>
            </>
          )}
          {result && (
            <p>
              {result.reference}
              <br />
              {result.id}
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          {(!result || pending) && (
            <button
              className="gold"
              disabled={busy || !item || (!!error && !pending)}
              onClick={run}
            >
              {busy
                ? "Procesando…"
                : pending
                  ? remote
                    ? "Consultar estado"
                    : "Simular respuesta"
                  : taypi
                    ? remote
                      ? "Generar QR de prueba"
                      : "Simular solicitud QR"
                    : remote
                      ? "Probar cargo"
                      : "Simular cargo"}
            </button>
          )}
          {(result || error) && (
            <button className="peruReset" disabled={busy} onClick={clear}>
              Nueva prueba
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

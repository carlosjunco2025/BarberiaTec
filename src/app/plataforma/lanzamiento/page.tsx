import { checkOperator } from "@/server/pilot";
import { Header } from "@/components/platform/UI";
import { prisma } from "@/lib/prisma";
import { gateway } from "@/server/payment";
import { loopback } from "@/server/guard";
import { mailOn, registration } from "@/server/mail";
import { localDateKey } from "@/lib/public-booking";
import { readdir, readFile, stat } from "node:fs/promises";
import { resolve, join } from "node:path";
import Link from "next/link";
import Pulse from "./Pulse";
import "@/components/platform/pilot.css";
export default async function Page() {
  await checkOperator();
  // Rutas de respaldo resueltas solo en ejecución: se excluyen del trazado del
  // empaquetador para no incluir .env, respaldos ni .local-saas en el artefacto.
  const dir = resolve(
    /* turbopackIgnore: true */ process.env.BACKUP_DIR || "backups",
  );
  const backupPath = (name: string) =>
    join(/* turbopackIgnore: true */ dir, name);
  const files = (
    await readdir(/* turbopackIgnore: true */ dir).catch(
      () => [] as string[],
    )
  )
    .filter((n) => n.endsWith(".btbackup"))
    .sort();
  const last = files.at(-1);
  const backup = last
    ? (
        await stat(/* turbopackIgnore: true */ backupPath(last)).catch(
          () => null,
        )
      )?.mtime
    : null;
  let restore: Date | null = null;
  try {
    const meta = JSON.parse(
      await readFile(
        /* turbopackIgnore: true */ backupPath("restore-verified.json"),
        "utf8",
      ),
    );
    if (files.includes(meta.stamp + ".btbackup")) restore = new Date(meta.at);
  } catch {}
  const date = (d?: Date | null) =>
    d
      ? d.toLocaleString("es-PE", { timeZone: "America/Lima" })
      : "Sin evidencia local";
  const now = new Date().getTime();
  const week = localDateKey(new Date(now - 6 * 86400000));
  const [totals, admins, alerts, days] = await Promise.all([
    prisma.barbershop.count(),
    prisma.user.count({ where: { role: "SUPER_ADMIN", security: null } }),
    prisma.deviceAccess.count({
      where: {
        createdAt: { gte: new Date(now - 86400000) },
        alert: "Intento fallido",
      },
    }),
    prisma.launchDay.findMany({
      where: { day: { gte: week } },
      orderBy: { day: "desc" },
    }),
  ]);
  const env = process.env;
  const origin =
    process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "";
  const https = /^https:\/\//.test(origin) && !loopback();
  const mp = gateway();
  const checks: [string, boolean, string, string?][] = [
    ["Dominio y HTTPS", https, origin || "Sin dirección configurada"],
    [
      "Copia de las últimas 24 h",
      !!backup && now - +backup < 86400000,
      date(backup),
    ],
    [
      "Restauración de prueba en 30 días",
      !!restore && now - +restore < 30 * 86400000,
      date(restore),
    ],
    [
      "Segundo factor individual",
      admins === 0,
      admins + " cuentas centrales sin vincular",
      "/cuenta",
    ],
    [
      "Correo saliente",
      mailOn() && !loopback(),
      mailOn()
        ? loopback()
          ? "Vista previa local"
          : "SMTP configurado"
        : "Desactivado",
    ],
    [
      "Registro público",
      registration() && https,
      registration() ? "Habilitado en este entorno" : "Desactivado",
      "/",
    ],
    [
      "Contacto comercial",
      !!process.env.BT_CONTACT,
      process.env.BT_CONTACT ? "Configurado" : "Pendiente de configurar",
    ],
    [
      "Cobro por billetera con revisión manual",
      !!(env.BT_YAPE_QR || env.BT_PLIN_QR) && https && !mp,
      [env.BT_YAPE_QR ? "Yape" : "", env.BT_PLIN_QR ? "Plin" : ""]
        .filter(Boolean)
        .join(" · ") || "Sin QR real configurado",
      "/plataforma?tab=cobros",
    ],
    [
      "Identidad y condiciones del operador",
      !!(
        env.BT_COMPANY &&
        /^\d{11}$/.test(env.BT_RUC || "") &&
        env.BT_ADDRESS &&
        env.BT_CLAIMS_URL?.startsWith("https://") &&
        env.BT_RETENTION &&
        env.BT_CONTACT?.includes("@") &&
        env.BT_LEGAL_APPROVED === "v1"
      ),
      "Revisión de configuración declarada. Verifica los datos antes de cobrar.",
      "/legal",
    ],
    [
      "Mercado Pago",
      !!mp?.live,
      mp?.live
        ? "Configuración de producción"
        : mp
          ? "Modo de prueba"
          : "Sin conexión real",
    ],
    ...(["TAYPI", "CULQI"] as const).map((k): [string, boolean, string] => [
      k,
      false,
      process.env.BT_PERU_SANDBOX === "on" &&
      process.env[k + "_PUBLIC_KEY"] &&
      process.env[k + "_SECRET_KEY"]
        ? "Credenciales de prueba presentes"
        : "Solo simulación local",
    ]),
  ];
  return (
    <div className="bt">
      <Header central />
      <main className="pilot">
        <span className="tag">
          Central /{" "}
          {loopback() ? "Entorno local" : "Configuración del servidor"}
        </span>
        <h1>Centro de lanzamiento</h1>
        <Pulse />
        <div className="stats">
          {[
            ["Barberías", totals],
            ["Copias locales", files.length],
            ["Errores web · 7 días", days.reduce((n, d) => n + d.errors, 0)],
            ["Accesos fallidos · 24 h", alerts],
          ].map(([k, n]) => (
            <div className="stat" key={k}>
              <p>{k}</p>
              <strong>{n}</strong>
            </div>
          ))}
        </div>
        <section className="pane">
          <span className="tag">
            {checks.filter((c) => c[1]).length} de {checks.length}{" "}
            comprobaciones positivas
          </span>
          <h2>Preparación comercial</h2>
          <p>
            La configuración es orientativa. Comprueba el dominio y el correo
            desde otra red. Las pasarelas son opcionales en un piloto con cobro
            manual.
          </p>
          {checks.map(([k, ok, text, href]) => (
            <div className="line" key={k}>
              <div>
                <strong>{k}</strong>
                <p>{text}</p>
              </div>
              {href ? (
                <Link className="cta quiet" href={href}>
                  Revisar ↗
                </Link>
              ) : null}
              <small style={{ color: ok ? "#72edc8" : "#ffcb85" }}>
                {ok ? "✓ Verificado" : "Por revisar"}
              </small>
            </div>
          ))}
        </section>
        <section className="pane">
          <h2>Errores de navegador</h2>
          <p>
            Se cuenta como máximo una incidencia por pestaña y día. No se
            registran textos ni datos del usuario.
          </p>
          {days.map((d) => (
            <div className="line" key={d.day}>
              {d.day}
              <strong>{d.errors} incidencias</strong>
            </div>
          ))}
          {!days.length && <p>Sin eventos recientes</p>}
        </section>
        <section className="pane">
          <h2>Antes de abrir al público</h2>
          <p>
            Prueba reservas y QR con un móvil externo. Guarda las claves de la
            aplicación y del respaldo por separado. Asigna responsables de
            soporte, verifica las condiciones comerciales y confirma los canales
            de pago autorizados.
          </p>
        </section>
      </main>
    </div>
  );
}

"use client";
import { useState, useRef, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";

export function Share({
  origin,
  slug,
  name,
  invite = false,
}: {
  origin: string;
  slug: string;
  name: string;
  invite?: boolean;
}) {
  const base = useSyncExternalStore(
    () => () => {},
    () => origin || window.location.origin,
    () => origin,
  );
  const [notice, notify] = useState("");
  const svg = useRef<SVGSVGElement>(null);

  const href =
    base.replace(/\/$/, "") +
    (invite ? "/?ref=" + encodeURIComponent(slug) : "/" + slug + "/reservar");
  const local = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/)/i.test(
    href,
  );
  function download() {
    if (!svg.current) return;
    const link = document.createElement("a");
    link.href =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(svg.current));
    link.download = slug + "-reservas.svg";
    link.click();
  }
  const links = (
    <div>
      {!invite && (
        <>
          <span>AGENDA ONLINE</span>
          <h2>Comparte tu QR</h2>
          <p>
            Abre el enlace para comprobar los próximos turnos antes de
            compartirlo.
          </p>
        </>
      )}
      <a href={href} target="_blank" rel="noreferrer">
        {href} ↗
      </a>
      {local && (
        <p>
          Enlace local. Solo funciona en este ordenador. Para compartirlo con
          otros dispositivos necesitarás una dirección pública.
        </p>
      )}
      <div className="startLinks">
        <button
          className="gold"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(href);
              notify("Enlace copiado");
            } catch {
              notify("Selecciona y copia el enlace de arriba.");
            }
          }}
        >
          {invite ? "Copiar invitación" : "Copiar enlace"}
        </button>
        {!invite && (
          <button className="outline" onClick={download}>
            Descargar QR
          </button>
        )}
      </div>
      <p role="status">{notice}</p>
    </div>
  );
  return invite ? (
    links
  ) : (
    <section className="startCard">
      {links}
      <QRCodeSVG
        ref={svg}
        title={"Reservas · " + name}
        value={href}
        marginSize={4}
        size={208}
        level="M"
      />
    </section>
  );
}

type Brand = {
  name: string;
  address: string;
  whatsapp: string;
  primaryColor: string;
  version: string;
};
export function Setup({
  shop,
  action,
  team,
}: {
  shop: Brand;
  action: "brand" | "service" | "schedule";
  team: { id: string; displayName: string }[];
}) {
  const [color, paint] = useState(shop.primaryColor),
    [busy, wait] = useState(false),
    [msg, show] = useState("");
  const router = useRouter();
  return (
    <form
      className="startCard"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const form = new FormData(e.currentTarget);
        const data = {
          ...Object.fromEntries(form),
          action,
          ...(action === "schedule" ? { days: form.getAll("days") } : {}),
        };
        if (action === "schedule" && !form.getAll("days").length)
          return show("Selecciona al menos un día.");
        wait(true);
        show("");
        try {
          const res = await fetch("/api/admin/inicio", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(data),
          });
          const answer = await res.json();
          if (!res.ok) return show(answer.error);
          show("Paso guardado");
          router.refresh();
        } catch {
          show("Comprueba tu conexión y recarga la página.");
        } finally {
          wait(false);
        }
      }}
    >
      <div>
        <span>ASISTENTE DE APERTURA</span>
        {action === "brand" ? (
          <>
            <h2>Elige la identidad de tu web</h2>
            <p>
              La dirección y el WhatsApp son opcionales y aparecerán en tu
              página pública.
            </p>
            <input name="version" type="hidden" value={shop.version} />
            <div className="startLinks">
              {["#D4A853", "#5ce5ce", "#ff9677", "#afb9ff"].map((c) => (
                <button
                  style={{ backgroundColor: c }}
                  key={c}
                  type="button"
                  aria-label={"Elegir " + c}
                  aria-pressed={color === c}
                  onClick={() => paint(c)}
                />
              ))}
            </div>
            <label>
              Color personalizado
              <input
                type="color"
                name="primaryColor"
                value={color}
                onChange={(e) => paint(e.target.value)}
              />
            </label>
            <label>
              Dirección
              <input
                name="address"
                maxLength={220}
                defaultValue={shop.address}
              />
            </label>
            <label>
              WhatsApp con código de país
              <input
                type="tel"
                name="whatsapp"
                maxLength={32}
                placeholder="+51 9XX XXX XXX"
                defaultValue={shop.whatsapp}
              />
            </label>
          </>
        ) : action === "service" ? (
          <>
            <h2>Publica tu primer servicio</h2>
            <label>
              Servicio
              <input
                required
                name="name"
                minLength={2}
                maxLength={80}
                placeholder="Corte clásico"
              />
            </label>
            <label>
              Categoría
              <select name="category">
                {Object.entries({
                  CORTE: "Corte",
                  BARBA: "Barba",
                  PEINADO: "Peinado",
                  COMBO: "Combo",
                  COLOR: "Color",
                  NINOS: "Niños",
                }).map(([key, title]) => (
                  <option key={key} value={key}>
                    {title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Precio en soles
              <input
                required
                name="price"
                type="number"
                step="0.01"
                min="0.01"
                max="99999.99"
              />
            </label>
            <label>
              Duración en minutos
              <input
                required
                name="durationMin"
                type="number"
                min="5"
                max="480"
                defaultValue="30"
              />
            </label>
          </>
        ) : (
          <>
            <h2>Abre tu agenda semanal</h2>
            {team.length ? (
              <label>
                Barbero
                <select name="barberId">
                  {team.map((b) => (
                    <option value={b.id} key={b.id}>
                      {b.displayName}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <>
                <p>
                  El barbero tendrá un acceso propio. Usa otro correo y una
                  contraseña distinta a la del propietario. La comisión inicial
                  es del 40 % y puedes editarla en Barberos.
                </p>
                <label>
                  Nombre del barbero
                  <input
                    name="displayName"
                    required
                    minLength={2}
                    maxLength={80}
                  />
                </label>
                <label>
                  Correo del barbero
                  <input
                    type="email"
                    name="email"
                    autoComplete="off"
                    required
                  />
                </label>
                <label>
                  Contraseña del barbero · mínimo 12 caracteres
                  <input
                    type="password"
                    name="password"
                    autoComplete="new-password"
                    required
                    minLength={12}
                    maxLength={72}
                  />
                </label>
              </>
            )}
            <fieldset>
              <legend>Días de atención</legend>
              {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map(
                (day, i) => (
                  <label key={day}>
                    <input
                      type="checkbox"
                      name="days"
                      value={(i + 1) % 7}
                      defaultChecked={i < 6}
                    />
                    {day}
                  </label>
                ),
              )}
            </fieldset>
            <label>
              Inicio
              <input
                type="time"
                name="startTime"
                defaultValue="09:00"
                required
              />
            </label>
            <label>
              Fin
              <input type="time" name="endTime" defaultValue="18:00" required />
            </label>
          </>
        )}
        <button className="gold" disabled={busy}>
          {busy
            ? "Guardando…"
            : action === "brand"
              ? "Guardar marca"
              : action === "service"
                ? "Publicar servicio"
                : "Guardar horario"}
        </button>
        <p role="status">{msg}</p>
      </div>
      <div className="startPreview" style={{ borderTopColor: color }}>
        <span>VISTA DE MARCA</span>
        <strong>{shop.name}</strong>
        <b style={{ color }}>Reservar cita ↗</b>
      </div>
    </form>
  );
}

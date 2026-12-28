"use client";
import { templates, isTemplate } from "@/lib/site";
import {
  useEffectEvent,
  useEffect,
  useState,
  useRef,
  useSyncExternalStore,
} from "react";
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
  slug: string;
  level: number | null;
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
  const formRef = useRef<HTMLFormElement>(null);
  const key = "apertura:" + shop.slug + ":" + action + ":" + shop.version;
  const [preview, display] = useState(""),
    [saved, note] = useState("");
  function sync(el: HTMLFormElement) {
    const f = new FormData(el);
    f.delete("password");
    const template = String(f.get("template") || "");
    f.delete("version");
    display(
      action === "service"
        ? [
            f.get("name"),
            "S/ " + (f.get("price") || "0"),
            f.get("durationMin") + " min",
          ]
            .filter(Boolean)
            .join(" · ")
        : action === "brand"
          ? [
              isTemplate(template) ? templates[template].label : "",
              f.get("address"),
            ]
              .filter(Boolean)
              .join(" · ")
          : [
              f.get("displayName") ||
                team.find((b) => b.id === f.get("barberId"))?.displayName,
              f.get("startTime") + " – " + f.get("endTime"),
            ]
              .filter(Boolean)
              .join(" · "),
    );
    try {
      sessionStorage.setItem(key, JSON.stringify([...f]));
      note("Borrador guardado en esta pestaña");
    } catch {
      note("Borrador local no disponible");
    }
  }
  function populate(el: HTMLFormElement, values: Record<string, string>) {
    for (const [k, v] of Object.entries(values)) {
      const field = el.elements.namedItem(k);
      if (
        field instanceof HTMLInputElement ||
        field instanceof HTMLSelectElement
      )
        field.value = v;
    }
    sync(el);
  }
  const restore = useEffectEvent(populate);
  useEffect(() => {
    const timer = setTimeout(() => {
      const el = formRef.current;
      if (!el) return;
      try {
        const raw = sessionStorage.getItem(key);
        if (!raw) return;
        const saved = new URLSearchParams(JSON.parse(raw));
        saved.delete("password");
        saved.delete("version");
        if (saved.get("primaryColor")) paint(saved.get("primaryColor")!);
        el.querySelectorAll<HTMLInputElement>('input[name="days"]').forEach(
          (c) => {
            c.checked = saved.getAll("days").includes(c.value);
          },
        );
        restore(el, Object.fromEntries(saved));
        note("Borrador recuperado");
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, [key]);

  return (
    <form
      className="startCard"
      ref={formRef}
      onChange={(e) => sync(e.currentTarget)}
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
          try {
            sessionStorage.removeItem(key);
          } catch {}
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
            {shop.level !== null && (
              <label>
                Plantilla de inicio
                <select name="template" defaultValue="">
                  <option value="">Mantener estilo actual</option>
                  {Object.entries(templates)
                    .filter(([, t]) => t.level <= (shop.level ?? 0))
                    .map(([key, t]) => (
                      <option key={key} value={key}>
                        {t.label} · {t.note}
                      </option>
                    ))}
                </select>
              </label>
            )}
            <div className="startLinks">
              {["#D4A853", "#5ce5ce", "#ff9677", "#afb9ff"].map((c) => (
                <button
                  style={{ backgroundColor: c }}
                  key={c}
                  type="button"
                  aria-label={"Elegir " + c}
                  aria-pressed={color === c}
                  onClick={() => {
                    paint(c);
                    populate(formRef.current!, { primaryColor: c });
                  }}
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
            <div className="presets22">
              {[
                ["Corte clásico", "CORTE", "30", "30"],
                ["Perfilado de barba", "BARBA", "20", "20"],
                ["Corte y barba", "COMBO", "45", "50"],
              ].map(([name, category, price, durationMin]) => (
                <button
                  key={name}
                  type="button"
                  onClick={() =>
                    populate(formRef.current!, {
                      name,
                      category,
                      price,
                      durationMin,
                    })
                  }
                >
                  {name}
                </button>
              ))}
            </div>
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
            <div className="presets22">
              {[
                ["09:00", "18:00"],
                ["10:00", "20:00"],
                ["14:00", "21:00"],
              ].map(([startTime, endTime]) => (
                <button
                  type="button"
                  key={startTime}
                  onClick={() =>
                    populate(formRef.current!, { startTime, endTime })
                  }
                >
                  {startTime} – {endTime}
                </button>
              ))}
            </div>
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
        <span>VISTA PREVIA</span>
        <strong>{shop.name}</strong>
        <p>{preview}</p>
        <small>{saved}</small>
        <b style={{ color }}>Reservar cita ↗</b>
      </div>
    </form>
  );
}

"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
const QRCodeSVG = dynamic(
  () => import("qrcode.react").then((m) => m.QRCodeSVG),
  { ssr: false },
);

import { templates } from "@/lib/site";
import { sample, type Sample } from "@/lib/pilot";
import { compatible } from "@/lib/demo-site";
import { resize } from "@/lib/resize-photo";
import { presets } from "./estudio/presets";
import Preview from "./estudio/Preview";
export default function Studio({
  name,
  id,
  version,
  initial,
  plans,
  token,
  expires,
  children,
}: {
  name: string;
  id: string;
  version: string;
  initial: Sample | null;
  plans: { name: string; seats: number; level: number }[];
  token: string | null;
  expires?: string;
  children: React.ReactNode;
}) {
  const start =
    initial ??
    (
      presets.find((p) => p.label.toLowerCase() === name.toLowerCase()) ??
      presets[0]
    ).data;
  const [d, set] = useState(start),
    [busy, wait] = useState(false),
    [message, say] = useState(""),
    [pending, transition] = useTransition(),
    router = useRouter();
  const dirty = JSON.stringify(d) !== JSON.stringify(start),
    active = token ? "/muestra/" + token : "",
    working = busy || pending;
  const valid = plans.filter((p) => compatible(p.seats, p.level, d)),
    patch = (x: Partial<Sample>) => {
      say("");
      set({ ...d, ...x });
    };
  const line = (i: number, x: Partial<Sample["services"][number]>) =>
    patch({
      services: d.services.map((s, j) => (i === j ? { ...s, ...x } : s)),
    });
  async function send(action: "demo" | "expire") {
    if (working) return;
    if (action === "demo" && !sample.safeParse(d).success)
      return say("Revisa los textos, servicios, duración y precios.");
    if (
      token &&
      !confirm(
        action === "expire"
          ? "¿Desactivar el enlace y borrar la propuesta guardada?"
          : "¿Reemplazar el enlace? El anterior dejará de funcionar.",
      )
    )
      return;
    wait(true);
    say("");
    try {
      const res = await fetch("/api/admin/prospect", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action,
          id,
          version,
          sample: action === "demo" ? d : undefined,
        }),
      });
      if (!res.ok) return say((await res.json()).error || "No se guardó.");
      transition(() => router.refresh());
      window.scrollTo(0, 0);
    } catch {
      say("Comprueba tu conexión y actualiza antes de repetir.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <div className="row">
        <h2>{name}</h2>
        <span className="tag">
          {dirty
            ? "Cambios sin guardar"
            : token
              ? "Enlace activo"
              : initial
                ? "Enlace vencido"
                : "Borrador"}
        </span>
      </div>
      {token && (
        <div className="pane share27">
          <div className="row">
            <QRCodeSVG
              value={
                typeof window !== "undefined"
                  ? location.origin + active
                  : active
              }
              size={88}
              marginSize={3}
            />
            <div>
              <strong>Válido hasta el {expires}</strong>
              <p>Comparte solo con el titular. El enlace permite un alta.</p>
            </div>
            <a href={active} className="cta" target="_blank" rel="noreferrer">
              Ver demo ↗
            </a>
            <button
              className="quiet"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.origin + active);
                  say("Enlace copiado");
                } catch {
                  say("Abre la demo y copia su dirección.");
                }
              }}
            >
              Copiar
            </button>
            <button
              className="quiet"
              disabled={working || dirty}
              onClick={() => send("expire")}
            >
              Desactivar
            </button>
          </div>
          {dirty ? (
            <p>
              El enlace conserva la versión anterior. Guarda o restablece para
              activar.
            </p>
          ) : (
            children
          )}
        </div>
      )}
      {message && <p role="status">{message}</p>}
      <div className="grid27">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send("demo");
          }}
        >
          <fieldset disabled={working}>
            <div className="pane">
              <div className="row">
                <h3>Identidad</h3>
                <button
                  type="button"
                  className="quiet"
                  disabled={!dirty}
                  onClick={() => {
                    set(start);
                    say("");
                  }}
                >
                  Restablecer
                </button>
              </div>
              <label>
                Diseño de partida
                <select
                  value=""
                  onChange={(e) => {
                    const p = presets[+e.target.value];
                    if (!dirty || confirm("¿Sustituir portada y carta?"))
                      patch({
                        ...p.data,
                        staff: d.staff,
                        logo: d.logo,
                        address: d.address,
                      });
                  }}
                >
                  <option value="" disabled>
                    {presets.find(
                      (p) =>
                        p.data.title === d.title && p.data.theme === d.theme,
                    )?.label ?? "Personalizado"}
                  </option>
                  {presets.map((p, i) => (
                    <option key={i} value={i}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="duo">
                <label>
                  Plantilla
                  <select
                    value={d.theme}
                    onChange={(e) => {
                      const theme = e.target.value as Sample["theme"];
                      patch({ theme, color: templates[theme].tone });
                    }}
                  >
                    {Object.entries(templates).map(([k, t]) => (
                      <option key={k} value={k}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Color · {d.color}
                  <input
                    type="color"
                    value={d.color}
                    onChange={(e) => patch({ color: e.target.value })}
                  />
                </label>
              </div>
              <label>
                Primera imagen
                <select
                  value={d.cover ?? 0}
                  onChange={(e) => patch({ cover: +e.target.value })}
                >
                  {[
                    "Perfilado de barba",
                    "Corte y textura",
                    "Acabado a medida",
                  ].map((v, i) => (
                    <option value={i} key={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <div className="duo">
                {(["title", "highlight"] as const).map((k) => (
                  <label key={k}>
                    {k === "title" ? "Titular" : "Destacado"}
                    <input
                      maxLength={34}
                      required
                      value={
                        d[k] ?? (k === "title" ? "Tu estilo." : "Tu horario.")
                      }
                      onChange={(e) => patch({ [k]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
              <label>
                Presentación
                <textarea
                  rows={3}
                  required
                  maxLength={220}
                  value={d.intro ?? presets[0].data.intro}
                  onChange={(e) => patch({ intro: e.target.value })}
                />
              </label>
              <label>
                Dirección pública opcional
                <input
                  maxLength={220}
                  value={d.address ?? ""}
                  onChange={(e) => patch({ address: e.target.value })}
                />
              </label>
              <label>
                Logo · JPG, PNG o WebP
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    wait(true);
                    try {
                      patch({ logo: await resize(file, true) });
                    } catch {
                      say("Logo inválido. Máximo 12 MB.");
                    } finally {
                      wait(false);
                    }
                  }}
                />
              </label>
              {d.logo && (
                <button
                  type="button"
                  className="quiet"
                  onClick={() => patch({ logo: "" })}
                >
                  Quitar logo
                </button>
              )}
            </div>
            <div className="pane">
              <h3>Equipo y carta</h3>
              <p>
                Confirma precios, categorías y tiempos con el titular antes del
                alta.
              </p>
              <label>
                Barberos
                <input
                  required
                  type="number"
                  min={1}
                  max={100}
                  value={d.staff || ""}
                  onChange={(e) => patch({ staff: +e.target.value })}
                />
              </label>
              {d.services.map((s, i) => (
                <div key={i} className="line27">
                  <label>
                    Servicio {i + 1}
                    <input
                      required
                      minLength={2}
                      maxLength={80}
                      value={s.name}
                      onChange={(e) => line(i, { name: e.target.value })}
                    />
                  </label>
                  <label>
                    Categoría
                    <select
                      value={s.category ?? "CORTE"}
                      onChange={(e) =>
                        line(i, {
                          category: e.target.value as typeof s.category,
                        })
                      }
                    >
                      {Object.entries({
                        CORTE: "Corte",
                        PEINADO: "Peinado",
                        BARBA: "Barba",
                        COMBO: "Combo",
                        NINOS: "Niños",
                        COLOR: "Color",
                      }).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="duo">
                    {(["price", "durationMin"] as const).map((k) => (
                      <label key={k}>
                        {k === "price" ? "Precio S/" : "Minutos"}
                        <input
                          type="number"
                          required
                          min={k === "price" ? 0.01 : 5}
                          max={k === "price" ? 99999 : 480}
                          step={k === "price" ? 0.01 : 1}
                          value={s[k] || ""}
                          onChange={(e) => line(i, { [k]: +e.target.value })}
                        />
                      </label>
                    ))}
                  </div>
                  {d.services.length > 1 && (
                    <button
                      type="button"
                      className="quiet"
                      onClick={() =>
                        patch({
                          services: d.services.filter((_, j) => i !== j),
                        })
                      }
                    >
                      Quitar
                    </button>
                  )}
                </div>
              ))}
              {d.services.length < 15 && (
                <button
                  type="button"
                  className="quiet"
                  onClick={() =>
                    patch({
                      services: [
                        ...d.services,
                        { name: "", price: 20, durationMin: 30 },
                      ],
                    })
                  }
                >
                  + Añadir servicio
                </button>
              )}
            </div>
            <div className="pane">
              <strong>
                {valid.length
                  ? "Planes compatibles · " +
                    valid.map((p) => p.name).join(", ")
                  : "Sin plan compatible. Revisa la plantilla y el equipo."}
              </strong>
              <p>
                El enlace dura siete días. Si lo reemplazas, el anterior caduca.
                En localhost solo funciona en tu equipo.
              </p>
              <button disabled={!valid.length}>
                {working
                  ? "Procesando…"
                  : token
                    ? "Reemplazar enlace y QR"
                    : "Generar enlace y QR"}
              </button>
              {message && <p>{message}</p>}
            </div>
          </fieldset>
        </form>
        <Preview name={name} d={d} />
      </div>
    </>
  );
}

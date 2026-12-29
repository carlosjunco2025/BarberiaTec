"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
type Story = {
  slug: string;
  title: string;
  summary: string;
  body: string;
  kind: string;
  published: boolean;
};
export default function Manage({
  settings,
  posts,
}: {
  settings: {
    enabled: boolean;
    goal: number;
    limit: number;
    cost: number;
    discount: number;
    ends: string;
  };
  posts: Story[];
}) {
  const [slug, pick] = useState(""),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    router = useRouter();
  const current = posts.find((p) => p.slug === slug);
  function submit(action: string) {
    return async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      wait(true);
      say("");
      const f = new FormData(e.currentTarget);
      try {
        const r = await fetch("/api/admin/commercial", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...Object.fromEntries(f),
            action,
            enabled: f.has("enabled"),
            verified: f.has("verified"),
            published: f.has("published"),
          }),
        });
        const d = await r.json();
        say(d.notice || d.error);
        if (r.ok) router.refresh();
      } catch {
        say("Comprueba tu conexión.");
      } finally {
        wait(false);
      }
    };
  }
  return (
    <>
      <details className="pane">
        <summary>Configurar campaña, objetivos y gasto</summary>
        <form onSubmit={submit("campaign")}>
          <label>
            <input
              name="enabled"
              type="checkbox"
              defaultChecked={settings.enabled}
            />
            Ofrecer el precio fundador a nuevos clientes
          </label>
          <div className="duo">
            <label>
              Descuento base en soles · 1,5 veces en planes desde S/ 79
              <input
                type="number"
                min={1}
                name="discount"
                defaultValue={settings.discount}
                required
              />
            </label>
            <label>
              Máximo de fundadores
              <input
                type="number"
                min={1}
                max={50}
                name="limit"
                defaultValue={settings.limit}
                required
              />
            </label>
            <label>
              Cierre de campaña · Lima
              <input
                type="date"
                name="ends"
                defaultValue={settings.ends}
                required
              />
            </label>
            <label>
              Contactos por día · 5 días por semana
              <input
                type="number"
                name="goal"
                min={1}
                defaultValue={settings.goal}
                required
              />
            </label>
            <label>
              Gasto de captación de los últimos 30 días (S/)
              <input
                type="number"
                min={0}
                step=".01"
                name="cost"
                defaultValue={settings.cost}
                required
              />
            </label>
          </div>
          <p>
            Los cambios conservan los descuentos ya concedidos y las órdenes
            vigentes. El gasto es un dato para el informe.
          </p>
          <button disabled={busy}>Guardar campaña</button>
        </form>
      </details>
      <details className="pane">
        <summary>Blog, casos reales y testimonios</summary>
        <label>
          Contenido
          <select value={slug} onChange={(e) => pick(e.target.value)}>
            <option value="">Nueva publicación</option>
            {posts.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
        <form key={slug} onSubmit={submit("story")}>
          <div className="duo">
            <label>
              Tipo
              <select name="kind" defaultValue={current?.kind}>
                {["Guía", "Caso real", "Testimonio"].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Enlace corto
              <input
                name="slug"
                placeholder="mi-primera-reserva"
                readOnly={!!current}
                defaultValue={slug}
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
              />
            </label>
          </div>
          <label>
            Título
            <input
              name="title"
              defaultValue={current?.title}
              required
              minLength={5}
              maxLength={110}
            />
          </label>
          <label>
            Resumen
            <input
              name="summary"
              defaultValue={current?.summary}
              required
              maxLength={175}
            />
          </label>
          <label>
            Texto
            <textarea
              rows={7}
              name="body"
              minLength={15}
              maxLength={6000}
              required
              defaultValue={current?.body}
            />
          </label>
          <label>
            <input type="checkbox" name="verified" />
            Verifiqué el caso o testimonio y su autorización
          </label>
          <label>
            <input
              type="checkbox"
              name="published"
              defaultChecked={current?.published}
            />
            Publicar en la web
          </label>
          <button disabled={busy}>Guardar contenido</button>
        </form>
      </details>
      <p role="status">{msg}</p>
    </>
  );
}

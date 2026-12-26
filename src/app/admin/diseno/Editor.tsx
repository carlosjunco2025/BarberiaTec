"use client";
import { useEffect, useState } from "react";
import { sections, themes, type Site } from "@/lib/site";
import {
  ImagePlus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Eye,
  Check,
  ExternalLink,
} from "lucide-react";
import { PublicImage } from "@/components/public/PublicImage";
import "./editor.css";

async function resize(file: File, logo: boolean) {
  if (
    file.size > 12 * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw Error("Elige una imagen JPG, PNG o WebP de hasta 12 MB.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(
    1,
    (logo ? 512 : 1800) / Math.max(bitmap.width, bitmap.height),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("No se pudo procesar la foto");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const q of [0.88, 0.74, 0.56, 0.38]) {
    const result = canvas.toDataURL("image/webp", q);
    if (result.length < 900000 && result.startsWith("data:image/webp"))
      return result;
  }
  throw Error("La foto es demasiado grande. Elige una de menor resolución.");
}
const tabs = [
  "Identidad",
  "Portada",
  "Galería",
  "Comparador",
  "Secciones",
  "Contacto",
];
type Photo = Site["left"];
export function Editor({
  initial,
  slug,
  name,
  version,
  draft,
}: {
  initial: Site;
  slug: string;
  name: string;
  version: number;
  draft: boolean;
}) {
  const [site, set] = useState(initial),
    [rev, revision] = useState(version),
    [tab, select] = useState(0);
  const [busy, lock] = useState(false),
    [dirty, change] = useState(false),
    [hasDraft, mark] = useState(draft),
    [message, say] = useState("");
  useEffect(() => {
    if (!dirty) return;
    const leave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [dirty]);
  function update(patch: Partial<Site>) {
    set((s) => ({ ...s, ...patch }));
    change(true);
    say("");
  }
  async function save(action: "draft" | "publish" | "discard") {
    if (
      action === "discard" &&
      !confirm("¿Descartar el borrador y volver al diseño publicado?")
    )
      return;
    if (
      action === "publish" &&
      !confirm("¿Publicar este diseño en la web de " + name + "?")
    )
      return;
    lock(true);
    say("");
    try {
      const res = await fetch("/api/admin/diseno", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          version: rev,
          site: action === "discard" ? undefined : site,
        }),
      });
      if (res.status === 413) {
        say(
          "Las fotos superan el límite de 8 MB por guardado. Quita algunas y agrégalas después de guardar.",
        );
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        say(data.error);
        return;
      }
      set(data.site);
      revision(data.version);
      mark(action === "draft");
      change(false);
      say(
        action === "publish"
          ? "Diseño publicado"
          : action === "draft"
            ? "Borrador guardado. Ya puedes abrir la vista previa."
            : "Borrador descartado",
      );
    } catch {
      say("No se pudo guardar. Revisa la conexión y vuelve a intentarlo.");
    } finally {
      lock(false);
    }
  }
  function upload(label: string, apply: (url: string) => void, logo = false) {
    return (
      <label className="ed-upload">
        <ImagePlus size={16} />
        {label}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label={label}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            lock(true);
            try {
              apply(await resize(file, logo));
            } catch (err) {
              say(
                err instanceof Error
                  ? err.message
                  : "No se pudo leer la imagen",
              );
            } finally {
              lock(false);
            }
          }}
        />
      </label>
    );
  }
  function field(
    label: string,
    value: string,
    apply: (v: string) => void,
    max = 70,
    hint = "",
  ) {
    return (
      <label className="ed-field">
        {label}
        {max === 200 || max === 220 ? (
          <textarea
            rows={3}
            maxLength={max}
            value={value}
            onChange={(e) => apply(e.target.value)}
          />
        ) : (
          <input
            value={value}
            maxLength={max}
            placeholder={hint}
            onChange={(e) => apply(e.target.value)}
          />
        )}
      </label>
    );
  }
  function photo(p: Photo, label: string, apply: (p: Photo) => void) {
    return (
      <div className="ed-photo">
        <PublicImage
          key={p.image.slice(-90)}
          src={p.image}
          alt={p.title}
          className="ed-thumb"
        />
        <div>
          {field(label, p.title, (title) => apply({ ...p, title }), 50)}
          {upload("Cambiar foto · " + label, (image) => apply({ ...p, image }))}
        </div>
      </div>
    );
  }
  function collection(k: "slides" | "gallery", max: number) {
    const list = site[k];
    const replace = (items: Photo[]) => update({ [k]: items });
    return (
      <>
        <div className="ed-row">
          <p>
            {list.length} de {max} fotos ·{" "}
            {k === "slides"
              ? "Avance cada 6 segundos"
              : "La primera imagen es la destacada"}
          </p>
          {list.length < max &&
            upload("Añadir foto", (image) =>
              replace([...list, { image, title: "Foto " + (list.length + 1) }]),
            )}
        </div>
        {list.map((p, i) => (
          <div className="ed-line" key={i}>
            {photo(p, "Foto " + (i + 1), (next) =>
              replace(list.map((v, j) => (j === i ? next : v))),
            )}
            <div className="ed-row">
              {[-1, 1].map((step) => (
                <button
                  key={step}
                  aria-label={
                    (step < 0 ? "Subir" : "Bajar") + " foto " + (i + 1)
                  }
                  disabled={!list[i + step]}
                  onClick={() => {
                    const copy = list.slice();
                    copy.splice(i, 1);
                    copy.splice(i + step, 0, p);
                    replace(copy);
                  }}
                >
                  {step < 0 ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                </button>
              ))}
              <button
                disabled={list.length === 1}
                aria-label={"Quitar foto " + (i + 1)}
                onClick={() => replace(list.filter((_, j) => j !== i))}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </>
    );
  }
  return (
    <div className="ed">
      <div className="ed-row">
        <h1>Diseño web</h1>
        <a href={"/" + slug} target="_blank" rel="noreferrer">
          Ver web publicada <ExternalLink size={15} />
        </a>
      </div>
      <div className="ed-toolbar">
        <div>
          <strong>
            {dirty
              ? "Cambios sin guardar"
              : hasDraft
                ? "Borrador privado"
                : "Versión publicada"}
          </strong>
          <p role="status">
            {busy
              ? "Procesando…"
              : message ||
                "Guarda el borrador para previsualizarlo antes de publicar."}
          </p>
        </div>
        <div className="ed-row">
          {(dirty || hasDraft) && (
            <button disabled={busy} onClick={() => save("discard")}>
              Descartar
            </button>
          )}
          <button disabled={busy || !dirty} onClick={() => save("draft")}>
            Guardar borrador
          </button>
          {!dirty && (
            <a href="/vista-previa" target="_blank" rel="noreferrer">
              <Eye size={16} /> Vista previa
            </a>
          )}
          <button
            className="ed-publish"
            disabled={busy || (!hasDraft && !dirty)}
            onClick={() => save("publish")}
          >
            Publicar
          </button>
        </div>
      </div>
      <fieldset disabled={busy}>
        <div className="ed-tabs">
          {tabs.map((t, i) => (
            <button key={t} aria-pressed={tab === i} onClick={() => select(i)}>
              {t}
            </button>
          ))}
        </div>
        <div className="ed-grid">
          <div className="ed-panel">
            <h2>{tabs[tab]}</h2>
            {tab === 0 && (
              <>
                <div className="ed-row">
                  {(Object.keys(themes) as (keyof typeof themes)[]).map((t) => (
                    <button
                      key={t}
                      aria-pressed={site.theme === t}
                      onClick={() => update({ theme: t })}
                    >
                      {site.theme === t && <Check size={15} />}
                      {themes[t]}
                    </button>
                  ))}
                </div>
                <label className="ed-row">
                  Color principal{" "}
                  <input
                    type="color"
                    value={site.primaryColor}
                    onChange={(e) => update({ primaryColor: e.target.value })}
                  />
                  {site.primaryColor}
                </label>
                <div className="ed-row">
                  {site.logoUrl && (
                    <PublicImage
                      key={site.logoUrl.slice(-90)}
                      src={site.logoUrl}
                      alt="Logo"
                      className="ed-logo"
                    />
                  )}
                  {upload("Subir logo", (logoUrl) => update({ logoUrl }), true)}
                  {site.logoUrl && (
                    <button onClick={() => update({ logoUrl: "" })}>
                      Quitar logo
                    </button>
                  )}
                </div>
                {field(
                  "O usa un logo HTTPS",
                  site.logoUrl.startsWith("https:") ? site.logoUrl : "",
                  (logoUrl) => update({ logoUrl }),
                  1024,
                  "https://…",
                )}
              </>
            )}
            {tab === 1 && (
              <>
                {field("Título", site.title, (title) => update({ title }), 34)}
                {field(
                  "Texto destacado",
                  site.highlight,
                  (highlight) => update({ highlight }),
                  34,
                )}
                {field(
                  "Descripción",
                  site.intro,
                  (intro) => update({ intro }),
                  220,
                )}
                {collection("slides", 6)}
              </>
            )}
            {tab === 2 && collection("gallery", 9)}
            {tab === 3 && (
              <>
                {photo(site.left, "Izquierda", (left) => update({ left }))}
                {photo(site.right, "Derecha", (right) => update({ right }))}
                <button
                  onClick={() => update({ left: site.right, right: site.left })}
                >
                  Intercambiar lados
                </button>
              </>
            )}
            {tab === 4 && (
              <>
                <p>
                  Elige qué se muestra en la portada. Las páginas de servicios y
                  productos siguen disponibles.
                </p>
                <div className="ed-switches">
                  {(Object.keys(sections) as Site["hidden"]).map((k) => (
                    <label key={k}>
                      <input
                        type="checkbox"
                        checked={!site.hidden.includes(k)}
                        onChange={(e) =>
                          update({
                            hidden: e.target.checked
                              ? site.hidden.filter((a) => a !== k)
                              : [...site.hidden, k],
                          })
                        }
                      />
                      {sections[k]}
                    </label>
                  ))}
                </div>
                {(
                  ["services", "team", "work", "products", "final"] as const
                ).map((k) => (
                  <details key={k}>
                    <summary>
                      {sections[k === "work" ? "gallery" : k]} · Textos
                    </summary>
                    {field("Título", site[k].title, (title) =>
                      update({ [k]: { ...site[k], title } }),
                    )}
                    {field(
                      "Descripción",
                      site[k].copy,
                      (copy) => update({ [k]: { ...site[k], copy } }),
                      200,
                    )}
                  </details>
                ))}
              </>
            )}
            {tab === 5 && (
              <>
                {field(
                  "Dirección",
                  site.address,
                  (address) => update({ address }),
                  220,
                )}
                {field(
                  "Enlace a Google Maps",
                  site.mapsUrl,
                  (mapsUrl) => update({ mapsUrl }),
                  1024,
                  "https://…",
                )}
                {field(
                  "Instagram",
                  site.instagram,
                  (instagram) => update({ instagram }),
                  1024,
                  "@usuario o URL HTTPS",
                )}
                {field(
                  "Facebook",
                  site.facebook,
                  (facebook) => update({ facebook }),
                  1024,
                  "Usuario o URL HTTPS",
                )}
                <p>El teléfono y WhatsApp se gestionan en Configuración.</p>
              </>
            )}
            <p>Imágenes JPG, PNG o WebP de hasta 12 MB cada una.</p>
          </div>
          <div className="ed-right">
            <div className="ed-sample" data-look={site.theme}>
              <PublicImage
                priority
                src={site.slides[0].image}
                key={site.slides[0].image.slice(-90)}
                alt=""
                className="absolute inset-0 size-full"
              />
              <div>
                <small>{name}</small>
                <strong>
                  {site.title}
                  <br />
                  <span style={{ color: site.primaryColor }}>
                    {site.highlight}
                  </span>
                </strong>
                <p>{site.intro}</p>
              </div>
            </div>
            <p>Portada · {themes[site.theme]}</p>
          </div>
        </div>
      </fieldset>
    </div>
  );
}

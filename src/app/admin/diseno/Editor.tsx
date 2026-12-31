"use client";
import { Export } from "./Export";
import { Studio, Opinions, type Catalog } from "./Studio";
import { resize as compress } from "@/lib/resize-photo";
import { Live, type Data } from "./Live";
import {
  templates,
  layoutFor,
  sectionKeys,
  tiers,
  planIssue,
  type Template,
  type Snapshot,
} from "@/lib/site";

import { useEffect, useState } from "react";
import { sections, themes, type Site } from "@/lib/site";
import {
  Undo2,
  Redo2,
  RotateCcw,
  ImagePlus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Eye,
  Check,
  ExternalLink,
} from "lucide-react";
import { PublicImage } from "@/components/public/PublicImage";
import SiteTransfer from "./SiteTransfer";
import "./editor.css";

const resize = (file: File, logo: boolean) => compress(file, logo, true);
const tabs = [
  "Plantillas",
  "Portada",
  "Galería",
  "Comparador",
  "Secciones",
  "Contacto",
  "Historial",
  "Multimedia",
  "Opiniones",
];
type Photo = Site["left"];
export function Editor({
  initial,
  start,
  catalog,
  level,
  previous,
  data: content,
  hours,
  slug,
  name,
  version,
  draft,
}: {
  initial: Site;
  start: string;
  catalog: Catalog;
  level: number;
  previous: Snapshot[];
  data: Data["data"];
  hours: Data["hours"];
  slug: string;
  name: string;
  version: number;
  draft: boolean;
}) {
  const [editing, edit] = useState(start === "all" ? "" : start);
  const [direct, toggle] = useState(false);

  const [site, set] = useState(initial),
    [rev, revision] = useState(version),
    [tab, select] = useState(start ? 7 : 0);
  const [busy, lock] = useState(false),
    [dirty, change] = useState(false),
    [hasDraft, mark] = useState(draft),
    [conflict, setConflict] = useState(false),
    [message, say] = useState("");
  const [history, remember] = useState(previous);
  const [saved, checkpoint] = useState(initial);
  const [past, back] = useState<Site[]>([]),
    [future, forward] = useState<Site[]>([]);
  const [keepOrder, preserve] = useState(true);
  const [typing, groupTyping] = useState(false);
  function travel(to: Site, undo: boolean) {
    groupTyping(false);
    if (undo) {
      back(past.slice(0, -1));
      forward([...future, site]);
    } else {
      forward(future.slice(0, -1));
      back([...past, site]);
    }
    set(to);
    change(to !== saved);
    say("");
  }
  function reset() {
    if (
      !confirm(
        "¿Volver al último diseño guardado? Puedes deshacer este paso. La web pública no cambiará.",
      )
    )
      return;
    back([...past.slice(-19), site]);
    forward([]);
    set(saved);
    change(false);
    say("Diseño restablecido. Puedes deshacer este paso.");
  }
  const issue = planIssue(site, level);
  function chooseTemplate(t: Site["theme"]) {
    const order =
      keepOrder &&
      level > 0 &&
      site.order.some((k, i) => sectionKeys[i] !== k) &&
      site.order.some((k, i) => layoutFor(site.theme)[i] !== k)
        ? site.order
        : layoutFor(t);
    const classics = {
      studio: "#c8a66b",
      editorial: "#debc8e",
      cinema: "#efb976",
    };
    const examples = {
      studio: ["Tu estilo.", "Tu horario."],
      editorial: ["Cortes con", "carácter."],
      cinema: ["Tu próxima", "versión."],
      obsidian: ["El arte del", "buen corte."],
      urban: ["Corte limpio.", "Actitud libre."],
      nordic: ["Menos ruido.", "Más estilo."],
      heritage: ["Buen corte,", "buena charla."],
      neon: ["Tu corte.", "Tu señal."],
      executive: ["Tu tiempo,", "bien cuidado."],
    };
    const defaults =
      (site.title === "Tu estilo." && site.highlight === "Tu horario.") ||
      Object.values(examples).some(
        ([a, b]) => a === site.title && b === site.highlight,
      );
    const [title, highlight] = examples[t];
    update({
      theme: t,
      order,
      primaryColor:
        t === "studio" || t === "editorial" || t === "cinema"
          ? classics[t]
          : templates[t].tone,
      ...(defaults ? { title, highlight } : {}),
    });
  }
  function reorder(i: number, delta: number) {
    const order = [...site.order];
    const [key] = order.splice(i, 1);
    order.splice(i + delta, 0, key);
    update({ order });
  }
  useEffect(() => {
    if (!dirty) return;
    const leave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [dirty]);
  function update(patch: Partial<Site>) {
    if (!typing) back((prev) => [...prev.slice(-29), site]);
    forward([]);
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
        if (res.status === 409 && data.error === "El diseño cambió en otra ventana. Recarga antes de guardar.") {
          setConflict(true);
        }
        say(data.error);
        return;
      }
      set(data.site);
      checkpoint(data.site);
      groupTyping(false);
      back([]);
      forward([]);
      remember(data.history);
      revision(data.version);
      setConflict(false);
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
    max = 140,
    hint = "",
  ) {
    return (
      <label
        className="ed-field"
        onChange={() => groupTyping(true)}
        onBlur={() => groupTyping(false)}
      >
        <span>
          {label}
          {max < 1024 && (
            <small aria-hidden="true" className="ed-count">
              {value.length} / {max}
            </small>
          )}
        </span>
        {max >= 140 && max < 1024 ? (
          <textarea
            rows={max === 140 ? 2 : 5}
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
              ? "Portada automática según el movimiento elegido"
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
        <Export
          data={content}
          site={site}
          hours={hours}
          disabled={busy || !!issue}
          dirty={dirty}
        />
        <a href={"/" + slug} target="_blank" rel="noreferrer">
          Ver web publicada <ExternalLink size={15} />
        </a>
      </div>
      <div className="ed-row ed-undo">
        <button
          disabled={busy || !past.length}
          onClick={() => travel(past[past.length - 1], true)}
        >
          <Undo2 size={16} />
          Deshacer
        </button>
        <button
          disabled={busy || !future.length}
          onClick={() => travel(future[future.length - 1], false)}
        >
          <Redo2 size={16} />
          Rehacer
        </button>
        <button disabled={busy || !dirty} onClick={reset}>
          <RotateCcw size={16} />
          Restablecer
        </button>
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
              : issue ||
                message ||
                "Prueba los cambios en vivo. Solo tú y tu equipo autorizado pueden ver el borrador."}
          </p>
        </div>
        <div className="ed-row">
          {(dirty || hasDraft) && (
            <button disabled={busy || conflict} onClick={() => save("discard")}>
              Descartar
            </button>
          )}
          <button
            disabled={busy || conflict || !!issue || !dirty}
            onClick={() => save("draft")}
          >
            Guardar borrador
          </button>
          {!dirty && (
            <a href="/vista-previa" target="_blank" rel="noreferrer">
              <Eye size={16} /> Vista previa
            </a>
          )}
          <button
            className="ed-publish"
            disabled={busy || conflict || !!issue || (!hasDraft && !dirty)}
            onClick={() => save("publish")}
          >
            Publicar
          </button>
        </div>
      </div>
      {conflict && (
        <div role="alert" className="box">
          <p>Otra ventana guardó una versión nueva. Tus cambios siguen en este editor. Exporta el diseño si deseas conservarlos antes de recargar.</p>
          <button type="button" onClick={() => {
            if (!dirty || confirm("¿Recargar y descartar los cambios sin guardar?")) {
              window.location.reload();
            }
          }}>Recargar versión guardada</button>
        </div>
      )}
      <SiteTransfer site={site} catalog={catalog} disabled={busy} onApply={update} />
      <fieldset disabled={busy}>
        <div className="ed-tabs">
          {[7, 8, 0, 1, 2, 3, 4, 5, 6].map((i) => {
            const t = tabs[i];
            return (
              <button
                key={t}
                aria-pressed={tab === i}
                onClick={() => select(i)}
              >
                {t}
              </button>
            );
          })}
        </div>
        <div className="ed-grid">
          <div className="ed-panel">
            <h2>{tabs[tab]}</h2>
            {(tab === 7 || editing) && (
              <Studio {...{ site, catalog, editing, edit, update, resize }} />
            )}
            {tab === 8 && (
              <Opinions site={site} update={update} reviews={content.reviews} />
            )}
            {tab === 0 && (
              <>
                <p>
                  Plan {tiers[level]} · Prueba todos los estilos. Cada plantilla
                  propone su color y, si usas el título de ejemplo, un nuevo
                  titular.
                </p>
                <h3>Colección clásica</h3>
                <div className="edLooks classics">
                  {(["studio", "editorial", "cinema"] as const).map((t) => (
                    <button
                      key={t}
                      data-look={t}
                      aria-pressed={site.theme === t}
                      onClick={() => chooseTemplate(t)}
                    >
                      <span>
                        <PublicImage
                          src={
                            site.slides[
                              ["studio", "editorial", "cinema"].indexOf(t) %
                                site.slides.length
                            ].image
                          }
                          alt=""
                          className="size-full"
                          sizes="160px"
                        />
                      </span>
                      <strong>{themes[t]}</strong>
                      {site.theme === t && <Check size={16} />}
                      <small>
                        {
                          {
                            studio: "Imagen lateral · ventajas",
                            editorial: "Revista · galería",
                            cinema: "Cine · comparador",
                          }[t]
                        }
                      </small>
                    </button>
                  ))}
                </div>
                <h3>Firmas contemporáneas</h3>
                <div className="edLooks">
                  {(Object.keys(templates) as Template[]).map((t) => {
                    const item = templates[t];
                    return (
                      <button
                        key={t}
                        data-look={t}
                        aria-pressed={site.theme === t}
                        onClick={() => chooseTemplate(t)}
                      >
                        <span style={{ background: item.tone }} />
                        <strong>{item.label}</strong>
                        {site.theme === t && <Check size={16} />}
                        <small>{item.note}</small>
                        {item.level > level && (
                          <small>Desde {tiers[item.level]}</small>
                        )}
                      </button>
                    );
                  })}
                </div>
                {level > 0 && (
                  <label>
                    <input
                      type="checkbox"
                      checked={keepOrder}
                      onChange={(e) => preserve(e.target.checked)}
                    />{" "}
                    Conservar mi orden personalizado al cambiar de plantilla
                  </label>
                )}
                <label className="ed-field">
                  Tipografía
                  <select
                    value={site.font}
                    onChange={(e) =>
                      update({ font: e.target.value as Site["font"] })
                    }
                  >
                    <option value="auto">Original</option>
                    <option value="serif">Clásica</option>
                    <option value="sans">Moderna</option>
                    <option value="mono">Monoespaciada</option>
                  </select>
                </label>
                <label className="ed-field">
                  Movimiento
                  <select
                    value={site.motion}
                    onChange={(e) =>
                      update({ motion: e.target.value as Site["motion"] })
                    }
                  >
                    <option value="off">Sin animación</option>
                    <option value="soft">Suave</option>
                    <option value="dynamic">Dinámico · Estudio</option>
                  </select>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={site.whiteLabel}
                    onChange={(e) => update({ whiteLabel: e.target.checked })}
                  />{" "}
                  Ocultar marca de Trimly · Estudio
                </label>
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
                {field("Título", site.title, (title) => update({ title }), 72)}
                {field(
                  "Texto destacado",
                  site.highlight,
                  (highlight) => update({ highlight }),
                  72,
                )}
                {field(
                  "Descripción",
                  site.intro,
                  (intro) => update({ intro }),
                  420,
                )}
                {field(
                  "Vídeo de portada · URL HTTPS opcional",
                  site.video,
                  (video) => update({ video }),
                  1024,
                  "https://…/portada.mp4",
                )}
                <p>
                  En las seis plantillas nuevas, el vídeo sustituye al carrusel.
                  Se conservan las fotos como respaldo.
                </p>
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
                <button
                  onClick={() =>
                    update({ order: layoutFor(site.theme), hidden: [] })
                  }
                >
                  Restablecer secciones de {themes[site.theme]}
                </button>
                <div className="ed-order">
                  {site.order.map((k, i) => (
                    <div key={k}>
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
                      <button
                        aria-label={"Subir " + sections[k]}
                        disabled={!i}
                        onClick={() => reorder(i, -1)}
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        aria-label={"Bajar " + sections[k]}
                        disabled={i === site.order.length - 1}
                        onClick={() => reorder(i, 1)}
                      >
                        <ArrowDown size={15} />
                      </button>
                    </div>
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
                      600,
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
            {tab === 6 && (
              <>
                <p>
                  Últimas cinco versiones sustituidas. Recuperar carga una copia
                  en el editor sin cambiar la web pública.
                </p>
                {!history.length && <p>Aún no hay versiones anteriores.</p>}
                {history.map((h) => (
                  <button
                    key={h.at}
                    onClick={() => {
                      if (
                        !dirty ||
                        confirm("¿Reemplazar los cambios sin guardar?")
                      ) {
                        update(h.site);
                        select(0);
                      }
                    }}
                  >
                    Recuperar {themes[h.site.theme]} ·{" "}
                    {new Date(h.at).toLocaleString("es-PE", {
                      timeZone: "America/Lima",
                    })}
                  </button>
                ))}
              </>
            )}
            <p>
              Fotos fijas JPG, JPEG, PNG o WebP. Máximo 24 MB y 50 megapíxeles
              por archivo. Se optimizan antes de subirlas. Sin SVG ni
              animaciones.
            </p>
          </div>
          <Live
            barbers={catalog.barbers}
            products={catalog.products.filter((p) => p.visible)}
            undo={
              past.length && !busy
                ? () => travel(past[past.length - 1], true)
                : undefined
            }
            redo={
              future.length && !busy
                ? () => travel(future[future.length - 1], false)
                : undefined
            }
            direct={direct}
            toggle={toggle}
            edit={(id) => {
              edit(id);
            }}
            site={site}
            data={content}
            hours={hours}
          />
        </div>
      </fieldset>
    </div>
  );
}

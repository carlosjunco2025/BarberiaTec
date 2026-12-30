"use client";
import { checkImage } from "@/lib/check-image";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  ImagePlus,
  Images,
  Link2,
  RotateCcw,
  Trash2,
  X,
  ArrowLeft,
  ArrowRight,
  SlidersHorizontal,
  Pencil,
} from "lucide-react";
import { getSite, photos, type Site } from "@/lib/site";
import { publicImages } from "@/lib/images";
import { PublicImage } from "@/components/public/PublicImage";
import type { Data } from "./Live";
import "./studio.css";

type Item = { name: string; id: string; imageUrl: string | null };
export type Catalog = {
  products: (Item & {
    price: number;
    stock: number;
    lowStockAlert: number;
    visible: boolean;
  })[];
  services: Item[];
  barbers: {
    displayName: string;
    id: string;
    photoUrl: string | null;
    reviews: {
      id: string;
      rating: number;
      customerName: string;
      comment: string | null;
    }[];
  }[];
};
type Patch = { site: Site; update: (patch: Partial<Site>) => void };
type Props = Patch & {
  catalog: Catalog;
  editing: string;
  edit: (id: string) => void;
  resize: (f: File, logo: boolean) => Promise<string>;
};
type Photo = Site["left"];
type Slot = {
  key: string;
  name: string;
  group: string;
  list: Photo[];
  original: Photo[];
};
const defaults = getSite({
  primaryColor: "#ffffff",
  logoUrl: null,
  address: null,
  instagram: null,
  facebook: null,
  mapsUrl: null,
});
const center = { x: 50, y: 50, zoom: 1 };
function slots(site: Site, c: Catalog) {
  const rows: Slot[] = [];
  function single(
    key: string,
    name: string,
    group: string,
    url: string | null,
  ) {
    const original = url ? [{ title: name.slice(0, 50), image: url }] : [];
    rows.push({
      key,
      name,
      group,
      original,
      list: site.media[key] ?? original,
    });
  }
  rows.push({
    key: "logo",
    group: "Portada",
    name: "Logo",
    list: site.logoUrl ? [{ title: "Logo", image: site.logoUrl }] : [],
    original: [],
  });
  for (const group of ["slides", "gallery"] as const)
    site[group].forEach((p, i) =>
      rows.push({
        key: group + "-" + i,
        name: p.title,
        group: group === "slides" ? "Portada" : "Galería",
        list: [p],
        original: [defaults[group][i % defaults[group].length]],
      }),
    );
  for (const key of ["left", "right"] as const)
    rows.push({
      key,
      name: key === "left" ? "Izquierda" : "Derecha",
      group: "Comparador",
      list: [site[key]],
      original: [defaults[key]],
    });
  for (const item of c.products)
    single(
      "product-" + item.id,
      item.name,
      "Productos",
      item.imageUrl || publicImages.products[0],
    );
  for (const item of c.barbers)
    single("barber-" + item.id, item.displayName, "Barberos", item.photoUrl);
  c.services.forEach((item, i) =>
    single(
      "service-" + item.id,
      item.name,
      "Servicios",
      item.imageUrl || publicImages.services[i % publicImages.services.length],
    ),
  );
  single("banner-products", "Tienda", "Fondos", publicImages.products[1]);
  single("banner-services", "Servicios", "Fondos", publicImages.hero[1]);
  single("banner-team", "Barberos", "Fondos", publicImages.hero[0]);
  const cats = ["CORTE", "BARBA", "COMBO", "PEINADO", "COLOR", "NINOS"];
  Object.entries(publicImages.categories).forEach(([name, url], i) =>
    single(
      "category-" + cats[i],
      ["Cortes", "Barba", "Combos", "Peinados", "Color", "Niños"][i] ?? name,
      "Categorías",
      url,
    ),
  );
  return rows;
}

export function Studio(props: Props) {
  const { site, catalog, editing, edit, update } = props;
  const rows = slots(site, catalog);
  const [group, choose] = useState("Productos");
  const [q, search] = useState("");
  const groups = ["Biblioteca", ...new Set(rows.map((r) => r.group))];
  const current = rows.find((r) => r.key === editing);
  const library = [
    ...new Set(
      [
        ...site.library,
        site.logoUrl,
        ...photos(site).map((p) => p.image),
      ].filter(Boolean),
    ),
  ];
  const results = rows.filter((r) =>
    q
      ? r.name.toLocaleLowerCase().includes(q.toLocaleLowerCase())
      : r.group === group,
  );
  return (
    <section className="mediaHub">
      <div className="mediaPitch">
        <Images size={25} />
        <div>
          <strong>Fotos de tu web</strong>
          <p>
            Elige una sección o activa «Editar fotos» en la vista en vivo.
            Publica cuando estés listo.
          </p>
        </div>
      </div>
      <input
        type="search"
        placeholder="Buscar producto, servicio o barbero"
        aria-label="Buscar fotos"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      <div className="mediaGroups">
        {groups.map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={!q && group === g}
            onClick={() => {
              search("");
              choose(g);
            }}
          >
            {g}
          </button>
        ))}
      </div>
      {group === "Biblioteca" && !q ? (
        <>
          <p>
            Fotos disponibles para reutilizar. Quitar de la biblioteca no
            modifica las fotos en uso.
          </p>
          <button onClick={() => edit("library")}>
            <ImagePlus size={17} /> Subir a la biblioteca
          </button>
          <div className="mediaShelf">
            {library.map((src, i) => (
              <div key={src}>
                <PublicImage
                  src={src}
                  alt={"Foto " + (i + 1)}
                  className="mediaTile"
                />
                {site.library.includes(src) && (
                  <button
                    aria-label={"Quitar de biblioteca " + (i + 1)}
                    onClick={() =>
                      update({ library: site.library.filter((u) => u !== src) })
                    }
                  >
                    <Trash2 size={15} />
                    Quitar
                  </button>
                )}
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="mediaCards">
            {results.map((r) => (
              <button
                className="mediaCard"
                key={r.key}
                type="button"
                onClick={() => edit(r.key)}
              >
                <PublicImage
                  className="mediaTile"
                  src={r.list[0]?.image}
                  framing={r.list[0]?.framing}
                  alt=""
                />
                <span>
                  <strong>{r.name}</strong>
                  <small>
                    {r.group} · {r.list.length}{" "}
                    {r.list.length === 1 ? "foto" : "fotos"}
                  </small>
                </span>
                <Pencil size={15} />
              </button>
            ))}
          </div>
          {!results.length && <p>No hay elementos en esta selección.</p>}
        </>
      )}
      {editing && (current || editing === "library") && (
        <Picker
          key={editing}
          {...props}
          library={library}
          row={
            current ?? {
              name: "Nueva foto",
              key: "library",
              group: "Biblioteca",
              list: [],
              original: [],
            }
          }
        />
      )}
    </section>
  );
}
function Picker({
  site,
  edit,
  row,
  resize,
  library,
  update,
}: Props & { row: Slot; library: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { key, name, group } = row;
  const isProduct = key.startsWith("product-"),
    pool = key === "library";
  const [list, set] = useState(row.list),
    [index, select] = useState(0);
  const [url, type] = useState(""),
    [err, say] = useState(""),
    [busy, lock] = useState(false);
  const [restore, reset] = useState(false);
  const photo = list[index];
  const crop =
    photo?.framing ??
    (key.startsWith("service-") ? { ...center, y: 8 } : center);
  const canRemove =
    !["Portada", "Comparador", "Galería"].includes(group) || key === "logo";
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  function change(next: Photo[]) {
    set(next);
    reset(false);
    say("");
  }
  function replace(image: string) {
    if (list.some((p, i) => i !== index && p.image === image)) {
      say("Esta foto ya está en el producto.");
      return;
    }
    const next = list.slice();
    next[index] = { image, title: photo?.title || name.slice(0, 50) || "Foto" };
    change(next);
    type("");
  }
  async function upload(file?: File) {
    if (!file) return;
    lock(true);
    try {
      replace(await resize(file, key === "logo"));
    } catch (e) {
      say(e instanceof Error ? e.message : "No se pudo abrir la foto.");
    } finally {
      lock(false);
    }
  }
  async function link() {
    try {
      lock(true);
      replace(await checkImage(url));
    } catch {
      say(
        "Usa un enlace HTTPS directo a una imagen accesible o sube el archivo.",
      );
    } finally {
      lock(false);
    }
  }
  function move(to: number) {
    const next = list.slice();
    next.splice(to, 0, ...next.splice(index, 1));
    change(next);
    select(to);
  }
  function save() {
    const [field, num] = key.split("-");
    if (pool) {
      if (photo)
        update({ library: [...new Set([...site.library, photo.image])] });
    } else if (key === "logo") update({ logoUrl: photo?.image ?? "" });
    else if (key === "left" || key === "right") update({ [key]: list[0] });
    else if (field === "gallery" || field === "slides")
      update({
        [field]: site[field].map((p, i) => (i === Number(num) ? list[0] : p)),
      });
    else {
      const media = { ...site.media };
      if (restore) delete media[key];
      else media[key] = list;
      update({ media });
    }
    edit("");
  }
  return (
    <dialog
      className="photoDialog"
      ref={dialog}
      aria-label={"Editar " + name}
      onCancel={() => edit("")}
    >
      <header>
        <div>
          <small>{group.toUpperCase()}</small>
          <h2>{name}</h2>
        </div>
        <button onClick={() => edit("")} aria-label="Cerrar editor de foto">
          <X size={20} />
        </button>
      </header>
      <fieldset disabled={busy}>
        {isProduct && (
          <>
            <p>
              La primera es la portada. Selecciona una foto para sustituirla.
            </p>
            <div className="photoStrip">
              {list.map((p, i) => (
                <button
                  key={i}
                  aria-label={"Foto " + (i + 1)}
                  aria-pressed={index === i}
                  onClick={() => {
                    select(i);
                    say("");
                  }}
                >
                  <PublicImage
                    className="mediaTile"
                    src={p.image}
                    framing={p.framing}
                    alt=""
                  />
                </button>
              ))}
              {list.length < 5 && (
                <button
                  aria-label="Añadir foto al producto"
                  aria-pressed={index === list.length}
                  onClick={() => select(list.length)}
                >
                  <ImagePlus size={20} />
                </button>
              )}
            </div>
          </>
        )}
        {photo ? (
          <PublicImage
            src={photo.image}
            framing={photo.framing}
            alt={name}
            className={
              "photoStage " +
              (isProduct
                ? "square"
                : key.startsWith("service-")
                  ? "cutStage"
                  : "")
            }
          />
        ) : (
          <div className="photoStage vacant">
            <Images />
            Elige una imagen
          </div>
        )}
        <div className="ed-row">
          {[false, true].map((camera) => (
            <label className="ed-upload" key={String(camera)}>
              {camera ? <Camera size={17} /> : <ImagePlus size={17} />}
              {camera ? "Cámara" : "Subir foto"}
              <input
                type="file"
                aria-label={camera ? "Cámara" : "Subir foto"}
                capture={camera ? "environment" : undefined}
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  void upload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          ))}
          <small>JPG, PNG o WebP · Hasta 24 MB y 50 MP por foto</small>
          {isProduct && photo && list.length > 1 && (
            <>
              <button
                disabled={!index}
                aria-label="Mover antes"
                onClick={() => move(index - 1)}
              >
                <ArrowLeft size={16} />
              </button>
              <button
                aria-label="Mover después"
                disabled={index === list.length - 1}
                onClick={() => move(index + 1)}
              >
                <ArrowRight size={16} />
              </button>
            </>
          )}
        </div>
        {busy && <p role="status">Procesando foto…</p>}
        {err && <p role="alert">{err}</p>}
        {photo && !pool && key !== "logo" && (
          <details>
            <summary>
              <SlidersHorizontal size={16} /> Recorte y posición
            </summary>
            {(["zoom", "x", "y"] as const).map((k, i) => (
              <label className="cropRow" key={k}>
                {["Zoom", "Horizontal", "Vertical"][i]}
                <input
                  type="range"
                  min={i ? 0 : 1}
                  max={i ? 100 : 3}
                  step={i ? 1 : 0.01}
                  value={crop[k]}
                  onChange={(e) =>
                    change(
                      list.map((p, j) =>
                        j === index
                          ? {
                              ...p,
                              framing: { ...crop, [k]: Number(e.target.value) },
                            }
                          : p,
                      ),
                    )
                  }
                />
              </label>
            ))}
            <button
              onClick={() =>
                change(
                  list.map((p, j) =>
                    j === index ? { ...p, framing: center } : p,
                  ),
                )
              }
            >
              Centrar y ajustar
            </button>
          </details>
        )}
        {!pool && (
          <details>
            <summary>
              <Images size={17} /> Biblioteca · {library.length}
            </summary>
            <div className="mediaShelf">
              {library.map((src, i) => (
                <button
                  key={src}
                  onClick={() => replace(src)}
                  aria-label={"Usar foto " + (i + 1)}
                >
                  <PublicImage className="mediaTile" src={src} alt="" />
                </button>
              ))}
            </div>
          </details>
        )}
        <details>
          <summary>
            <Link2 size={17} /> Enlace HTTPS
          </summary>
          <div className="mediaUrl">
            <input
              aria-label="Enlace de la imagen"
              type="url"
              placeholder="https://…"
              maxLength={2048}
              value={url}
              onChange={(e) => type(e.target.value)}
            />
            <button onClick={link}>Usar enlace</button>
          </div>
        </details>
        {!pool && (
          <div className="ed-row">
            <button
              onClick={() => {
                change(row.original);
                reset(true);
                select(0);
              }}
            >
              <RotateCcw size={15} />
              Restaurar original
            </button>
            {photo && canRemove && (
              <button
                onClick={() => {
                  change(list.filter((_, j) => j !== index));
                  select(Math.max(0, index - 1));
                }}
              >
                <Trash2 size={15} />
                Quitar
              </button>
            )}
          </div>
        )}
      </fieldset>
      <footer>
        <button onClick={() => edit("")}>Cancelar</button>
        <button
          disabled={busy || (pool && !photo)}
          className="ed-publish"
          onClick={save}
        >
          <Check size={16} />
          Aplicar
        </button>
      </footer>
    </dialog>
  );
}

export function Opinions({
  site,
  update,
  reviews,
}: Patch & { reviews: Data["data"]["reviews"] }) {
  const entries =
    site.testimonials ??
    reviews
      .filter((r) => r.comment?.trim())
      .map(({ customerName, rating, comment }) => ({
        customerName: customerName.slice(0, 60),
        rating,
        comment: comment!.slice(0, 360),
      }));
  return (
    <div className="mediaHub">
      <div className="mediaPitch">
        <Pencil size={19} />
        <p>
          {site.testimonials === null
            ? "Se muestran las reseñas más recientes."
            : "Selección manual activa."}{" "}
          Editar crea una selección para la portada. Las reseñas originales y la
          puntuación real se conservan.
        </p>
      </div>
      <div className="ed-row">
        <button
          disabled={entries.length >= 8}
          onClick={() =>
            update({
              testimonials: [
                { customerName: "", comment: "", rating: 5 },
                ...entries,
              ],
            })
          }
        >
          Añadir testimonio
        </button>
        {site.testimonials !== null && (
          <button onClick={() => update({ testimonials: null })}>
            Volver a reseñas automáticas
          </button>
        )}
      </div>
      {entries.map((r, i) => {
        const patch = (p: Partial<typeof r>) =>
          update({
            testimonials: entries.map((a, j) => (i === j ? { ...a, ...p } : a)),
          });
        return (
          <div className="quoteEdit" key={i}>
            <label className="ed-field">
              Nombre
              <input
                maxLength={60}
                value={r.customerName}
                onChange={(e) => patch({ customerName: e.target.value })}
              />
            </label>
            <label className="ed-field">
              Comentario
              <textarea
                rows={3}
                maxLength={360}
                value={r.comment}
                onChange={(e) => patch({ comment: e.target.value })}
              />
            </label>
            <div className="ed-row">
              <select
                aria-label="Estrellas"
                value={r.rating}
                onChange={(e) => patch({ rating: +e.target.value })}
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {"★".repeat(n)}
                  </option>
                ))}
              </select>
              <button
                disabled={!i}
                onClick={() =>
                  update({
                    testimonials: [r, ...entries.filter((_, j) => j !== i)],
                  })
                }
              >
                Destacar
              </button>
              <button
                aria-label="Quitar de portada"
                onClick={() =>
                  update({ testimonials: entries.filter((_, j) => j !== i) })
                }
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

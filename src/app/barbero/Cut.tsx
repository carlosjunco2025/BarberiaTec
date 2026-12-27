"use client";
import { useState, useRef } from "react";
import Image from "next/image";
import { Camera, ClipboardList, LockKeyhole, X } from "lucide-react";
import { inspectPhoto } from "@/lib/photo-format";
const empty = {
  style: "",
  guard: "",
  fade: "",
  top: "",
  product: "",
  notes: "",
};
type Fields = typeof empty;
type RecordData = Fields & {
  photos: { id: string; angle: string }[];
  updatedAt: string;
};
type Bundle = {
  current: RecordData | null;
  granted: boolean;
  history: { startAt: string; cut: RecordData }[];
};
const labels: Record<keyof Fields, string> = {
  style: "Nombre del corte",
  guard: "Guía de máquina",
  fade: "Degradado",
  top: "Largo superior",
  product: "Acabado y producto",
  notes: "Notas técnicas",
};
async function encode(file: File) {
  if (file.size > 8 * 1024 * 1024) throw Error("La imagen supera 8 MB.");
  inspectPhoto(new Uint8Array(await file.arrayBuffer()), file.type, 24000000);
  const img = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas"),
      scale = Math.min(1, 1280 / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("No se pudo procesar la imagen.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const uri = canvas.toDataURL("image/webp", 0.82);
    if (!uri.startsWith("data:image/webp;") || uri.length > 900000)
      throw Error(
        "Usa una imagen de menor resolución o un navegador con WebP.",
      );
    return uri;
  } finally {
    img.close();
  }
}
export default function Cut({
  id,
  name,
  service,
}: {
  id: string;
  name: string;
  service: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [bundle, set] = useState<Bundle | null>(null),
    [fields, fill] = useState<Fields>(empty),
    [busy, wait] = useState(false),
    [msg, say] = useState(""),
    [view, select] = useState("Ficha");
  const url = "/api/barbero/ficha?id=" + encodeURIComponent(id);
  async function read(reset = false) {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) throw Error("No se pudo consultar esta ficha.");
    const data: Bundle = await r.json();
    set(data);
    if (reset) fill(data.current ?? { ...empty, style: service });
  }
  async function run(body?: object, file?: File) {
    if (busy) return;
    wait(true);
    say("");
    try {
      if (body) {
        const uri = file ? await encode(file) : undefined;
        const r = await fetch("/api/barbero/ficha", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...body, id, uri }),
        });
        if (!r.ok)
          throw Error((await r.json()).error || "No se guardó la ficha.");
      }
      await read(!body);
      if (body) say("Cambios guardados");
    } catch (e) {
      say(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      wait(false);
    }
  }
  function gallery(cut: RecordData, current = false) {
    return (
      <div className="cutGallery">
        {cut.photos.map((p) => (
          <div key={p.id}>
            <a target="_blank" rel="noreferrer" href={url + "&photo=" + p.id}>
              <Image
                unoptimized
                src={url + "&photo=" + p.id}
                width={240}
                height={240}
                alt={p.angle}
              />
              {p.angle}
            </a>
            {current && (
              <button
                disabled={busy}
                onClick={() =>
                  confirm("¿Eliminar esta foto?") &&
                  run({ action: "remove", photoId: p.id })
                }
              >
                Eliminar
              </button>
            )}
          </div>
        ))}
      </div>
    );
  }
  return (
    <>
      <button
        className="cutOpen"
        onClick={() => {
          set(null);
          select("Ficha");
          dialog.current?.showModal();
          run();
        }}
      >
        <ClipboardList size={16} />
        Ficha técnica
      </button>
      <dialog
        aria-label={"Ficha de " + name}
        ref={dialog}
        className="cutDialog"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => set(null)}
      >
        <div className="cutHead">
          <div>
            <small>
              <LockKeyhole size={13} /> FICHA PRIVADA
            </small>
            <h2>{name}</h2>
          </div>
          <button
            disabled={busy}
            aria-label="Cerrar ficha"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        <div className="cutTabs">
          {["Ficha", "Fotos", "Historial"].map((t) => (
            <button
              key={t}
              aria-pressed={view === t}
              onClick={() => {
                select(t);
                say("");
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <p role="status">{busy ? "Procesando…" : msg}</p>
        {bundle && view === "Ficha" && (
          <form
            className="cutFields"
            onSubmit={(e) => {
              e.preventDefault();
              run({
                ...fields,
                action: "save",
                version: bundle.current?.updatedAt ?? "",
              });
            }}
          >
            {(Object.keys(labels) as (keyof Fields)[]).map((key) => (
              <label key={key}>
                {labels[key]}
                {key === "notes" ? (
                  <textarea
                    rows={3}
                    maxLength={800}
                    value={fields.notes}
                    onChange={(e) => fill({ ...fields, notes: e.target.value })}
                  />
                ) : (
                  <input
                    required={key === "style"}
                    maxLength={100}
                    placeholder={
                      {
                        guard: "0.5 a 2",
                        fade: "Medio",
                        top: "5 cm",
                        product: "Arcilla mate",
                        style: service,
                      }[key]
                    }
                    value={fields[key]}
                    onChange={(e) => fill({ ...fields, [key]: e.target.value })}
                  />
                )}
              </label>
            ))}
            <button className="bpPrimary" disabled={busy}>
              Guardar ficha
            </button>
          </form>
        )}
        {bundle && view === "Fotos" && (
          <div className="cutPhoto">
            <p>
              Uso privado para repetir el corte. Las fotos nunca se publican en
              la web.
            </p>
            {!bundle.current ? (
              <p>Primero guarda la ficha del corte.</p>
            ) : !bundle.granted ? (
              <button
                className="bpPrimary"
                disabled={busy}
                onClick={() =>
                  confirm(
                    "¿El cliente autorizó guardar fotos de sus cortes para uso interno de esta barbería?",
                  ) && run({ action: "consent", granted: true })
                }
              >
                Registrar consentimiento del cliente
              </button>
            ) : (
              <>
                {gallery(bundle.current, true)}
                {["Frontal", "Lateral", "Posterior"]
                  .filter(
                    (angle) =>
                      !bundle.current?.photos.some((p) => p.angle === angle),
                  )
                  .map((angle) => (
                    <label className="uploadCut" key={angle}>
                      <Camera size={18} />
                      Añadir vista {angle.toLowerCase()}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={busy}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (f) run({ action: "photo", angle }, f);
                        }}
                      />
                    </label>
                  ))}
                <p>JPG, PNG o WebP · Hasta 8 MB y 24 megapíxeles.</p>
                <button
                  disabled={busy}
                  onClick={() =>
                    confirm(
                      "¿Retirar el consentimiento y eliminar TODAS las fotos de este cliente en la barbería?",
                    ) && run({ action: "consent", granted: false })
                  }
                >
                  Retirar permiso y eliminar todas las fotos
                </button>
              </>
            )}
          </div>
        )}
        {bundle &&
          view === "Historial" &&
          (!bundle.history.length ? (
            <p>Aún no hay cortes anteriores contigo.</p>
          ) : (
            bundle.history.map(({ startAt, cut }) => (
              <div className="cutPast" key={startAt}>
                <small>
                  {new Date(startAt).toLocaleDateString("es-PE", {
                    timeZone: "America/Lima",
                  })}
                </small>
                <h3>{cut.style}</h3>
                <p>
                  {[cut.guard, cut.fade, cut.top, cut.product]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p>{cut.notes}</p>
                {gallery(cut)}
                <button
                  onClick={() => {
                    fill({
                      style: cut.style,
                      guard: cut.guard,
                      fade: cut.fade,
                      top: cut.top,
                      product: cut.product,
                      notes: cut.notes,
                    });
                    select("Ficha");
                    say("Revisa los datos antes de guardar.");
                  }}
                >
                  Repetir este corte
                </button>
              </div>
            ))
          ))}
      </dialog>
    </>
  );
}

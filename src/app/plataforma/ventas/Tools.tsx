"use client";
import { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import { contacts, csvRows, excelRows } from "@/lib/customer-sheet";
import { link } from "@/lib/pilot";
import { Download, MapPin } from "lucide-react";
type Contact = {
  id: string;
  name: string;
  phone: string;
  district: string;
  source: string;
  seller: string;
  visit: string;
  demo: string;
};
type Plan = { name: string; offer: number; cents: number };
export default function Tools({
  agents,
  leads,
  plans,
  origin,
}: {
  agents: { id: string; name: string }[];
  leads: Contact[];
  plans: Plan[];
  origin: string;
}) {
  const [id, choose] = useState(""),
    [agent, pick] = useState(leads[0]?.seller || agents[0]?.id || ""),
    [rows, load] = useState<ReturnType<typeof contacts>>([]),
    [msg, say] = useState(""),
    [format, set] = useState(0),
    [template, select] = useState(0),
    [busy, wait] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    [slide, show] = useState(0);
  const router = useRouter(),
    qr = useRef<SVGSVGElement>(null);
  const l = leads.find((x) => x.id === id) || leads[0],
    rep = agents.find((x) => x.id === agent);
  const address =
    origin + "/?seller=" + encodeURIComponent(agent) + "&utm_source=visita";
  const url = l?.demo || address;
  const talk = [
    "Hola, " +
      (l?.name || "equipo") +
      ". Soy " +
      rep?.name +
      " de BarberiaTec. ¿Cómo coordinan sus citas? Puedo mostrarles una agenda personalizada sin compromiso. " +
      url,
    "¿Probamos el primer horario juntos? La agenda se abre desde el celular y pueden seguir usando WhatsApp. " +
      url,
    "¿Les preocupa el precio? Revisemos cuánto margen deja un corte y cuántas citas adicionales cubrirían la cuota. " +
      url,
  ];
  const visits = leads
    .filter((c) => c.visit)
    .sort((a, b) => a.visit.localeCompare(b.visit));
  async function submit(e: React.FormEvent<HTMLFormElement>, action: string) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    wait(true);
    try {
      const r = await fetch("/api/admin/commercial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          action,
          id: l?.id,
          rows: action === "import" ? rows : undefined,
          visit: data.visit ? data.visit + ":00-05:00" : "",
        }),
      });
      const d = await r.json();
      say(d.error || d.notice);
      if (r.ok) {
        load([]);
        router.refresh();
      }
    } catch {
      say("Comprueba la conexión.");
    } finally {
      wait(false);
    }
  }
  async function download() {
    if (!qr.current) return;
    const image = new Image();
    image.src =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(qr.current));
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = [1350, 1080, 1920, 620][format];
    const g = canvas.getContext("2d")!,
      h = canvas.height;
    const grad = g.createLinearGradient(0, 0, 1080, h);
    grad.addColorStop(0, "#173632");
    grad.addColorStop(1, "#080f19");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1080, h);
    g.fillStyle = "#71ebcd";
    g.font = "bold 36px Arial";
    g.fillText(
      "BARBERIATEC   /   " + (rep?.name || "Ventas").toUpperCase(),
      68,
      86,
      925,
    );
    g.fillStyle = "white";
    g.font = "bold 78px Georgia";
    g.fillText(l?.name || "Tu barbería", 68, 205, 920);
    g.font = "38px Arial";
    g.fillText("Reservas online · Caja · Comisiones", 68, 275, 910);
    if (h >= 1080) {
      g.font = "bold 48px Arial";
      plans.slice(0, 3).forEach((p, i) => {
        g.fillStyle = "#edcd87";
        g.fillText(
          p.name + "    S/ " + p.offer / 100 + " al mes",
          68,
          405 + i * 83,
          915,
        );
      });
      g.fillStyle = "#c5d4de";
      g.font = "30px Arial";
      g.fillText(
        plans.some((p) => p.offer !== p.cents)
          ? "Fundadores · 12 meses · Sujeto a plazas y vigencia"
          : "Cuotas por barbería en soles",
        68,
        665,
        910,
      );
    }
    g.drawImage(image, 68, h - 293, 230, 230);
    g.fillStyle = "white";
    g.font = "bold 45px Arial";
    g.fillText("Prueba 14 días", 344, h - 196);
    g.font = "32px Arial";
    g.fillText("Escanea para empezar", 344, h - 130);
    const a = document.createElement("a");
    a.href = canvas.toDataURL();
    a.download = "BarberiaTec-" + format + ".png";
    a.click();
  }
  const reps = (initial: string) => (
    <label>
      Responsable
      <select name="seller" defaultValue={initial}>
        <option value="">Sin asignar</option>
        {agents.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <section id="kit" className="pane tools24">
      <span className="tag">Ventas / Trabajo de campo</span>
      <h2>Agenda y kit comercial</h2>
      <details>
        <summary>Importar contactos autorizados</summary>
        <form onSubmit={(e) => submit(e, "import")}>
          <p>
            CSV o XLSX · nombre y whatsapp · Máximo 150 filas y 500 KB. Se
            omiten teléfonos repetidos.
          </p>
          <input
            type="file"
            aria-label="Archivo de prospectos"
            accept=".csv,.xlsx"
            onChange={async (e) => {
              load([]);
              say("");
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                if (f.size > 500000) throw Error();
                const items = contacts(
                  /xlsx$/i.test(f.name)
                    ? await excelRows(new Uint8Array(await f.arrayBuffer()))
                    : csvRows(await f.text()),
                );
                if (items.length > 150) throw Error();
                load(items);
              } catch {
                say("Revisa el formato, tamaño y las columnas.");
              }
            }}
          />
          {rows.length > 0 && (
            <>
              <p>
                {rows.length} filas ·{" "}
                {rows
                  .slice(0, 3)
                  .map((r) => r.name)
                  .join(", ")}
              </p>
              <div className="duo">
                {reps(agent)}
                <label>
                  Distrito
                  <input name="district" />
                </label>
                <label>
                  Origen
                  <input name="source" defaultValue="Visita" />
                </label>
              </div>
              <button disabled={busy}>Confirmar importación</button>
            </>
          )}
        </form>
      </details>
      <p role="status">{msg}</p>
      {l && (
        <>
          <label>
            Contacto
            <select
              value={l.id}
              onChange={(e) => {
                choose(e.target.value);
                pick(
                  leads.find((x) => x.id === e.target.value)?.seller || agent,
                );
              }}
            >
              {leads.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <form key={l.id} onSubmit={(e) => submit(e, "assign")}>
            <div className="duo">
              {reps(l.seller)}
              <label>
                Distrito
                <input name="district" defaultValue={l.district} />
              </label>
              <label>
                Visita · Hora de Lima
                <input
                  type="datetime-local"
                  name="visit"
                  defaultValue={l.visit}
                />
              </label>
              <label>
                Origen
                <input name="source" defaultValue={l.source} />
              </label>
            </div>
            <button disabled={busy}>Guardar visita</button>
          </form>
          <details>
            <summary>Visitas programadas · {visits.length}</summary>
            {visits.map((v) => (
              <div key={v.id} className="line">
                <MapPin size={16} />
                {v.visit.replace("T", " ")} · {v.name} · {v.district} ·{" "}
                {agents.find((a) => a.id === v.seller)?.name || "Sin asignar"}
              </div>
            ))}
          </details>
        </>
      )}
      <div className="line">
        <h2>Material para presentar</h2>
      </div>
      <div className="duo">
        <div>
          <label>
            Enlace individual
            <select value={agent} onChange={(e) => pick(e.target.value)}>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <p>{address}</p>
          <label>
            Guion
            <select value={template} onChange={(e) => select(+e.target.value)}>
              {[
                "Primer contacto",
                "Ya tengo WhatsApp",
                "Me preocupa el precio",
              ].map((t, i) => (
                <option key={t} value={i}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <p>{talk[template]}</p>
          {l && (
            <a
              className="cta quiet"
              href={link(l.phone, talk[template])}
              target="_blank"
              rel="noreferrer"
            >
              Preparar WhatsApp ↗
            </a>
          )}
        </div>
        <div>
          <label>
            Formato
            <select value={format} onChange={(e) => set(+e.target.value)}>
              {[
                "Folleto vertical",
                "Instagram · Cuadrado",
                "Historia / TikTok",
                "Tarjeta digital",
              ].map((t, i) => (
                <option key={t} value={i}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <p>
            El QR dirige a{" "}
            {l?.demo ? "la demo temporal" : "la página del vendedor"}. Los
            enlaces locales solo abren en este ordenador.
          </p>
          <div className="row">
            <button
              onClick={() =>
                download().catch(() => say("No se pudo crear la imagen."))
              }
            >
              <Download size={16} />
              Imagen PNG
            </button>
            <button
              className="quiet"
              onClick={() => {
                show(0);
                dialog.current?.showModal();
              }}
            >
              Presentar
            </button>
            <button className="quiet" onClick={() => window.print()}>
              Propuesta PDF
            </button>
          </div>
        </div>
      </div>
      <dialog
        className="sheet23"
        ref={dialog}
        aria-label="Presentación comercial"
      >
        <div className="row">
          <small>BARBERIATEC · {slide + 1} / 3</small>
          <button className="quiet" onClick={() => dialog.current?.close()}>
            Cerrar
          </button>
        </div>
        <section aria-live="polite" className="proposal24">
          {slide === 0 ? (
            <>
              <small>{l?.name || "Tu barbería"}</small>
              <h2>Una agenda que trabaja contigo</h2>
              <p>
                Tu cliente reserva desde el celular. Tú organizas turnos, cobras
                servicios y productos juntos y revisas las comisiones al cierre.
              </p>
            </>
          ) : slide === 1 ? (
            <>
              <h2>Elige tu plan</h2>
              {plans.map((p) => (
                <div className="line" key={p.name}>
                  <strong>{p.name}</strong>
                  <b>S/ {p.offer / 100} al mes</b>
                  {p.offer !== p.cents && <s>S/ {p.cents / 100}</s>}
                </div>
              ))}
              <p>
                Las promociones duran 12 meses desde el primer pago y dependen
                de la vigencia y los cupos.
              </p>
            </>
          ) : (
            <>
              <h2>14 días sin tarjeta</h2>
              <p>{rep?.name} · Te ayudamos a configurar tu primer servicio.</p>
              {/^https:\/\//.test(url) ? (
                <QRCodeSVG value={url} marginSize={4} size={168} />
              ) : (
                <p>Demo local disponible en este equipo.</p>
              )}
            </>
          )}
        </section>
        <div className="row">
          <button
            className="quiet"
            disabled={!slide}
            onClick={() => show(slide - 1)}
          >
            Anterior
          </button>
          <button
            onClick={() =>
              slide === 2 ? dialog.current?.close() : show(slide + 1)
            }
          >
            {slide === 2 ? "Finalizar" : "Siguiente"}
          </button>
        </div>
      </dialog>
      <div className="proposal24">
        <small>BARBERIATEC / PROPUESTA COMERCIAL</small>
        <h2>{l?.name || "Tu barbería"}</h2>
        <p>
          Tu web, reservas sin contraseña, caja e inventario. Te ayudamos a
          configurar tu primer servicio y horario.
        </p>
        {plans.map((p, i) => (
          <div className="line" key={p.name}>
            <strong>{p.name}</strong>
            <span>
              {["Agenda y web", "Diseño y equipo", "Identidad avanzada"][i] ||
                "Plan mensual"}
            </span>
            <b>S/ {p.offer / 100} al mes</b>
            {p.offer !== p.cents && <s>Regular S/ {p.cents / 100}</s>}
          </div>
        ))}
        <p>
          Prueba 14 días sin tarjeta. Las tarifas promocionales duran 12 meses
          desde el primer pago, sujetas a vigencia y disponibilidad. Consulta
          condiciones al registrarte.
        </p>
        <QRCodeSVG ref={qr} size={140} value={url} marginSize={4} />
        <p>
          {rep?.name} · {url}
        </p>
      </div>
    </section>
  );
}

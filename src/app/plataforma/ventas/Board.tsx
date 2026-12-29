"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  Plus,
  Clock3,
  GripVertical,
  ArrowUpRight,
  ScanLine,
  UsersRound,
} from "lucide-react";
import { type Card, stages, link } from "@/lib/pilot";

const columns = Object.entries(stages);
export default function Board({
  cards,
  fields,
  today,
  plans,
}: {
  cards: Card[];
  fields: string[];
  today: string;
  plans: { name: string; cents: number }[];
}) {
  const [filter, search] = useState(""),
    [selected, pick] = useState(""),
    [busy, wait] = useState(false),
    [msg, say] = useState(""),
    [due, only] = useState(false),
    [target, move] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    router = useRouter();
  const card = cards.find((c) => c.id === selected);
  const open = cards.filter((c) => !["lost", "won"].includes(c.stage)),
    pending = open.filter((c) => c.next && c.next <= today);
  const cash = (v: number) =>
    "S/ " + (v / 100).toLocaleString("es-PE", { maximumFractionDigits: 2 });
  function show(id: string, stage = "") {
    say("");
    pick(id);
    move(stage);
    dialog.current?.showModal();
  }
  async function send(data: object, record = card, keep = false) {
    if (busy) return;
    wait(true);
    say("");
    try {
      const r = await fetch("/api/admin/prospect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: record?.id,
          version: record?.version,
          ...data,
        }),
      });
      if (!r.ok) {
        say((await r.json()).error || "Comprueba los campos.");
        return;
      }
      router.refresh();
      if (!keep) dialog.current?.close();
      say("Cambios guardados");
    } catch {
      say("Comprueba la conexión e inténtalo de nuevo.");
    } finally {
      wait(false);
    }
  }
  const visible = (due ? pending : cards).filter((c) =>
    (c.name + " " + c.phone + " " + fields[cards.indexOf(c)])
      .toLowerCase()
      .includes(filter.toLowerCase()),
  );
  return (
    <>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <span className="tag">Central / Desarrollo comercial</span>
          <h1>Ventas</h1>
        </div>
        <Link className="cta" href="/plataforma/ventas/estudio">
          Estudio de demos ↗
        </Link>
        <button onClick={() => show("")}>
          <Plus size={18} />
          Nuevo contacto
        </button>
      </div>
      <div className="stats">
        {[
          ["Oportunidades", open.length],
          ["Seguimientos pendientes", pending.length],
          ["Potencial mensual", cash(open.reduce((a, c) => a + c.cents, 0))],
          ["Clientes", cards.filter((c) => c.stage === "won").length],
        ].map(([k, v]) => (
          <div className="stat" key={k}>
            <p>{k}</p>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <div className="row">
        <input
          style={{ maxWidth: 320 }}
          type="search"
          aria-label="Buscar contacto"
          placeholder="Local, distrito, vendedor o teléfono"
          value={filter}
          onChange={(e) => search(e.target.value)}
        />
        <button className={due ? "" : "quiet"} onClick={() => only(!due)}>
          <Clock3 size={16} />
          {due ? "Ver todos" : "Pendientes"}
        </button>
        <a href="#kit" className="cta quiet">
          Agenda y kit ↓
        </a>
        <a href="#pruebas" className="cta quiet">
          Pruebas ↓
        </a>
      </div>
      <p>
        Arrastra las tarjetas o toca una para cambiar de etapa. El potencial
        suma las cuotas estimadas de oportunidades abiertas.
      </p>
      {msg && <p role="status">{msg}</p>}
      <div className="board23">
        {columns.map(([key, label], i) => {
          const items = visible.filter((c) => c.stage === key);
          return (
            <section
              key={key}
              style={{
                borderTopColor: [
                  "#90b7ff",
                  "#b69bff",
                  "#ffcb85",
                  "#69d6f6",
                  "#76edbc",
                  "#c49898",
                ][i],
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const c = cards.find(
                  (x) => x.id === e.dataTransfer.getData("text/plain"),
                );
                if (c && c.stage !== key) {
                  if (key === "lost") show(c.id, key);
                  else void send({ action: "move", stage: key }, c);
                }
              }}
            >
              <div className="row">
                <strong>{label}</strong>
                <small>{items.length}</small>
              </div>
              {items.map((c) => (
                <button
                  key={c.id}
                  draggable
                  onDragStart={(e) =>
                    e.dataTransfer.setData("text/plain", c.id)
                  }
                  className="lead23"
                  onClick={() => show(c.id)}
                >
                  <span>
                    <GripVertical size={14} />
                    {c.name}
                  </span>
                  <small>{cash(c.cents)} / mes</small>
                  <span>{fields[cards.indexOf(c)]}</span>
                  {c.url && (
                    <span>
                      <ScanLine size={15} />
                      Demo activa
                    </span>
                  )}
                  {c.next && (
                    <span
                      style={{
                        color: pending.includes(c) ? "#ffca87" : undefined,
                      }}
                    >
                      <Clock3 size={14} />
                      {c.next.split("-").reverse().join("/")}
                    </span>
                  )}
                </button>
              ))}
              {!items.length && <p className="empty23">Sin contactos</p>}
            </section>
          );
        })}
      </div>
      <dialog className="sheet23" ref={dialog} aria-label="Contacto comercial">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <span className="tag">Ficha comercial</span>
          <button className="quiet" onClick={() => dialog.current?.close()}>
            Cerrar ×
          </button>
        </div>
        <h2>{card?.name || "Nuevo contacto"}</h2>
        {msg && <p role="status">{msg}</p>}
        <div key={(card?.version || "new") + selected}>
          {card && (
            <>
              <form
                className="row"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = new FormData(e.currentTarget);
                  void send({
                    action: "move",
                    stage: form.get("stage"),
                    reason: form.get("reason") || undefined,
                  });
                }}
              >
                <label>
                  Etapa
                  <select
                    name="stage"
                    value={target || card.stage}
                    onChange={(e) => move(e.target.value)}
                  >
                    {columns.map(([k, l]) => (
                      <option key={k} value={k}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
                {(target || card.stage) === "lost" && (
                  <label>
                    Motivo del rechazo
                    <input
                      name="reason"
                      maxLength={300}
                      defaultValue={card.reason}
                      required
                    />
                  </label>
                )}
                <button disabled={busy}>Mover</button>
              </form>
              <div className="row">
                <a
                  target="_blank"
                  rel="noreferrer"
                  href={link(
                    card.phone,
                    "Hola, equipo de " +
                      card.name +
                      ". ¿Les gustaría probar Trimly? " +
                      card.url,
                  )}
                  className="cta quiet"
                >
                  WhatsApp <ArrowUpRight size={15} />
                </a>
              </div>
              {card.url && (
                <section className="pane">
                  <h3>Demo hasta el {card.expires}</h3>
                  <QRCodeSVG value={card.url} marginSize={4} />
                  <p>{card.url}</p>
                  {/localhost|127\.0\.0\.1/.test(card.url) && (
                    <p>
                      Enlace local. Requiere dirección pública para otros
                      dispositivos.
                    </p>
                  )}
                  <div className="row">
                    <a
                      href={card.url}
                      target="_blank"
                      rel="noreferrer"
                      className="cta"
                    >
                      Ver demo ↗
                    </a>
                    <button
                      className="quiet"
                      onClick={() =>
                        navigator.clipboard
                          .writeText(card.url)
                          .then(() => say("Enlace copiado"))
                          .catch(() =>
                            say("Selecciona el enlace para copiarlo."),
                          )
                      }
                    >
                      Copiar
                    </button>
                    <button
                      className="quiet"
                      onClick={() => send({ action: "expire" }, card, true)}
                    >
                      Desactivar enlace
                    </button>
                  </div>
                </section>
              )}
              {!card.linked ? (
                <a
                  className="cta"
                  href={
                    "/plataforma/ventas/estudio?id=" +
                    encodeURIComponent(card.id)
                  }
                >
                  {card.url
                    ? "Editar demo o activar cuenta"
                    : "Crear demo personalizada"}{" "}
                  ↗
                </a>
              ) : (
                <p>Cuenta creada · Propuesta convertida</p>
              )}
              <details>
                <summary>Historial y notas</summary>
                <p style={{ whiteSpace: "pre-wrap" }}>{card.notes}</p>
              </details>
            </>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = Object.fromEntries(new FormData(e.currentTarget));
              void send({
                ...data,
                action: card ? "edit" : "new",
                phone: String(data.phone).replace(/[ ()-]/g, ""),
                cents: Math.round(Number(data.price) * 100),
              });
            }}
          >
            <div className="duo">
              <label>
                Barbería
                <input
                  required
                  name="name"
                  minLength={2}
                  maxLength={80}
                  defaultValue={card?.name}
                />
              </label>
              <label>
                WhatsApp
                <input
                  required
                  name="phone"
                  type="tel"
                  placeholder="+51 9XX XXX XXX"
                  defaultValue={card?.phone}
                />
              </label>
              <label>
                Cuota estimada (S/)
                <input
                  type="number"
                  list="fees"
                  min={0}
                  step=".01"
                  required
                  name="price"
                  defaultValue={(card?.cents ?? plans[0]?.cents ?? 0) / 100}
                />
                <datalist id="fees">
                  {plans.map((p) => (
                    <option key={p.name} value={p.cents / 100}>
                      {p.name}
                    </option>
                  ))}
                </datalist>
              </label>
              <label>
                Próximo contacto
                <input name="next" type="date" defaultValue={card?.next} />
              </label>
            </div>
            <label>
              Nota de conversación
              <textarea name="note" maxLength={600} />
            </label>
            <button disabled={busy}>
              <UsersRound size={16} />
              {card ? "Guardar cambios" : "Guardar contacto"}
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}

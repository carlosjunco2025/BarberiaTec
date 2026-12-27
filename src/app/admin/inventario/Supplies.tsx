"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { PackageOpen, Plus, ChevronDown } from "lucide-react";
type Name = { id: string; name: string };
type Item = Name & {
  version: number;
  unit: string;
  stock: number;
  minimum: number;
  doses: (Name & { amount: number })[];
};
function qty(name: string, title: string, value?: number, min = 0) {
  return (
    <label>
      {title}
      <input
        name={name}
        defaultValue={value}
        type="number"
        required
        min={min}
        max={9999999}
        inputMode="numeric"
      />
    </label>
  );
}
function Form({
  item,
  action,
  label,
  children,
}: {
  item?: Item;
  action: string;
  label: string;
  children: React.ReactNode;
}) {
  const [msg, show] = useState(""),
    [busy, set] = useState(false),
    [pending, start] = useTransition(),
    router = useRouter();
  return (
    <form
      className="opsForm"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        set(true);
        show("");
        try {
          const res = await fetch("/api/admin/insumos", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              action,
              id: item?.id,
              version: item && String(item.version),
              ...Object.fromEntries(new FormData(form)),
            }),
          });
          if (!res.ok) {
            show((await res.json()).error);
            return;
          }
          form.reset();
          show("Guardado");
          start(() => router.refresh());
        } catch {
          show("Comprueba tu conexión y actualiza el inventario.");
        } finally {
          set(false);
        }
      }}
    >
      {children}
      <button disabled={busy || pending}>{busy ? "Guardando…" : label}</button>
      {msg && <p role="status">{msg}</p>}
    </form>
  );
}
export function Supplies({
  items,
  services,
}: {
  items: Item[];
  services: Name[];
}) {
  const low = (i: Item) => i.stock <= i.minimum;
  const [only, filter] = useState(false);
  const count = items.filter(low).length;
  return (
    <section className="ops">
      <div className="opsHero">
        <PackageOpen size={28} />
        <div>
          <small>CONSUMO INTERNO</small>
          <h2>
            {count
              ? count + " por reponer"
              : items.length
                ? "Stock en orden"
                : "Añade tu primer insumo"}
          </h2>
          <p>
            {items.length} insumos ·{" "}
            {items.filter((i) => i.doses.length).length} con consumo automático
          </p>
        </div>
        <button aria-pressed={only} onClick={() => filter(!only)}>
          {only ? "Ver todos" : "Solo alertas"}
        </button>
      </div>
      <details>
        <summary>
          <Plus size={18} />
          Nuevo insumo
        </summary>
        <Form action="create" label="Crear insumo">
          <label>
            Nombre
            <input
              name="name"
              placeholder="Ej. Navajas"
              minLength={2}
              maxLength={60}
              required
            />
          </label>
          <label>
            Unidad
            <select name="unit">
              {["uds", "ml", "g", "pares"].map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </label>
          {qty("stock", "Stock inicial", 0)}
          {qty("minimum", "Avisar al llegar a", 3)}
        </Form>
      </details>
      {only && !count && <p>Sin alertas pendientes.</p>}
      {[...items]
        .filter((i) => !only || low(i))
        .sort((a, b) => Number(low(b)) - Number(low(a)))
        .map((i) => (
          <details key={i.id} id={"insumo-" + i.id}>
            <summary>
              <span className="opsName">
                <strong>{i.name}</strong>
                <small>
                  {i.doses.length
                    ? i.doses.length === 1
                      ? "1 servicio vinculado"
                      : i.doses.length + " servicios vinculados"
                    : "Registro manual"}
                </small>
              </span>
              <span className="opsAmount" data-low={low(i)}>
                {i.stock} {i.unit}
                <small>
                  {low(i) ? "Reponer" : "Disponible"} · Mín. {i.minimum}
                </small>
              </span>
              <ChevronDown size={18} />
            </summary>
            <div key={i.version}>
              <h3>Registrar movimiento</h3>
              <Form item={i} action="move" label="Registrar">
                <label>
                  Movimiento
                  <select name="kind">
                    <option>Reposición</option>
                    <option>Consumo</option>
                    <option>Merma</option>
                  </select>
                </label>
                {qty("amount", "Cantidad (" + i.unit + ")", 1, 1)}
                <label>
                  Nota opcional
                  <input name="note" maxLength={80} />
                </label>
              </Form>
              <h3>Consumo por servicio</h3>
              <p>
                Se descuenta al cobrar una cita o marcar un turno sin cita como
                atendido. Usa 0 para quitar el vínculo.
              </p>
              {i.doses.map((d) => (
                <p key={d.id}>
                  <strong>{d.name}</strong> · {d.amount}{" "}
                  {d.amount === 1 && i.unit === "uds" ? "ud" : i.unit}
                </p>
              ))}
              {services.length > 0 && (
                <Form item={i} action="dose" label="Guardar consumo">
                  <label>
                    Servicio
                    <select required name="serviceId" defaultValue="">
                      <option value="" disabled>
                        Elegir servicio
                      </option>
                      {services.map((s) => (
                        <option value={s.id} key={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  {qty("amount", "Por servicio (" + i.unit + ")")}
                </Form>
              )}
              <Form item={i} action="minimum" label="Guardar alerta">
                {qty("minimum", "Stock mínimo", i.minimum)}
              </Form>
            </div>
          </details>
        ))}
    </section>
  );
}

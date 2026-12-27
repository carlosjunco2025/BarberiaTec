"use client";
import { useState, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { price } from "@/lib/loyalty";
export function Form({
  action,
  label,
  data,
  children,
  ask,
}: {
  action: string;
  label: string;
  data?: object;
  children?: ReactNode;
  ask?: string;
}) {
  const router = useRouter(),
    key = useRef("");
  const [busy, set] = useState(false),
    [msg, say] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || (ask && !confirm(ask))) return;
        const form = e.currentTarget,
          f = new FormData(form);
        if (!key.current) key.current = crypto.randomUUID();
        set(true);
        say("");
        try {
          const r = await fetch("/api/admin/membresias", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...Object.fromEntries(f),
              services: f.getAll("services"),
              ...data,
              action,
              key: key.current,
            }),
          });
          const res = await r.json();
          if (!r.ok) return say(res.error);
          key.current = "";
          say("Guardado");
          if (action === "plan") form.reset();
          router.refresh();
        } catch {
          say("Revisa el historial antes de volver a intentar.");
        } finally {
          set(false);
        }
      }}
    >
      {children}
      <button className="gold" disabled={busy}>
        {busy ? "Procesando…" : label}
      </button>
      <small role="status">{msg}</small>
    </form>
  );
}
type Plan = { id: string; name: string; cents: number };
export function Sell({
  plans,
  customers,
  previous = "",
  customerId,
}: {
  plans: Plan[];
  customers: { id: string; name: string }[];
  previous?: string;
  customerId?: string;
}) {
  const [months, set] = useState(1),
    [plan, choose] = useState(plans[0]?.id);
  const selected = plans.find((p) => p.id === plan) ?? plans[0];
  if (!selected || !customers.length)
    return (
      <p>
        Para vender necesitas un plan activo y un cliente sin membresía vigente.
      </p>
    );
  const total = price(selected.cents * months);
  return (
    <Form
      action="pay"
      data={{ previous }}
      label={(previous ? "Ampliar · " : "Registrar cobro · ") + total}
      ask={
        "¿Confirmas que recibiste " +
        total +
        " por " +
        selected.name +
        "? Se registrará en caja."
      }
    >
      {customerId ? (
        <input type="hidden" name="customerId" value={customerId} />
      ) : (
        <label>
          Cliente
          <select name="customerId" required defaultValue="">
            <option value="">Seleccionar cliente</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Plan
        <select
          name="planId"
          value={selected.id}
          onChange={(e) => choose(e.target.value)}
        >
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {price(p.cents)}/mes
            </option>
          ))}
        </select>
      </label>
      <label>
        Meses prepagados
        <select
          name="months"
          value={months}
          onChange={(e) => set(+e.target.value)}
        >
          {[1, 2, 3, 6, 12].map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
      <label>
        Pago recibido
        <select name="method">
          {["EFECTIVO", "YAPE", "PLIN", "TARJETA"].map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
    </Form>
  );
}
export function Card({ id }: { id: string }) {
  const [path, set] = useState(""),
    [msg, say] = useState("");
  return (
    <div className="returnActions">
      <button
        className="outline"
        onClick={async () => {
          try {
            const r = await fetch("/api/admin/membresias", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "card", id }),
            });
            const data = await r.json();
            if (!r.ok) throw Error();
            set(data.path);
            await navigator.clipboard.writeText(location.origin + data.path);
            say(
              "Enlace privado copiado · Caduca en 7 días. Entrégalo solo al titular.",
            );
          } catch {
            say("No se pudo copiar. Revisa los permisos del navegador.");
          }
        }}
      >
        Copiar tarjeta privada
      </button>
      {path && (
        <a className="outline" target="_blank" rel="noreferrer" href={path}>
          Ver tarjeta
        </a>
      )}
      <p role="status">{msg}</p>
    </div>
  );
}

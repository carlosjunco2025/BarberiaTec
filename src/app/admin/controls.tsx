"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  CreditCard,
  Package,
  FileChartColumn,
  KeyRound,
  Scissors,
  ChartColumn,
  CalendarDays,
  Users,
  Contact,
  Wallet,
  Percent,
  Clock,
  Settings,
  LogOut,
  BookOpen,
  ArrowUpRight,
} from "lucide-react";

const links = [
  ["", "Resumen", ChartColumn],
  ["agenda", "Agenda", CalendarDays],
  ["clientes", "Clientes", Contact],
  ["catalogo", "Catálogo", BookOpen],
  ["inventario", "Inventario", Package],
  ["barberos", "Barberos", Users],
  ["horarios", "Horarios", Clock],
  ["caja", "Caja", Wallet],
  ["comisiones", "Comisiones", Percent],
  ["informes", "Informes", FileChartColumn],
  ["suscripcion", "Suscripción", CreditCard],
  ["cuenta", "Mi cuenta", KeyRound],
  ["configuracion", "Configuración", Settings],
] as const;

export function Navigation({
  shop,
  slug,
  owner,
}: {
  shop: string;
  slug: string;
  owner: boolean;
}) {
  const path = usePathname();
  return (
    <aside>
      <div className="brand">
        <Scissors size={24} /> {shop}
      </div>
      <nav>
        {links
          .filter(
            ([p]) =>
              owner || ["", "agenda", "clientes", "caja", "cuenta"].includes(p),
          )
          .map(([p, title, Icon]) => {
            const href =
              p === "suscripcion"
                ? "/suscripcion"
                : p
                  ? "/admin/" + p
                  : "/admin";
            return (
              <Link
                key={p}
                aria-current={path === href ? "page" : undefined}
                href={href}
              >
                <Icon size={17} />
                {title}
              </Link>
            );
          })}
        <Link href={"/" + slug}>
          <ArrowUpRight size={17} />
          Ver web
        </Link>
        <button onClick={() => signOut({ redirectTo: "/login" })}>
          <LogOut size={17} />
          Salir
        </button>
      </nav>
    </aside>
  );
}

export function Edit({
  action,
  id,
  label,
  ask,
  children,
  after,
}: {
  action: string;
  id?: string;
  label: string;
  ask?: string;
  children?: React.ReactNode;
  after?: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const router = useRouter();
  return (
    <form
      className={children ? "fields" : "quick"}
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy || (ask && !window.confirm(ask))) return;
        const form = event.currentTarget;
        const body = { ...Object.fromEntries(new FormData(form)), action, id };
        setBusy(true);
        setMessage("");
        try {
          const r = await fetch("/api/admin/manage", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          const data = await r.json();
          if (!r.ok) return setMessage(data.error || "No se pudo guardar");
          if (!id && action !== "shop") form.reset();
          setMessage("Guardado");
          after?.();
          router.refresh();
        } catch {
          setMessage("Revisa la conexión y recarga antes de repetir.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      <button className={ask ? "outline" : "gold"} disabled={busy}>
        {busy ? "Guardando…" : label}
      </button>
      {message && <small role="status">{message}</small>}
    </form>
  );
}

export function Method() {
  return (
    <label>
      Pago
      <select name="method">
        {["EFECTIVO", "YAPE", "PLIN", "TARJETA"].map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
    </label>
  );
}
export function AppointmentActions({
  id,
  status,
  after,
}: {
  id: string;
  status: string;
  after: () => void;
}) {
  if (!["PENDING", "CONFIRMED"].includes(status)) return null;
  const change = (value: string, label: string, ask?: string) => (
    <Edit action="appointment" id={id} label={label} after={after} ask={ask}>
      <input type="hidden" name="status" value={value} />
      {value === "COMPLETED" && <Method />}
    </Edit>
  );
  return (
    <div className="actions">
      {status === "PENDING"
        ? change("CONFIRMED", "Confirmar")
        : change(
            "COMPLETED",
            "Cobrar y finalizar",
            "¿Registrar el cobro y la comisión?",
          )}
      {change("NO_SHOW", "No asistió", "¿Marcar inasistencia?")}
      {change("CANCELLED", "Cancelar", "¿Cancelar la cita y liberar la hora?")}
    </div>
  );
}

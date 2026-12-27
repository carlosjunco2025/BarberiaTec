import {
  Wallet,
  Layers,
  Activity,
  Users,
  Package,
  AlertTriangle,
  CalendarDays,
  Percent,
  Banknote,
  ShoppingBag,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { redirect } from "next/navigation";
import { localDateKey } from "@/lib/public-booking";
import { isMatch } from "date-fns";

export async function context(owner = false) {
  const auth = await requireAdmin();
  if (!auth?.barbershopId) redirect("/suscripcion");
  if (owner && auth.role === "RECEPTION") redirect("/admin");
  return { barbershopId: auth.barbershopId, owner: auth.role !== "RECEPTION" };
}
export const money = (n: unknown) => "S/ " + Number(n).toFixed(2);
export const day = (date = new Date()) => localDateKey(date);
export type Query = {
  searchParams: Promise<{ date?: string; q?: string; month?: string }>;
};
export function selected(value?: string) {
  return value && /^\d{4}-\d\d-\d\d$/.test(value) && isMatch(value, "yyyy-MM-dd") ? value : day();
}
const icons: Record<string, typeof Wallet> = {
  Ingresos: ArrowDownLeft,
  Egresos: ArrowUpRight,
  "Saldo del día": Wallet,
  Saldo: Wallet,
  "Efectivo esperado": Banknote,
  "Por atender hoy": CalendarDays,
  "Clientes registrados": Users,
  Productos: ShoppingBag,
  Unidades: Layers,
  "Por reponer": AlertTriangle,
  "Valor de venta": Package,
  "Comisiones generadas": Percent,
  "Ventas de servicios": Banknote,
};
export function Stat({
  title,
  value,
}: {
  title: string;
  value: React.ReactNode;
}) {
  const Icon = icons[title] ?? Activity;
  return (
    <div className="stat">
      <small>
        <span className="stat-icon">
          <Icon size={17} aria-hidden="true" />
        </span>
        {title}
      </small>
      <strong>{value}</strong>
    </div>
  );
}
export function Field({
  title,
  k,
  v,
  type = "text",
  optional = false,
  min,
  max,
  step,
}: {
  title: string;
  k: string;
  v?: string | number | null;
  type?: string;
  optional?: boolean;
  min?: number;
  max?: number;
  step?: string;
}) {
  return (
    <label>
      {title}
      <input
        type={type}
        required={!optional}
        name={k}
        defaultValue={v ?? ""}
        min={min}
        max={max}
        step={step}
        minLength={type === "password" ? 12 : undefined}
      />
    </label>
  );
}
export function Toggle({
  k,
  on,
  yes,
  no,
}: {
  k: string;
  on: boolean;
  yes: string;
  no: string;
}) {
  return (
    <label>
      Estado
      <select name={k} defaultValue={String(on)}>
        <option value="true">{yes}</option>
        <option value="false">{no}</option>
      </select>
    </label>
  );
}

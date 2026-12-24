import { requireAdmin } from "@/lib/admin";
import { redirect } from "next/navigation";
import { format, isMatch } from "date-fns";

export async function context(owner = false) {
  const auth = await requireAdmin();
  if (!auth?.barbershopId) redirect("/suscripcion");
  if (owner && auth.role === "RECEPTION") redirect("/admin");
  return { barbershopId: auth.barbershopId, owner: auth.role !== "RECEPTION" };
}
export const money = (n: unknown) => "S/ " + Number(n).toFixed(2);
export const day = (date = new Date()) => format(date, "yyyy-MM-dd");
export type Query = {
  searchParams: Promise<{ date?: string; q?: string; month?: string }>;
};
export function selected(value?: string) {
  return value && isMatch(value, "yyyy-MM-dd") ? value : day();
}
export function Stat({
  title,
  value,
}: {
  title: string;
  value: React.ReactNode;
}) {
  return (
    <div className="stat">
      <small>{title}</small>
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

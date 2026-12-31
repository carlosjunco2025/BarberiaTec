import NewPassword from "@/components/NewPassword";
import { prisma as records } from "@/lib/prisma";
import CentralNav from "./CentralNav";
import PublicSignup from "./PublicSignup";
import ConfigurationFile from "./ConfigurationFile";
import { loopback } from "@/server/guard";
import { Code } from "./Code";
import { mailOn } from "@/server/mail";
import Link from "next/link";

import type { BillingOrder, CommercialPlan } from "@prisma/client";
import { pen } from "@/server/saas";
import { Action } from "./Action";
import { Exit } from "@/app/cuenta/password";
import "./platform.css";

const lima = new Intl.DateTimeFormat("es-PE", {
  timeZone: "America/Lima",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export const date = (d: Date) => lima.format(d) + " (Lima)";
export function Brand() {
  return (
    <Link href="/" className="btBrand">
      <span
        aria-hidden="true"
        style={{
          background: "url(/bt-mark.svg) center/cover",
          width: 36,
          height: 36,
        }}
      />
      Trimly
    </Link>
  );
}
export function Header({ central = false }: { central?: boolean }) {
  return (
    <header>
      <Brand />
      <CentralNav central={central}>
        {central ? (
          <>
            <Link href="/plataforma">Central</Link>
            <Link href="/plataforma/pilotos">Pilotos</Link>
            <Link href="/plataforma/ventas">Ventas</Link>
            <Link href="/plataforma/fundadores">Fundadores</Link>
            <Link href="/plataforma/lanzamiento">Lanzamiento</Link>
            <Link href="/plataforma/infraestructura">Infraestructura</Link>
            <Link href="/plataforma/crecimiento">Crecimiento</Link>
            <Link href="/plataforma?tab=planes">Planes</Link>
            <Link href="/plataforma?tab=cobros">Cobros</Link>
            {loopback() && <Link href="/plataforma/finanzas">Finanzas</Link>}
            <Link href="/plataforma?tab=historial">Actividad</Link>
          </>
        ) : (
          <Link href="/admin">Mi negocio</Link>
        )}
        <Link href="/cuenta">Cuenta</Link>
        <Exit />
      </CentralNav>
    </header>
  );
}
export function PlanSelect({
  plans,
  initial,
}: {
  plans: CommercialPlan[];
  initial?: string;
}) {
  return (
    <label>
      Plan mensual
      <select name="plan" required defaultValue={initial}>
        {plans.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} · {pen(p.cents)} · {p.seats} plazas
          </option>
        ))}
      </select>
    </label>
  );
}
export function Signup({
  tracking,
  demo,
  plans,
  referral,
  signup = false,
  initial,
}: {
  plans: CommercialPlan[];
  tracking?: { seller: string; source: string };
  demo?: { token: string; name: string };
  referral?: string;
  signup?: boolean;
  initial?: string;
}) {
  if (signup)
    return (
      <PublicSignup
        tracking={tracking}
        demo={demo}
        referral={referral}
        verification={mailOn() ? <Code signup /> : null}
      >
        <PlanSelect plans={plans} initial={initial} />
      </PublicSignup>
    );
  return (
    <Action
      label={demo ? "Activar cuenta real" : "Crear barbería"}
      action="create"
      ask={
        demo
          ? "Se creará una cuenta real con 14 días de prueba y el enlace dejará de funcionar. ¿Continuar?"
          : undefined
      }
    >
      {" "}
      {demo && (
        <>
          <input type="hidden" name="demo" value={demo.token} />
          <label>
            <input type="checkbox" required /> El titular autorizó el alta y
            confirmó los datos y las tarifas.
          </label>
        </>
      )}
      <label>
        Barbería
        <input
          name="name"
          defaultValue={demo?.name}
          required
          minLength={2}
          maxLength={80}
          placeholder="Corte Norte"
        />
      </label>
      <label>
        Dirección pública
        <input
          name="slug"
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          minLength={3}
          maxLength={48}
          placeholder="corte-norte"
        />
      </label>
      <label>
        Propietario
        <input name="owner" required minLength={2} />
      </label>
      <label>
        Correo de acceso
        <input type="email" name="email" autoComplete="email" required />
      </label>
      <label>
        Contraseña
        <NewPassword />
      </label>
      <PlanSelect plans={plans} initial={initial} />
      <ConfigurationFile />
    </Action>
  );
}
export async function Order({
  bill,
  automatic = false,
  central = false,
}: {
  bill: BillingOrder;
  automatic?: boolean;
  central?: boolean;
}) {
  const state = {
    OPEN: "Por pagar",
    REVIEW: "En revisión",
    PAID: "Pagada",
    VOID: "Anulada",
  }[bill.state];
  const proof =
    central && bill.reference
      ? await records.voucher.findUnique({
          where: { orderId: bill.id },
          select: { method: true },
        })
      : null;
  const props = { shop: bill.barbershopId, order: bill.id };
  return (
    <div className="btLine">
      <div>
        <strong>
          {bill.planName} · {pen(bill.cents)}
        </strong>{" "}
        <span className="btBadge">{state}</span>
        <p>
          {date(bill.createdAt)} · {bill.id}
        </p>
        {bill.state === "PAID" && bill.receipt && (
          <a className="btSoft" href={"/api/recibo?id=" + bill.id} download>
            Descargar constancia
          </a>
        )}
        {(bill.receipt || bill.reference) && (
          <p>
            {proof && (
              <a
                className="btSoft"
                href={"/api/admin/voucher?id=" + bill.id}
                target="_blank"
                rel="noreferrer"
              >
                Ver {proof.method} ↗
              </a>
            )}{" "}
            Referencia {bill.receipt ?? bill.reference}{" "}
            {bill.paidAt ? " · " + date(bill.paidAt) : ""}
          </p>
        )}
      </div>
      {automatic && bill.state === "OPEN" ? (
        <small>Pago con saldo autorizado</small>
      ) : central && ["OPEN", "REVIEW"].includes(bill.state) ? (
        <div>
          <Action
            {...props}
            action="settle"
            label="Confirmar ingreso"
            ask="¿Has comprobado este ingreso en la cuenta bancaria? Se ampliará el acceso."
          >
            <label>
              Importe recibido (S/)
              <input type="number" min="1" step="0.01" name="amount" required />
            </label>
            <label>
              Referencia verificada
              <input name="ref" required minLength={4} />
            </label>
          </Action>
          <Action
            {...props}
            action="void"
            label="Anular orden"
            ask="¿Anular la orden sin registrar un cobro?"
            secondary
          />
        </div>
      ) : !central && bill.state === "OPEN" ? (
        <Action {...props} action="reference" label="Comunicar pago">
          <label>
            Referencia bancaria
            <input name="ref" minLength={4} maxLength={80} required />
          </label>
        </Action>
      ) : null}
    </div>
  );
}

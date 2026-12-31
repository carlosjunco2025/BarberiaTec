import { SlidersHorizontal, Store, Palette } from "lucide-react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { context, Field } from "../common";
import { Edit } from "../controls";
export default async function Settings() {
  const { barbershopId } = await context(true);
  const s = await prisma.barbershop.findUniqueOrThrow({
    where: { id: barbershopId },
    include: { bookingPolicy: true },
  });
  return (
    <>
      <header className="page-heading">
        <h1>Configuración</h1>
        <Link className="outline" href="/admin/seguimiento">
          Adelantos y recuperación de clientes
        </Link>
      </header>
      <a
        className="store-link"
        href={"/" + s.slug}
        target="_blank"
        rel="noopener noreferrer"
      >
        <span style={{ backgroundColor: s.primaryColor }} />
        <b>{s.name}</b> Ver página pública ↗
      </a>
      <section className="box setupBox" id="automatizacion">
        <h2>
          <SlidersHorizontal size={19} /> Automatización de citas
        </h2>
        <Edit action="automation" label="Guardar automatización">
          <label>
            Reservas online
            <select
              name="mode"
              defaultValue={s.bookingPolicy?.autoConfirm ? "auto" : "manual"}
            >
              <option value="manual">Pendientes de revisión</option>
              <option value="auto">Confirmar al reservar</option>
            </select>
            <small>Solo afecta a nuevas reservas con horario disponible.</small>
          </label>
          <label>
            Recordatorios del equipo
            <select
              name="reminders"
              defaultValue={s.bookingPolicy?.reminders ?? "both"}
            >
              <option value="both">24 horas y 2 horas antes</option>
              <option value="day">24 horas antes</option>
              <option value="soon">2 horas antes</option>
              <option value="off">Desactivados</option>
            </select>
            <small>
              Se muestran en Notificaciones. El equipo decide si envía el
              WhatsApp.
            </small>
          </label>
        </Edit>
      </section>
      <section className="box setupBox shopBox">
        <div className="setupHead">
          <h2>
            <Store size={20} /> Datos de la barbería
          </h2>
          <Link href="/admin/diseno">
            <Palette size={16} /> Diseño web ↗
          </Link>
        </div>
        <Edit action="shop" label="Guardar configuración">
          <Field title="Nombre" k="name" v={s.name} />

          <label>
            Teléfono
            <input
              type="tel"
              name="phone"
              defaultValue={s.phone ?? ""}
              placeholder="Opcional"
            />
          </label>
          <label>
            WhatsApp público
            <input
              name="whatsapp"
              type="tel"
              autoComplete="tel"
              maxLength={32}
              defaultValue={s.whatsapp ?? ""}
              placeholder="+51 9XX XXX XXX"
              aria-describedby="whatsapp-help"
            />
            <small id="whatsapp-help">
              Incluye el código de país. Aparece en Contacto, el carrito y el
              botón flotante. Déjalo vacío para ocultarlo.
            </small>
          </label>
          <label>
            Política de atención
            <textarea
              rows={4}
              maxLength={1000}
              name="openingPolicies"
              defaultValue={s.openingPolicies ?? ""}
            />
          </label>
          <label>
            Cancelaciones
            <textarea
              rows={4}
              maxLength={1000}
              name="cancelPolicies"
              defaultValue={s.cancelPolicies ?? ""}
            />
          </label>
        </Edit>
      </section>
    </>
  );
}

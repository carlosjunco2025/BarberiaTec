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
      <h1>Configuración</h1>
      <a
        className="store-link"
        href={"/" + s.slug}
        target="_blank"
        rel="noopener noreferrer"
      >
        <span style={{ backgroundColor: s.primaryColor }} />
        <b>{s.name}</b> Ver página pública ↗
      </a>
      <section className="box" id="automatizacion">
        <h2>Automatización de citas</h2>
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
      <section className="box">
        <h2>Datos de la barbería</h2>
        <Edit action="shop" label="Guardar configuración">
          <Field title="Nombre" k="name" v={s.name} />
          <Link href="/admin/diseno" className="store-link">
            Editar logo, colores, ubicación y redes en Diseño web ↗
          </Link>
          <Field title="Teléfono" k="phone" optional v={s.phone} />
          <label>
            WhatsApp de pedidos y consultas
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
              Incluye el código de país. Este número será público en Contacto,
              el carrito y el botón flotante. Déjalo vacío para quitar el enlace
              directo.
            </small>
          </label>
          <label>
            Política de atención
            <textarea
              name="openingPolicies"
              defaultValue={s.openingPolicies ?? ""}
            />
          </label>
          <label>
            Cancelaciones
            <textarea
              name="cancelPolicies"
              defaultValue={s.cancelPolicies ?? ""}
            />
          </label>
        </Edit>
      </section>
    </>
  );
}

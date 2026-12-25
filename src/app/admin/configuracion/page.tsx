import { prisma } from "@/lib/prisma";
import { context, Field } from "../common";
import { Edit } from "../controls";
export default async function Settings() {
  const { barbershopId } = await context(true);
  const s = await prisma.barbershop.findUniqueOrThrow({
    where: { id: barbershopId },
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
      <section className="box">
        <h2>Datos de la barbería</h2>
        <Edit action="shop" label="Guardar configuración">
          <Field title="Nombre" k="name" v={s.name} />
          <Field
            title="Color de la web"
            k="primaryColor"
            type="color"
            v={s.primaryColor}
          />
          <Field
            title="Logo público (HTTPS)"
            k="logoUrl"
            type="url"
            optional
            v={s.logoUrl}
          />
          <Field title="Dirección" k="address" optional v={s.address} />
          <Field title="Teléfono" k="phone" optional v={s.phone} />
          <Field title="WhatsApp" k="whatsapp" optional v={s.whatsapp} />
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

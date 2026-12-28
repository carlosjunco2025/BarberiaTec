import { prisma } from "@/lib/prisma";
import { categoryOptions, categoryLabels } from "@/lib/categories";
import { context, Field, money, Toggle } from "../common";
import { Edit } from "../controls";
import type { Service } from "@prisma/client";

function ServiceForm({ item: s }: { item?: Service }) {
  return (
    <Edit
      action="service"
      media={{ kind: "service", label: "Editar foto" }}
      id={s?.id}
      label={s ? "Guardar servicio" : "Publicar servicio"}
    >
      <Field title="Nombre" k="name" v={s?.name} />
      <label>
        Categoría
        <select name="category" defaultValue={s?.category}>
          {categoryOptions.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <Field
        title="Duración (min)"
        k="durationMin"
        type="number"
        min={5}
        max={1440}
        v={s?.durationMin ?? 30}
      />
      <Field
        title="Precio (S/)"
        k="price"
        type="number"
        min={0}
        step="0.01"
        v={s?.price.toString()}
      />
      <Field title="Descripción" k="description" optional v={s?.description} />
      <Toggle k="visible" on={s?.visible ?? true} yes="Visible" no="Oculto" />
    </Edit>
  );
}
export default async function Catalog() {
  const { barbershopId } = await context(true);
  const services = await prisma.service.findMany({
    where: { barbershopId },
    orderBy: { name: "asc" },
  });
  return (
    <>
      <h1>
        Catálogo{" "}
        <span className="count-chip">
          {services.length} {services.length === 1 ? "servicio" : "servicios"}
        </span>
      </h1>
      <details>
        <summary>Nuevo servicio</summary>
        <ServiceForm />
      </details>
      {services.map((s) => (
        <details className="serviceEdit" key={s.id}>
          <summary>
            <b>{s.name}</b>
            <small>
              {categoryLabels[s.category]} · {s.durationMin} min ·{" "}
              {money(s.price)}
            </small>
            <span className={s.visible ? "badge COMPLETED" : "badge"}>
              {s.visible ? "Visible" : "Oculto"}
            </span>
          </summary>
          <div className="serviceTools">
            <ServiceForm item={s} />
            <Edit
              action="remove"
              id={s.id}
              label="Eliminar servicio"
              ask="¿Eliminar este servicio sin historial?"
            />
          </div>
        </details>
      ))}
    </>
  );
}

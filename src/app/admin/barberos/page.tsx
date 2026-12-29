import NewPassword from "@/components/NewPassword";
import { prisma } from "@/lib/prisma";
import { context, Field, Toggle } from "../common";
import { Edit } from "../controls";
import type { Barber } from "@prisma/client";

function Person({ item: b }: { item?: Barber & { user: { email: string } } }) {
  return (
    <Edit
      action="barber"
      media={{ kind: "barber", label: "Editar retrato" }}
      id={b?.id}
      label={b ? "Guardar perfil" : "Crear barbero"}
    >
      <Field title="Nombre público" k="displayName" v={b?.displayName} />
      <Field title="Correo" type="email" k="email" v={b?.user.email} />
      {!b && (
        <label>
          Contraseña inicial
          <NewPassword className="input" />
        </label>
      )}
      <Field title="Especialidad" k="specialty" optional v={b?.specialty} />
      <Field title="Biografía" k="bio" optional v={b?.bio} />
      <Field
        title="Comisión (%)"
        type="number"
        min={0}
        max={100}
        step="0.01"
        k="commissionPercent"
        v={b?.commissionPercent ?? 40}
      />
      <Toggle
        k="active"
        on={b?.active ?? true}
        yes="Disponible"
        no="Inactivo"
      />
    </Edit>
  );
}
export default async function Team() {
  const { barbershopId } = await context(true);
  const team = await prisma.barber.findMany({
    where: { barbershopId },
    include: { user: { select: { email: true } } },
    orderBy: { displayName: "asc" },
  });
  return (
    <>
      <h1>
        Barberos{" "}
        <span className="count-chip">
          {team.filter((b) => b.active).length} activos
        </span>
      </h1>
      <details>
        <summary>Nuevo barbero</summary>
        <Person />
      </details>
      <p className="sub mb-4">
        Asigna turnos en Horarios. Desactivar evita nuevas reservas y conserva
        las citas existentes.
      </p>
      {team.map((b) => (
        <details key={b.id}>
          <summary>
            <span aria-hidden="true" className="initial">
              {b.displayName
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((n) => n[0])
                .join("")}
            </span>
            <b>{b.displayName}</b>
            <small>
              {b.specialty} · Comisión del {b.commissionPercent}%
            </small>
            <span className={b.active ? "badge COMPLETED" : "badge"}>
              {b.active ? "Disponible" : "Inactivo"}
            </span>
          </summary>
          <Person item={b} />
        </details>
      ))}
    </>
  );
}

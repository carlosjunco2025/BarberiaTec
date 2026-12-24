import { prisma } from "@/lib/prisma";
import { context, Field, Toggle } from "../common";
import { Edit } from "../controls";
import type { Barber } from "@prisma/client";

function Person({ item: b }: { item?: Barber & { user: { email: string } } }) {
  return (
    <Edit
      action="barber"
      id={b?.id}
      label={b ? "Guardar perfil" : "Crear barbero"}
    >
      <Field title="Nombre público" k="displayName" v={b?.displayName} />
      <Field title="Correo" type="email" k="email" v={b?.user.email} />
      {!b && (
        <Field
          title="Contraseña inicial (mín. 12)"
          type="password"
          k="password"
        />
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
      <h1>Barberos</h1>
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
            <b>{b.displayName}</b>
            <small>
              {b.specialty} · {b.commissionPercent}%
            </small>
            <span className="tag">{b.active ? "Disponible" : "Inactivo"}</span>
          </summary>
          <Person item={b} />
        </details>
      ))}
    </>
  );
}

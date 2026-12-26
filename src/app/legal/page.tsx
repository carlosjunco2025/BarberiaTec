import { Brand } from "@/components/platform/UI";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default function Legal() {
  const e = process.env;
  const complete =
    e.BT_COMPANY &&
    e.BT_RUC &&
    e.BT_ADDRESS &&
    e.BT_CONTACT &&
    e.BT_RETENTION &&
    e.BT_LEGAL_APPROVED === "v1";
  const claims = e.BT_CLAIMS_URL?.startsWith("https://")
    ? e.BT_CLAIMS_URL
    : null;
  return (
    <div className="bt">
      <header>
        <Brand />
        <Link href="/">Ver planes</Link>
      </header>
      <main style={{ maxWidth: 820 }}>
        <span className="btOver">BarberiaTec · Versión 1</span>
        <h1>Condiciones y privacidad</h1>
        {!complete && (
          <p className="btBadge">
            Vista de prueba · Texto pendiente de revisión y datos del operador.
            No abrir ventas reales.
          </p>
        )}
        <section className="btCard">
          <h2>Quién presta el servicio</h2>
          <p>
            {e.BT_COMPANY || "Operador por definir"} · RUC{" "}
            {e.BT_RUC || "pendiente"} · {e.BT_ADDRESS || "Domicilio pendiente"}
          </p>
          <p>
            Consultas y solicitudes sobre tus datos:{" "}
            {e.BT_CONTACT || "canal de atención pendiente"}
          </p>
        </section>
        <section className="btCard space-y-4">
          <h2>Servicio y precio</h2>
          <p>
            BarberiaTec proporciona herramientas de agenda, personal, ventas e
            informes a cada local. Cada barbería gestiona sus propios servicios,
            horarios, precios, cobros y cambios de cita. Para cancelar una cita,
            contacta con el local desde tu enlace de reserva.
          </p>
          <p>
            El plan se contrata por local y mes en soles. La portada muestra los
            precios y el límite de barberos activos. La prueba dura 14 días. No
            hay cargos recurrentes automáticos. La orden indica el importe antes
            de pagar y no es un comprobante fiscal.
          </p>
          <p>
            Una renovación verificada añade un mes natural. Si cambias de
            precio, el tiempo pagado pendiente se convierte en tiempo
            proporcional. El nuevo límite se aplica cuando se acredita el pago.
            Las condiciones de una orden emitida se mantienen hasta su pago o
            anulación.
          </p>
          <p>
            Puedes solicitar la baja al vencimiento desde Mi suscripción. Si un
            pago está en revisión, solicita primero su resolución. Al vencer, se
            detienen las reservas y el acceso operativo. Para recuperar acceso,
            revisar un cobro, solicitar una devolución o pedir una copia de tus
            datos, utiliza el contacto del operador. No publiques datos de
            tarjetas, claves ni enlaces privados de citas.
          </p>
        </section>
        <section className="btCard space-y-4" id="privacidad">
          <h2>Tratamiento de datos</h2>
          <p>
            El operador utiliza datos de cuenta, correo, local, actividad
            comercial y referencias de pago para gestionar accesos, verificar
            operaciones y atender solicitudes. La barbería utiliza el nombre,
            teléfono, servicio, fecha y preferencias de sus clientes para
            organizar y atender citas. Sin los campos obligatorios no se puede
            completar el registro o la reserva.
          </p>
          <p>
            El equipo autorizado de cada local accede a la información necesaria
            para su trabajo. Los proveedores de alojamiento, correo y pago
            pueden tratar datos según la función que actives. Al abrir WhatsApp,
            se comparte el contenido del enlace con ese servicio. No se usan los
            datos de reserva para campañas publicitarias desde esta aplicación.
          </p>
          <p>
            Conservación:{" "}
            {e.BT_RETENTION || "pendiente de definir por el operador"}. Para
            solicitar acceso, rectificación, cancelación u oposición, contacta
            al operador o a tu barbería e indica el trámite. Se podrá pedir
            verificación de identidad.
          </p>
          {claims && (
            <a
              className="btButton"
              href={claims}
              rel="noreferrer"
              target="_blank"
            >
              Libro de Reclamaciones ↗
            </a>
          )}
        </section>
      </main>
    </div>
  );
}

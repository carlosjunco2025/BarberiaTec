import { context } from "../common";
import CaseForm from "@/components/platform/CaseForm";
import Inbox from "@/components/platform/Inbox";
import Guides from "./Guides";
import Assistant from "../asistente/Assistant";
import "../asistente/assistant.css";
export default async function Help({
  searchParams,
}: {
  searchParams: Promise<{ desde?: string; casos?: string }>;
}) {
  const { barbershopId } = await context(true);
  const { desde, casos } = await searchParams;
  return (
    <div style={{ maxWidth: 960, margin: "24px auto" }}>
      <h1>Ayuda y soporte</h1>
      <Guides from={desde} />
      <details className="desk22">
        <summary>Consultar al asistente de mi barbería</summary>
        <Assistant />
      </details>
      <CaseForm />
      <Inbox shopId={barbershopId} page={casos} />
      <section className="desk22">
        <h2>Novedades</h2>
        <p>
          Ahora puedes importar clientes desde Excel, recuperar borradores en
          esta pestaña y comprobar la disponibilidad antes de compartir el QR.
        </p>
        <p>
          En Diseño web puedes cambiar imágenes y reseñas desde la vista previa.
        </p>
      </section>
    </div>
  );
}

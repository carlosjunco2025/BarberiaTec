import { gateway } from "@/server/payment";
import { mailOn, preview } from "@/server/mail";
export function Readiness() {
  const e = process.env,
    mp = gateway();
  const items = [
    [
      "Dominio con HTTPS",
      e.NEXTAUTH_URL?.startsWith("https://") ? "Configurado" : "Pendiente",
    ],
    [
      "Acceso central",
      e.CENTRAL_TOTP_SECRET
        ? "Segundo factor configurado"
        : "Solo contraseña en local",
    ],
    [
      "Correo",
      preview()
        ? "Captura local"
        : mailOn()
          ? "SMTP configurado"
          : "Sin envíos",
    ],
    [
      "Pagos",
      mp?.live
        ? "Integración habilitada"
        : mp
          ? "Pruebas"
          : "Verificación manual",
    ],
    [
      "Condiciones",
      e.BT_LEGAL_APPROVED === "v1" ? "Revisión declarada" : "Falta revisión",
    ],
    [
      "Copias",
      e.BACKUP_KEY && e.BACKUP_DIR
        ? "Destino configurado"
        : "Revisar configuración",
    ],
  ];
  return (
    <details>
      <summary>Preparación comercial</summary>
      <p>
        Esta lista muestra la configuración, no el resultado de las pruebas
        externas.
      </p>
      {items.map(([k, v]) => (
        <div key={k} className="btLine">
          <b>{k}</b>
          <span className="btBadge">{v}</span>
        </div>
      ))}
      <p>
        Antes de publicar, ejecuta el control previo y valida un alta, una
        recuperación de acceso y un pago de prueba.
      </p>
    </details>
  );
}

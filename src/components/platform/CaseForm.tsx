"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import "./cases.css";
export default function CaseForm({
  sales = false,
  id,
}: {
  sales?: boolean;
  id?: string;
}) {
  const [busy, wait] = useState(false),
    [msg, say] = useState("");
  const router = useRouter();
  return (
    <form
      className="case22"
      id={sales ? "contactar" : undefined}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const form = e.currentTarget,
          data = new FormData(form),
          file = data.get("image");
        wait(true);
        say("");
        try {
          const body = sales
            ? { shop: data.get("shop"), email: data.get("email") }
            : id
              ? { id, reply: data.get("reply") }
              : {
                  subject: data.get("subject"),
                  message: data.get("message"),
                  image:
                    file instanceof File && file.size
                      ? await (
                          await import("@/lib/resize-photo")
                        ).resize(file, false)
                      : undefined,
                };
          const res = await fetch(
            sales ? "/api/public/launch" : "/api/admin/support",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            },
          );
          if (!res.ok)
            return say(
              res.status === 429
                ? "Espera antes de enviar otra solicitud."
                : "Revisa los datos y vuelve a intentarlo.",
            );
          form.reset();
          say(
            sales
              ? "Solicitud recibida. El equipo podrá contactarte por correo."
              : id
                ? "Caso resuelto."
                : "Solicitud registrada. Consulta tu historial aquí.",
          );
          if (!sales) router.refresh();
        } catch (err) {
          say(
            err instanceof Error && err.name === "Error"
              ? err.message
              : "No se pudo enviar. Comprueba tu conexión.",
          );
        } finally {
          wait(false);
        }
      }}
    >
      {sales ? (
        <>
          <h2>Habla con ventas</h2>
          <p>
            Deja tu correo para recibir orientación sobre el plan más adecuado
            para tu equipo.
          </p>
          <label>
            Barbería
            <input name="shop" required minLength={2} maxLength={90} />
          </label>
          <label>
            Correo de contacto
            <input name="email" type="email" required maxLength={180} />
          </label>
        </>
      ) : id ? (
        <label>
          Respuesta o nota de seguimiento
          <textarea name="reply" required minLength={3} maxLength={1500} />
        </label>
      ) : (
        <>
          <h2>Solicitar ayuda</h2>
          <label>
            Asunto
            <input name="subject" required minLength={4} maxLength={90} />
          </label>
          <label>
            ¿Qué ocurrió?
            <textarea name="message" required minLength={10} maxLength={1500} />
          </label>
          <label>
            Captura opcional · JPG, PNG o WebP, hasta 12 MB
            <input
              type="file"
              name="image"
              accept="image/jpeg,image/png,image/webp"
            />
          </label>
          <small>
            Oculta contraseñas, cobros y datos personales antes de adjuntar.
          </small>
        </>
      )}
      <button disabled={busy}>
        {busy
          ? "Enviando…"
          : id
            ? "Guardar y cerrar"
            : sales
              ? "Solicitar contacto"
              : "Enviar solicitud"}
      </button>
      <span role="status">{msg}</span>
    </form>
  );
}

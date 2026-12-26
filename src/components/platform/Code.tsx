"use client";
import { useState } from "react";
export function Code({ signup = false }: { signup?: boolean }) {
  const [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <div className="w-full space-y-2">
      {!signup && (
        <input
          type="email"
          className="input"
          placeholder="Correo de tu cuenta"
          name="mailbox"
        />
      )}
      <button
        type="button"
        className={signup ? "btSoft" : "btn-primary"}
        disabled={busy}
        onClick={async (e) => {
          const name = signup ? "email" : "mailbox";
          const field = e.currentTarget
            .closest(signup ? "form" : "div")
            ?.querySelector<HTMLInputElement>('input[name="' + name + '"]');
          if (!field?.value || !field.reportValidity()) {
            setMsg("Indica un correo válido.");
            return;
          }
          setBusy(true);
          try {
            const r = await fetch("/api/mail", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email: field.value,
                purpose: signup ? "signup" : "recovery",
              }),
            });
            setMsg(
              r.ok
                ? "Si corresponde, recibirás un código. Vence en 15 minutos."
                : (await r.json()).error || "No se pudo solicitar el código.",
            );
          } catch {
            setMsg("Comprueba tu conexión.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Solicitando…" : "Solicitar código por correo"}
      </button>
      <p role="status">{msg}</p>
      {signup && (
        <label>
          Código de verificación
          <input
            name="proof"
            autoComplete="one-time-code"
            required
            maxLength={4096}
          />
        </label>
      )}
    </div>
  );
}

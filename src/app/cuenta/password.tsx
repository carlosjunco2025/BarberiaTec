"use client";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";
export function Exit() {
  return (
    <button onClick={() => signOut({ redirectTo: "/login" })}>
      Cerrar sesión
    </button>
  );
}
export function Password({ recover = false }: { recover?: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <form
      className="card p-5 space-y-4 max-w-lg"
      onSubmit={async (e) => {
        e.preventDefault();
        const body = Object.fromEntries(new FormData(e.currentTarget));
        if (body.password !== body.confirm)
          return setMsg("Las contraseñas no coinciden.");
        setBusy(true);
        try {
          const r = await fetch("/api/account", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          if (!r.ok)
            return setMsg(
              "Revisa la clave actual o el código y usa una contraseña nueva de 12 a 72 bytes.",
            );
          if (recover) router.replace("/login");
          else await signOut({ redirectTo: "/login" });
        } catch {
          setMsg("No se pudo completar el cambio.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {recover ? (
        <>
          <p>
            Usa el código del correo o solicítalo al responsable del servidor
            tras identificarte. Dura 15 minutos y solo sirve una vez.
          </p>
          <label>
            Código de recuperación
            <input required name="token" className="input" autoComplete="off" />
          </label>
        </>
      ) : (
        <label>
          Contraseña actual
          <input
            type="password"
            className="input"
            name="current"
            autoComplete="current-password"
            required
          />
        </label>
      )}
      <label>
        Nueva contraseña · mínimo 12 caracteres
        <input
          className="input"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          required
        />
      </label>
      <label>
        Repetir contraseña
        <input
          type="password"
          name="confirm"
          minLength={12}
          className="input"
          autoComplete="new-password"
          required
        />
      </label>
      <p role="status">{msg}</p>
      <button className="btn-primary" disabled={busy}>
        Cambiar contraseña
      </button>
      <p className="text-sm">
        Después del cambio, inicia sesión de nuevo en tus dispositivos.
      </p>
    </form>
  );
}

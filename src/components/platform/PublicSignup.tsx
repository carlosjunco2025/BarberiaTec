"use client";
import { useState } from "react";
import { Action } from "./Action";
import Link from "next/link";
export default function PublicSignup({
  demo,
  tracking,
  children,
  verification,
  referral,
}: {
  tracking?: { seller: string; source: string };
  demo?: { token: string; name: string };
  children: React.ReactNode;
  verification: React.ReactNode;
  referral?: string;
}) {
  const [slug, set] = useState(
      demo?.name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 48)
        .replace(/^-|-$/g, "") || "",
    ),
    [edited, touch] = useState(false);
  return (
    <Action label="Comenzar la prueba" action="create" signup>
      {tracking && (
        <>
          <input type="hidden" name="seller" value={tracking.seller} />
          <input type="hidden" name="source" value={tracking.source} />
        </>
      )}
      {demo && <input type="hidden" name="demo" value={demo.token} />}
      {referral && <input type="hidden" name="referral" value={referral} />}
      <h3>01 · Tu negocio</h3>
      <label>
        Barbería
        <input
          required
          name="name"
          defaultValue={demo?.name}
          minLength={2}
          maxLength={80}
          placeholder="Corte Norte"
          onChange={(e) => {
            if (!edited)
              set(
                e.target.value
                  .toLowerCase()
                  .normalize("NFD")
                  .replace(/[\u0300-\u036f]/g, "")
                  .replace(/[^a-z0-9]+/g, "-")
                  .slice(0, 48)
                  .replace(/^-|-$/g, ""),
              );
          }}
        />
      </label>
      <label>
        Dirección pública
        <input
          required
          name="slug"
          minLength={3}
          maxLength={48}
          value={slug}
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          onChange={(e) => {
            touch(true);
            set(e.target.value.toLowerCase());
          }}
        />
      </label>
      {children}
      <p>Tu enlace de reservas será /{slug || "tu-barberia"}/reservar</p>
      <h3>02 · Cuenta del propietario</h3>
      <label>
        Nombre completo
        <input
          name="owner"
          autoComplete="name"
          required
          minLength={2}
          maxLength={80}
        />
      </label>
      <label>
        Correo de acceso
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={200}
        />
      </label>
      <label>
        Contraseña · mínimo 12 caracteres
        <input
          type="password"
          name="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={72}
          required
        />
      </label>
      {verification}
      <label style={{ display: "block", flexBasis: "100%" }}>
        <input
          type="checkbox"
          name="terms"
          value="v1"
          required
          style={{ width: "auto" }}
        />{" "}
        Acepto las{" "}
        <Link href="/legal" target="_blank" className="underline">
          condiciones del servicio
        </Link>{" "}
        y he leído el aviso de privacidad.
      </label>
    </Action>
  );
}

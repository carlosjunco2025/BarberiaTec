"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function Action({
  action,
  shop,
  order,
  id,
  label,
  ask,
  children,
  signup = false,
  secondary = false,
}: {
  action: string;
  shop?: string;
  order?: string;
  id?: string;
  label: string;
  ask?: string;
  children?: React.ReactNode;
  signup?: boolean;
  secondary?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [msg, setMsg] = useState("");
  return (
    <form
      className="btFields"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || (ask && !confirm(ask))) return;
        const form = e.currentTarget;
        const data = {
          ...Object.fromEntries(new FormData(form)),
          action,
          shop,
          order,
          id,
        };
        setBusy(true);
        setMsg("");
        try {
          const r = await fetch("/api/platform", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(data),
          });
          const result = await r.json();
          if (!r.ok) return setMsg(result.error || "No se guardó.");
          if (signup) {
            router.push("/login?alta=1");
            return;
          }
          if (!id) form.reset();
          setMsg("Guardado");
          router.refresh();
        } catch {
          setMsg("Comprueba la conexión antes de repetir.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      <button className={secondary ? "btSoft" : "btButton"} disabled={busy}>
        {busy ? "Guardando…" : label}
      </button>
      {msg && <span role="status">{msg}</span>}
    </form>
  );
}

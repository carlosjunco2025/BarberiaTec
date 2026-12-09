"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarSearch } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export function MiCitaSearch({ slug }: { slug: string }) {
  const [token, setToken] = useState("");
  const router = useRouter();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = token.trim();
    if (!value) return toast.error("Escribe el código de tu cita para continuar.");
    router.push(`/${slug}/mi-cita/${encodeURIComponent(value)}`);
  };

  return (
    <div className="public-container flex min-h-[65vh] items-center justify-center py-12">
      <div className="public-lookup-card">
        <Link href={`/${slug}`} className="public-text-link text-sm"><ArrowLeft size={15} /> Inicio</Link>
        <span className="mx-auto mt-8 grid size-14 place-items-center rounded-full border border-[var(--public-accent)]/30 bg-[var(--public-accent)]/10 text-[var(--public-accent)]"><CalendarSearch size={25} /></span>
        <h1 className="mt-5 text-center font-display text-3xl">Encuentra tu cita.</h1>
        <p className="mt-2 text-center text-sm leading-6 text-[var(--public-muted)]">Ingresa el código que recibiste al reservar para consultar el estado o solicitar un cambio.</p>
        <form className="mt-6" onSubmit={submit}>
          <label className="public-booking-field"><span>Código de reserva</span><input value={token} onChange={(event) => setToken(event.target.value)} placeholder="Ej. cm123abc…" autoComplete="off" /></label>
          <button type="submit" className="public-button mt-4 w-full py-3">Ver mi cita <ArrowRight size={16} /></button>
        </form>
        <Link className="mt-5 block text-center text-xs text-[var(--public-muted)] hover:text-[var(--public-accent)]" href={`/${slug}/reservar`}>¿Aún no tienes una cita? Reserva aquí.</Link>
      </div>
    </div>
  );
}

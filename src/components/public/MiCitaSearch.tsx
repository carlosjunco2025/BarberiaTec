"use client";

import { codeFromInput } from "@/lib/public-booking";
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
    const code = codeFromInput(value, window.location.origin, slug);
    if (!code) return toast.error("Revisa el código o pega el enlace de esta barbería.");
    router.push("/" + slug + "/mi-cita/" + code);
  };

  return (
    <div className="public-container flex min-h-[65vh] items-center justify-center py-12">
      <div className="public-lookup-card">
        <Link href={`/${slug}`} className="public-text-link text-sm">
          <ArrowLeft size={15} /> Inicio
        </Link>
        <span className="mx-auto mt-8 grid size-14 place-items-center rounded-full border border-[var(--public-accent)]/30 bg-[var(--public-accent)]/10 text-[var(--public-accent)]">
          <CalendarSearch size={25} />
        </span>
        <h1 className="mt-5 text-center font-display text-3xl">Encuentra tu cita.</h1>
        <p className="mt-2 text-center text-sm leading-6 text-[var(--public-muted)]">
          Pega el enlace privado o el código de tu reserva para ver su estado.
        </p>
        <form className="mt-6" onSubmit={submit}>
          <label className="public-booking-field">
            <span>Código o enlace de la reserva</span>
            <input
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="Ej. cm123abc…"
              autoComplete="off"
            />
          </label>
          <button type="submit" className="public-button mt-4 w-full py-3">
            Ver mi cita <ArrowRight size={16} />
          </button>
        </form>
        <Link
          className="mt-5 block text-center text-xs text-[var(--public-muted)] hover:text-[var(--public-accent)]"
          href={`/${slug}/reservar`}
        >
          ¿Aún no tienes una cita? Reserva aquí.
        </Link>
      </div>
    </div>
  );
}

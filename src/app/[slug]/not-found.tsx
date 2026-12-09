import Link from "next/link";
import { ArrowLeft, Scissors } from "lucide-react";

export default function PublicNotFound() {
  return (
    <div className="public-container flex min-h-[65vh] items-center justify-center py-16 text-center">
      <div className="max-w-lg">
        <span className="mx-auto grid size-16 place-items-center rounded-full border border-[var(--public-accent)]/30 bg-[var(--public-accent)]/10 text-[var(--public-accent)]"><Scissors size={28} /></span>
        <p className="mt-7 text-xs font-bold tracking-[.25em] text-[var(--public-accent)]">ERROR 404</p>
        <h1 className="mt-3 font-display text-4xl sm:text-5xl">Este estilo no existe.</h1>
        <p className="mt-4 text-sm leading-6 text-[var(--public-muted)]">La página que buscas pudo cambiar de lugar. Vuelve y encuentra el camino correcto.</p>
        <Link href="/" className="public-button mt-7 px-5 py-3"><ArrowLeft size={16} /> Volver al inicio</Link>
      </div>
    </div>
  );
}

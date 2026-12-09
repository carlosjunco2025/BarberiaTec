export default function PublicLoading() {
  return (
    <div className="public-container min-h-[70vh] animate-pulse py-8" aria-busy="true" aria-label="Cargando contenido">
      <div className="h-4 w-28 rounded bg-[var(--public-surface-raised)]" />
      <div className="mt-8 h-56 rounded-2xl bg-[var(--public-surface)] sm:h-72" />
      <div className="mt-9 h-8 w-64 rounded bg-[var(--public-surface-raised)]" />
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => <div key={index} className="overflow-hidden rounded-2xl border border-[var(--public-border)] bg-[var(--public-surface)]"><div className="aspect-[4/3] bg-[var(--public-surface-raised)]" /><div className="space-y-3 p-4"><div className="h-4 w-3/4 rounded bg-[var(--public-surface-raised)]" /><div className="h-3 w-1/2 rounded bg-[var(--public-surface-raised)]" /></div></div>)}
      </div>
    </div>
  );
}

import Link from "next/link";

export default function AdminPage() {
  return (
    <div className="min-h-screen p-6">
      <h1 className="text-3xl font-display text-[var(--accent)] mb-4">Panel Admin</h1>
      <p className="text-[var(--muted)] mb-6">Bienvenido. Aquí irán: dashboard, agenda, horarios, catálogo, barberos, comisiones, caja, clientes, configuración.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Link href="/admin/catalogo" className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4 hover:border-[var(--accent)] block">
          <h2 className="font-semibold">Catálogo</h2>
          <p className="text-[var(--muted)] text-sm mt-1">Servicios (y productos)</p>
        </Link>
        <Link href="/admin/horarios" className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4 hover:border-[var(--accent)] block">
          <h2 className="font-semibold">Horarios</h2>
          <p className="text-[var(--muted)] text-sm mt-1">Por barbero</p>
        </Link>
        <Link href="/admin/agenda" className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4 hover:border-[var(--accent)] block">
          <h2 className="font-semibold">Agenda</h2>
          <p className="text-[var(--muted)] text-sm mt-1">Citas del día + manual</p>
        </Link>
        {["Dashboard", "Barberos", "Comisiones", "Caja", "Clientes", "Configuración"].map((t) => (
          <div key={t} className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4">
            <h2 className="font-semibold">{t}</h2>
            <p className="text-[var(--muted)] text-sm mt-1">En desarrollo (estructura lista).</p>
          </div>
        ))}
      </div>
      <div className="mt-8">
        <Link href="/login" className="text-[var(--accent)] hover:underline">Cerrar sesión (ir a login)</Link>
      </div>
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Service = { id: string; name: string; price: number; durationMin: number; category: string; visible: boolean };

export default function CatalogoPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/services")
      .then((r) => r.json())
      .then((d) => setServices(Array.isArray(d) ? d : []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen p-6">
      <Link href="/admin" className="text-[var(--accent)] text-sm hover:underline">← Admin</Link>
      <h1 className="text-2xl font-display mt-4 mb-4">Catálogo (Servicios)</h1>
      {loading ? <p className="text-[var(--muted)]">Cargando...</p> : (
        <div className="space-y-2">
          {services.map((s) => (
            <div key={s.id} className="bg-[var(--surface)] border border-[var(--border)] rounded-lg p-4 flex justify-between">
              <div>
                <p className="font-medium">{s.name}</p>
                <p className="text-[var(--muted)] text-sm">{s.category} • {s.durationMin} min</p>
              </div>
              <p>S/ {Number(s.price).toFixed(2)}</p>
            </div>
          ))}
          {services.length === 0 && <p className="text-[var(--muted)]">No hay servicios.</p>}
        </div>
      )}
      <p className="text-[var(--muted)] text-sm mt-6">CRUD completo (crear/editar/eliminar) se puede ampliar.</p>
    </div>
  );
}

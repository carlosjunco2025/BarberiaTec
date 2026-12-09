"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";

type Service = { id: string; name: string; price: number; durationMin: number; category: string };
type Barber = { id: string; displayName: string; specialty: string | null };
type Slot = { start: string; end: string };

export default function ReservarPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params.slug as string;
  const [step, setStep] = useState(1);
  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [serviceId, setServiceId] = useState(searchParams.get("serviceId") || "");
  const [barberId, setBarberId] = useState("");
  const [date, setDate] = useState("");
  const [startAt, setStartAt] = useState("");
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/public/${slug}/services`).then((r) => r.json()).then(setServices).catch(() => {});
  }, [slug]);
  useEffect(() => {
    fetch(`/api/public/${slug}/barbers`).then((r) => r.json()).then(setBarbers).catch(() => {});
  }, [slug]);
  useEffect(() => {
    if (barberId && date && serviceId) {
      fetch(`/api/public/${slug}/availability?barberId=${barberId}&date=${date}&serviceId=${serviceId}`)
        .then((r) => r.json())
        .then(setSlots)
        .catch(() => setSlots([]));
    } else {
      setSlots([]);
    }
  }, [barberId, date, serviceId, slug]);

  const selectedService = services.find((s) => s.id === serviceId);
  const selectedBarber = barbers.find((b) => b.id === barberId);

  async function handleSubmit() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/public/${slug}/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ barberId, serviceId, startAt, customerName: name, customerWhatsapp: whatsapp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error");
      setResult(data);
      setStep(5);
    } catch (e: any) {
      setError(e.message || "Error al reservar");
    } finally {
      setLoading(false);
    }
  }

  const waMessage = result
    ? `Hola, soy ${name}. Reservé ${selectedService?.name} con ${selectedBarber?.displayName} el ${new Date(result.startAt).toLocaleString("es-PE")}.`
    : "";

  return (
    <div className="min-h-screen container-page py-8">
      <Link href={`/${slug}`} className="text-[var(--accent)] text-sm hover:underline">← Volver</Link>
      <div className="card p-6 md:p-8 mt-4">
        <p className="badge inline-block mb-3">Reserva en 4 pasos</p>
        <h1 className="text-3xl md:text-4xl font-display mb-2">Reservar cita</h1>
        <p className="text-[var(--muted)] mb-6">Elige servicio, barbero, horario y confirma.</p>
        <div className="flex gap-2 mb-6 text-xs">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className={`flex-1 h-2 rounded-full ${step >= n ? "bg-[var(--accent)]" : "bg-[var(--border)]"}`} />
          ))}
        </div>

      {step === 1 && (
        <div>
          <h2 className="text-xl font-display mb-4">1. Elige un servicio</h2>
          <div className="space-y-3">
            {services.map((s) => (
              <button key={s.id} onClick={() => { setServiceId(s.id); setStep(2); }} className={`w-full text-left p-4 rounded-xl border ${serviceId === s.id ? "border-[var(--accent)]" : "border-[var(--border)]"} bg-[var(--surface)]`}>
                <div className="flex justify-between"><span className="font-medium">{s.name}</span><span>S/ {Number(s.price).toFixed(2)}</span></div>
                <p className="text-[var(--muted)] text-sm">{s.durationMin} min</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <h2 className="text-xl font-display mb-4">2. Elige barbero</h2>
          <div className="space-y-3">
            <button onClick={() => { setBarberId(""); setStep(3); }} className="w-full text-left p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
              Cualquiera disponible
            </button>
            {barbers.map((b) => (
              <button key={b.id} onClick={() => { setBarberId(b.id); setStep(3); }} className={`w-full text-left p-4 rounded-xl border ${barberId === b.id ? "border-[var(--accent)]" : "border-[var(--border)]"} bg-[var(--surface)]`}>
                <span className="font-medium">{b.displayName}</span>
                <p className="text-[var(--muted)] text-sm">{b.specialty ?? ""}</p>
              </button>
            ))}
          </div>
          <button onClick={() => setStep(1)} className="mt-4 text-[var(--muted)] text-sm hover:underline">← Atrás</button>
        </div>
      )}

      {step === 3 && (
        <div>
          <h2 className="text-xl font-display mb-4">3. Día y hora</h2>
          <label className="block text-sm text-[var(--muted)] mb-1">Fecha</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full p-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] mb-4" />
          {barberId && date && slots.length === 0 && <p className="text-[var(--muted)] text-sm">No hay horarios disponibles.</p>}
          <div className="grid grid-cols-3 gap-2">
            {slots.map((s) => (
              <button key={s.start} onClick={() => { setStartAt(s.start); setStep(4); }} className="p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm hover:border-[var(--accent)]">
                {new Date(s.start).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })}
              </button>
            ))}
          </div>
          {!barberId && <p className="text-[var(--muted)] text-sm mt-2">Selecciona un barbero específico para ver horarios, o implementa “cualquiera” luego.</p>}
          <button onClick={() => setStep(2)} className="mt-4 text-[var(--muted)] text-sm hover:underline">← Atrás</button>
        </div>
      )}

      {step === 4 && (
        <div>
          <h2 className="text-xl font-display mb-4">4. Tus datos</h2>
          <div className="space-y-3">
            <input placeholder="Nombre" value={name} onChange={(e) => setName(e.target.value)} className="w-full p-3 rounded-lg bg-[var(--surface)] border border-[var(--border)]" />
            <input placeholder="WhatsApp (ej. 999111222)" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="w-full p-3 rounded-lg bg-[var(--surface)] border border-[var(--border)]" />
          </div>
          {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
          <div className="mt-6 flex gap-3">
            <button onClick={() => setStep(3)} className="px-4 py-2 rounded-lg border border-[var(--border)]">Atrás</button>
            <button onClick={handleSubmit} disabled={loading || !name || !whatsapp} className="px-4 py-2 rounded-lg bg-[var(--accent)] text-black font-medium disabled:opacity-50">
              {loading ? "Reservando..." : "Confirmar reserva"}
            </button>
          </div>
        </div>
      )}

      {step === 5 && result && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6">
          <h2 className="text-2xl font-display text-[var(--accent)] mb-2">¡Reserva confirmada!</h2>
          <p className="text-[var(--muted)] mb-4">{selectedService?.name} con {selectedBarber?.displayName ?? "Barbero"}</p>
          <p className="mb-4">{new Date(result.startAt).toLocaleString("es-PE")}</p>
          <a
            href={`https://wa.me/51${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(waMessage)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-block bg-green-700 text-white px-4 py-2 rounded-lg"
          >
            Enviar por WhatsApp
          </a>
        </div>
      )}
      </div>
    </div>
  );
}

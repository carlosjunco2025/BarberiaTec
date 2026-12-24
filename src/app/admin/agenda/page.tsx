"use client";
import { useCallback, useEffect, useState, useRef } from "react";
import { AppointmentActions } from "../controls";
import { format } from "date-fns";
import Link from "next/link";

type Appt = {
  id: string;
  startAt: string;
  status: string;
  priceFinal: string;
  customer: { name: string; whatsapp: string };
  barber: { displayName: string };
  service: { name: string };
};
type Barber = { active: boolean; id: string; displayName: string };
type Service = { id: string; name: string };

export default function AgendaPage() {
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [appts, setAppts] = useState<Appt[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [form, setForm] = useState({
    barberId: "",
    serviceId: "",
    startAt: "",
    customerName: "",
    customerWhatsapp: "",
  });
  const [msg, setMsg] = useState("");

  const pending = useRef<AbortController | null>(null);
  const load = useCallback(() => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    fetch(`/api/admin/appointments?date=${date}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((d) => {
        if (!controller.signal.aborted) setAppts(Array.isArray(d) ? d : []);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setMsg("No se pudo actualizar la agenda");
      });
  }, [date]);
  useEffect(() => {
    load();
    return () => pending.current?.abort();
  }, [load]);
  useEffect(() => {
    fetch("/api/admin/barbers")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d)) setBarbers(d.filter((b: Barber) => b.active));
      });
    fetch("/api/admin/services")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d)) setServices(d);
      });
  }, []);

  async function createAppt() {
    setMsg("");
    if (
      !form.barberId ||
      !form.serviceId ||
      !form.startAt ||
      !form.customerName ||
      !form.customerWhatsapp
    ) {
      setMsg("Completa todos los campos");
      return;
    }
    const res = await fetch("/api/admin/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        startAt: new Date(form.startAt).toISOString(),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Error");
      return;
    }
    setMsg("Cita creada");
    setForm({
      barberId: "",
      serviceId: "",
      startAt: "",
      customerName: "",
      customerWhatsapp: "",
    });
    const bookedDate = form.startAt.slice(0, 10);
    if (date === bookedDate) load();
    else setDate(bookedDate);
  }

  return (
    <div className="min-h-screen p-6 max-w-4xl">
      <Link
        href="/admin"
        className="text-[var(--accent)] text-sm hover:underline"
      >
        ← Admin
      </Link>
      <h1 className="text-2xl font-display mt-4 mb-4">Agenda</h1>
      <div className="mb-4">
        <label className="text-sm text-[var(--muted)]">Fecha</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="ml-2 p-2 rounded bg-[var(--surface)] border border-[var(--border)]"
        />
      </div>
      <div className="space-y-2 mb-8">
        {appts.map((a) => (
          <div
            key={a.id}
            className="bg-[var(--surface)] border border-[var(--border)] rounded-lg p-3 flex justify-between items-center"
          >
            <div>
              <p className="font-medium">
                {a.customer.name} — {a.service.name}
              </p>
              <p className="text-[var(--muted)] text-sm">
                {a.barber.displayName} •{" "}
                {new Date(a.startAt).toLocaleTimeString("es-PE", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                •{" "}
                {
                  (
                    {
                      PENDING: "Pendiente",
                      CONFIRMED: "Confirmada",
                      COMPLETED: "Finalizada",
                      CANCELLED: "Cancelada",
                      NO_SHOW: "No asistió",
                    } as Record<string, string>
                  )[a.status]
                }{" "}
                · S/ {Number(a.priceFinal).toFixed(2)}
              </p>
              {["PENDING", "CONFIRMED"].includes(a.status) &&
                a.customer.whatsapp.replace(/\D/g, "").length >= 7 && (
                  <a
                    className="inline-block mt-2 text-sm underline text-[var(--accent)]"
                    target="_blank"
                    rel="noreferrer"
                    href={
                      "https://wa.me/" +
                      a.customer.whatsapp
                        .replace(/\D/g, "")
                        .replace(/^(9[0-9]{8})$/, "51$1") +
                      "?text=" +
                      encodeURIComponent(
                        "Hola, " +
                          a.customer.name +
                          ". Te escribimos por tu cita de " +
                          a.service.name +
                          " del " +
                          format(
                            new Date(a.startAt),
                            "dd/MM/yyyy 'a las' HH:mm",
                          ) +
                          " con " +
                          a.barber.displayName +
                          ". ¿Nos confirmas tu asistencia?",
                      )
                    }
                  >
                    Preparar recordatorio en WhatsApp ↗
                  </a>
                )}
              <AppointmentActions id={a.id} status={a.status} after={load} />
            </div>
          </div>
        ))}
        {appts.length === 0 && (
          <p className="text-[var(--muted)]">Sin citas para esta fecha.</p>
        )}
      </div>
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4 space-y-3">
        <h2 className="font-semibold">Crear cita manual</h2>
        {msg && <p className="text-sm text-[var(--accent)]">{msg}</p>}
        <select
          value={form.barberId}
          onChange={(e) => setForm({ ...form, barberId: e.target.value })}
          className="w-full p-2 rounded bg-[var(--bg)] border border-[var(--border)]"
        >
          <option value="">Barbero...</option>
          {barbers.map((b) => (
            <option key={b.id} value={b.id}>
              {b.displayName}
            </option>
          ))}
        </select>
        <select
          value={form.serviceId}
          onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
          className="w-full p-2 rounded bg-[var(--bg)] border border-[var(--border)]"
        >
          <option value="">Servicio...</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <input
          type="datetime-local"
          value={form.startAt}
          onChange={(e) => setForm({ ...form, startAt: e.target.value })}
          className="w-full p-2 rounded bg-[var(--bg)] border border-[var(--border)]"
        />
        <input
          placeholder="Nombre cliente"
          value={form.customerName}
          onChange={(e) => setForm({ ...form, customerName: e.target.value })}
          className="w-full p-2 rounded bg-[var(--bg)] border border-[var(--border)]"
        />
        <input
          placeholder="WhatsApp"
          value={form.customerWhatsapp}
          onChange={(e) =>
            setForm({ ...form, customerWhatsapp: e.target.value })
          }
          className="w-full p-2 rounded bg-[var(--bg)] border border-[var(--border)]"
        />
        <button
          onClick={createAppt}
          className="bg-[var(--accent)] text-black px-4 py-2 rounded-lg font-medium"
        >
          Crear cita
        </button>
      </div>
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";
import { Edit } from "../controls";
import Link from "next/link";

type Barber = { id: string; displayName: string };
type Schedule = {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  breakStart: string | null;
  breakEnd: string | null;
};

const dayNames = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

export default function HorariosPage() {
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [barberId, setBarberId] = useState("");
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    dayOfWeek: "1",
    startTime: "09:00",
    endTime: "18:00",
    breakStart: "13:00",
    breakEnd: "14:00",
  });

  useEffect(() => {
    fetch("/api/admin/barbers")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d)) setBarbers(d);
      });
  }, []);
  useEffect(() => {
    if (!barberId) return;
    let current = true;
    fetch(`/api/admin/schedules?barberId=${barberId}`)
      .then((r) => r.json())
      .then((d) => {
        if (current && Array.isArray(d)) setSchedules(d);
      });
    return () => {
      current = false;
    };
  }, [barberId]);

  async function addSchedule() {
    if (!barberId) return;
    const res = await fetch("/api/admin/schedules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        barberId,
        dayOfWeek: parseInt(form.dayOfWeek),
        startTime: form.startTime,
        endTime: form.endTime,
        breakStart: form.breakStart || null,
        breakEnd: form.breakEnd || null,
      }),
    });
    if (!res.ok) {
      setMessage((await res.json()).error || "No se pudo guardar");
      return;
    }
    setMessage("Horario guardado");
    if (res.ok) {
      const s = await res.json();
      setSchedules((prev) =>
        [...prev, s].sort((a, b) => a.dayOfWeek - b.dayOfWeek),
      );
    }
  }

  return (
    <div className="min-h-screen p-6 max-w-3xl">
      <Link
        href="/admin"
        className="text-[var(--accent)] text-sm hover:underline"
      >
        ← Admin
      </Link>
      <h1 className="text-2xl font-display mt-4 mb-4">Horarios por barbero</h1>
      <label className="block text-sm text-[var(--muted)] mb-1">Barbero</label>
      <select
        value={barberId}
        onChange={(e) => {
          setMessage("");
          setSchedules([]);
          setBarberId(e.target.value);
        }}
        className="w-full p-2 rounded bg-[var(--surface)] border border-[var(--border)] mb-4"
      >
        <option value="">Selecciona...</option>
        {barbers.map((b) => (
          <option key={b.id} value={b.id}>
            {b.displayName}
          </option>
        ))}
      </select>
      {barberId && (
        <>
          <div className="space-y-2 mb-6">
            {schedules.map((s) => (
              <div
                key={s.id}
                className="bg-[var(--surface)] border border-[var(--border)] rounded p-3 text-sm"
              >
                {dayNames[s.dayOfWeek]}: {s.startTime}–{s.endTime}{" "}
                {s.breakStart
                  ? `(descanso ${s.breakStart}-${s.breakEnd})`
                  : "(sin descanso)"}
                <Edit
                  action="removeShift"
                  id={s.id}
                  label="Quitar turno"
                  ask="¿Quitar el turno? Las citas existentes se conservan."
                  after={() =>
                    setSchedules((items) => items.filter((x) => x.id !== s.id))
                  }
                />
              </div>
            ))}
            {schedules.length === 0 && (
              <p className="text-[var(--muted)] text-sm">
                Sin horarios configurados.
              </p>
            )}
          </div>
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4 space-y-3">
            <h2 className="font-semibold">Agregar horario</h2>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-[var(--muted)]">Día</label>
                <select
                  value={form.dayOfWeek}
                  onChange={(e) =>
                    setForm({ ...form, dayOfWeek: e.target.value })
                  }
                  className="w-full p-2 rounded bg-[var(--bg)] border border-[var(--border)]"
                >
                  {dayNames.map((d, i) => (
                    <option key={i} value={i}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-[var(--muted)]">Inicio</label>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) =>
                    setForm({ ...form, startTime: e.target.value })
                  }
                  className="w-full p-2 rounded bg-[var(--bg)] border border-[var(--border)]"
                />
              </div>
              <div>
                <label className="text-xs text-[var(--muted)]">Fin</label>
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) =>
                    setForm({ ...form, endTime: e.target.value })
                  }
                  className="w-full p-2 rounded bg-[var(--bg)] border border-[var(--border)]"
                />
              </div>
              <div>
                <label className="text-xs text-[var(--muted)]">
                  Descanso inicio
                </label>
                <input
                  type="time"
                  value={form.breakStart}
                  onChange={(e) =>
                    setForm({ ...form, breakStart: e.target.value })
                  }
                  className="w-full p-2 rounded bg-[var(--bg)] border border-[var(--border)]"
                />
              </div>
              <div>
                <label className="text-xs text-[var(--muted)]">
                  Descanso fin
                </label>
                <input
                  type="time"
                  value={form.breakEnd}
                  onChange={(e) =>
                    setForm({ ...form, breakEnd: e.target.value })
                  }
                  className="w-full p-2 rounded bg-[var(--bg)] border border-[var(--border)]"
                />
              </div>
            </div>
            <p role="status">{message}</p>
            <button
              onClick={addSchedule}
              className="bg-[var(--accent)] text-black px-4 py-2 rounded-lg font-medium"
            >
              Agregar
            </button>
          </div>
        </>
      )}
    </div>
  );
}

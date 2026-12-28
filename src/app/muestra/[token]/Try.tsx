"use client";
import { useState } from "react";
import type { Sample } from "@/lib/pilot";
export default function Try({
  services,
  staff,
}: Pick<Sample, "services" | "staff">) {
  const [i, set] = useState(0),
    [barber, choose] = useState(1),
    [slot, pick] = useState("");
  return (
    <section id="simular" className="pilot">
      <span className="tag">Agenda de ejemplo</span>
      <h2>Simula una reserva</h2>
      <div className="duo">
        <label>
          Servicio
          <select
            onChange={(e) => {
              set(+e.target.value);
              pick("");
            }}
          >
            {services.map((s, j) => (
              <option key={j} value={j}>
                {s.name} · S/ {s.price} · {s.durationMin} min
              </option>
            ))}
          </select>
        </label>
        <label>
          Profesional
          <select
            onChange={(e) => {
              choose(+e.target.value);
              pick("");
            }}
          >
            {Array.from({ length: staff }, (_, j) => (
              <option key={j} value={j + 1}>
                Barbero {j + 1}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="row">
        {["09:30", "11:00", "15:00"].map((t) => (
          <button
            key={t}
            className={t === slot ? "" : "quiet"}
            onClick={() => pick(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <p role="status">
        {slot &&
          "Simulación completada · " +
            slot +
            " · " +
            services[i].name +
            " con barbero " +
            barber +
            ". "}
        Esta simulación no crea citas ni realiza cobros.
      </p>
    </section>
  );
}

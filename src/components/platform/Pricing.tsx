"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, ShieldCheck, Scissors, Users, Building2 } from "lucide-react";
import "./pricing.css";
type Plan = {
  standard?: number;
  id: string;
  name: string;
  seats: number;
  cents: number;
  level: number;
};
const themes = [
  "Web personalizable con reservas",
  "Tipografías y secciones a medida",
  "Dominio propio y marca personal",
];
const audiences = [
  "Para empezar con tu propia agenda",
  "Para coordinar un equipo en crecimiento",
  "Para consolidar una marca propia",
];
const features = [
  "Agenda online y reservas rápidas",
  "Caja y pagos combinados",
  "Comisiones por servicio y producto",
  "Inventario y alertas de stock",
  "Fidelización y promociones",
  "Panel individual para cada barbero",
];
export default function Pricing({
  plans,
  signup,
  referral,
  tracking,
}: {
  plans: Plan[];
  signup: boolean;
  referral?: string;
  tracking?: { seller: string; source: string };
}) {
  const [annual, set] = useState(false);
  const recommended = plans.find((p) => p.level === 1);
  return (
    <section className="priceStage" aria-label="Precios">
      <div className="priceToggle">
        {["Mensual", "Estimación anual"].map((v, i) => (
          <button
            key={v}
            aria-pressed={annual === !!i}
            onClick={() => set(!!i)}
          >
            {v}
          </button>
        ))}
      </div>
      {annual && (
        <p>
          Proyección de 12 mensualidades. La renovación sigue siendo mensual.
        </p>
      )}
      <div className="priceDeck">
        {plans.map((p) => {
          const Icon = [Scissors, Users, Building2][p.level];
          return (
            <article
              className="priceTile"
              data-focus={p.id === recommended?.id}
              key={p.id}
            >
              {p.id === recommended?.id && (
                <span className="priceRibbon">Recomendado</span>
              )}
              <h3>
                {p.name}
                <Icon aria-hidden size={24} />
              </h3>
              <p>{audiences[p.level]}</p>
              {p.standard && p.standard !== p.cents ? (
                <small>
                  Fundador · Regular <s>S/ {p.standard / 100}/mes</s>
                </small>
              ) : null}
              <div className="priceFigure">
                <strong>
                  S/{" "}
                  {((p.cents * (annual ? 12 : 1)) / 100).toLocaleString(
                    "es-PE",
                    { maximumFractionDigits: 2 },
                  )}
                </strong>{" "}
                / {annual ? "año" : "mes"}
              </div>
              <ul>
                <li>
                  <Check />
                  <b>
                    Hasta {p.seats}{" "}
                    {p.seats === 1 ? "barbero activo" : "barberos activos"}
                  </b>
                </li>
                <li>
                  <Check />
                  {themes[p.level]}
                </li>
                {features.map((f) => (
                  <li key={f}>
                    <Check />
                    {f}
                  </li>
                ))}
              </ul>
              {signup ? (
                <Link
                  href={
                    "/?plan=" +
                    p.id +
                    (referral ? "&ref=" + referral : "") +
                    (tracking?.seller
                      ? "&seller=" + encodeURIComponent(tracking.seller)
                      : "") +
                    (tracking?.source
                      ? "&utm_source=" + encodeURIComponent(tracking.source)
                      : "")
                  }
                >
                  Probar 14 días · {p.name}
                </Link>
              ) : (
                <strong>Alta por invitación</strong>
              )}
              <small>
                <ShieldCheck size={15} />
                {signup
                  ? "Sin tarjeta · Renovación manual"
                  : "Consulta con administración"}
              </small>
            </article>
          );
        })}
      </div>
      <details>
        <summary>Comparar planes y diseños</summary>
        <div
          className="compare22"
          role="region"
          aria-label="Comparación mensual"
          tabIndex={0}
        >
          <table>
            <thead>
              <tr>
                <th scope="col">Por barbería</th>
                {plans.map((p) => (
                  <th key={p.id} scope="col">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(
                [
                  "Cuota mensual",
                  "Barberos activos",
                  "Plantillas",
                  "Reordenar secciones",
                  "Dominio propio",
                ] as const
              ).map((title, i) => (
                <tr key={title}>
                  <th scope="row">{title}</th>
                  {plans.map((p) => (
                    <td key={p.id}>
                      {
                        [
                          "S/ " + (p.cents / 100).toFixed(2),
                          p.seats,
                          [2, 4, 6][p.level],
                          p.level >= 1 ? "Sí" : "—",
                          p.level === 2 ? "Sí" : "—",
                        ][i]
                      }
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {plans.map((p) => (
          <p key={p.id}>
            <b>{p.name}</b> ·{" "}
            {
              [
                "Colores, fotos, ubicación y redes",
                "Incluye personalización de tipografía y orden de las secciones",
                "Incluye dominio propio, animación avanzada y opción de ocultar la marca",
              ][p.level]
            }
          </p>
        ))}
      </details>
    </section>
  );
}

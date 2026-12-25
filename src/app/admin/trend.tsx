"use client";
import { useState } from "react";
import { ChartSpline } from "lucide-react";
export function Trend({
  days,
  counts,
  revenue,
}: {
  days: string[];
  counts: number[];
  revenue: number[];
}) {
  const [sales, setSales] = useState(true),
    [active, setActive] = useState<number | null>(null);
  const data = sales ? revenue : counts,
    total = data.reduce((x, y) => x + y, 0),
    max = Math.max(1, ...data);
  const fmt = (v: number) => (sales ? "S/ " + v.toFixed(2) : String(v));
  const points = data.map((v, i) => [12 + i * 76, 146 - (v / max) * 122]);
  const line = points
    .map(([x, y], i) =>
      i === 0
        ? "M" + x + " " + y
        : "C" +
          (x - 38) +
          " " +
          points[i - 1][1] +
          " " +
          (x - 38) +
          " " +
          y +
          " " +
          x +
          " " +
          y,
    )
    .join(" ");
  return (
    <section className="box trend">
      <h2>
        <ChartSpline size={20} />
        Actividad semanal
      </h2>
      <div className="switcher">
        {["Ingresos", "Servicios"].map((l, i) => (
          <button
            key={l}
            aria-pressed={sales === (i === 0)}
            onClick={() => {
              setSales(!i);
              setActive(null);
            }}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="readout">
        <strong>{fmt(active === null ? total : data[active])}</strong>
        <small>{active === null ? "Últimos 7 días" : days[active]}</small>
      </div>
      <div className="graph" onMouseLeave={() => setActive(null)}>
        <svg
          viewBox="0 0 480 155"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="wave" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".36" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[24, 64, 105, 146].map((y) => (
            <path
              key={y}
              d={"M12 " + y + "H468"}
              stroke="#ffffff22"
              strokeDasharray="4 5"
            />
          ))}
          <path d={line + " V153 H12Z"} fill="url(#wave)" />
          <path
            d={line}
            stroke="currentColor"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
            fill="none"
          />
          {points.map(([x, y], i) => (
            <circle
              key={x}
              cx={x}
              cy={y}
              r={active === i ? 7 : 4.5}
              fill="#111927"
              stroke="currentColor"
              strokeWidth={3}
            />
          ))}
        </svg>
        {days.map((d, i) => (
          <button
            key={d}
            aria-label={d + ", " + fmt(data[i])}
            aria-pressed={active === i}
            onClick={() => setActive(i)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            onMouseEnter={() => setActive(i)}
          >
            <span>{d}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

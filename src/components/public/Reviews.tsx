"use client";
import { useState, useEffect, useRef } from "react";
import { Pause, Play, Star } from "lucide-react";

type Entry = { customerName: string; comment: string | null; rating: number };
export function Reviews({
  entries,
  shop,
  curated,
  motion,
}: {
  entries: Entry[];
  shop: string;
  curated: boolean;
  motion: boolean;
}) {
  const [index, show] = useState(0),
    [paused, pause] = useState(false),
    [hover, hold] = useState(false);
  const start = useRef<number | null>(null);
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(m.matches);
    sync();
    m.addEventListener("change", sync);
    return () => m.removeEventListener("change", sync);
  }, []);
  const count = entries.length;
  const i = index % Math.max(1, count);
  const entry = entries[i];
  const auto = motion && !reduce && count > 1;
  useEffect(() => {
    if (!auto || paused || hover) return;
    const timer = setTimeout(() => show((i + 1) % count), 6500);
    return () => clearTimeout(timer);
  }, [auto, paused, hover, i, count]);
  if (!entry)
    return (
      <div className="public-review-card">
        Cuéntanos cómo fue tu visita a {shop}.
      </div>
    );
  return (
    <div
      className="public-review-card reviewRail"
      role="region"
      aria-label="Opiniones"
      aria-roledescription="carrusel"
      onMouseEnter={() => hold(true)}
      onMouseLeave={() => hold(false)}
      onTouchStart={(e) => {
        start.current = e.touches[0].clientX;
        hold(true);
      }}
      onTouchCancel={() => {
        start.current = null;
        hold(false);
      }}
      onTouchEnd={(e) => {
        if (start.current !== null) {
          const dx = e.changedTouches[0].clientX - start.current;
          if (Math.abs(dx) > 45) show((i + count + (dx < 0 ? 1 : -1)) % count);
        }
        start.current = null;
        hold(false);
      }}
    >
      <div key={i} className={auto ? "reviewIn" : ""}>
        <div
          className="flex gap-1 text-[var(--public-accent)]"
          aria-label={entry.rating + " de 5 estrellas"}
        >
          {Array.from({ length: 5 }, (_, k) => (
            <Star
              key={k}
              size={16}
              fill={k < entry.rating ? "currentColor" : "none"}
            />
          ))}
        </div>
        {entry.comment && (
          <blockquote className="mt-5 max-w-3xl font-display text-2xl leading-relaxed sm:text-3xl">
            “{entry.comment}”
          </blockquote>
        )}
        <div className="mt-6 text-sm font-semibold">{entry.customerName}</div>
        <small className="text-[var(--public-muted)]">
          {curated ? "Testimonio seleccionado por " : "Cliente de "}
          {shop}
        </small>
      </div>
      {count > 1 && (
        <div className="flex items-center gap-3 mt-3">
          <div className="reviewTicks">
            {entries.map((r, k) => (
              <button
                key={k}
                type="button"
                aria-label={"Opinión de " + r.customerName}
                aria-pressed={k === i}
                onClick={() => show(k)}
              />
            ))}
          </div>
          {auto && (
            <button
              type="button"
              className="grid size-11 place-items-center"
              aria-label={paused ? "Reanudar opiniones" : "Pausar opiniones"}
              onClick={() => pause(!paused)}
            >
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

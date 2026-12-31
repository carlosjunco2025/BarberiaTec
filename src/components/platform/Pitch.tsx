"use client";
import { useState, useEffect, useRef } from "react";
import {
  ArrowUpRight,
  RotateCcw,
  CalendarDays,
  Scissors,
  UserRound,
  Check,
  ChartNoAxesCombined,
} from "lucide-react";
import { templates, tiers } from "@/lib/site";
import { publicImages } from "@/lib/images";
import { PublicImage } from "@/components/public/PublicImage";
import { signalEvent } from "./Signals";
type Plan = { name: string; cents: number; seats: number };
const roles = ["Administración", "Barbero", "Cliente"];
const menus = [
  ["Agenda", "Caja", "Inventario", "Informes"],
  ["Citas", "Clientes", "Comisiones"],
  ["Reservar", "Productos", "Puntos"],
];
const times = ["14:00", "15:30", "17:00"];
function Demo() {
  const [role, setRole] = useState(0),
    [view, setView] = useState(0),
    [step, setStep] = useState(0),
    [slot, setSlot] = useState(0),
    [wax, setWax] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function go(r: number, v = 0) {
    setRole(r);
    setView(v);
  }
  function reset() {
    go(0);
    setStep(0);
    setWax(false);
    setSlot(0);
  }
  function touch() {
    signalEvent("demos");
    clearTimeout(timer.current);
    timer.current = setTimeout(reset, 900000);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  const paid = step === 3,
    total = 35 + (wax ? 20 : 0),
    commission = 14 + (wax ? 2 : 0),
    sales = 180 + (paid ? total : 0);
  const next = [() => go(2), () => go(1), () => go(0, 1), () => go(0, 3)];
  const action = [
    "Simular reserva",
    "Ver como barbero",
    "Ir a caja",
    "Ver informe",
  ];
  const list = (role === 0 && view === 0) || (role === 1 && view === 0);
  return (
    <section
      className="sim"
      id="demo"
      aria-label="Demo interactiva"
      onClickCapture={touch}
    >
      <div className="simHead">
        <span>
          <i /> Demo interactiva
        </span>
        <button type="button" aria-label="Reiniciar demo" onClick={reset}>
          <RotateCcw size={16} /> Reiniciar
        </button>
      </div>
      <div className="roles">
        {[ChartNoAxesCombined, Scissors, UserRound].map((Icon, i) => (
          <button key={i} aria-pressed={role === i} onClick={() => go(i)}>
            <Icon size={16} />
            {roles[i]}
          </button>
        ))}
      </div>
      <div className="views">
        {menus[role].map((t, i) => (
          <button key={t} onClick={() => setView(i)} aria-pressed={view === i}>
            {t}
          </button>
        ))}
      </div>
      <div className="simBody" key={role + "-" + view} aria-live="polite">
        {list ? (
          <>
            <h3>
              <CalendarDays size={20} />
              {role ? "Mi agenda" : "Agenda de hoy"}
              <small>Studio 08</small>
            </h3>
            {[
              ["10:00", "Nico Vera", "Corte clásico", "Cobrado"],
              ["11:30", "Diego Ríos", "Corte y barba", "En silla"],
              [
                times[slot],
                step ? "Alex Soto" : "Turno libre",
                step ? "Degradado" : "30 min",
                ["Disponible", "Reservado", "Atendido", "Cobrado"][step],
              ],
            ].map(([time, name, service, state], i) => (
              <div className="simRow" key={name}>
                <time>{time}</time>
                <div>
                  <b>{name}</b>
                  <small>{service}</small>
                </div>
                <span data-index={i}>{state}</span>
              </div>
            ))}
          </>
        ) : role === 0 ? (
          view === 1 ? (
            <>
              <h3>Caja · Alex Soto</h3>
              <p>
                {step
                  ? "Degradado · S/ 35"
                  : "Primero haz una reserva como cliente."}
              </p>
              <label>
                <input
                  type="checkbox"
                  disabled={!step || paid}
                  checked={wax}
                  onChange={() => setWax(!wax)}
                />{" "}
                Cera mate · S/ 20
              </label>
              <strong>
                {paid ? "Cobrado" : "Por cobrar"} · S/ {step ? total : 0}
              </strong>
            </>
          ) : view === 2 ? (
            <>
              <h3>Inventario</h3>
              <strong>{8 - Number(paid && wax)} unidades</strong>
              <p>
                Cera mate · S/ 20 por unidad. Añádela al ticket en Caja para ver
                cómo cambia el stock al cobrar.
              </p>
            </>
          ) : (
            <>
              <h3>Ventas de hoy</h3>
              <strong>S/ {sales}</strong>
              <p>
                {6 + Number(paid)} tickets · S/ {72 + (paid ? commission : 0)}{" "}
                en comisiones
              </p>
              <div className="bars">
                {[26, 38, 22, 56, 35, 67, sales / 2.4].map((h, i) => (
                  <i key={i} style={{ height: h + "%" }} />
                ))}
              </div>
            </>
          )
        ) : role === 1 ? (
          view === 1 ? (
            <>
              <h3>Ficha de cliente</h3>
              <strong>{step ? "Alex Soto" : "Nico Vera"}</strong>
              <p>
                {step
                  ? "Degradado bajo · Máquina 0,5 en los laterales"
                  : "Tijera arriba · Contornos naturales"}
              </p>
            </>
          ) : (
            <>
              <h3>Mis comisiones</h3>
              <strong>S/ {72 + (paid ? commission : 0)}</strong>
              <p>
                40 % por servicio y 10 % por producto. Se suman al cobrar el
                ticket.
              </p>
            </>
          )
        ) : view === 0 ? (
          <>
            <h3>Degradado · S/ 35</h3>
            <p>Con Luis · 30 minutos · Hoy</p>
            <div className="roles">
              {times.map((t, i) => (
                <button
                  disabled={!!step}
                  aria-pressed={slot === i}
                  onClick={() => setSlot(i)}
                  key={t}
                >
                  {t}
                </button>
              ))}
            </div>
            <p>
              {step
                ? "Cita de Alex Soto · " + times[slot]
                : "Elige tu hora para probar la agenda."}
            </p>
          </>
        ) : view === 1 ? (
          <>
            <h3>Cera mate · 100 g</h3>
            <strong>S/ 20</strong>
            <label>
              <input
                type="checkbox"
                checked={wax}
                disabled={paid}
                onChange={() => setWax(!wax)}
              />{" "}
              {paid ? "Ticket cerrado" : "Añadir a mi visita"}
            </label>
          </>
        ) : (
          <>
            <h3>Club Studio</h3>
            <strong>{paid ? 9 : 8} / 10 visitas</strong>
            <p>
              Una visita más al pagar. Al llegar a diez, recibes un corte de
              regalo.
            </p>
          </>
        )}
      </div>
      {role === 2 && !step && view === 0 ? (
        <button
          className="simAction"
          onClick={() => {
            setStep(1);
            go(0);
          }}
        >
          Reservar a las {times[slot]} <Check size={17} />
        </button>
      ) : role === 1 && step === 1 && !view ? (
        <button className="simAction" onClick={() => setStep(2)}>
          Marcar como atendido <Check size={17} />
        </button>
      ) : role === 0 && view === 1 && step === 2 ? (
        <button className="simAction" onClick={() => setStep(3)}>
          Cobrar S/ {total} <Check size={17} />
        </button>
      ) : (
        <button
          className="simAction"
          onClick={paid && !role && view === 3 ? reset : next[step]}
        >
          {paid && !role && view === 3 ? "Repetir demo" : action[step]}{" "}
          <ArrowUpRight size={17} />
        </button>
      )}
    </section>
  );
}
export default function Pitch({
  preview = false,
  signup,
  plans,
}: {
  preview?: boolean;
  signup: boolean;
  plans: Plan[];
}) {
  useEffect(() => signalEvent("visits"), []);
  const [style, pick] = useState(0),
    [plan, choose] = useState(0),
    [visits, count] = useState(8),
    [ticket, price] = useState(35),
    [margin, setMargin] = useState(60);
  const list = Object.entries(templates),
    [theme, item] = list[style],
    cost = (plans[plan]?.cents || 0) / 100;
  return (
    <>
      <section className="hero">
        <div>
          <span className="btOver">Software para barberías · Perú</span>
          <h1>
            Tu barbería,
            <br />
            <em>a tu ritmo.</em>
          </h1>
          <p>
            De la primera reserva al cierre de caja. Organiza tu equipo, vende
            productos y deja que tus clientes agenden desde el celular.
          </p>
          <div className="launchCta">
            <a className="btButton" href="#planes">
              {signup ? "Probar 14 días gratis" : "Ver planes"}{" "}
              <ArrowUpRight size={17} />
            </a>
            <a
              className="btSoft"
              href={preview ? "/demo/index.html" : "#contactar"}
            >
              {preview ? "Simular reserva" : "Hablar con ventas"}
            </a>
          </div>
          <small>
            Prueba los tres perfiles sin registrarte. Datos ficticios que se
            reinician tras 15 minutos de inactividad.
          </small>
        </div>
        <Demo />
      </section>
      <section id="disenos" className="showroom">
        <div>
          <span className="btOver">Estudio web</span>
          <h2>Seis estilos. Tu identidad.</h2>
          <div className="samples">
            {list.map(([k, t], i) => (
              <button
                key={k}
                aria-pressed={i === style}
                onClick={() => pick(i)}
              >
                <i style={{ background: t.tone }} />
                {t.label}
              </button>
            ))}
          </div>
          <p>
            {item.note} · Desde el plan {tiers[item.level]}
          </p>
        </div>
        <div className="cover22" data-look={theme} key={theme}>
          <PublicImage
            src={publicImages.gallery[style] || publicImages.hero[0]}
            alt=""
            sizes="(max-width:800px) 95vw, 620px"
          />
          <div>
            <small>STUDIO 08 / LIMA</small>
            <strong style={{ color: item.tone }}>{item.label}</strong>
            <span>Barbería & cuidado personal</span>
          </div>
        </div>
      </section>
      {plans.length > 0 && (
        <section className="showroom roi">
          <div>
            <span className="btOver">Calculadora mensual</span>
            <h2>¿Cuánto podrías ganar?</h2>
            <label>
              Plan
              <select value={plan} onChange={(e) => choose(+e.target.value)}>
                {plans.map((p, i) => (
                  <option key={p.name} value={i}>
                    {p.name} · S/ {p.cents / 100}
                  </option>
                ))}
              </select>
            </label>
            {(
              [
                ["Citas adicionales", visits, count, 60],
                ["Precio medio en soles", ticket, price, 250],
                ["Margen después de costos (%)", margin, setMargin, 100],
              ] as const
            ).map(([label, v, set, max]) => (
              <label key={label}>
                {label} <b>{v}</b>
                <input
                  type="range"
                  min={0}
                  max={max}
                  value={v}
                  onChange={(e) => set(+e.target.value)}
                />
              </label>
            ))}
          </div>
          <div>
            <p>Margen adicional menos el plan</p>
            <output>
              S/ {((visits * ticket * margin) / 100 - cost).toFixed(2)}
            </output>
            <p>
              {margin * ticket
                ? "Cubres la cuota con " +
                  Math.ceil((cost * 100) / (margin * ticket)) +
                  " citas adicionales."
                : "Con ese margen no generas ingresos adicionales."}
            </p>
            <small>Estimación orientativa según tus datos.</small>
          </div>
        </section>
      )}
      <h2 id="planes">Elige según el tamaño de tu equipo</h2>
    </>
  );
}

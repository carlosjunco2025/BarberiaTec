import { CalendarDays, Scissors, ChartNoAxesCombined } from "lucide-react";
export default function Pitch({ signup }: { signup: boolean }) {
  return (
    <>
      <section className="hero">
        <div>
          <span className="btOver">BarberiaTec / Reservas y gestión</span>
          <h1>
            Más tiempo para el corte.
            <br />
            <em>Menos para coordinar.</em>
          </h1>
          <p>
            Deja que tus clientes elijan servicio, barbero y hora desde tu
            propia web. Tú controlas la agenda, las comisiones y la caja.
          </p>
          <div className="launchCta">
            <a
              className="btSoft"
              target="_blank"
              rel="noreferrer"
              href="/demo/index.html"
            >
              Probar una reserva ↗
            </a>
            <a href="#planes" className="btButton">
              {signup ? "Probar 14 días gratis" : "Ver planes"} ↓
            </a>
            {signup && <small>Sin tarjeta · Precios en soles</small>}
          </div>
        </div>
        <div className="sample">
          <div>
            <span>Agenda de ejemplo</span>
            <CalendarDays />
          </div>
          <strong>Turnos de hoy</strong>
          {[
            "Corte clásico",
            "Barba y perfilado",
            "Degradado",
            "Corte y barba",
          ].map((s, i) => (
            <div key={s}>
              <time>{["09:00", "09:45", "10:30", "11:15"][i]}</time>
              <b>{s}</b>
              <small>
                {["Atendido", "En silla", "Confirmado", "Pendiente"][i]}
              </small>
            </div>
          ))}
          <div>
            <span>Próximo espacio libre</span>
            <b>12:15</b>
          </div>
        </div>
      </section>
      <div className="stepsSales">
        {(
          [
            [
              Scissors,
              "Personaliza tu web",
              "Elige tu color y publica el primer servicio.",
            ],
            [
              CalendarDays,
              "Abre tu agenda",
              "Asigna horarios y comparte tu QR de reservas.",
            ],
            [
              ChartNoAxesCombined,
              "Revisa tu negocio",
              "Consulta ventas, comisiones y clientes que regresan.",
            ],
          ] as const
        ).map(([Icon, title, copy]) => (
          <div key={title}>
            <Icon size={21} />
            <h3>{title}</h3>
            <p>{copy}</p>
          </div>
        ))}
      </div>
      <h2 id="planes">Elige según el tamaño de tu equipo</h2>
    </>
  );
}

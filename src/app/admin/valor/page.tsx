import { context } from "../common";
import { valueReport } from "@/server/value";
import "@/components/platform/pilot.css";
import { Download } from "lucide-react";
export default async function Page() {
  const { barbershopId } = await context(true);
  const v = await valueReport(barbershopId);
  return (
    <div className="pilot">
      <span className="tag">
        {v.name} / {v.period}
      </span>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1>Informe de valor</h1>
        <a className="cta" href="/api/admin/value" download>
          <Download size={17} />
          Descargar PDF
        </a>
      </div>
      <div className="stats valueStats">
        {v.metrics.map(([k, n]) => (
          <div className="stat" key={k}>
            <p>{k}</p>
            <strong>{n}</strong>
          </div>
        ))}
      </div>
      <div className="duo">
        <section className="pane">
          <span className="tag">Demanda · Lima</span>
          <h2>Horas más solicitadas</h2>
          {v.top.length ? (
            v.top.map((t) => (
              <div className="line" key={t.h}>
                <span>{t.h}</span>
                <div style={{ width: "55%" }}>
                  <div
                    style={{
                      background: "linear-gradient(90deg,#3777ab,#6fe9ce)",
                      height: 8,
                      width: (t.n / v.top[0].n) * 100 + "%",
                    }}
                  />
                </div>
                <b>{t.n}</b>
              </div>
            ))
          ) : (
            <p>Aquí verás los horarios con más reservas.</p>
          )}
        </section>
        <section className="pane">
          <span className="tag">Plan · {v.fee}</span>
          <h2>{v.ratio}</h2>
          <p>
            Comparamos ingresos brutos registrados en el periodo con una cuota
            mensual completa. No se descuentan gastos ni se atribuyen ventas al
            software.
          </p>
        </section>
      </div>
      <p>
        Reservas creadas en el periodo, salvo cancelaciones. Un cliente
        recurrente completó al menos dos visitas en estas fechas. Las unidades
        incluyen ventas directas y productos en tickets cobrados.
      </p>
    </div>
  );
}

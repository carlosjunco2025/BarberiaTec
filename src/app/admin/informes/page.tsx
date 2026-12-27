import { context, Field, type Query } from "../common";
import { report, reportMonth } from "@/server/report";
import Print from "./print";
export default async function Reports({ searchParams }: Query) {
  const { barbershopId } = await context(true);
  const data = await report(
    barbershopId,
    reportMonth((await searchParams).month),
  );
  return (
    <div className="report">
      <small>
        {data.name} · {data.month} · PEN
      </small>
      <h1>Informe mensual</h1>
      <form className="fields">
        <Field title="Mes" k="month" type="month" v={data.month} />
        <button className="gold">Consultar</button>
        <a className="outline" href={"/api/admin/report?month=" + data.month}>
          Descargar Excel
        </a>
        <Print />
      </form>
      <p className="sub mb-4">
        Caja por fecha de cobro y comisiones por fecha de atención. Las
        existencias corresponden al momento de la consulta.
      </p>
      {data.sheets.map((s) => (
        <section
          className="box"
          key={s.title}
          tabIndex={0}
          aria-label={s.title}
        >
          <h2>{s.title}</h2>
          <table aria-label={s.title}>
            <tbody>
              {s.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((v, j) => (
                    <td key={j}>
                      {typeof v === "number" &&
                      s.title === "Resumen" &&
                      row[0] !== "Servicios completados"
                        ? "S/ " + v.toFixed(2)
                        : typeof v === "number" && !Number.isInteger(v)
                          ? v.toFixed(2)
                          : v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}

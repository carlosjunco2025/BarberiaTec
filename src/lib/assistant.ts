import { dayInLima } from "./walk";
export const topics = [
  "cash",
  "team",
  "agenda",
  "slots",
  "inactive",
  "stock",
  "queue",
  "summary",
] as const;
export type Topic = (typeof topics)[number];
export type Answer = {
  topic: Topic | null;
  title: string;
  value: string;
  note: string;
  rows: [string, string][];
  links: [string, string][];
  suggestions: string[];
};
export function fold(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9/-]+/g, " ")
    .trim();
}
export function interpret(text: string, last?: Topic) {
  const q = fold(text);
  if (
    /\b(borra\w*|elimin\w*|cancelar|cancela|crea\w*|envia\w*|manda\w*|cambia\w*|modifica\w*|reserva|agendar|registra\w*|actualiza\w*|paga|cobra|anula\w*|exporta\w*|contra[sñ]ena\w*)\b/.test(
      q,
    )
  )
    return null;
  if (
    /\b(insumo\w*|inventario|existencias|stock|reponer|reposicion|agotad\w*|faltan|comprar|quedando sin)\b/.test(
      q,
    )
  )
    return "stock";
  if (
    /\b(inactiv\w*|ausentes|no me visitan|no han visitado|sin atenderse|recuperar|sin (volver|venir|visita|corte|regresar)|no (han |ha )?(regres\w*|vuelv\w*|volvi\w*|vienen|vinieron|vuelto|venido))\b/.test(
      q,
    )
  )
    return "inactive";
  if (/\b(cola|espera|sin cita|fila)\b/.test(q)) return "queue";
  if (
    /\b(disponib\w*|hueco\w*|libres?|horarios?|espacios?|cupos?|turnos?|a que hora|hay sitio)\b/.test(
      q,
    )
  )
    return "slots";
  if (
    /\b(barber[oa]s?|rendimiento|equipo|comision\w*|ranking|quien (atendio|vendio|facturo|hizo)|productividad)\b/.test(
      q,
    )
  )
    return "team";
  if (
    /\b(ingres\w*|saldo|flujo|neto|gast\w*|efectivo|yape|plin|tarjeta|vend\w*|ventas?|factur\w*|recaud\w*|cobr\w*|egresos?|caja|dinero|gan\w*|entro)\b/.test(
      q,
    )
  )
    return "cash";
  if (
    /\b(citas?|agenda|reservas|pendientes|canceladas|confirmadas|atenciones)\b/.test(
      q,
    )
  )
    return "agenda";
  if (/\b(resumen|panorama|como vamos|como va|reporte|balance)\b/.test(q))
    return "summary";
  if (
    last &&
    /^(y |para )?(hoy|ayer|manana|anteayer|esta semana|este mes|el mes pasado|la semana pasada|los ultimos \d+ dias|\d+ dias|\d+ min(utos)?|\d{4}-\d\d-\d\d)$/.test(
      q,
    )
  )
    return last;
  return null;
}
export function range(text: string, now: Date) {
  const q = fold(text),
    today = dayInLima(now);
  const add = (s: string, n: number) =>
    new Date(Date.parse(s) + n * 86400000).toISOString().slice(0, 10);
  let start = today,
    end = add(today, 1);
  const exact = q.match(/\b(20\d\d)-(\d\d)-(\d\d)\b/),
    local = q.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d\d)\b/),
    days = q.match(/\b(\d+) dias?\b/);
  if (
    (q.match(/\b(?:20\d\d-\d\d-\d\d|\d{1,2}\/\d{1,2}\/20\d\d)\b/g)?.length ??
      0) > 1 ||
    /\b(meses|semanas|proxima|proximo|siguiente|comparar|comparado|versus|vs|desde|entre|hasta)\b/.test(
      q,
    )
  )
    return null;
  if (exact || local) {
    start = exact
      ? exact[0]
      : local![3] +
        "-" +
        local![2].padStart(2, "0") +
        "-" +
        local![1].padStart(2, "0");
    if (!Number.isFinite(Date.parse(start)) || add(start, 0) !== start)
      return null;
    end = add(start, 1);
  } else if (/\b\d{4}\b/.test(q)) return null;
  else if (days) {
    if (+days[1] < 1 || +days[1] > 365) return null;
    start = add(today, 1 - Number(days[1]));
  } else if (/\bsemana\b/.test(q)) {
    start = add(today, -((new Date(today).getUTCDay() + 6) % 7));
    if (q.includes("pasada") || q.includes("anterior")) {
      end = start;
      start = add(start, -7);
    } else end = add(start, 7);
  } else if (/\bmes\b/.test(q)) {
    start = today.slice(0, 8) + "01";
    if (q.includes("pasado") || q.includes("anterior")) {
      end = start;
      start = add(start, -1).slice(0, 8) + "01";
    } else end = add(start, 32).slice(0, 8) + "01";
  } else {
    if (
      /\b(ano|anual|trimestre|lunes|martes|miercoles|jueves|viernes|sabado|domingo|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|proxim\w*|\d+\/\d+)\b/.test(
        q,
      )
    )
      return null;
    start = add(
      today,
      q.includes("anteayer")
        ? -2
        : q.includes("ayer")
          ? -1
          : q.includes("pasado manana")
            ? 2
            : q.includes("manana") && !q.includes("la manana")
              ? 1
              : 0,
    );
    end = add(start, 1);
  }
  const format = (s: string) => s.split("-").reverse().join("/");
  return {
    start,
    end,
    label:
      format(start) +
      (add(start, 1) === end ? "" : " – " + format(add(end, -1))),
    filter: {
      gte: new Date(start + "T05:00:00Z"),
      lt: new Date(end + "T05:00:00Z"),
    },
  };
}

export function followUp(text: string, previous?: string) {
  const q = fold(text),
    topic = previous && interpret(previous);
  if (!topic || interpret(text) || !interpret(text, topic)) return text;
  const old = fold(previous!);
  if (topic === "cash") {
    const method = old.match(/\b(yape|plin|tarjeta|efectivo)\b/)?.[0] ?? "";
    return (
      (/gast|egreso/.test(old)
        ? "Gastos"
        : /neto|saldo|flujo/.test(old)
          ? "Flujo neto"
          : "Ingresos") +
      " " +
      method +
      " " +
      q
    );
  }
  if (topic === "team")
    return (
      (old.includes("comision")
        ? "Comisiones "
        : /vend|factur|ingres|venta/.test(old)
          ? "Ventas por barbero "
          : "Equipo ") + q
    );
  if (
    topic === "slots" &&
    !q.includes("min") &&
    !q.includes("semana") &&
    !q.includes("mes")
  )
    return (
      old.replace(
        /\b(hoy|pasado manana|manana|ayer|\d{4}-\d\d-\d\d|\d{1,2}\/\d{1,2}\/20\d\d)\b/g,
        "",
      ) +
      " " +
      q
    );
  return text;
}

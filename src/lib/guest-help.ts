import { buildDates } from "./public-booking";
import { fold } from "./assistant";
import { dayInLima } from "./walk";
export type Info = {
  name: string;
  slug: string;
  address: string | null;
  phone: string | null;
  todayHours: string;
  weeklyHours: { day: string; hours: string }[];
};
export type Service = {
  id: string;
  name: string;
  price: number | string;
  durationMin: number;
};
type Barber = { id: string; displayName: string };
type Choice = {
  label: string;
  url?: string;
  service?: Service;
  day?: string;
  request?: string;
};
export type Reply = {
  body: string;
  choices: Choice[];
  last?: Service;
  when?: string;
  who?: Barber;
};
export function guestDay(q: string, now = new Date()) {
  const today = dayInLima(now);
  const offset = (n: number) =>
    new Date(Date.parse(today) + 86400000 * n).toISOString().slice(0, 10);
  const week = [
    "domingo",
    "lunes",
    "martes",
    "miercoles",
    "jueves",
    "viernes",
    "sabado",
  ];
  const i = week.findIndex((d) => q.split(" ").includes(d));
  const date = q.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(20\d\d))?\b/);
  if (date) {
    const value =
      (date[3] ?? today.slice(0, 4)) +
      "-" +
      date[2].padStart(2, "0") +
      "-" +
      date[1].padStart(2, "0");
    return Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString().startsWith(value)
      ? value
      : null;
  }
  if (i >= 0) return offset((i - new Date(today).getUTCDay() + 7) % 7);
  if (/\b(ayer|semana|mes|\d+-\d+|\d+ de|\d+ dias)\b/.test(q)) return null;
  return offset(
    q.includes("pasado manana")
      ? 2
      : q.includes("manana") && !q.includes("la manana")
        ? 1
        : 0,
  );
}
const cost = (s: Service) =>
  s.name +
  " · S/ " +
  Number(s.price).toFixed(2) +
  " · " +
  s.durationMin +
  " min";
export async function publicReply(
  shop: Info,
  question: string,
  previous?: Reply,
  pick?: Choice,
): Promise<Reply> {
  const q = pick?.request ?? fold(question),
    root = "/" + shop.slug;
  const link = (label: string, path: string) => ({
    label,
    url: root + "/" + path,
  });
  const contact = link("Contacto", "contacto"),
    book = link("Reservar", "reservar");
  const say = (body: string, ...choices: Choice[]): Reply => ({
    body,
    choices,
  });
  const read = async <T>(path: string): Promise<T> => {
    const r = await fetch(
      "/api/public/" + encodeURIComponent(shop.slug) + "/" + path,
      {
        cache: "no-store",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!r.ok) throw Error();
    return r.json();
  };
  if (!pick) {
    if (
      /\b(ingresos|ventas|caja|ganancias|comisiones|contrasena|clientes|datos privados|otras citas|administrador)\b/.test(
        q,
      )
    )
      return say(
        "Solo puedo ayudarte con información pública de la barbería. Para gestionar tu reserva, abre Mi cita.",
        link("Mi cita", "mi-cita"),
      );
    if (
      /cancel|reprogram|cambiar.*(hora|cita|reserva)|mi cita|mi reserva|anular/.test(
        q,
      )
    )
      return say(
        "Abre Mi cita o utiliza el enlace de tu confirmación para revisar tu reserva. Si necesitas cambiarla, consulta al local. No compartas tu código aquí.",
        link("Mi cita", "mi-cita"),
        contact,
      );
    if (
      /direccion|ubicacion|donde (estan|queda|se ubica|se encuentra|estais)|como lleg|mapa|queda el local/.test(
        q,
      )
    )
      return say(
        shop.address ||
          "Consulta directamente al local para confirmar la dirección.",
        link("Cómo llegar", "contacto"),
      );
    if (
      /whats|contact|telefono|llamar|hablar|humano|persona real|pago|yape|tarjeta|efectivo|adelanto/.test(
        q,
      )
    )
      return say(
        (shop.phone ? "Teléfono: " + shop.phone + ". " : "") +
          "Para consultas personales o medios de pago, confirma directamente con el local.",
        contact,
      );
    if (/membres|suscrip|planes|paquetes/.test(q))
      return say(
        "Consulta los planes disponibles y los servicios que incluyen.",
        link("Ver membresías", "membresias"),
      );
    if (/producto|cera|champu|shampoo|pomada|aceite/.test(q))
      return say(
        "Revisa el catálogo de productos. Confirma la disponibilidad con el local.",
        link("Ver productos", "productos"),
        contact,
      );
    if (/sin cita|cola|fila|espera/.test(q))
      return say(
        "Si la cola está abierta, escanea el QR de recepción para pedir turno. También puedes reservar con anticipación.",
        link("Ver turno", "cola"),
        book,
      );
  }
  const follow =
    /^(y |para )?(hoy|manana|pasado manana|lunes|martes|miercoles|jueves|viernes|sabado|domingo|\d{1,2}\/\d{1,2}(\/20\d\d)?)$/.test(
      q,
    );
  const slots =
    !!pick ||
    /disponib|libre|cupos?|hueco|turnos?|hay sitio|hay citas?|cita (para )?(hoy|manana)|puedo ir|reservar (para |el )?(hoy|manana|lunes|martes|miercoles|jueves|viernes|sabado|domingo)/.test(
      q,
    ) ||
    !!(follow && previous?.when);
  if (
    !slots &&
    (/horario|abre|abri|abiert|cierra|cierr|atiend|atencion|hora|trabajan/.test(
      q,
    ) ||
      follow)
  ) {
    const date = guestDay(q);
    const day = date && shop.weeklyHours[new Date(date).getUTCDay()];
    const all = shop.weeklyHours.map((d) => d.day + " · " + d.hours).join("\n");
    return say(
      (q.includes("hoy") && !q.includes("manana")
        ? shop.todayHours + "\n"
        : "") +
        (day && !q.includes("horario")
          ? day.day + " · " + day.hours + "\n"
          : "") +
        (!day || q.includes("horario") ? all + "\n" : "") +
        "Horario habitual de Lima. Verifica los cupos al reservar.",
      book,
    );
  }
  if (
    !slots &&
    !/precio|cuesta|cuanto/.test(q) &&
    /barberos?|profesionales|equipo|quien corta/.test(q)
  ) {
    const staff = await read<Barber[]>("barbers");
    return say(
      staff.length
        ? staff.map((b) => b.displayName).join(" · ")
        : "Consulta al local por su equipo.",
      link("Conocer al equipo", "barberos"),
      book,
    );
  }
  if (!slots && /reserv|agend|sacar cita|pedir cita|quiero una cita/.test(q))
    return say(
      "Elige un servicio, un profesional y una hora. Escribe tus datos y revisa la confirmación al finalizar.",
      book,
    );
  if (!slots && /^(hola|buenos dias|buenas|buenas tardes|ayuda)$/.test(q))
    return say(
      "¡Hola! Puedo ayudarte con precios, horarios, ubicación y reservas.",
      book,
      contact,
    );
  const services = await read<Service[]>("services");
  const full = services.filter((s) =>
    (" " + q + " ").includes(" " + fold(s.name) + " "),
  );
  const words = q.split(" ").filter((w) => w.length > 2);
  const matches = full.length
    ? full
    : services.filter((s) =>
        fold(s.name)
          .split(" ")
          .some(
            (w) =>
              w.length > 2 &&
              words.includes(w) &&
              !["con", "del", "para", "por", "los", "las"].includes(w),
          ),
      );
  const chosen = pick
    ? services.find((s) => s.id === pick.service?.id)
    : matches.length === 1
      ? matches[0]
      : !matches.length &&
          previous?.last &&
          (slots || /cuanto (cuesta|dura)/.test(q))
        ? services.find((s) => s.id === previous.last?.id)
        : undefined;
  if (
    !slots &&
    !matches.length &&
    !chosen &&
    !/precio|servicio|cuesta|valor|tarifa|cuanto|corte|barba|cobran/.test(q)
  )
    return say(
      "No tengo una respuesta segura. Prueba con precios, horarios o reservas, o pregunta al equipo.",
      contact,
    );
  if (pick && !chosen)
    return say(
      "Ese servicio ya no está publicado. Elige otro en el catálogo.",
      link("Servicios", "servicios"),
    );
  if (!services.length)
    return say("No hay servicios publicados en este momento.", contact);
  const day = pick?.day ?? (pick ? dayInLima() : guestDay(q));
  if (slots && (!day || !buildDates().some((option) => option.value === day)))
    return say(
      "El calendario permite reservar durante 14 días contando hoy. Indica una fecha de ese periodo en formato día/mes/año.",
      book,
    );
  const options = matches.length ? matches : services;
  if (!chosen && !(slots && options.length === 1)) {
    return say(
      slots
        ? "¿Para qué servicio quieres consultar cupos?"
        : "Precios y duración. Elige un servicio para ver los horarios de hoy.",
      ...options.slice(0, 6).map((service) => ({
        label: cost(service),
        service,
        request: slots ? q : undefined,
        day: day ?? undefined,
      })),
      link("Todos los servicios", "servicios"),
    );
  }
  const service = chosen ?? options[0];
  const base = "reservar?serviceId=" + encodeURIComponent(service.id);
  if (!slots)
    return {
      ...say(cost(service), link("Reservar este servicio", base), {
        label: "Ver cupos de hoy",
        service,
      }),
      last: service,
    };
  const staff = await read<Barber[]>("barbers");
  const requested = follow ? previous?.who : undefined;
  const named = staff.filter((b) =>
    requested
      ? requested.id === b.id
      : (" " + q + " ").includes(" " + fold(b.displayName).split(" ")[0] + " "),
  );
  if (!named.length && (requested || /\bcon [a-z]/.test(q)))
    return say(
      "No identifiqué al profesional. Revisa los nombres del equipo.",
      link("Ver barberos", "barberos"),
    );
  const list = named.length ? named : staff;
  const rows = await Promise.all(
    list.slice(0, 4).map(async (barber) => {
      const path =
        base + "&barberId=" + encodeURIComponent(barber.id) + "&date=" + day;
      const times = await read<{ start: string }[]>(
        "availability?" + path.split("?")[1],
      );
      if (!times.length) return null;
      return link(
        barber.displayName +
          " · " +
          times
            .slice(0, 3)
            .map((t) =>
              new Date(t.start).toLocaleTimeString("es-PE", {
                timeZone: "America/Lima",
                hour12: false,
                hour: "2-digit",
                minute: "2-digit",
              }),
            )
            .join(" · "),
        path,
      );
    }),
  );
  const free = rows.filter((r) => r !== null);
  return {
    ...say(
      cost(service) +
        "\n" +
        day!.split("-").reverse().join("/") +
        " · Lima\n" +
        (free.length
          ? "Elige un profesional y confirma la hora en la reserva."
          : "No encontré cupos para esta selección.") +
        (list.length > 4
          ? " Consulté a los primeros cuatro profesionales."
          : ""),
      ...free,
      link("Más opciones", base + "&date=" + day),
    ),
    last: service,
    when: day!,
    who: named.length === 1 ? named[0] : undefined,
  };
}

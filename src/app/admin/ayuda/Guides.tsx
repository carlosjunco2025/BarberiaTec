"use client";
import Link from "next/link";
import { useState } from "react";
const guides = [
  [
    "inicio",
    "Abrir mi agenda",
    "Elige la identidad visual de tu local.",
    "Publica un servicio y asigna un horario semanal.",
    "Comprueba el primer turno libre y comparte tu QR.",
  ],
  [
    "diseno",
    "Cambiar una foto",
    "Elige tu plantilla y entra en la vista previa.",
    "Pulsa Editar en la imagen y revisa el encuadre.",
    "Comprueba la versión móvil antes de publicar.",
  ],
  [
    "agenda",
    "Registrar una cita",
    "Selecciona un barbero y un servicio.",
    "Comprueba que la duración cabe en el turno.",
    "Confirma el WhatsApp del cliente y guarda la cita.",
  ],
  [
    "caja",
    "Comprobar un cobro",
    "Localiza la cita atendida.",
    "Revisa productos y medio de pago antes de cobrar.",
    "Comprueba el ingreso en la caja del día.",
  ],
  [
    "inventario",
    "Reponer existencias",
    "Localiza el producto o insumo.",
    "Comprueba la cantidad física y registra la entrada.",
    "Revisa el nuevo saldo y el umbral de alerta.",
  ],
  [
    "horarios",
    "No aparecen turnos",
    "Comprueba los días y horas del barbero.",
    "Revisa bloqueos, pausas y duración del servicio.",
    "Vuelve a Activación y QR para verificar la disponibilidad.",
  ],
  [
    "clientes",
    "Importar clientes",
    "Prepara nombre y whatsapp en la primera fila.",
    "Ve a Activación y QR y elige el archivo CSV o XLSX.",
    "Comprueba la vista previa y confirma la importación.",
  ],
  [
    "catalogo",
    "Publicar un servicio",
    "Indica nombre, precio y categoría.",
    "Ajusta la duración y deja visible el servicio.",
    "Guarda y comprueba el resultado en tu web.",
  ],
];
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export default function Guides({ from }: { from?: string }) {
  const [q, search] = useState(""),
    [index, pick] = useState(
      Math.max(
        0,
        guides.findIndex((g) => g[0] === from),
      ),
    ),
    [step, advance] = useState(0);
  const matches = guides.filter((g) => fold(g.join(" ")).includes(fold(q)));
  const [path, title, ...steps] = guides[index];
  return (
    <section className="desk22">
      <label>
        Buscar una guía
        <input
          type="search"
          value={q}
          placeholder="Fotos, citas, caja…"
          onChange={(e) => search(e.target.value)}
        />
      </label>
      {matches.length ? (
        <label>
          Guías paso a paso
          <select
            value={matches.includes(guides[index]) ? path : ""}
            onChange={(e) => {
              pick(guides.findIndex((g) => g[0] === e.target.value));
              advance(0);
            }}
          >
            <option disabled value="">
              Elige un resultado
            </option>
            {matches.map((g) => (
              <option value={g[0]} key={g[0]}>
                {g[1]}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p>Sin resultados. Prueba con otra palabra o consulta al asistente.</p>
      )}
      {matches.includes(guides[index]) && (
        <>
          <small>
            PASO {step + 1} / {steps.length}
          </small>
          <h2>{title}</h2>
          <p aria-live="polite">{steps[step]}</p>
          <button onClick={() => advance((step + 1) % steps.length)}>
            {step === steps.length - 1
              ? "Volver al inicio"
              : "Siguiente paso →"}
          </button>
          <Link href={"/admin/" + (path === "clientes" ? "inicio" : path)}>
            Abrir sección ↗
          </Link>
        </>
      )}
    </section>
  );
}

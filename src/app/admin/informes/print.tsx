"use client";
export default function Print() {
  return (
    <button className="outline" type="button" onClick={() => window.print()}>
      Imprimir / Guardar PDF
    </button>
  );
}

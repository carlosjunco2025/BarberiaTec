"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { configurationSchema, initialCatalogSchema } from "@/lib/configuration-portability";

export default function ConfigurationFile() {
  const input = useRef<HTMLInputElement>(null);
  const generation = useRef(0);
  const [catalog, setCatalog] = useState("");
  const [message, setMessage] = useState("");

  const clear = useCallback(() => {
    generation.current++;
    if (input.current) {
      input.current.value = "";
      input.current.setCustomValidity("");
    }
    setCatalog("");
    setMessage("");
  }, []);

  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    form.addEventListener("reset", clear);
    return () => form.removeEventListener("reset", clear);
  }, [clear]);

  async function read(file: File, element: HTMLInputElement) {
    const current = ++generation.current;
    setCatalog("");
    element.setCustomValidity("Espera a que se lea el archivo.");
    setMessage("Leyendo configuración…");
    try {
      if (file.size > 80 * 1024 * 1024) throw Error();
      const bundle = configurationSchema.parse(JSON.parse(await file.text()));
      const data = JSON.stringify(initialCatalogSchema.parse(bundle.catalog));
      if (new TextEncoder().encode(data).byteLength > 1024 * 1024) throw Error();
      if (current !== generation.current) return;
      setCatalog(data);
      element.setCustomValidity("");
      setMessage(`${bundle.catalog.services.length} servicios y ${bundle.catalog.products.length} productos preparados. Conserva el archivo original para completar horarios y diseño.`);
    } catch {
      if (current !== generation.current) return;
      element.setCustomValidity("Elige una configuración compatible o quita el archivo.");
      setMessage("El archivo no es compatible o el catálogo supera 1 MiB.");
    }
  }

  return (
    <fieldset>
      <legend>Configuración inicial opcional</legend>
      <label>
        Archivo de portabilidad
        <input ref={input} type="file" accept=".json,application/json" onChange={(event) => {
          const element = event.currentTarget;
          const file = element.files?.[0];
          if (file) void read(file, element);
          else clear();
        }} />
      </label>
      <input type="hidden" name="initialCatalog" value={catalog} disabled={!catalog} />
      {message && <p role="status">{message}</p>}
      <button type="button" onClick={clear}>Quitar archivo</button>
    </fieldset>
  );
}

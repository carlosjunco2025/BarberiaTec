"use client";
import { useEffect, useState } from "react";
type Prompt = Event & { prompt: () => Promise<void> };
export function Register() {
  useEffect(() => {
    if ("serviceWorker" in navigator && window.isSecureContext)
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => console.warn("Instalación sin soporte offline."));
  }, []);
  return null;
}
export function Install() {
  const [prompt, set] = useState<Prompt | null>(null);
  useEffect(() => {
    const show = (e: Event) => {
      e.preventDefault();
      set(e as Prompt);
    };
    const hide = () => set(null);
    window.addEventListener("beforeinstallprompt", show);
    window.addEventListener("appinstalled", hide);
    return () => {
      window.removeEventListener("beforeinstallprompt", show);
      window.removeEventListener("appinstalled", hide);
    };
  }, []);
  return prompt ? (
    <button
      className="btSoft"
      onClick={async () => {
        try {
          await prompt.prompt();
        } finally {
          set(null);
        }
      }}
    >
      Instalar BarberiaTec
    </button>
  ) : (
    <details>
      <summary>Usar BarberiaTec como aplicación</summary>
      <p>
        Desde el menú del navegador busca Instalar aplicación o Añadir a
        pantalla de inicio. En iPhone usa Compartir y Añadir a pantalla de
        inicio. Necesitas conexión para operar.
      </p>
    </details>
  );
}

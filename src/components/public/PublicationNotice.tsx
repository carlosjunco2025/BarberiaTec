"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { publicationRevision } from "@/lib/publication-revision";
import { RefreshCw } from "lucide-react";

export default function PublicationNotice({
  slug,
  revision,
}: {
  slug: string;
  revision: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [latest, setLatest] = useState<{ slug: string; revision: number } | null>(null);
  const home = pathname === "/" + slug || pathname === "/" + slug + "/";

  useEffect(() => {
    if (!home) return;
    let active = true;
    let pending: AbortController | null = null;
    async function check() {
      if (document.hidden || pending) return;
      const controller = new AbortController();
      pending = controller;
      const timeout = window.setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch(
          "/api/public/" + encodeURIComponent(slug) + "/publication",
          { cache: "no-store", signal: controller.signal },
        );
        if (!response.ok) return;
        const next = publicationRevision(await response.json());
        if (active && !controller.signal.aborted && next !== null) {
          setLatest({ slug, revision: next });
        }
      } catch {
        // Una comprobación fallida no interrumpe la navegación.
      } finally {
        window.clearTimeout(timeout);
        if (pending === controller) pending = null;
      }
    }
    const onVisibility = () => {
      if (document.hidden) pending?.abort();
      else void check();
    };
    const timer = window.setInterval(() => void check(), 60000);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      pending?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [home, slug]);

  if (!home || !latest || latest.slug !== slug || latest.revision === revision) return null;
  return (
    <aside aria-label="Actualización de la página" className="public-publication-notice">
      <div>
        <RefreshCw size={18} aria-hidden />
        <span role="status">Hay una nueva versión de esta página.</span>
        <button type="button" onClick={() => router.refresh()}>
          Actualizar página
        </button>
      </div>
    </aside>
  );
}

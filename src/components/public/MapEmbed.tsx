"use client";
import { useEffect, useRef, useState } from "react";
import { MapPin, ArrowUpRight } from "lucide-react";

export function MapEmbed({
  name,
  address,
  mapsUrl,
}: {
  name: string;
  address: string | null;
  mapsUrl?: string | null;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<{ scale: number; panel: number }>();
  useEffect(() => {
    const box = holder.current;
    const win = box?.ownerDocument.defaultView;
    if (!box || !win) return;
    // Embedded Chromium views can draw a cross-origin frame on a different
    // pixel grid. Compare the actual backing width with the expected width.
    // A native high-density screen already maps both sizes correctly.
    const observer = new ResizeObserver(([entry]) => {
      const pixels = entry.devicePixelContentBoxSize?.[0]?.inlineSize;
      const expected = entry.contentRect.width * win.devicePixelRatio;
      const factor = pixels && expected > pixels + 1 ? expected / pixels : 1;
      // Some emulators also clip a foreign surface past the host viewport.
      // Keep its attribution and controls in view, using spare room for a Maps link.
      const w = entry.contentRect.width;
      const available = (win.innerWidth * 1.16) / factor;
      const panel =
        factor > 1 && w > available
          ? Math.max(80, Math.ceil(w - available))
          : 0;
      setLayout({ scale: factor, panel });
    });
    observer.observe(box);
    const measure = () => {
      observer.unobserve(box);
      observer.observe(box);
    };
    win.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      win.removeEventListener("resize", measure);
    };
  }, [address]);
  if (!address) {
    return (
      <div className="public-map-panel">
        <div className="public-map-grid" />
        <div className="relative z-10 flex h-full flex-col items-center justify-center text-center">
          <span className="grid size-14 place-items-center rounded-full border border-[var(--public-accent)]/40 bg-[var(--public-bg)] text-[var(--public-accent)]">
            <MapPin size={24} />
          </span>
          <p className="mt-4 font-display text-xl">{name}</p>
          <p className="mt-1 max-w-[230px] text-xs text-[var(--public-muted)]">
            Consulta la ubicación por WhatsApp
          </p>
        </div>
      </div>
    );
  }

  const demo = /·\s*Local ficticio\s*$/i.test(address);
  const query = demo
    ? address.split("·")[0].split(",").at(-1)!.trim()
    : address;
  const src =
    "https://www.google.com/maps?output=embed&hl=es&q=" +
    encodeURIComponent(query) +
    (demo ? "&z=11" : "");
  return (
    <div ref={holder} className="mapViewport">
      {layout && (
        <>
          <div className="mapCanvas" style={{ right: layout.panel }}>
            <iframe
              style={{
                width: layout.scale * 100 + "%",
                height: layout.scale * 100 + "%",
              }}
              className="public-map-embed"
              title={demo ? "Mapa general de " + query : "Mapa de " + name}
              src={src}
              width="100%"
              height="100%"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          {layout.panel > 0 && (
            <a
              className="mapDirections"
              style={{ width: layout.panel }}
              href={
                mapsUrl ||
                "https://www.google.com/maps/search/?api=1&query=" +
                  encodeURIComponent(query)
              }
              target="_blank"
              rel="noreferrer"
              aria-label="Abrir ubicación en Google Maps"
            >
              <MapPin size={24} />
              {layout.panel >= 140 && <strong>{demo ? query : name}</strong>}
              <span>
                Abrir en Maps <ArrowUpRight size={15} />
              </span>
            </a>
          )}
        </>
      )}
    </div>
  );
}

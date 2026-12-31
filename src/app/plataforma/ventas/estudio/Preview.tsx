import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Smartphone, Monitor } from "lucide-react";
import { Cover } from "@/components/public/Cover";
import { PublicImage } from "@/components/public/PublicImage";
import { demoSite } from "@/lib/demo-site";
import type { Sample } from "@/lib/pilot";
export default function Preview({ d, name }: { d: Sample; name: string }) {
  const [body, set] = useState<HTMLElement | null>(null),
    [mobile, toggle] = useState(true),
    [space, size] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => size(e.contentRect.width));
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);
  const site = demoSite(d),
    width = mobile ? 390 : 1280,
    scale = Math.min(space / width, 1),
    height = mobile ? 700 : 870;
  return (
    <aside>
      <div className="row">
        <strong>Vista previa</strong>
        {[true, false].map((m) => (
          <button
            key={String(m)}
            type="button"
            className={m === mobile ? "" : "quiet"}
            aria-pressed={m === mobile}
            onClick={() => toggle(m)}
          >
            {m ? <Smartphone size={16} /> : <Monitor size={16} />}
            {m ? "Celular" : "PC"}
          </button>
        ))}
      </div>
      <div
        ref={ref}
        style={{ overflow: "hidden", height: height * scale, marginTop: 14 }}
      >
        {space > 0 && (
          <iframe
            title="Portada de prueba"
            srcDoc="<!doctype html><html lang='es'><head></head><body></body></html>"
            style={{
              width,
              maxWidth: "none",
              height,
              transformOrigin: "top left",
              transform: "scale(" + scale + ")",
              marginLeft: (space - scale * width) / 2,
              border: 0,
            }}
            onLoad={(e) => {
              const doc = e.currentTarget.contentDocument!;
              document
                .querySelectorAll('style,link[rel="stylesheet"]')
                .forEach((n) => doc.head.append(n.cloneNode(true)));
              doc.documentElement.className =
                document.documentElement.className;
              doc.body.className = document.body.className;
              set(doc.body);
            }}
          />
        )}
        {body &&
          createPortal(
            <div
              className="public-site atelier"
              data-theme={d.theme}
              style={
                {
                  "--shop-color": d.color,
                  background: "var(--public-bg)",
                  color: "var(--public-cream)",
                } as React.CSSProperties
              }
              onClickCapture={(e) => {
                if ((e.target as Element).closest("a")) {
                  e.preventDefault();
                  body.querySelector("#preview-services")?.scrollIntoView();
                }
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "16px 6%",
                  fontSize: 19,
                  fontWeight: 700,
                }}
              >
                {d.logo && (
                  <PublicImage src={d.logo} alt="Logo" className="size-10" />
                )}
                {name}
              </div>
              <Cover
                preview
                site={site}
                shop={{ name, address: site.address, slug: "muestra" }}
                services={d.services.map((s, i) => ({ ...s, id: String(i) }))}
              />
              <section style={{ padding: "26px 6%", fontSize: 16 }}>
                <strong>Servicios de ejemplo</strong>
                {d.services.map((s, i) => (
                  <p key={i}>
                    {s.name} · S/ {s.price} · {s.durationMin} min
                  </p>
                ))}
              </section>
            </div>,
            body,
          )}
      </div>
    </aside>
  );
}

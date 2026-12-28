"use client";
import { MediaProvider } from "@/components/public/PublicImage";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import type { homeData } from "@/components/public/ShopHome";
import type { getPublicHours } from "@/lib/public-hours";
import { HomeLanding } from "@/components/public/HomeLanding";
import { PublicChrome } from "@/components/public/PublicChrome";
import { themes, type Site } from "@/lib/site";
import {
  Monitor,
  Tablet,
  Smartphone,
  Maximize2,
  Minimize2,
} from "lucide-react";
export type Data = {
  data: Awaited<ReturnType<typeof homeData>>;
  hours: Awaited<ReturnType<typeof getPublicHours>>;
};
export function Live({
  site,
  data,
  hours,
  direct,
  toggle,
  edit,
}: Data & {
  site: Site;
  direct: boolean;
  toggle: (value: boolean) => void;
  edit: (key: string) => void;
}) {
  const [width, resize] = useState(390),
    [space, measure] = useState(0),
    [full, expand] = useState(false);
  const [height, fit] = useState(640);
  const [target, mount] = useState<HTMLElement>();
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const box = ref.current!,
      doc = frame.current!.contentDocument!;
    const observer = new ResizeObserver(([e]) => {
      measure(e.contentRect.width);
      fit(e.contentRect.height);
    });
    observer.observe(box);
    doc.documentElement.className = document.documentElement.className;
    doc.documentElement.lang = "es";
    const css = Array.from(
      document.querySelectorAll('link[rel="stylesheet"],style'),
    ).map((n) => n.cloneNode(true));
    doc.head.replaceChildren(...css);
    const root = doc.createElement("div");
    doc.body.replaceChildren(root);
    const id = requestAnimationFrame(() => mount(root));
    return () => {
      cancelAnimationFrame(id);
      observer.disconnect();
    };
  }, []);
  useEffect(() => {
    if (!full) return;
    const exit = (e: KeyboardEvent) => {
      if (e.key === "Escape") expand(false);
    };
    window.addEventListener("keydown", exit);
    target?.ownerDocument.addEventListener("keydown", exit);
    return () => {
      window.removeEventListener("keydown", exit);
      target?.ownerDocument.removeEventListener("keydown", exit);
    };
  }, [full, target]);
  const scale = Math.min(1, (space || width) / width);
  const { slug, name, phone, whatsapp } = data.shop;
  const {
    address,
    mapsUrl,
    logoUrl,
    instagram,
    facebook,
    theme,
    font,
    motion,
    primaryColor,
    whiteLabel,
  } = site;
  return (
    <div className="ed-right" data-full={full}>
      <div className="liveBar">
        <strong>{themes[theme]}</strong>
        <button aria-pressed={direct} onClick={() => toggle(!direct)}>
          {direct ? "Toca una foto" : "Editar fotos"}
        </button>
        {(
          [
            ["Móvil", 390, Smartphone],
            ["Tablet", 768, Tablet],
            ["PC", 1366, Monitor],
          ] as const
        ).map(([label, size, Icon]) => (
          <button
            key={label}
            aria-label={label}
            title={label}
            aria-pressed={width === size}
            onClick={() => resize(size)}
          >
            <Icon size={17} />
          </button>
        ))}
        <button
          onClick={() => expand(!full)}
          aria-label={full ? "Reducir" : "Ampliar vista"}
        >
          {full ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </div>
      <div
        className="liveBox"
        ref={ref}
        style={{
          maxHeight: scale * (width === 390 ? 844 : width === 768 ? 1024 : 900),
        }}
      >
        <iframe
          ref={frame}
          title="Vista previa en vivo"
          style={{
            width,
            left: Math.max(0, (space - width) / 2),
            height: Math.ceil(height / scale),
            transform: "scale(" + scale + ")",
          }}
        />
      </div>
      <p>Vista en vivo · {width} px · Los enlaces están desactivados.</p>
      {target &&
        createPortal(
          <div
            className={direct ? "photoDirect" : ""}
            onClickCapture={(e) => {
              const key =
                direct &&
                target.ownerDocument
                  .elementsFromPoint(e.clientX, e.clientY)
                  .map((node) =>
                    node.closest("[data-photo]")?.getAttribute("data-photo"),
                  )
                  .find(Boolean);
              if (key) {
                e.preventDefault();
                e.stopPropagation();
                edit(key);
                return;
              }
              if ((e.target as Element).closest("a")) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
            onSubmitCapture={(e) => e.preventDefault()}
          >
            <PublicChrome
              key={theme + logoUrl.slice(-60)}
              shop={{
                slug,
                name,
                phone,
                whatsapp,
                address,
                mapsUrl,
                logoUrl,
                instagram,
                facebook,
                theme,
                font,
                motion,
                primaryColor,
                whiteLabel,
                showGallery:
                  !site.hidden.includes("gallery") ||
                  !site.hidden.includes("compare"),
                todayHours: hours.todayLabel,
                weeklyHours: hours.weekly,
              }}
            >
              <MediaProvider media={site.media}>
                <HomeLanding
                  {...data}
                  site={site}
                  shop={{ ...data.shop, address, mapsUrl }}
                />
              </MediaProvider>
            </PublicChrome>
          </div>,
          target,
        )}
    </div>
  );
}

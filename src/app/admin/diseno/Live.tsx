"use client";
import { ProductCatalog } from "@/components/public/ProductCatalog";
import { ServiceCatalog } from "@/components/public/ServiceCatalog";
import { BarberDirectory } from "@/components/public/BarberDirectory";
import { ContactView } from "@/components/public/ContactView";
import type { Catalog } from "./Studio";
import { Undo2, Redo2 } from "lucide-react";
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
  products,
  barbers,
  undo,
  redo,
}: Data & {
  barbers: Catalog["barbers"];
  products: Catalog["products"];
  undo?: () => void;
  redo?: () => void;
  site: Site;
  direct: boolean;
  toggle: (value: boolean) => void;
  edit: (key: string) => void;
}) {
  const [page, navigate] = useState("");
  const [notice, inform] = useState("");
  function open(destination: string) {
    navigate(destination);
    inform("");
    requestAnimationFrame(() => {
      const doc = frame.current?.contentDocument;
      if (destination === "#galeria")
        doc?.getElementById("galeria")?.scrollIntoView();
      else doc?.defaultView?.scrollTo(0, 0);
    });
  }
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
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (
        !(event.ctrlKey || event.metaKey) ||
        event.altKey ||
        event.defaultPrevented
      )
        return;
      if (
        (event.target as Element | null)?.closest?.(
          "input,textarea,[contenteditable=true],dialog",
        ) ||
        document.querySelector(".photoDialog[open]")
      )
        return;
      const key = event.key.toLowerCase();
      if (key !== "z" && key !== "y") return;
      event.preventDefault();
      if (key === "y" || event.shiftKey) redo?.();
      else undo?.();
    };
    window.addEventListener("keydown", shortcut);
    target?.ownerDocument.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("keydown", shortcut);
      target?.ownerDocument.removeEventListener("keydown", shortcut);
    };
  }, [target, undo, redo]);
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
        <button
          aria-label="Deshacer en vista previa"
          title="Deshacer"
          disabled={!undo}
          onClick={undo}
        >
          <Undo2 size={17} />
        </button>
        <button
          aria-label="Rehacer en vista previa"
          title="Rehacer"
          disabled={!redo}
          onClick={redo}
        >
          <Redo2 size={17} />
        </button>
        <button
          className="edit-switch"
          aria-pressed={direct}
          onClick={() => toggle(!direct)}
        >
          {direct ? "Toca una foto" : "Editar fotos"}
        </button>
        {(
          [
            ["Móvil", 390, Smartphone],
            ["Tablet", 768, Tablet],
            ["PC", 1600, Monitor],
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
          maxHeight:
            scale * (width === 390 ? 844 : width === 768 ? 1024 : 1080),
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
      <p role="status">
        Vista en vivo · {width} px ·{" "}
        {notice ||
          (direct
            ? "Selecciona la foto que quieras cambiar."
            : "Navega por el menú o toca un producto para editar sus fotos.")}
      </p>
      {target &&
        createPortal(
          <div
            className={direct ? "photoDirect design-preview" : "design-preview"}
            onClickCapture={(e) => {
              const el = e.target as Element;
              const anchor = el.closest("a");
              const key =
                el.closest("[data-photo]")?.getAttribute("data-photo") ||
                (direct &&
                  !el.closest("button,a,input,select,label") &&
                  target.ownerDocument
                    .elementsFromPoint(e.clientX, e.clientY)
                    .map((node) =>
                      node.closest("[data-photo]")?.getAttribute("data-photo"),
                    )
                    .find(Boolean));
              if (key && (direct || key.startsWith("product-"))) {
                e.preventDefault();
                e.stopPropagation();
                edit(key);
                return;
              }
              if (
                el.closest(
                  ".public-add-cart, .public-modal-backdrop button.public-button",
                )
              ) {
                e.preventDefault();
                e.stopPropagation();
                inform("El carrito está desactivado en la vista previa.");
                return;
              }
              if (!anchor) return;
              if (el.closest(".public-drawer-link"))
                target
                  .querySelector<HTMLButtonElement>(
                    '[aria-label="Cerrar menú"]',
                  )
                  ?.click();
              e.preventDefault();
              e.stopPropagation();
              const url = new URL(
                anchor.getAttribute("href") || "",
                window.location.origin + "/" + slug,
              );
              const [, shopId, section = "", id] = url.pathname.split("/");
              if (url.origin === window.location.origin && shopId === slug) {
                if (
                  section === "productos" &&
                  id &&
                  products.some((p) => p.id === id)
                ) {
                  edit("product-" + id);
                  return;
                }
                if (
                  [
                    "",
                    "productos",
                    "servicios",
                    "barberos",
                    "contacto",
                  ].includes(section)
                ) {
                  open(
                    url.hash === "#galeria" ? "#galeria" : section + url.search,
                  );
                  return;
                }
              }
              inform(
                "Reservas y enlaces externos desactivados en la vista previa.",
              );
            }}
            onSubmitCapture={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const form = e.target as HTMLFormElement;
              if (form.matches(".public-search"))
                open(
                  "servicios?q=" +
                    encodeURIComponent(
                      String(new FormData(form).get("q") || ""),
                    ),
                );
              else inform("Envíos desactivados en la vista previa.");
            }}
          >
            <PublicChrome
              key={theme + logoUrl.slice(-60) + page}
              previewPath={
                "/" +
                slug +
                (page && !page.startsWith("#") ? "/" + page.split("?")[0] : "")
              }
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
                {page.split("?")[0] === "productos" ? (
                  <ProductCatalog
                    preview
                    slug={slug}
                    shopName={name}
                    shopWhatsapp={whatsapp}
                    shopPhone={phone}
                    products={products}
                    initialCartOpen={false}
                  />
                ) : page.split("?")[0] === "servicios" ? (
                  <ServiceCatalog
                    slug={slug}
                    services={data.services}
                    initialCategory={
                      new URLSearchParams(page.split("?")[1]).get("category") ||
                      ""
                    }
                    initialSearch={
                      new URLSearchParams(page.split("?")[1]).get("q") || ""
                    }
                  />
                ) : page === "barberos" ? (
                  <BarberDirectory
                    slug={slug}
                    barbers={data.barbers.map((b) => ({
                      ...b,
                      reviews:
                        barbers.find((item) => item.id === b.id)?.reviews ?? [],
                    }))}
                  />
                ) : page === "contacto" ? (
                  <ContactView
                    shop={{
                      ...data.shop,
                      address,
                      mapsUrl,
                      instagram,
                      facebook,
                    }}
                    hours={hours}
                  />
                ) : (
                  <HomeLanding
                    {...data}
                    site={site}
                    shop={{ ...data.shop, address, mapsUrl }}
                  />
                )}
              </MediaProvider>
            </PublicChrome>
          </div>,
          target,
        )}
    </div>
  );
}

import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef, type CSSProperties } from "react";
import type { Proposal } from "../../src/lib/showcase";
import { HomeLanding } from "../../src/components/public/HomeLanding";
import {
  MediaProvider,
  PublicImage,
} from "../../src/components/public/PublicImage";
import { siteAccent } from "../../src/lib/site-color";
import { Scissors, X } from "lucide-react";

const p = (window as Window & { TRIMLY?: Proposal }).TRIMLY!;
const { site, shop, services, products, barbers } = p;
document.title = shop.name + " · Vista de prueba";
function App() {
  const [url, route] = useState(new URL("https://demo.invalid")),
    modal = useRef<HTMLDialogElement>(null);
  const [selected, pick] = useState(""),
    [who, choose] = useState(""),
    [hour, time] = useState(""),
    [done, finish] = useState(false);
  const product = products.find((x) => x.id === url.pathname.split("/")[3]);
  const service = services.find((s) => s.id === selected);
  const screen = url.pathname.split("/")[2];
  function go(href: string) {
    const next = new URL(href, "https://demo.invalid");
    route(next);
    time("");
    finish(false);
    pick(next.searchParams.get("serviceId") || services[0]?.id || "");
    choose(next.searchParams.get("barberId") || "");
    modal.current?.showModal();
    modal.current?.scrollTo(0, 0);
  }
  useEffect(() => {
    const open = (e: Event) => go((e as CustomEvent<string>).detail);
    window.addEventListener("demo-open", open);
    return () => window.removeEventListener("demo-open", open);
  }, []);
  const group = url.searchParams.get("category");
  const money = (value: number) => "S/ " + value.toFixed(2);
  const reserve = () => go("/demo/reservar");
  return (
    <div
      className="public-site atelier"
      data-theme={site.theme}
      data-font={site.font}
      data-motion={site.motion}
      style={
        {
          "--shop-color": site.primaryColor,
          "--public-accent": siteAccent(
            site.primaryColor,
            site.theme === "nordic",
          ),
        } as CSSProperties
      }
    >
      <div className="notice28">
        Demostración de Trimly · Sin reservas ni cobros reales
      </div>
      <div className="nav28 public-container">
        {site.logoUrl ? (
          <PublicImage className="size-10 shrink-0" src={site.logoUrl} alt="" />
        ) : (
          <Scissors />
        )}
        <strong>{shop.name}</strong>
        <button onClick={() => go("/demo/servicios")}>Servicios</button>
        {(!site.hidden.includes("gallery") ||
          !site.hidden.includes("compare")) && <a href="#galeria">Galería</a>}
        {!!products.length && (
          <button onClick={() => go("/demo/productos")}>Tienda</button>
        )}
        <button className="public-button" onClick={reserve}>
          Reservar
        </button>
      </div>
      <MediaProvider media={site.media}>
        <HomeLanding {...p} />
        <dialog ref={modal} className="box28" aria-label="Simulador de Trimly">
          <button
            className="close28"
            aria-label="Cerrar"
            onClick={() => modal.current?.close()}
          >
            <X />
          </button>
          <small>TRIMLY · DEMOSTRACIÓN</small>
          {screen === "productos" ? (
            <>
              <h2>{product?.name ?? "Tienda"}</h2>
              {(product ? [product] : products).map((x) => (
                <div key={x.id} className="entry28">
                  <div>
                    {(
                      site.media["product-" + x.id] ??
                      (x.imageUrl ? [{ image: x.imageUrl }] : [])
                    ).map((v, i) => (
                      <PublicImage
                        key={i}
                        className="size-24 inline-block"
                        src={v.image}
                        alt={x.name}
                      />
                    ))}
                    <p>{x.name}</p>
                  </div>
                  {money(x.price)}
                </div>
              ))}
              <p>Catálogo de muestra. No se realizan pedidos.</p>
            </>
          ) : screen === "barberos" ? (
            <>
              <h2>Equipo</h2>
              {barbers.map((b) => (
                <button
                  key={b.id}
                  className="entry28"
                  onClick={() => go("/demo/reservar?barberId=" + b.id)}
                >
                  {b.displayName} · {b.specialty} ↗
                </button>
              ))}
            </>
          ) : screen === "servicios" ? (
            <>
              <h2>Servicios</h2>
              {services
                .filter((s) => !group || s.category === group)
                .map((s) => (
                  <button
                    key={s.id}
                    className="entry28"
                    onClick={() => go("/demo/reservar?serviceId=" + s.id)}
                  >
                    <span>
                      {s.name}
                      <br />
                      {s.durationMin} min
                    </span>
                    <strong>{money(s.price)} ↗</strong>
                  </button>
                ))}
            </>
          ) : screen === "mi-cita" ? (
            <>
              <h2>Consulta de citas</h2>
              <p>
                Las pruebas no se guardan. Puedes simular una visita sin
                ingresar datos.
              </p>
              <button className="public-button" onClick={reserve}>
                Probar reserva
              </button>
            </>
          ) : done && service ? (
            <>
              <h2>Simulación completa</h2>
              <p>
                {service.name} · {money(service.price)}
              </p>
              <p>
                {barbers.find((b) => b.id === who)?.displayName ||
                  "Sin preferencia"}{" "}
                · Miércoles, {hour}
              </p>
              <p>No se creó una cita ni se realizó un cobro.</p>
              <button className="public-button" onClick={reserve}>
                Volver a probar
              </button>
            </>
          ) : (
            <>
              <h2>Simula tu reserva</h2>
              <label>
                Servicio
                <select
                  value={selected}
                  onChange={(e) => {
                    pick(e.target.value);
                    time("");
                  }}
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} · {money(s.price)} · {s.durationMin} min
                    </option>
                  ))}
                </select>
              </label>
              {!!barbers.length && (
                <label>
                  Profesional
                  <select
                    value={who}
                    onChange={(e) => {
                      choose(e.target.value);
                      time("");
                    }}
                  >
                    <option value="">Sin preferencia</option>
                    {barbers.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.displayName}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <p>Miércoles · Horarios de ejemplo</p>
              <div className="slots28">
                {["10:00", "11:30", "12:00", "15:30", "16:00", "18:00"].map(
                  (t) => (
                    <button
                      key={t}
                      aria-pressed={t === hour}
                      onClick={() => time(t)}
                    >
                      {t}
                    </button>
                  ),
                )}
              </div>
              <button
                className="public-button"
                disabled={!hour || !service}
                onClick={() => finish(true)}
              >
                Simular reserva
              </button>
            </>
          )}
        </dialog>
      </MediaProvider>
      <footer className="public-container foot28">
        <strong>{shop.name}</strong>
        {p.weekly.map((v) => (
          <div key={v.day}>
            {v.day} · {v.hours}
          </div>
        ))}
        <small>Propuesta de diseño · Fotos y precios de referencia</small>
      </footer>
    </div>
  );
}
createRoot(document.getElementById("demo")!).render(<App />);

"use client";
import { useState, useEffect, useRef } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Scissors,
  Star,
  CalendarDays,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import { PublicImage } from "./PublicImage";
import type { Site } from "@/lib/site";
type Props = {
  preview?: boolean;
  site: Site;
  shop: { slug: string; name: string; address: string | null };
  services: { name: string; price: number; id: string; durationMin: number }[];
};
export function Cover({ site, shop, services, preview = false }: Props) {
  const { theme, slides } = site;
  const [index, jump] = useState(0),
    [pause, stop] = useState(false),
    [videoError, error] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const idx = index % slides.length;
  const photo = slides[idx],
    movie = site.video && videoError !== site.video;

  useEffect(() => {
    if (
      video.current &&
      site.motion !== "off" &&
      !matchMedia("(prefers-reduced-motion:reduce)").matches
    )
      void video.current.play().catch(() => {});
    else video.current?.pause();
  }, [movie, site.video, site.motion]);
  const media = (
    <div className="folioPhoto">
      {movie ? (
        <video
          key={site.video}
          ref={video}
          muted
          playsInline
          loop
          controls
          preload="metadata"
          src={site.video}
          poster={photo.image}
          onError={() => error(site.video)}
        />
      ) : (
        <PublicImage
          key={photo.image}
          priority
          className="absolute inset-0 size-full"
          slot={"slides-" + idx}
          framing={photo.framing}
          src={photo.image}
          alt={photo.title}
        />
      )}
    </div>
  );
  const other = slides[(idx + 1) % slides.length];
  const heading = (
    <h1>
      {site.title}
      <em>{site.highlight}</em>
    </h1>
  );
  const intro = <p className="folioIntro">{site.intro}</p>;
  const base = "/" + shop.slug;
  const book = (
    <Link
      className="folioBook"
      href={preview ? "#simular" : base + "/reservar"}
    >
      Reservar cita <ArrowUpRight size={19} />
    </Link>
  );
  const browse = (
    <Link
      className="folioBrowse"
      href={preview ? "#simular" : base + "/servicios"}
    >
      Ver servicios <ArrowRight size={16} />
    </Link>
  );
  const actions = (
    <div className="folioBtns">
      {book}
      {browse}
    </div>
  );
  const controls = !movie && slides.length > 1 && (
    <div className="folioMeter" role="group" aria-label="Fotos de portada">
      {slides.map((slide, i) => (
        <button
          type="button"
          key={i}
          aria-current={i === idx || undefined}
          aria-label={
            (i === idx ? (pause ? "Reanudar" : "Pausar") : "Mostrar") +
            " · " +
            slide.title
          }
          onClick={() => {
            if (i === idx) stop(!pause);
            else {
              jump(i);
              stop(false);
            }
          }}
        >
          {i === idx && (
            <span
              style={{ animationPlayState: pause ? "paused" : "running" }}
              onAnimationEnd={() => jump((idx + 1) % slides.length)}
            />
          )}
        </button>
      ))}
    </div>
  );
  const caption = <small className="folioCap">{photo.title}</small>;
  const label = <small className="folioLabel">{shop.name}</small>;
  const title = (
    <>
      {label}
      {heading}
      {intro}
      {actions}
    </>
  );
  const menu = (
    <div className="folioMenu">
      {services.slice(0, 3).map((s) => (
        <Link
          key={s.id}
          href={
            preview
              ? "#simular"
              : base + "/reservar?serviceId=" + encodeURIComponent(s.id)
          }
        >
          <strong>{s.name}</strong>
          <span>{s.durationMin} min</span>
          <b>S/ {s.price.toFixed(2)}</b>
          <ArrowUpRight size={15} />
        </Link>
      ))}
    </div>
  );
  return (
    <section
      aria-label="Reservas"
      className={"folio f-" + theme}
      data-film={movie ? "yes" : "no"}
    >
      {theme === "obsidian" && (
        <>
          <article>
            <div className="folioSeal">
              <Star size={15} />
              Barbería de autor
            </div>
            {heading}
            {intro}
            {actions}
          </article>
          <figure>
            {media}
            <figcaption>
              {caption}
              {controls}
            </figcaption>
          </figure>
        </>
      )}
      {theme === "urban" && (
        <>
          <div className="poster">
            <article>{title}</article>
            <figure>
              {media}
              <span aria-hidden="true">✳</span>
              {controls}
            </figure>
          </div>
          <div className="folioBand">
            {[...services.slice(0, 5).map((s) => s.name), shop.name].map(
              (n, i) => (
                <span key={i}>{n} ✳</span>
              ),
            )}
          </div>
        </>
      )}
      {theme === "nordic" && (
        <>
          <div className="folioTop">
            {heading}
            <aside>
              {intro}
              {actions}
            </aside>
          </div>
          <div className="folioSpread">
            <figure>
              {media}
              {controls}
            </figure>
            {slides.length > 1 && (
              <figure>
                <PublicImage
                  slot={"slides-" + ((idx + 1) % slides.length)}
                  framing={other.framing}
                  src={other.image}
                  alt={other.title}
                  className="size-full"
                />
                <figcaption>{other.title}</figcaption>
              </figure>
            )}
          </div>
        </>
      )}
      {theme === "heritage" && (
        <>
          <figure>{media}</figure>
          <article>
            <div className="crest">
              <Scissors size={34} strokeWidth={1.3} />
            </div>
            {label}
            {heading}
            {intro}
            {actions}
            {controls}
          </article>
        </>
      )}
      {theme === "neon" && (
        <>
          <div className="pulseGrid" />
          <article>
            <div className="pulseTag">
              <i />
              Agenda online
            </div>
            {heading}
            {intro}
            {actions}
          </article>
          <figure>
            {media}
            <div className="pulseStrip">
              {caption}
              {controls}
            </div>
          </figure>
        </>
      )}
      {theme === "executive" && (
        <>
          <div className="execRow">
            <figure>
              {media}
              {controls}
            </figure>
            <article>
              <small className="folioLabel">
                <CalendarDays size={16} /> Atención con cita
              </small>
              {heading}
              {intro}
              {book}
              {shop.address && (
                <span className="execLocation">
                  <MapPin size={16} />
                  {shop.address}
                </span>
              )}
            </article>
          </div>
          {!site.hidden.includes("services") && (
            <div className="execList">
              <div>
                <h2>Reserva directa</h2>
                {browse}
              </div>
              {menu}
            </div>
          )}
        </>
      )}
    </section>
  );
}

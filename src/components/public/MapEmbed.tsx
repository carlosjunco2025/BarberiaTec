import { MapPin } from "lucide-react";

export function MapEmbed({ name, address }: { name: string; address: string | null }) {
  if (!address) {
    return (
      <div className="public-map-panel">
        <div className="public-map-grid" />
        <div className="relative z-10 flex h-full flex-col items-center justify-center text-center">
          <span className="grid size-14 place-items-center rounded-full border border-[var(--public-accent)]/40 bg-[var(--public-bg)] text-[var(--public-accent)]"><MapPin size={24} /></span>
          <p className="mt-4 font-display text-xl">{name}</p>
          <p className="mt-1 max-w-[230px] text-xs text-[var(--public-muted)]">Consulta la ubicación por WhatsApp</p>
        </div>
      </div>
    );
  }

  return (
    <iframe
      className="public-map-embed"
      title={`Mapa de ${name}`}
      src={`https://maps.google.com/maps?output=embed&q=${encodeURIComponent(address)}`}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
    />
  );
}

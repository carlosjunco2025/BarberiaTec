"use client";

import { ArrowUpRight, MessageCircle, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function ContactForm({
  shopName,
  whatsapp,
  phone,
}: {
  shopName: string;
  whatsapp: string | null;
  phone: string | null;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const whatsappNumber = whatsapp?.replace(/\D/g, "");

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!whatsappNumber) return toast.error("Esta barbería no tiene WhatsApp habilitado. Llámanos para conversar.");
    const text = `Hola, soy ${name.trim()}${email.trim() ? ` (${email.trim()})` : ""}. Te escribo desde la página de ${shopName}:\n\n${message.trim()}`;
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    toast.success("Tu mensaje está listo para enviar por WhatsApp.");
  };

  return (
    <div className="rounded-2xl border border-[var(--public-border)] bg-[var(--public-surface)] p-5 sm:p-7">
      <div className="mb-6 flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--public-accent)]/10 text-[var(--public-accent)]"><MessageCircle size={19} /></span><div><h2 className="font-display text-2xl">Cuéntanos qué necesitas.</h2><p className="mt-1 text-xs text-[var(--public-muted)]">{whatsappNumber?"Revisa el mensaje en WhatsApp antes de enviarlo.":phone?"Consulta tus dudas por teléfono.":"Consulta la dirección y los horarios de atención del local."}</p></div></div>
      {whatsappNumber ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="public-booking-field"><span>Tu nombre</span><input required minLength={2} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Nombre completo" /></label>
          <label className="public-booking-field"><span>Correo electrónico <small className="ml-1 inline">(opcional)</small></span><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nombre@correo.com" /></label>
          <label className="public-booking-field"><span>Mensaje</span><textarea required minLength={5} rows={4} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="¿Cómo podemos ayudarte?" /></label>
          <button type="submit" className="public-button w-full py-3.5">Preparar mensaje <Send size={15} /></button>
        </form>
      ) : (
        <div className="rounded-xl border border-[var(--public-border)] bg-[var(--public-surface)] p-5"><p className="text-sm text-[var(--public-muted)]">Este local todavía no tiene WhatsApp configurado.</p>{phone && <a className="public-button mt-4 px-5 py-3 text-sm" href={`tel:${phone}`}>Llamar ahora <ArrowUpRight size={15} /></a>}</div>
      )}
    </div>
  );
}

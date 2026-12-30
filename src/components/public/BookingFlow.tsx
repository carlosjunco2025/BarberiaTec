"use client";
import { useRouter } from "next/navigation";

import {
  zone,
  buildDates,
  localDateKey,
  formatTime,
  normalizeSearch as normalize,
  uniqueTimes,
} from "@/lib/public-booking";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Scissors,
  Search,
  ShieldCheck,
  Star,
  UserRound,
  UsersRound,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { toast } from "sonner";
import { publicImages } from "@/lib/images";
import { PublicImage } from "@/components/public/PublicImage";
import { categoryOptions } from "@/lib/categories";

type Service = {
  imageUrl?: string | null;
  id: string;
  name: string;
  price: number;
  durationMin: number;
  category: string;
  description?: string | null;
};
type Barber = {
  id: string;
  displayName: string;
  specialty: string | null;
  photoUrl?: string | null;
  bio?: string | null;
};
type Slot = { start: string; end: string; barberId: string };
type AppointmentResult = {
  id: string;
  publicToken: string;
  startAt: string;
  endAt: string;
  status: string;
};

const stepNames = ["Servicio", "Barbero", "Horario", "Tus datos", "Reserva"];
const categories = [{ value: "TODOS", label: "Todos" }, ...categoryOptions];

function formatAppointmentDate(dateString: string) {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: zone,
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(dateString));
}

import { downloadCalendar } from "./CalendarLink";
export function BookingFlow({
  preferredDate,
  autoConfirm,
  slug,
  shopName,
  shopWhatsapp,
  initialServiceId,
  initialBarberId,
}: {
  autoConfirm: boolean;
  slug: string;
  shopName: string;
  shopWhatsapp: string | null;
  initialServiceId: string;
  preferredDate?: string;
  initialBarberId: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const pane = useRef<HTMLDivElement>(null);
  const lastStep = useRef(1);
  const busy = useRef(false);
  useEffect(() => {
    if (step === lastStep.current) return;
    lastStep.current = step;
    (document.getElementById("repeat-heading") ?? pane.current)?.focus({
      preventScroll: true,
    });
    (document.getElementById("repeat-heading") ?? pane.current)?.scrollIntoView(
      { block: "start" },
    );
  }, [step]);
  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [serviceId, setServiceId] = useState(initialServiceId);
  const [barberId, setBarberId] = useState(initialBarberId);
  const [assignedBarberId, setAssignedBarberId] = useState(
    initialBarberId && initialBarberId !== "any" ? initialBarberId : "",
  );
  const [selectedDate, setSelectedDate] = useState(
    () =>
      buildDates().find((d) => d.value === preferredDate)?.value ??
      localDateKey(new Date()),
  );
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serviceError, setServiceError] = useState("");
  const [slotsError, setSlotsError] = useState("");
  const [availabilityRetry, setAvailabilityRetry] = useState(0);
  const [category, setCategory] = useState("TODOS");
  const [search, setSearch] = useState("");
  const autoDay = useRef(false);
  const [remember, setRemember] = useState(false);
  const [saved, setSaved] = useState(false);
  async function forget() {
    try {
      const r = await fetch("/api/public/" + slug + "/appointments", {
        method: "DELETE",
      });
      if (!r.ok) throw Error();
      setSaved(false);
      setRemember(false);
      setName("");
      setWhatsapp("");
      setStep(1);
      setSelectedSlot(null);
    } catch {
      toast.error("No se pudo olvidar este dispositivo. Vuelve a intentarlo.");
    }
  }
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [result, setResult] = useState<AppointmentResult | null>(null);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const dates = useMemo(() => buildDates(), []);

  const selectedService = services.find((service) => service.id === serviceId);
  const selectedBarber = barbers.find(
    (barber) => barber.id === (assignedBarberId || barberId),
  );
  const chooseService = (id: string) => {
    setServiceId(id);
    setSelectedSlot(null);
    setSlots([]);
    setSlotsError("");
    setAssignedBarberId(barberId !== "any" ? barberId : "");
  };
  const chooseBarber = (id: string) => {
    setBarberId(id);
    setAssignedBarberId(id !== "any" ? id : "");
    setSelectedSlot(null);
    setSlots([]);
    setSlotsError("");
  };
  const chooseDate = (date: string) => {
    autoDay.current = false;
    if (date === selectedDate) return;
    setLoadingSlots(true);
    setSelectedDate(date);
    setSelectedSlot(null);
    setAssignedBarberId(barberId !== "any" ? barberId : "");
    setSlots([]);
    setSlotsError("");
  };
  const filteredServices = services.filter((service) => {
    const categoryMatches =
      category === "TODOS" || service.category === category;
    return (
      categoryMatches &&
      normalize(service.name + " " + (service.description || "")).includes(
        normalize(search),
      )
    );
  });

  useEffect(() => {
    let active = true;
    async function loadOptions() {
      setLoadingData(true);
      setServiceError("");
      try {
        const [serviceResponse, barberResponse, previous] = await Promise.all([
          fetch(`/api/public/${slug}/services`),
          fetch(`/api/public/${slug}/barbers`),
          fetch(`/api/public/${slug}/appointments`, { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        ]);
        if (!serviceResponse.ok || !barberResponse.ok)
          throw new Error(
            "No pudimos cargar el catálogo. Inténtalo nuevamente.",
          );
        const [serviceData, barberData] = await Promise.all([
          serviceResponse.json(),
          barberResponse.json(),
        ]);
        if (!Array.isArray(serviceData) || !Array.isArray(barberData))
          throw new Error(
            "Recibimos una respuesta inesperada. Recarga e inténtalo nuevamente.",
          );
        if (!active) return;
        setServices(
          serviceData.map((item: Service) => ({
            ...item,
            price: Number(item.price),
          })),
        );
        setBarbers(barberData);
        if (previous?.name && previous.whatsapp) {
          autoDay.current = !preferredDate;
          setSaved(true);
          setRemember(true);
          setName(previous.name);
          setWhatsapp(previous.whatsapp);
        }
        const preferredService = initialServiceId || previous?.serviceId;
        const preferredBarber =
          initialBarberId ||
          (preferredService === previous?.serviceId ? previous?.barberId : "");
        const validService = serviceData.some(
          (item: Service) => item.id === preferredService,
        );
        const validBarber = barberData.some(
          (item: Barber) => item.id === preferredBarber,
        );
        setServiceId(validService ? preferredService : "");
        setBarberId(validBarber ? preferredBarber : "any");
        setAssignedBarberId(validBarber ? preferredBarber : "");
        if (validService && validBarber) setLoadingSlots(true);
        if (validService) setStep(validBarber ? 3 : 2);
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error ? error.message : "Error al cargar los datos.";
        setServiceError(message);
        toast.error(message);
      } finally {
        if (active) setLoadingData(false);
      }
    }
    void loadOptions();
    return () => {
      active = false;
    };
  }, [slug, initialServiceId, initialBarberId, preferredDate]);

  useEffect(() => {
    if (step !== 3 || !selectedService || !selectedDate || !barberId) return;

    const controller = new AbortController();
    const selectedServiceId = selectedService.id;
    async function loadSlots() {
      setLoadingSlots(true);
      setSlotsError("");
      try {
        const targetBarbers =
          barberId === "any"
            ? barbers
            : barbers.filter((barber) => barber.id === barberId);
        if (targetBarbers.length === 0) {
          setSlots([]);
          return;
        }
        const results = await Promise.all(
          targetBarbers.map(async (barber) => {
            const query = new URLSearchParams({
              barberId: barber.id,
              date: selectedDate,
              serviceId: selectedServiceId,
            });
            const response = await fetch(
              `/api/public/${slug}/availability?${query}`,
              {
                signal: controller.signal,
              },
            );
            const data = await response.json();
            if (!response.ok)
              throw new Error(
                data.error || "No pudimos consultar los horarios.",
              );
            if (!Array.isArray(data))
              throw new Error(
                "Recibimos una respuesta inesperada al consultar horarios.",
              );
            return (data as Omit<Slot, "barberId">[]).map((slot) => ({
              ...slot,
              barberId: barber.id,
            }));
          }),
        );
        if (controller.signal.aborted) return;
        const open = uniqueTimes(results);
        if (autoDay.current && !open.length) {
          const next = dates.find((d) => d.value > selectedDate);
          if (next && next.value <= dates[3].value) {
            setSelectedDate(next.value);
            return;
          }
        }
        autoDay.current = false;
        setSlots(open);
      } catch (error) {
        if (controller.signal.aborted) return;
        const message =
          error instanceof Error
            ? error.message
            : "No se pudieron cargar los horarios.";
        setSlotsError(message);
        setSlots([]);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) setLoadingSlots(false);
      }
    }
    void loadSlots();
    return () => controller.abort();
  }, [
    step,
    availabilityRetry,
    barberId,
    barbers,
    selectedDate,
    selectedService,
    serviceId,
    slug,
    dates,
  ]);

  const slotsByPeriod = useMemo(
    () => ({
      morning: slots.filter(
        (slot) => Number(formatTime(slot.start).slice(0, 2)) < 12,
      ),
      afternoon: slots.filter(
        (slot) =>
          Number(formatTime(slot.start).slice(0, 2)) >= 12 &&
          Number(formatTime(slot.start).slice(0, 2)) < 18,
      ),
      evening: slots.filter(
        (slot) => Number(formatTime(slot.start).slice(0, 2)) >= 18,
      ),
    }),
    [slots],
  );

  const goToStep = (nextStep: number) => {
    if (nextStep === 2 && !serviceId)
      return toast.error("Elige un servicio para continuar.");
    if (nextStep === 3 && !barberId)
      return toast.error(
        "Elige un barbero o selecciona cualquiera disponible.",
      );
    if (nextStep === 4 && (!selectedSlot || !assignedBarberId))
      return toast.error("Elige un horario disponible.");
    if (submitting || busy.current || nextStep === step || result) return;
    setMobileSummaryOpen(false);
    if (nextStep === 3) {
      setSlots([]);
      setLoadingSlots(true);
      setSelectedSlot(null);
      setAssignedBarberId(barberId === "any" ? "" : barberId);
    }
    setStep(nextStep);
  };

  const selectSlot = (slot: Slot) => {
    setMobileSummaryOpen(false);
    setTerms(null);
    setSelectedSlot(slot);
    setAssignedBarberId(slot.barberId);
    setStep(4);
  };

  const [terms, setTerms] = useState<{
    offer: string;
    cents: number;
    minutes: number;
    freeHours: number;
  } | null>(null);
  const submitBooking = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!selectedService || !selectedSlot || !assignedBarberId || result)
        return;
      const normalizedWhatsapp = whatsapp.replace(/[^\d+]/g, "");
      if (name.trim().length < 2)
        return toast.error("Escribe tu nombre para continuar.");
      if (!/^\+?[0-9]{6,15}$/.test(normalizedWhatsapp))
        return toast.error("Ingresa un número de WhatsApp válido.");
      if (busy.current) return;
      busy.current = true;
      setSubmitting(true);
      try {
        const response = await fetch(`/api/public/${slug}/appointments`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            barberId: assignedBarberId,
            serviceId: selectedService.id,
            startAt: selectedSlot.start,
            customerName: name.trim(),
            accepted: terms?.offer,
            remember,
            customerWhatsapp: normalizedWhatsapp,
          }),
        });
        const data = await response.json();
        if (!response.ok) {
          if (response.status === 428) {
            setTerms(data);
            return;
          }
          if (response.status === 409) {
            setTerms(null);
            setSelectedSlot(null);
            setSlots([]);
            setAssignedBarberId(barberId === "any" ? "" : barberId);
            setMobileSummaryOpen(false);
            setLoadingSlots(true);
            setStep(3);
            setAvailabilityRetry((count) => count + 1);
            toast.error(
              data.error ||
                "Ese horario acaba de ocuparse. Elige otro disponible.",
            );
            return;
          }
          throw new Error(data.error || "No pudimos confirmar la reserva.");
        }
        if (!data.publicToken || !data.startAt || !data.endAt)
          throw new Error(
            "La cita se creó, pero no recibimos sus datos de confirmación. Contacta a la barbería.",
          );
        setMobileSummaryOpen(false);
        if (data.depositRequired) {
          router.push("/" + slug + "/mi-cita/" + data.publicToken);
          return;
        }
        setResult(data as AppointmentResult);
        setStep(5);
        toast.success(
          data.status === "CONFIRMED"
            ? "Cita confirmada. Guarda el código de tu cita."
            : "Solicitud recibida. Guarda el código de tu cita.",
        );
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "No pudimos confirmar la reserva.";
        toast.error(message);
      } finally {
        busy.current = false;
        setSubmitting(false);
      }
    },
    [
      assignedBarberId,
      terms,
      router,
      name,
      selectedService,
      selectedSlot,
      slug,
      whatsapp,
      result,
      barberId,
      remember,
    ],
  );

  const whatsappNumber = shopWhatsapp?.replace(/\D/g, "");
  const whatsappUrl =
    result && selectedService && whatsappNumber
      ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hola, soy ${name}. Reservé ${selectedService.name} en ${formatAppointmentDate(result.startAt)}.`)}`
      : null;
  const chosenBarberName =
    selectedBarber?.displayName ||
    (barberId === "any" ? "Cualquiera disponible" : "Por elegir");
  const progress = (step - 1) * 25;

  return (
    <div className="public-container booking-studio" data-step={step}>
      <Link href={`/${slug}`} className="public-text-link text-sm">
        <ArrowLeft size={15} /> Volver al inicio
      </Link>
      <div className="mt-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[.22em] text-[var(--public-accent)]">
            {shopName}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl">Reserva tu cita</h1>
          <p className="mt-2 text-sm text-[var(--public-muted)]">
            Consulta los precios y elige una hora disponible.
          </p>
        </div>
        <span className="flex items-center gap-2 text-xs text-[var(--public-muted)]">
          <ShieldCheck size={16} className="text-[var(--public-accent)]" />
          Sin registro ni pago en línea
        </span>
      </div>

      <div
        ref={pane}
        style={
          saved && (step === 3 || step === 4) ? { display: "none" } : undefined
        }
        tabIndex={-1}
        aria-label={stepNames[step - 1]}
        className="public-booking-stepper mt-8"
      >
        <div className="public-booking-progress">
          <motion.span
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>
        {stepNames.map((label, index) => {
          const number = index + 1;
          const Icon = [
            Scissors,
            UserRound,
            CalendarDays,
            UsersRound,
            CheckCircle2,
          ][index];
          return (
            <button
              type="button"
              className={`public-step ${step >= number ? "public-step-active" : ""} ${step === number ? "public-step-current" : ""}`}
              key={label}
              onClick={() => number < step && number < 5 && goToStep(number)}
              aria-current={number === step ? "step" : undefined}
              disabled={number >= step || step === 5 || submitting}
            >
              <span className="public-step-icon">
                {step > number ? <Check size={15} /> : <Icon size={16} />}
              </span>
              <span className="public-step-label">{label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0 overflow-hidden rounded-2xl border border-[var(--public-border)] bg-[var(--public-surface)] p-4 sm:p-7">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.22 }}
            >
              {step === 1 && (
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-[.2em] text-[var(--public-accent)]">
                        Paso 01
                      </p>
                      <h2 className="mt-1 font-display text-2xl sm:text-3xl">
                        Elige un servicio
                      </h2>
                    </div>
                    <span className="rounded-full border border-[var(--public-border)] px-3 py-1 text-xs text-[var(--public-muted)]">
                      {services.length} servicios
                    </span>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {categories
                      .filter(
                        (item) =>
                          item.value === "TODOS" ||
                          services.some((s) => s.category === item.value),
                      )
                      .map((item) => (
                        <button
                          key={item.value}
                          type="button"
                          aria-pressed={category === item.value}
                          onClick={() => setCategory(item.value)}
                          className={`public-chip ${category === item.value ? "public-chip-active" : ""}`}
                        >
                          {item.label}
                        </button>
                      ))}
                  </div>
                  <label className="public-booking-search mt-4">
                    <Search size={16} />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Buscar un servicio"
                      aria-label="Buscar un servicio"
                    />
                  </label>
                  {(search || category !== "TODOS") && (
                    <div className="catalog-summary"><span role="status">{filteredServices.length} de {services.length} servicios</span>
                      <button type="button" onClick={() => { setCategory("TODOS"); setSearch(""); }}>Limpiar filtros</button>
                    </div>
                  )}
                  {loadingData ? (
                    <div className="mt-5 grid gap-3">
                      {[1, 2, 3].map((item) => (
                        <div
                          key={item}
                          className="public-booking-skeleton h-24"
                        />
                      ))}
                    </div>
                  ) : serviceError ? (
                    <div className="public-booking-empty mt-5">
                      <p>{serviceError}</p>
                      <button
                        className="public-chip public-chip-active mt-3"
                        type="button"
                        onClick={() => window.location.reload()}
                      >
                        Volver a intentar
                      </button>
                    </div>
                  ) : filteredServices.length ? (
                    <div className="mt-5 grid gap-3">
                      {filteredServices.map((service, index) => (
                        <button
                          key={service.id}
                          aria-pressed={serviceId === service.id}
                          type="button"
                          className={`public-service-option ${serviceId === service.id ? "public-service-option-selected" : ""}`}
                          onClick={() => chooseService(service.id)}
                        >
                          <PublicImage slot={"service-"+service.id}
                            src={
                              service.imageUrl ||
                              publicImages.services[
                                index % publicImages.services.length
                              ]
                            }
                            alt=""
                            className="size-[72px] shrink-0 rounded-xl"
                            sizes="72px"
                          />
                          <span className="min-w-0 flex-1 text-left">
                            <span className="block font-display text-lg">
                              {service.name}
                            </span>
                            <span className="mt-1 block line-clamp-1 text-xs text-[var(--public-muted)]">
                              {service.description ||
                                service.category.toLowerCase()}
                            </span>
                            <span className="mt-2 flex items-center gap-1 text-[11px] text-[var(--public-muted)]">
                              <Clock3 size={12} />
                              {service.durationMin} min
                            </span>
                          </span>
                          <span className="flex shrink-0 flex-col items-end gap-2">
                            <span className="font-semibold text-[var(--public-accent)]">
                              S/ {service.price.toFixed(2)}
                            </span>
                            <span
                              className={`grid size-5 place-items-center rounded-full border ${serviceId === service.id ? "border-[var(--public-accent)] bg-[var(--public-accent)] text-[#111]" : "border-[var(--public-border)]"}`}
                            >
                              {serviceId === service.id && <Check size={13} />}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="public-booking-empty mt-5">
                      <Scissors
                        size={28}
                        className="text-[var(--public-accent)]"
                      />
                      <p>
                        {services.length
                          ? "No encontramos servicios para estos filtros."
                          : "Aún no hay servicios publicados. Comunícate con la barbería para coordinar."}
                      </p>
                    </div>
                  )}
                  <div className="desktop-next mt-6 flex justify-end">
                    <button
                      type="button"
                      className="public-button px-5 py-3"
                      disabled={!selectedService}
                      onClick={() => goToStep(2)}
                    >
                      Continuar <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <p className="text-[10px] uppercase tracking-[.2em] text-[var(--public-accent)]">
                    Paso 02
                  </p>
                  <h2 className="mt-1 font-display text-2xl sm:text-3xl">
                    ¿Con quién te atiendes?
                  </h2>
                  <p className="mt-2 text-sm text-[var(--public-muted)]">
                    O deja que encontremos al profesional disponible para ti.
                  </p>
                  {loadingData ? (
                    <div className="mt-5 grid gap-3">
                      {[1, 2, 3].map((item) => (
                        <div
                          key={item}
                          className="public-booking-skeleton h-24"
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="mt-5 grid gap-3">
                      <button
                        type="button"
                        className={`public-barber-option ${barberId === "any" ? "public-service-option-selected" : ""}`}
                        aria-pressed={barberId === "any"}
                        onClick={() => chooseBarber("any")}
                      >
                        <span className="grid size-[68px] shrink-0 place-items-center rounded-xl border border-[var(--public-accent)]/20 bg-[var(--public-accent)]/10 text-[var(--public-accent)]">
                          <UsersRound size={25} />
                        </span>
                        <span className="flex-1 text-left">
                          <span className="block font-display text-lg">
                            Cualquiera disponible
                          </span>
                          <span className="mt-1 block text-xs text-[var(--public-muted)]">
                            Mostramos cada hora libre una sola vez
                          </span>
                        </span>
                        <span
                          className={`grid size-5 place-items-center rounded-full border ${barberId === "any" ? "border-[var(--public-accent)] bg-[var(--public-accent)] text-[#111]" : "border-[var(--public-border)]"}`}
                        >
                          {barberId === "any" && <Check size={13} />}
                        </span>
                      </button>
                      {barbers.map((barber) => (
                        <button
                          key={barber.id}
                          type="button"
                          className={`public-barber-option ${barberId === barber.id ? "public-service-option-selected" : ""}`}
                          aria-pressed={barberId === barber.id}
                          onClick={() => chooseBarber(barber.id)}
                        >
                          <PublicImage
                            slot={"barber-"+barber.id} src={barber.photoUrl}
                            initials={barber.displayName}
                            alt=""
                            className="size-[68px] shrink-0 rounded-xl"
                            sizes="68px"
                          />
                          <span className="min-w-0 flex-1 text-left">
                            <span className="block font-display text-lg">
                              {barber.displayName}
                            </span>
                            <span className="mt-1 block truncate text-xs text-[var(--public-muted)]">
                              {barber.specialty || "Barbero profesional"}
                            </span>
                            <span className="mt-2 flex items-center gap-1 text-[10px] text-[var(--public-accent)]">
                              <Star size={11} fill="currentColor" />
                              Atención personalizada
                            </span>
                          </span>
                          <span
                            className={`grid size-5 place-items-center rounded-full border ${barberId === barber.id ? "border-[var(--public-accent)] bg-[var(--public-accent)] text-[#111]" : "border-[var(--public-border)]"}`}
                          >
                            {barberId === barber.id && <Check size={13} />}
                          </span>
                        </button>
                      ))}
                      {barbers.length === 0 && (
                        <div className="public-booking-empty">
                          <UsersRound
                            size={25}
                            className="text-[var(--public-accent)]"
                          />
                          <p>No hay barberos disponibles en este momento.</p>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="mt-6 flex justify-between">
                    <button
                      type="button"
                      className="public-ghost-button px-4 py-3 text-sm"
                      onClick={() => goToStep(1)}
                    >
                      <ArrowLeft size={15} /> Atrás
                    </button>
                    <button
                      type="button"
                      className="public-button px-5 py-3"
                      disabled={!barbers.length || !barberId}
                      onClick={() => goToStep(3)}
                    >
                      Ver horarios <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              )}

              {saved && step < 5 && (
                <div
                  tabIndex={-1}
                  id="repeat-heading"
                  className="mb-4 scroll-mt-24 border-l-2 border-[var(--public-accent)] pl-4"
                >
                  <strong>Reserva rápida · {name}</strong>
                  <p>
                    {selectedService?.name} · {chosenBarberName}
                  </p>
                  <button
                    type="button"
                    className="min-h-11 underline text-sm"
                    onClick={forget}
                  >
                    Olvidar mis datos
                  </button>
                </div>
              )}
              {step === 3 && (
                <div>
                  <p className="text-[10px] uppercase tracking-[.2em] text-[var(--public-accent)]">
                    {saved ? "Reserva rápida · 1 de 2" : "Paso 03"}
                  </p>
                  <h2 className="mt-1 font-display text-2xl sm:text-3xl">
                    Elige día y hora
                  </h2>
                  <p className="mt-2 text-sm text-[var(--public-muted)]">
                    Hora de Lima (Perú). Elige una fecha y después una hora.
                  </p>
                  <div
                    className="public-date-strip mt-5"
                    role="group"
                    aria-label="Elegir fecha"
                  >
                    {dates.map((date) => (
                      <button
                        type="button"
                        key={date.value}
                        aria-pressed={date.value === selectedDate}
                        className={`public-date-option ${selectedDate === date.value ? "public-date-selected" : ""}`}
                        onClick={() => chooseDate(date.value)}
                      >
                        <span>{date.weekday}</span>
                        <strong>{date.day}</strong>
                        <span>{date.month}</span>
                      </button>
                    ))}
                  </div>
                  {loadingSlots ? (
                    <div className="mt-7">
                      <div className="public-booking-skeleton mb-4 h-6 w-28" />
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                        {Array.from({ length: 8 }).map((_, index) => (
                          <div
                            key={index}
                            className="public-booking-skeleton h-11"
                          />
                        ))}
                      </div>
                    </div>
                  ) : slotsError ? (
                    <div className="public-booking-empty mt-6">
                      <p>{slotsError}</p>
                      <button
                        type="button"
                        className="public-chip public-chip-active mt-3"
                        onClick={() =>
                          setAvailabilityRetry((count) => count + 1)
                        }
                      >
                        Volver a cargar
                      </button>
                    </div>
                  ) : slots.length ? (
                    <div className="mt-7 space-y-6">
                      {[
                        ["morning", "Mañana", "Antes de las 12:00"],
                        ["afternoon", "Tarde", "12:00 – 18:00"],
                        ["evening", "Noche", "Desde las 18:00"],
                      ].map(([period, label, time]) => {
                        const periodSlots =
                          slotsByPeriod[period as keyof typeof slotsByPeriod];
                        return periodSlots.length ? (
                          <div key={period}>
                            <div className="mb-3 flex items-center justify-between">
                              <h3 className="font-display text-xl">{label}</h3>
                              <span className="text-[10px] text-[var(--public-muted)]">
                                {time}
                              </span>
                            </div>
                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                              {periodSlots.map((slot) => (
                                <button
                                  key={`${slot.barberId}-${slot.start}`}
                                  type="button"
                                  title={
                                    barbers.find((b) => b.id === slot.barberId)
                                      ?.displayName
                                  }
                                  onClick={() => selectSlot(slot)}
                                  className={`public-time-option ${selectedSlot?.start === slot.start && selectedSlot.barberId === slot.barberId ? "public-time-selected" : ""}`}
                                >
                                  {formatTime(slot.start)}
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : null;
                      })}
                      {barberId === "any" && (
                        <p className="text-xs text-[var(--public-muted)]">
                          Al elegir un horario, asignaremos al barbero
                          disponible correspondiente.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="public-booking-empty mt-6">
                      <CalendarDays
                        size={26}
                        className="text-[var(--public-accent)]"
                      />
                      <div>
                        <h3 className="font-display text-lg">
                          No hay horarios para este día.
                        </h3>
                        <p className="mt-1 text-xs text-[var(--public-muted)]">
                          Elige otra fecha o cambia de barbero.
                        </p>
                        {dates.find((d) => d.value > selectedDate) && (
                          <button
                            type="button"
                            className="public-button px-4 py-2 mt-3"
                            onClick={() => {
                              const next = dates.find(
                                (d) => d.value > selectedDate,
                              );
                              if (next) chooseDate(next.value);
                            }}
                          >
                            Ver día siguiente
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                  <div className="mt-6 flex justify-start">
                    <button
                      type="button"
                      className="public-ghost-button px-4 py-3 text-sm"
                      onClick={() => setStep(2)}
                    >
                      <ArrowLeft size={15} /> Cambiar barbero
                    </button>
                  </div>
                </div>
              )}

              {step === 4 && (
                <form onSubmit={submitBooking}>
                  <p className="text-[10px] uppercase tracking-[.2em] text-[var(--public-accent)]">
                    {saved ? "Reserva rápida · 2 de 2" : "Paso 04"}
                  </p>
                  <h2 className="mt-1 font-display text-2xl sm:text-3xl">
                    {saved ? "Revisa tu cita" : "¿A nombre de quién?"}
                  </h2>
                  <p className="mt-2 text-sm text-[var(--public-muted)]">
                    Usaremos tu WhatsApp solo para confirmar los detalles de tu
                    cita.
                  </p>
                  <label className="public-booking-field mt-6">
                    <span>Nombre completo</span>
                    <input
                      maxLength={100}
                      autoComplete="name"
                      required
                      minLength={2}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Tu nombre"
                    />
                  </label>
                  <label className="public-booking-field mt-4">
                    <span>WhatsApp</span>
                    <input
                      autoComplete="tel"
                      maxLength={24}
                      type="tel"
                      required
                      minLength={6}
                      value={whatsapp}
                      onChange={(event) => {
                        setTerms(null);
                        setWhatsapp(event.target.value);
                      }}
                      placeholder="Ej. +51 999 111 222"
                    />
                    <small>Incluye el código de país si corresponde.</small>
                  </label>
                  <label className="flex min-h-12 items-center gap-3 mt-4 text-sm">
                    <input
                      type="checkbox"
                      className="size-5 shrink-0"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                    />
                    Recordar mi nombre, WhatsApp y selección durante 30 días en
                    este dispositivo privado.
                  </label>
                  {terms && (
                    <aside
                      className="mt-4 p-4 border border-[var(--public-accent)] rounded-md"
                      role="status"
                    >
                      <strong>
                        Prueba sin dinero real · S/{" "}
                        {(terms.cents / 100).toFixed(2)}
                      </strong>
                      <p>
                        Simula el adelanto en {terms.minutes} minutos o antes
                        del inicio de la cita. Si vence el plazo, se libera la
                        hora. Se devuelve al cancelar con al menos{" "}
                        {terms.freeHours} horas de anticipación. Después se
                        retiene.
                      </p>
                      <label className="flex gap-3 items-center py-3">
                        <input
                          required
                          key={terms.offer}
                          type="checkbox"
                          className="size-5 shrink-0"
                        />
                        Acepto estas condiciones de prueba
                      </label>
                    </aside>
                  )}
                  <div className="public-booking-confirm-summary mt-6">
                    <CheckCircle2
                      size={18}
                      className="text-[var(--public-accent)]"
                    />
                    <span>
                      {selectedService?.name} · {chosenBarberName}
                      <br />
                      {selectedSlot &&
                        formatAppointmentDate(selectedSlot.start)}{" "}
                      · S/ {selectedService?.price.toFixed(2)}
                      <br />
                      {autoConfirm
                        ? "Confirmación inmediata si el horario sigue disponible."
                        : "Pendiente hasta que la barbería confirme."}
                    </span>
                  </div>
                  <p className="mt-4 text-sm">
                    La barbería usará tu nombre y WhatsApp para gestionar la
                    cita.{" "}
                    <a
                      href="/legal#privacidad"
                      target="_blank"
                      rel="noreferrer"
                      className="underline"
                    >
                      Aviso de privacidad
                    </a>
                  </p>
                  <div className="mt-7 flex flex-wrap justify-between gap-3">
                    <button
                      type="button"
                      className="public-ghost-button px-4 py-3 text-sm"
                      disabled={submitting}
                      onClick={() => goToStep(3)}
                    >
                      <ArrowLeft size={15} /> Elegir otro horario
                    </button>
                    <button
                      type="submit"
                      className="public-button px-5 py-3"
                      disabled={submitting}
                    >
                      {submitting
                        ? "Enviando…"
                        : terms
                          ? "Reservar y simular"
                          : autoConfirm
                            ? "Reservar cita"
                            : "Solicitar cita"}{" "}
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </form>
              )}

              {step === 5 && result && selectedService && (
                <div className="py-2 text-center">
                  <motion.span
                    className="mx-auto grid size-20 place-items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 190, damping: 14 }}
                  >
                    <CheckCircle2 size={42} />
                  </motion.span>
                  <p className="mt-6 text-[10px] font-bold uppercase tracking-[.22em] text-[var(--public-accent)]">
                    Todo listo
                  </p>
                  <h2 className="mt-2 font-display text-3xl sm:text-4xl">
                    {result.status === "CONFIRMED"
                      ? "Cita confirmada"
                      : "Solicitud recibida"}
                  </h2>
                  <p className="mt-2 text-sm text-[var(--public-muted)]">
                    {result.status === "CONFIRMED"
                      ? "Tu horario está confirmado. Guarda el código y añade la cita a tu calendario."
                      : "La barbería debe confirmar tu solicitud. Guarda el código para consultar su estado."}
                  </p>
                  <div className="public-ticket mx-auto mt-7 max-w-lg text-left">
                    <div className="booking-code">
                      <small>Código privado de reserva</small>
                      <code>{result.publicToken}</code>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(
                              result.publicToken,
                            );
                            setCopied(true);
                            setCopyError(false);
                          } catch {
                            setCopyError(true);
                          }
                        }}
                      >
                        {copied ? "Código copiado" : "Copiar código"}
                      </button>
                      {copyError && (
                        <p role="status">
                          Selecciona el código y cópialo manualmente.
                        </p>
                      )}
                    </div>
                    <div className="flex items-start justify-between gap-3 border-b border-dashed border-[var(--public-border)] pb-4">
                      <div>
                        <p className="text-[10px] uppercase tracking-[.18em] text-[var(--public-muted)]">
                          Servicio
                        </p>
                        <p className="mt-1 font-display text-xl">
                          {selectedService.name}
                        </p>
                      </div>
                      <span className="text-right font-semibold text-[var(--public-accent)]">
                        S/ {selectedService.price.toFixed(2)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 py-4">
                      <div>
                        <p className="text-[10px] uppercase tracking-[.18em] text-[var(--public-muted)]">
                          Barbero
                        </p>
                        <p className="mt-1 text-sm">
                          {selectedBarber?.displayName || "Equipo disponible"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[.18em] text-[var(--public-muted)]">
                          Duración
                        </p>
                        <p className="mt-1 text-sm">
                          {selectedService.durationMin} min
                        </p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-[10px] uppercase tracking-[.18em] text-[var(--public-muted)]">
                          Fecha y hora
                        </p>
                        <p className="mt-1 text-sm capitalize">
                          {formatAppointmentDate(result.startAt)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[.18em] text-[var(--public-muted)]">
                          A nombre de
                        </p>
                        <p className="mt-1 text-sm">{name}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[.18em] text-[var(--public-muted)]">
                          Estado
                        </p>
                        <p className="mt-1 text-sm">
                          {result.status === "CONFIRMED"
                            ? "Confirmada"
                            : "Pendiente de confirmación"}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="mx-auto mt-5 flex max-w-lg flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      className="public-ghost-button px-4 py-2.5 text-xs"
                      onClick={() =>
                        downloadCalendar(result, selectedService.name, shopName)
                      }
                    >
                      Agregar al calendario <CalendarDays size={14} />
                    </button>
                    {whatsappUrl && (
                      <a
                        className="public-ghost-button px-4 py-2.5 text-xs"
                        href={whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Compartir por WhatsApp
                      </a>
                    )}
                    <Link
                      className="public-button px-4 py-2.5 text-xs"
                      href={`/${slug}/mi-cita/${result.publicToken}`}
                    >
                      Ver mi cita <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </section>

        {step === 1 && (
          <div className="booking-next">
            <button
              type="button"
              className="public-button"
              disabled={!selectedService}
              onClick={() => goToStep(2)}
            >
              Continuar <ArrowRight size={16} />
            </button>
          </div>
        )}
        {step < 5 && (
          <aside
            className={`public-booking-aside ${mobileSummaryOpen ? "public-booking-aside-open" : ""}`}
          >
            <button
              type="button"
              className="public-booking-aside-toggle"
              aria-label="Resumen de la cita"
              onClick={() => setMobileSummaryOpen((open) => !open)}
              aria-expanded={mobileSummaryOpen}
            >
              <span>
                {selectedService
                  ? selectedService.name +
                    " · S/ " +
                    selectedService.price.toFixed(2)
                  : "Resumen de tu cita"}
              </span>
              <ChevronDown size={17} />
            </button>
            <div className="public-booking-aside-content">
              {step === 1 && selectedService && (
                <button
                  type="button"
                  className="public-button booking-continue"
                  onClick={() => goToStep(2)}
                >
                  Continuar con este servicio <ArrowRight size={15} />
                </button>
              )}
              <p className="hidden text-[10px] font-bold uppercase tracking-[.2em] text-[var(--public-accent)] lg:block">
                Tu elección
              </p>
              <h2 className="hidden mt-2 font-display text-2xl lg:block">
                Resumen de tu cita
              </h2>
              <div className="mt-4 border-t border-[var(--public-border)] pt-4">
                <div className="public-summary-row">
                  <span className="public-summary-icon">
                    <Scissors size={15} />
                  </span>
                  <span>
                    <small>Servicio</small>
                    <strong>{selectedService?.name || "Por elegir"}</strong>
                  </span>
                </div>
                <div className="public-summary-row">
                  <span className="public-summary-icon">
                    <UserRound size={15} />
                  </span>
                  <span>
                    <small>Barbero</small>
                    <strong>{chosenBarberName}</strong>
                  </span>
                </div>
                <div className="public-summary-row">
                  <span className="public-summary-icon">
                    <CalendarDays size={15} />
                  </span>
                  <span>
                    <small>Fecha</small>
                    <strong>
                      {selectedSlot
                        ? new Intl.DateTimeFormat("es-PE", {
                            timeZone: zone,
                            day: "numeric",
                            month: "long",
                          }).format(new Date(selectedSlot.start))
                        : "Por elegir"}
                    </strong>
                  </span>
                </div>
                <div className="public-summary-row">
                  <span className="public-summary-icon">
                    <Clock3 size={15} />
                  </span>
                  <span>
                    <small>Hora</small>
                    <strong>
                      {selectedSlot
                        ? formatTime(selectedSlot.start)
                        : "Por elegir"}
                    </strong>
                  </span>
                </div>
              </div>
              <div className="mt-4 flex items-end justify-between border-t border-[var(--public-border)] pt-4">
                <span className="text-sm text-[var(--public-muted)]">
                  Total estimado
                </span>
                <strong className="font-display text-2xl text-[var(--public-accent)]">
                  S/ {selectedService?.price.toFixed(2) ?? "0.00"}
                </strong>
              </div>
              {selectedService && (
                <p className="mt-1 text-right text-[10px] text-[var(--public-muted)]">
                  Duración aprox. {selectedService.durationMin} min
                </p>
              )}
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-[var(--public-surface)] p-3 text-[10px] leading-4 text-[var(--public-muted)]">
                <ShieldCheck
                  size={17}
                  className="shrink-0 text-[var(--public-accent)]"
                />
                {result?.status === "CONFIRMED"
                  ? "Cita confirmada."
                  : result || !autoConfirm
                    ? "La barbería confirmará tu solicitud."
                    : "Confirmación al reservar."}
              </div>
              {step > 1 && step < 5 && (
                <button
                  type="button"
                  className="public-text-link mt-4 text-xs"
                  onClick={() => setStep(1)}
                >
                  <ArrowLeft size={13} /> Cambiar servicio
                </button>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

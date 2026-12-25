"use client";
import { CalendarDays } from "lucide-react";
import { calendarText } from "@/lib/appointment-alerts";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
export function downloadCalendar(
  a: Parameters<typeof calendarText>[0],
  service: string,
  shop: string,
) {
  const url = URL.createObjectURL(
    new Blob([calendarText(a, service, shop)], {
      type: "text/calendar;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "cita-" + a.id + ".ics";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function CalendarLink({
  appointment,
  service,
  shop,
}: {
  appointment: Parameters<typeof calendarText>[0];
  service: string;
  shop: string;
}) {
  const router = useRouter();
  useEffect(() => {
    const update = () => {
      if (!document.hidden) router.refresh();
    };
    const timer = setInterval(update, 30000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, [router]);
  return (
    <div className="mt-5 text-center">
      <button
        className="public-ghost-button px-4 py-3 text-sm"
        onClick={() => downloadCalendar(appointment, service, shop)}
      >
        <CalendarDays size={16} />
        Agregar al calendario
      </button>
      <p className="mt-2 text-xs text-[var(--public-muted)]">
        Esta página actualiza el estado cada 30 segundos. El calendario incluye
        avisos de 24 h y 2 h si aún hay tiempo. Si la cita cambia, actualiza el
        evento manualmente.
      </p>
    </div>
  );
}

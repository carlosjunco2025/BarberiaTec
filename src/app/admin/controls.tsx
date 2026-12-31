"use client";
import { checkImage } from "@/lib/check-image";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { quote, price, type Checkout } from "@/lib/loyalty";
import { Counter } from "./Notices";
import { signOut } from "next-auth/react";
import {
  ImagePlus,
  LifeBuoy,
  Sparkles,
  ListOrdered,
  Rocket,
  Bell,
  Paintbrush,
  Gift,
  Menu,
  X,
  CreditCard,
  Package,
  FileChartColumn,
  KeyRound,
  Search,
  ChevronRight,
  Layers,
  ChartColumn,
  CalendarDays,
  Users,
  Contact,
  Wallet,
  Percent,
  Clock,
  Settings,
  LogOut,
  BookOpen,
  ArrowUpRight,
} from "lucide-react";

const groups = [
  [
    "Operación",
    [
      ["", "Resumen", ChartColumn],
      ["asistente", "Asistente", Sparkles],
      ["avisos", "Notificaciones", Bell],
      ["agenda", "Agenda", CalendarDays],
      ["cola", "Sin cita", ListOrdered],
      ["clientes", "Clientes", Contact],
      ["fidelizacion", "Fidelización", Gift],
      ["membresias", "Membresías", CreditCard],
      ["seguimiento", "Adelantos y retorno", Clock],
    ],
  ],
  [
    "Negocio",
    [
      ["catalogo", "Catálogo", BookOpen],
      ["inventario", "Inventario", Package],
      ["barberos", "Barberos", Users],
      ["horarios", "Horarios", Clock],
    ],
  ],
  [
    "Finanzas",
    [
      ["caja", "Caja", Wallet],
      ["comisiones", "Comisiones", Percent],
      ["informes", "Informes", FileChartColumn],
      ["valor", "Informe de valor", ChartColumn],
    ],
  ],
  [
    "Ajustes",
    [
      ["inicio", "Activación y QR", Rocket],
      ["ayuda", "Ayuda y soporte", LifeBuoy],
      ["suscripcion", "Suscripción", CreditCard],
      ["cuenta", "Mi cuenta", KeyRound],
      ["diseno", "Diseño web", Paintbrush],
      ["dominio", "Dominio y publicación", ArrowUpRight],
      ["portabilidad", "Portabilidad", Layers],
      ["configuracion", "Configuración", Settings],
    ],
  ],
] as const;
const href = (p: string) =>
  p === "suscripcion" ? "/suscripcion" : p ? "/admin/" + p : "/admin";
const fold = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export function Navigation({
  shop,
  slug,
  owner,
}: {
  shop: string;
  slug: string;
  owner: boolean;
}) {
  const [exitError, setExitError] = useState(false);
  const path = usePathname(),
    [expanded, setExpanded] = useState(false),
    [term, setTerm] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const allowed = (p: string) =>
    owner ||
    ["avisos", "", "agenda", "cola", "clientes", "caja", "cuenta"].includes(p);
  const options = groups
    .flatMap(
      ([, items]) => [...items] as Array<(typeof groups)[number][1][number]>,
    )
    .filter(([p, title]) => allowed(p) && fold(title).includes(fold(term)));
  function open() {
    setTerm("");
    dialog.current?.showModal();
    dialog.current?.querySelector("input")?.focus();
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
      if (e.key === "Escape") setExpanded(false);
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  return (
    <aside className="rail">
      <div className="identity">
        <span
          aria-hidden="true"
          style={{
            width: 34,
            height: 34,
            background: "url(/bt-mark.svg) center/cover",
          }}
        />
        <span>
          Trim<b>ly</b>
        </span>
        <button
          className="nav-toggle"
          aria-controls="admin-nav"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? <X /> : <Menu />} Menú
        </button>
      </div>
      <div className="workspace">
        <Layers size={17} />
        <div>
          <small>{owner ? "Administración" : "Recepción"}</small>
          <strong>{shop}</strong>
        </div>
      </div>
      <button className="find-section" onClick={open}>
        <Search size={16} />
        Buscar sección<kbd>Ctrl K</kbd>
      </button>
      <nav
        id="admin-nav"
        aria-label="Administración"
        className={expanded ? "expanded" : ""}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setExpanded(false);
        }}
      >
        {groups.map(([group, items]) => (
          <div key={group} className="nav-set">
            <small>{group}</small>
            {items
              .filter(([p]) => allowed(p))
              .map(([p, title, Icon]) => (
                <Link
                  key={p}
                  href={
                    p === "ayuda"
                      ? "/admin/ayuda?desde=" +
                        encodeURIComponent(path.split("/")[2] || "inicio")
                      : href(p)
                  }
                  aria-current={path === href(p) ? "page" : undefined}
                >
                  <Icon size={17} />
                  {title}
                  {p === "avisos" && <Counter />}
                  {path === href(p) && <ChevronRight size={14} />}
                </Link>
              ))}
          </div>
        ))}
        <div className="rail-foot">
          <Link href={"/" + slug} target="_blank" rel="noopener noreferrer">
            <ArrowUpRight size={17} />
            Ver web
          </Link>
          <button
            onClick={async () => {
              try {
                await signOut({ redirect: false });
                window.location.replace("/login");
              } catch {
                setExitError(true);
              }
            }}
          >
            <LogOut size={16} />
            Salir
          </button>
        </div>
        {exitError && (
          <small role="alert">
            No se pudo cerrar la sesión. Inténtalo de nuevo.
          </small>
        )}
      </nav>
      <dialog ref={dialog} className="finder" aria-label="Ir a una sección">
        <div>
          <Search size={18} />
          <input
            type="search"
            aria-label="Buscar sección"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="¿A dónde quieres ir?"
            onKeyDown={(e) => {
              if (e.key === "Enter")
                dialog.current?.querySelector("a")?.click();
            }}
          />
          <button aria-label="Cerrar" onClick={() => dialog.current?.close()}>
            <X size={19} />
          </button>
        </div>
        {options.map(([p, title, Icon]) => (
          <Link
            key={p}
            onClick={() => {
              dialog.current?.close();
              setExpanded(false);
            }}
            href={href(p)}
          >
            <Icon size={17} />
            {title}
            <ChevronRight size={15} />
          </Link>
        ))}
        {!options.length && <p>Sin coincidencias. Prueba otra sección.</p>}
      </dialog>
    </aside>
  );
}
export function Edit({
  media,
  action,
  id,
  label,
  ask,
  children,
  after,
}: {
  media?: { kind: "service" | "product" | "barber"; label: string };
  action: string;
  id?: string;
  label: string;
  ask?: string;
  children?: React.ReactNode;
  after?: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const router = useRouter();
  return (
    <form
      className={children ? "fields" : "quick"}
        data-edit={action}
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy || (ask && !window.confirm(ask))) return;
        const form = event.currentTarget;
        const fields = new FormData(form);
        const image = form.elements.namedItem("imageUrl");
        if (
          action === "product" &&
          image instanceof HTMLInputElement &&
          image.value &&
          image.value !== image.defaultValue
        ) {
          setBusy(true);
          setMessage("Comprobando imagen…");
          try {
            fields.set("imageUrl", await checkImage(image.value));
          } catch {
            setMessage(
              "No se pudo abrir la imagen. Usa un enlace HTTPS directo o sube la foto en Diseño web.",
            );
            setBusy(false);
            return;
          }
        }
        const body = { ...Object.fromEntries(fields), action, id };
        setBusy(true);
        setMessage("");
        try {
          const r = await fetch("/api/admin/manage", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          const data = await r.json();
          if (!r.ok) return setMessage(data.error || "No se pudo guardar");
          if (!id && !["shop", "automation", "rewardRate"].includes(action))
            form.reset();
          setMessage("Guardado");
          after?.();
          router.refresh();
        } catch {
          setMessage("Revisa la conexión y recarga antes de repetir.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      {media && id ? (
        <div className="mediaActions">
          <Link
            href={"/admin/diseno?foto=" + media.kind + "-" + id}
            className="mediaAction"
          >
            <ImagePlus size={18} aria-hidden="true" />
            {media.label}
          </Link>
          <button type="submit" className="gold" disabled={busy}>
            {busy ? "Guardando…" : label}
          </button>
        </div>
      ) : (
        <button
          className={ask && label !== "Cobrar y finalizar" ? "outline" : "gold"}
          disabled={busy}
        >
          {busy ? "Guardando…" : label}
        </button>
      )}
      {message && <small role="status">{message}</small>}
    </form>
  );
}

export function Method() {
  return (
    <label>
      Pago
      <select name="method">
        {["EFECTIVO", "YAPE", "PLIN", "TARJETA"].map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
    </label>
  );
}
export function AppointmentActions({
  benefit,
  deposit,
  stage,
  serviceId,
  title,
  id,
  startAt,
  gross,
  club,
  status,
  after,
}: {
  deposit: { state: string; cents: number } | null;
  benefit: import("@/lib/memberships").Benefit;
  stage: string;
  serviceId: string;
  title: string;
  id: string;
  startAt: string;
  gross: number;
  club: import("@/lib/loyalty").Checkout;
  status: string;
  after: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const start = Date.parse(startAt);
  useEffect(() => {
    if (start > now) {
      const t = setTimeout(
        () => setNow(Date.now()),
        Math.min(start - now + 100, 86400000),
      );
      return () => clearTimeout(t);
    }
  }, [start, now]);
  const future = start > now;
  if (!["PENDING", "CONFIRMED"].includes(status)) return null;
  const change = (value: string, label: string, ask?: string) => (
    <Edit action="appointment" id={id} label={label} after={after} ask={ask}>
      <input type="hidden" name="status" value={value} />
      {value === "COMPLETED" && <Method />}
    </Edit>
  );
  return (
    <div className="actions booking-actions">
      {deposit?.state === "waiting" ? null : status === "PENDING" ? (
        change("CONFIRMED", "Confirmar")
      ) : future ? (
        <small>
          Podrás cobrar desde las{" "}
          {new Date(startAt).toLocaleTimeString("es-PE", {
            hour: "2-digit",
            minute: "2-digit",
          })}{" "}
          del {new Date(startAt).toLocaleDateString("es-PE")}.
        </small>
      ) : (
        <Payment
          benefit={benefit}
          credit={deposit?.state === "paid" ? deposit.cents : 0}
          serviceId={serviceId}
          title={title}
          id={id}
          gross={gross}
          club={club}
          after={after}
        />
      )}
      {!stage &&
        !future &&
        change("NO_SHOW", "No asistió", "¿Marcar inasistencia?")}
      {stage !== "Pendiente de cobro" &&
        change("CANCELLED", "Cancelar", "¿Cancelar la cita y liberar la hora?")}
    </div>
  );
}

type Item = {
  id: string;
  name: string;
  kind: "service" | "product";
  unit: number;
  stock: number;
  quantity: number;
};
export function Payment({
  benefit,
  credit,
  serviceId,
  title,
  id,
  gross,
  club,
  after,
}: {
  serviceId: string;
  title: string;
  id: string;
  benefit: import("@/lib/memberships").Benefit;
  credit: number;
  gross: number;
  club: Checkout;
  after: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [list, setList] = useState<Item[]>([]);
  const [info, setInfo] = useState("");
  const [method, setMethod] = useState("EFECTIVO");
  const [second, setSecond] = useState("");
  const [part, setPart] = useState("");
  const methods = ["EFECTIVO", "YAPE", "PLIN", "TARJETA"];
  const [selected, choose] = useState("");
  const redeem = selected === "member" && !!benefit;
  const offer = club.options.find((o) => o.id === selected);
  const { net, discount, earned, spent } = quote(
    gross,
    redeem ? 0 : club.rate,
    offer,
  );
  const total =
    (redeem ? 0 : net - credit) +
    items.reduce((sum, i) => sum + i.unit * i.quantity, 0);
  const partial = second ? Math.round(Number(part) * 100) : 0;
  return (
    <>
      <button
        className="gold"
        onClick={async () => {
          dialog.current?.showModal();
          setInfo("Cargando catálogo…");
          setList([]);
          setItems([]);
          setSecond("");
          setPart("");
          choose("");
          try {
            const r = await fetch("/api/admin/ticket");
            if (!r.ok) throw Error();
            const data: Item[] = await r.json();
            setList(
              data.filter((i) => i.kind === "product" || i.id !== serviceId),
            );
            setInfo("");
          } catch {
            setInfo(
              "Catálogo no disponible. Cierra y vuelve a intentar para añadir artículos.",
            );
          }
        }}
      >
        Abrir ticket
      </button>
      <dialog className="btTicket" ref={dialog} aria-label="Punto de venta">
        <header>
          <div>
            <small>PUNTO DE VENTA</small>
            <h2>{title}</h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar ticket"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </header>
        <Edit
          action="appointment"
          id={id}
          label="Cobrar y finalizar"
          after={after}
          ask={
            (redeem
              ? "¿Confirmas la identidad del socio y autorizas un canje? Saldo a cobrar "
              : "¿Cobrar ") +
            price(total) +
            (offer
              ? " con " +
                offer.code +
                (spent ? " y descontar " + spent + " puntos" : "")
              : "") +
            "? Se registrará la comisión y finalizará la cita." +
            (spent ? " Confirma que el titular autorizó el canje." : "")
          }
        >
          <input type="hidden" name="status" value="COMPLETED" />
          <input type="hidden" name="expectedBalance" value={club.balance} />
          <div className="posLine">
            <span>Servicio reservado</span>
            <b>{price(gross)}</b>
          </div>
          {items.map((i, k) => (
            <div className="posLine" key={i.kind + i.id}>
              <span>
                {i.name}
                <small>{price(i.unit)} / ud.</small>
              </span>
              <button
                type="button"
                aria-label={"Quitar " + i.name}
                onClick={() =>
                  setItems(
                    items.flatMap((a, j) =>
                      j !== k
                        ? [a]
                        : a.quantity === 1
                          ? []
                          : [{ ...a, quantity: a.quantity - 1 }],
                    ),
                  )
                }
              >
                −
              </button>
              {i.quantity}
              <button
                type="button"
                disabled={i.quantity >= Math.min(999, i.stock)}
                aria-label={"Añadir " + i.name}
                onClick={() =>
                  setItems(
                    items.map((a, j) =>
                      j === k ? { ...a, quantity: a.quantity + 1 } : a,
                    ),
                  )
                }
              >
                +
              </button>
              <b>{price(i.quantity * i.unit)}</b>
            </div>
          ))}
          {info ? (
            <small role="status">{info}</small>
          ) : (
            <label>
              Añadir al ticket
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value)
                    setItems([
                      ...items,
                      { ...list[Number(e.target.value)], quantity: 1 },
                    ]);
                }}
              >
                <option value="">Producto o servicio adicional</option>
                {list.map((i, k) => (
                  <option
                    key={k}
                    disabled={items.some(
                      (a) => a.kind === i.kind && a.id === i.id,
                    )}
                    value={k}
                  >
                    {i.kind === "product" ? "Producto" : "Servicio"} · {i.name}{" "}
                    · {price(i.unit)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <input
            name="basket"
            type="hidden"
            value={JSON.stringify(
              items.map(({ kind, id, unit, quantity }) => ({
                kind,
                id,
                unit,
                quantity,
              })),
            )}
          />
          <label>
            Beneficio · {club.balance} pts
            <select
              value={selected}
              onChange={(e) => {
                choose(e.target.value);
                setSecond("");
                setPart("");
              }}
            >
              <option value="">Sin descuento</option>
              {benefit && credit < gross && (
                <option value="member">Usar membresía · {benefit.label}</option>
              )}
              {club.options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.code} · {o.name} · −{o.percent}%
                  {o.points ? " · " + o.points + " pts" : ""}
                </option>
              ))}
            </select>
          </label>
          {redeem && benefit ? (
            <>
              <input type="hidden" name="passId" value={benefit.id} />
              <input type="hidden" name="passCycle" value={benefit.cycle} />
              <div className="posLine">
                <span>Canje · {benefit.name}</span>
                <b>− {price(net - credit)}</b>
              </div>
            </>
          ) : (
            <input type="hidden" name="promotionId" value={offer?.id ?? ""} />
          )}
          {credit > 0 && (
            <div className="posLine">
              <span>Adelanto simulado</span>
              <b>− {price(credit)}</b>
            </div>
          )}
          <div
            className="posMethods"
            style={total === 0 ? { display: "none" } : undefined}
          >
            <label>
              Pago · {price(total - partial)}
              <select
                name="method"
                value={method}
                onChange={(e) => {
                  setMethod(e.target.value);
                  setSecond("");
                }}
              >
                {methods.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              Dividir pago
              <select
                name="second"
                disabled={total === 0}
                value={second}
                onChange={(e) => setSecond(e.target.value)}
              >
                <option value="">Un solo medio</option>
                {methods
                  .filter((m) => m !== method)
                  .map((m) => (
                    <option key={m}>{m}</option>
                  ))}
              </select>
            </label>
          </div>
          {second && total > 0 && (
            <label>
              Importe en {second} (S/)
              <input
                required
                name="part"
                type="number"
                step="0.01"
                min="0.01"
                max={(total - 1) / 100}
                value={part}
                onChange={(e) => setPart(e.target.value)}
              />
            </label>
          )}
          <small>
            Descuentos y puntos sobre el servicio reservado. Registra solo pagos
            recibidos.
          </small>
          <input type="hidden" name="expected" value={net} />
          <input type="hidden" name="expectedRate" value={club.rate} />
          <div className="club-price">
            <strong>
              {credit || redeem ? "Saldo" : "Total"} {price(total)}
            </strong>
            <small>
              {discount ? "Ahorro " + price(discount) + " · " : ""}+{earned} pts
              {spent ? " · −" + spent + " pts" : ""} · Saldo{" "}
              {club.balance + earned - spent} pts
            </small>
          </div>
        </Edit>
      </dialog>
    </>
  );
}

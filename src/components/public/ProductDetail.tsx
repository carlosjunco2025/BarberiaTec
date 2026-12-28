"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Star,
} from "lucide-react";
import { useContext, useState } from "react";
import { toast } from "sonner";
import { PublicImage, MediaContext } from "@/components/public/PublicImage";
import { publicImages } from "@/lib/images";
import {
  PublicCartItem,
  readPublicCart,
  savePublicCart,
} from "@/lib/public-cart";

type Product = {
  id: string;
  name: string;
  imageUrl: string | null;
  price: number;
  stock: number;
  lowStockAlert: number;
};

function addItem(slug: string, product: Product, quantity: number) {
  const cart = readPublicCart(slug);
  const existing = cart.find((item) => item.id === product.id);
  if (existing && existing.quantity + quantity > product.stock)
    throw new Error(`Solo quedan ${product.stock} unidades.`);
  const next: PublicCartItem[] = existing
    ? cart.map((item) =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + quantity }
          : item,
      )
    : [
        ...cart,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          quantity,
          imageUrl: product.imageUrl,
          stock: product.stock,
        },
      ];
  savePublicCart(slug, next);
}

export function ProductDetail({
  slug,
  shopName,
  shopWhatsapp,
  product,
  related,
}: {
  slug: string;
  shopName: string;
  shopWhatsapp: string | null;
  product: Product;
  related: Product[];
}) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const chosen = useContext(MediaContext)["product-" + product.id];
  const gallery = chosen ?? [
    { image: product.imageUrl || publicImages.products[0], framing: undefined },
  ];
  const [selected, select] = useState(0);
  const active = gallery[selected] ?? gallery[0];
  const stockLabel =
    product.stock < 1
      ? "Agotado"
      : product.stock <= product.lowStockAlert
        ? `Quedan ${product.stock} unidades`
        : "Disponible en tienda";
  const whatsappNumber = shopWhatsapp?.replace(/\D/g, "");

  const handleAdd = () => {
    if (product.stock < 1)
      return toast.error("Este producto no está disponible por el momento.");
    try {
      addItem(slug, product, quantity);
      setAdded(true);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo añadir al carrito.",
      );
    }
  };

  return (
    <div className="public-container min-h-[65vh] py-8 pb-16">
      <Link href={`/${slug}/productos`} className="public-text-link text-sm">
        <ArrowLeft size={15} /> Volver a productos
      </Link>
      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div>
          <div className="overflow-hidden rounded-2xl border border-[var(--public-border)]">
            <PublicImage
              src={active?.image}
              framing={active?.framing}
              alt={product.name}
              className="aspect-square w-full"
            />
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-2">
              {gallery.map((photo, index) => (
                <button
                  type="button"
                  key={photo.image}
                  aria-pressed={active === photo}
                  onClick={() => select(index)}
                  className={`overflow-hidden rounded-md border ${active === photo ? "border-[var(--public-accent)]" : "border-[var(--public-border)]"}`}
                  aria-label={`Ver imagen ${index + 1}`}
                >
                  <PublicImage
                    src={photo.image}
                    framing={photo.framing}
                    alt=""
                    className="aspect-square w-full"
                    sizes="150px"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="lg:py-8">
          <p className="text-[10px] font-bold uppercase tracking-[.22em] text-[var(--public-accent)]">
            Selección de {shopName}
          </p>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl">
            {product.name}
          </h1>
          <div className="mt-4 flex items-center gap-2 text-xs text-[var(--public-muted)]">
            <span className="flex gap-0.5 text-[var(--public-accent)]">
              {Array.from({ length: 5 }).map((_, index) => (
                <Star key={index} size={12} />
              ))}
            </span>
            Consúltanos por recomendaciones de uso
          </div>
          <p className="mt-6 border-y border-[var(--public-border)] py-5 font-display text-3xl text-[var(--public-accent)]">
            S/ {product.price.toFixed(2)}
          </p>
          <div className="mt-6">
            <h2 className="text-sm font-semibold">Sobre este producto</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--public-muted)]">
              Un esencial seleccionado para acompañar tu cuidado diario. El
              equipo de {shopName} puede recomendarte cómo integrarlo a tu
              rutina y resolver cualquier duda sobre sus características.
            </p>
          </div>
          <div className="mt-5 flex items-center gap-2 text-xs">
            <span
              className={`size-2 rounded-full ${product.stock ? "bg-emerald-400" : "bg-red-400"}`}
            />
            {stockLabel}
          </div>
          {product.stock > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex h-11 items-center gap-4 rounded-lg border border-[var(--public-border)] px-3">
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((amount) => Math.max(1, amount - 1))
                  }
                  aria-label="Reducir cantidad"
                >
                  <Minus size={14} />
                </button>
                <span className="min-w-4 text-center text-sm">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((amount) => Math.min(product.stock, amount + 1))
                  }
                  aria-label="Aumentar cantidad"
                >
                  <Plus size={14} />
                </button>
              </div>
              <button
                type="button"
                className="public-button min-h-11 flex-1 px-5"
                aria-live="polite"
                onClick={handleAdd}
              >
                {added ? (
                  <>
                    Añadido <Check size={15} />
                  </>
                ) : (
                  <>
                    Añadir al carrito <ShoppingBag size={15} />
                  </>
                )}
              </button>
            </div>
          )}
          {added && (
            <Link
              href={`/${slug}/productos?cart=1`}
              className="public-text-link mt-4 text-sm"
            >
              Ir al carrito y coordinar pedido <ArrowUpRight size={15} />
            </Link>
          )}
          {whatsappNumber && (
            <a
              className="public-ghost-button mt-4 w-full px-5 py-3 text-sm"
              href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hola, quisiera consultar sobre ${product.name} (S/ ${product.price.toFixed(2)}).`)}`}
              target="_blank"
              rel="noreferrer"
            >
              Consultar a la barbería
            </a>
          )}
        </div>
      </div>
      {related.length > 0 && (
        <section className="mt-16 border-t border-[var(--public-border)] pt-10">
          <p className="text-[10px] uppercase tracking-[.2em] text-[var(--public-accent)]">
            Completa tu rutina
          </p>
          <h2 className="mt-2 font-display text-3xl">
            También puede interesarte
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/${slug}/productos/${item.id}`}
                className="public-product-card"
              >
                <PublicImage
                  slot={"product-" + item.id}
                  src={item.imageUrl ?? publicImages.products[0]}
                  alt={item.name}
                  className="aspect-square w-full"
                  sizes="(max-width: 640px) 50vw, 250px"
                />
                <div className="p-3">
                  <h3 className="line-clamp-1 text-xs font-medium">
                    {item.name}
                  </h3>
                  <p className="mt-2 text-xs text-[var(--public-accent)]">
                    S/ {item.price.toFixed(2)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

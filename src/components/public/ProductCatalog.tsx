"use client";

import { normalizeSearch } from "@/lib/public-booking";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { PublicImage } from "@/components/public/PublicImage";
import { publicImages } from "@/lib/images";
import { PublicCartItem, getPublicCartSnapshot, savePublicCart } from "@/lib/public-cart";
import { usePublicCart } from "@/components/public/usePublicCart";

type Product = {
  id: string;
  name: string;
  imageUrl: string | null;
  price: number;
  stock: number;
  lowStockAlert: number;
};

const productCategory = (name: string) => {
  const value = name.toLowerCase();
  if (/barba|aceite|afeitad/.test(value)) return "BARBA";
  if (/cera|pomada|peine|fijaci/.test(value)) return "STYLING";
  return "CUIDADO";
};

export function ProductCatalog({
  slug,
  shopName,
  shopWhatsapp,
  shopPhone,
  products,
  initialCartOpen,
  preview = false,
}: {
  slug: string;
  shopName: string;
  shopWhatsapp: string | null;
  shopPhone: string | null;
  products: Product[];
  initialCartOpen: boolean;
  preview?: boolean;
}) {
  const [category, setCategory] = useState("TODOS");
  const [search, setSearch] = useState("");
  const [priceRange, setPriceRange] = useState("all");
  const [sort, setSort] = useState("name");
  const cart = usePublicCart(slug);
  const [cartOpen, setCartOpen] = useState(initialCartOpen);
  const [quickProduct, setQuickProduct] = useState<Product | null>(null);
  useEffect(()=>{const show=()=>setCartOpen(true);const escape=(e:KeyboardEvent)=>{if(e.key==="Escape"){setCartOpen(false);setQuickProduct(null)}};window.addEventListener("open-shop-cart",show);window.addEventListener("keydown",escape);return()=>{window.removeEventListener("open-shop-cart",show);window.removeEventListener("keydown",escape)}},[]);

  useEffect(() => {
    const saved = getPublicCartSnapshot(slug);
    const refreshed = saved.flatMap((item) => {
      const current = products.find((product) => product.id === item.id);
      if (!current || current.stock < 1) return [];
      return [{ ...item, name: current.name, price: current.price, imageUrl: current.imageUrl, stock: current.stock, quantity: Math.min(item.quantity, current.stock) }];
    });
    if (JSON.stringify(refreshed) !== JSON.stringify(saved)) {
      try {
        savePublicCart(slug, refreshed);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "No se pudo actualizar el carrito.");
      }
    }
  }, [products, slug]);

  const persist = (nextCart: PublicCartItem[]) => {
    try {
      savePublicCart(slug, nextCart);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar el carrito.");
      return false;
    }
  };

  const addToCart = (product: Product) => {
    if (preview) return;
    if (product.stock < 1) return toast.error("Este producto no está disponible por el momento.");
    const existing = cart.find((item) => item.id === product.id);
    if (existing && existing.quantity >= product.stock) return toast.error("Ya tienes todo el stock disponible en tu carrito.");
    const next = existing
      ? cart.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
      : [...cart, { id: product.id, name: product.name, price: product.price, quantity: 1, imageUrl: product.imageUrl, stock: product.stock }];
    if (!persist(next)) return;
    setQuickProduct(null);
    setCartOpen(true);
  };

  const setQuantity = (itemId: string, quantity: number) => {
    const item = cart.find((cartItem) => cartItem.id === itemId);
    if (!item) return;
    if (quantity > item.stock) return toast.error(`Solo quedan ${item.stock} unidades de ${item.name}.`);
    persist(quantity < 1 ? cart.filter((cartItem) => cartItem.id !== itemId) : cart.map((cartItem) => cartItem.id === itemId ? { ...cartItem, quantity } : cartItem));
  };

  const visibleProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      const categoryMatches = category === "TODOS" || productCategory(product.name) === category;
      const searchMatches = normalizeSearch(product.name).includes(normalizeSearch(search));
      const priceMatches = priceRange === "all" || (priceRange === "under30" ? product.price < 30 : priceRange === "30to50" ? product.price >= 30 && product.price <= 50 : product.price > 50);
      return categoryMatches && searchMatches && priceMatches;
    });
    return filtered.sort((a, b) => sort === "price-low" ? a.price - b.price : sort === "price-high" ? b.price - a.price : a.name.localeCompare(b.name));
  }, [category, priceRange, products, search, sort]);

  const cartTotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
  const cartQuantity = cart.reduce((total, item) => total + item.quantity, 0);
  const whatsappNumber = shopWhatsapp?.replace(/\D/g, "");
  const orderMessage = `Hola, quiero consultar este pedido en ${shopName}:\n${cart.map((item) => `• ${item.name} x${item.quantity} — S/ ${(item.price * item.quantity).toFixed(2)}`).join("\n")}\nTotal estimado: S/ ${cartTotal.toFixed(2)}\n¿Podemos coordinar el recojo en tienda?`;
  const orderUrl = `https://wa.me/${whatsappNumber || ""}?text=${encodeURIComponent(orderMessage)}`;

  return (
    <div className="public-container min-h-[65vh] py-8 pb-16">
      <Link href={`/${slug}`} className="public-text-link text-sm">← Inicio</Link>
      <section className="public-page-banner public-product-banner mt-5">
        <PublicImage slot={"banner-products"} src={publicImages.products[1]} alt="" className="absolute inset-0 size-full" />
        <div className="absolute inset-0 catalog-shade" />
        <div className="relative max-w-2xl"><p className="text-[10px] font-bold uppercase tracking-[.24em] text-[var(--public-accent)]">Tu rutina, mejor cuidada</p><h1 className="mt-3 font-display text-4xl sm:text-5xl">Esenciales con buen criterio.</h1><p className="mt-4 max-w-lg text-sm leading-6 text-white/70">Productos para llevar el cuidado del barbero a tu día a día.</p>        <button className="public-ghost-button mt-6 px-4 py-2.5 text-xs" type="button" onClick={() => setCartOpen(true)}><ShoppingBag size={15} /> Ver carrito ({cartQuantity})</button></div>
      </section>

      <div className="mt-9 flex flex-wrap items-end justify-between gap-4"><div><h2 className="font-display text-3xl">La selección</h2><p className="mt-2 text-sm text-[var(--public-muted)]">{products.length} productos disponibles</p></div><div className="flex flex-wrap gap-2"><label className="public-booking-search min-w-[180px]"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar producto" aria-label="Buscar producto" /></label><label className="public-sort-select"><SlidersHorizontal size={15} /><span className="sr-only">Ordenar productos</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="name">Nombre: A–Z</option><option value="price-low">Precio: menor</option><option value="price-high">Precio: mayor</option></select></label></div></div>

      <div className="mt-6 grid items-start gap-7 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="public-product-filters">
          <div><h3 className="text-xs font-bold uppercase tracking-[.15em]">Categorías</h3><div className="product-categories mt-3 flex flex-wrap gap-2 lg:flex-col">{[["TODOS", "Todo el catálogo"], ["STYLING", "Styling"], ["BARBA", "Barba"], ["CUIDADO", "Cuidado"]].map(([value, label]) => <button key={value} type="button" aria-pressed={category === value} onClick={() => setCategory(value)} className={`public-filter-option ${category === value ? "public-filter-selected" : ""}`}>{label}<span>{value === "TODOS" ? products.length : products.filter((product) => productCategory(product.name) === value).length}</span></button>)}</div></div>
          <div className="mt-6 border-t border-[var(--public-border)] pt-5"><h3 className="text-xs font-bold uppercase tracking-[.15em]">Rango de precio</h3><div className="price-options mt-3 flex flex-col gap-2">{[["all", "Cualquier precio"], ["under30", "Menos de S/ 30"], ["30to50", "S/ 30 – 50"], ["over50", "Más de S/ 50"]].map(([value, label]) => <label key={value} className="price-choice flex cursor-pointer items-center gap-2 text-xs text-[var(--public-muted)]"><input type="radio" name="price" value={value} checked={priceRange === value} onChange={() => setPriceRange(value)} />{label}</label>)}</div></div>
          <div className="product-advice mt-6 rounded-xl border border-[var(--public-border)] bg-[var(--public-surface)] p-4"><p className="text-xs font-semibold">¿No sabes cuál elegir?</p><p className="mt-2 text-[11px] leading-5 text-[var(--public-muted)]">Pídenos una recomendación según tu tipo de cabello y rutina.</p>{whatsappNumber && <a className="mt-3 inline-flex items-center gap-1 text-[11px] text-[var(--public-accent)]" href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hola, ¿me pueden recomendar un producto para mi rutina?")}`} target="_blank" rel="noreferrer">Consultar <ArrowUpRight size={13} /></a>}</div>
        </aside>
        <div className="min-w-0">
          <div className="catalog-summary"><span role="status">{visibleProducts.length} de {products.length} productos</span>
            {(search || category !== "TODOS" || priceRange !== "all") && <button type="button" onClick={() => { setSearch(""); setCategory("TODOS"); setPriceRange("all"); }}>Limpiar filtros</button>}
          </div>
        {visibleProducts.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
            {visibleProducts.map((product) => {
              const inCart = cart.find((item) => item.id === product.id)?.quantity ?? 0;
              return (
                <article key={product.id} className="public-product-card group">
                  <div className="relative">
                    <Link href={`/${slug}/productos/${product.id}`} aria-label={`Ver ${product.name}`}><PublicImage slot={"product-"+product.id} src={product.imageUrl ?? publicImages.products[0]} alt={product.name} className="h-44 w-full transition-transform duration-500 group-hover:scale-105 sm:h-60" sizes="(max-width: 640px) 50vw, 320px" /></Link>
                    <span className="absolute left-2 top-2 rounded-full catalog-label px-2.5 py-1 text-[9px] uppercase tracking-wider text-white">{productCategory(product.name).toLowerCase()}</span>
                    {product.stock > 0 && product.stock <= product.lowStockAlert && <span className="stock-label absolute right-2 top-2 rounded-full bg-[#844721] px-2 py-1 text-[9px] text-white">Quedan {product.stock}</span>}
                    <button type="button" className="public-quick-view" onClick={() => setQuickProduct(product)}>Vista rápida</button>
                  </div>
                  <div className="p-3 sm:p-4"><Link href={`/${slug}/productos/${product.id}`} className="line-clamp-1 text-xs font-semibold hover:text-[var(--public-accent)] sm:text-sm">{product.name}</Link><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold text-[var(--public-accent)]">S/ {product.price.toFixed(2)}</span><button type="button" onClick={() => addToCart(product)} disabled={product.stock < 1} className="public-add-cart" aria-label={`Añadir ${product.name} al carrito`}>{product.stock < 1 ? "Agotado" : inCart ? <><Check size={13} /> {inCart}</> : <><Plus size={14} /> Añadir</>}</button></div></div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="public-booking-empty min-h-48"><ShoppingBag size={30} className="text-[var(--public-accent)]" /><div><h3 className="font-display text-xl">{products.length ? "No encontramos productos." : "Pronto tendremos productos para ti."}</h3><p className="mt-1 text-sm text-[var(--public-muted)]">{products.length ? "Ajusta los filtros para ver otras opciones." : "Consúltanos en tienda sobre nuestros productos de cuidado."}</p></div></div>
        )}
      </div>
      </div>

      <AnimatePresence>
        {cartOpen && <motion.div className="public-cart-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCartOpen(false)}>
          <motion.aside className="public-cart-drawer" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: .22 }} onClick={(event) => event.stopPropagation()} aria-label="Carrito de productos">
            <div className="flex items-center justify-between border-b border-[var(--public-border)] pb-4"><div><p className="text-[10px] uppercase tracking-[.2em] text-[var(--public-accent)]">Selección personal</p><h2 className="mt-1 font-display text-2xl">Tu carrito <span className="text-sm text-[var(--public-muted)]">({cartQuantity})</span></h2></div><button type="button" className="public-icon-link" onClick={() => setCartOpen(false)} aria-label="Cerrar carrito"><X size={20} /></button></div>
            {cart.length ? <>
              <div className="min-h-0 flex-1 overflow-y-auto py-3">{cart.map((item) => {
                const product = products.find((entry) => entry.id === item.id);
                const image = product?.imageUrl ?? item.imageUrl ?? publicImages.products[0];
                return <div key={item.id} className="flex gap-3 border-b border-[var(--public-border)] py-4"><PublicImage slot={"product-"+item.id} src={image} alt="" className="size-[72px] shrink-0 rounded-lg" sizes="72px" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.name}</p><p className="mt-1 text-xs text-[var(--public-accent)]">S/ {item.price.toFixed(2)}</p><div className="mt-3 flex items-center gap-2"><button type="button" className="public-quantity-button" onClick={() => setQuantity(item.id, item.quantity - 1)} aria-label={`Quitar una unidad de ${item.name}`}><Minus size={12} /></button><span className="min-w-5 text-center text-xs">{item.quantity}</span><button type="button" className="public-quantity-button" onClick={() => setQuantity(item.id, item.quantity + 1)} aria-label={`Añadir una unidad de ${item.name}`}><Plus size={12} /></button><button type="button" className="ml-auto text-[var(--public-muted)] hover:text-red-300" onClick={() => setQuantity(item.id, 0)} aria-label={`Eliminar ${item.name}`}><Trash2 size={15} /></button></div></div></div>;
              })}</div>
              <div className="border-t border-[var(--public-border)] pt-4">
                <div className="flex justify-between">
                  <span className="text-sm text-[var(--public-muted)]">Total estimado</span>
                  <strong className="text-[var(--public-accent)]">S/ {cartTotal.toFixed(2)}</strong>
                </div>
                <p className="mt-2 text-xs leading-5 text-[var(--public-muted)]">
                  {whatsappNumber
                    ? "Envía tu lista a " + shopName + " para confirmar precio, stock y recojo."
                    : "Elige el contacto de " + shopName + " en WhatsApp para confirmar precio, stock y recojo."}
                </p>
                <a href={orderUrl} target="_blank" rel="noopener noreferrer" className="public-button mt-4 w-full py-3">
                  <MessageCircle size={18} aria-hidden />
                  {whatsappNumber ? "Pedir por WhatsApp" : "Compartir por WhatsApp"}
                  <ArrowUpRight size={15} aria-hidden />
                </a>
                {!whatsappNumber && shopPhone && (
                  <a href={`tel:${shopPhone}`} className="public-text-link mt-3 w-full justify-center py-2">
                    Llamar a la barbería
                  </a>
                )}
              </div>
            </> : <div className="flex flex-1 flex-col items-center justify-center text-center"><ShoppingBag size={34} className="text-[var(--public-accent)]" /><h3 className="mt-4 font-display text-2xl">Tu carrito está esperando.</h3><p className="mt-2 text-xs text-[var(--public-muted)]">Añade tus productos favoritos y los encontrarás aquí.</p><button type="button" className="public-ghost-button mt-5 px-4 py-2.5 text-xs" onClick={() => setCartOpen(false)}>Seguir explorando</button></div>}
          </motion.aside>
        </motion.div>}
        {quickProduct && <motion.div className="public-modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setQuickProduct(null)}><motion.div className="public-modal" role="dialog" aria-modal="true" aria-labelledby="quick-product-title" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} onClick={(event) => event.stopPropagation()}><button type="button" className="public-icon-link absolute right-3 top-3 z-10 bg-black/50" onClick={() => setQuickProduct(null)} aria-label="Cerrar"><X size={18} /></button><PublicImage slot={"product-"+quickProduct.id} src={quickProduct.imageUrl ?? publicImages.products[0]} alt="" className="h-56 w-full" /><div className="p-6"><p className="text-[10px] uppercase tracking-[.2em] text-[var(--public-accent)]">{productCategory(quickProduct.name).toLowerCase()}</p><h2 id="quick-product-title" className="mt-2 font-display text-3xl">{quickProduct.name}</h2><p className="mt-3 text-sm leading-6 text-[var(--public-muted)]">Un esencial seleccionado para acompañar tu rutina de cuidado. Consulta en tienda para conocer detalles de uso y recomendaciones.</p><div className="mt-5 flex items-center justify-between"><span className="text-xs text-[var(--public-muted)]">{quickProduct.stock > 0 ? `${quickProduct.stock} disponibles` : "Agotado"}</span><strong className="text-lg text-[var(--public-accent)]">S/ {quickProduct.price.toFixed(2)}</strong></div><button className="public-button mt-6 w-full py-3" type="button" disabled={quickProduct.stock < 1} onClick={() => addToCart(quickProduct)}>{quickProduct.stock > 0 ? "Añadir al carrito" : "No disponible"} <ShoppingBag size={15} /></button></div></motion.div></motion.div>}
      </AnimatePresence>
    </div>
  );
}

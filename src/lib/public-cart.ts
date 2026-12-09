export type PublicCartItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string | null;
  stock: number;
};

const cartKey = (slug: string) => `barber-cart:${slug}`;
const snapshots = new Map<string, PublicCartItem[]>();
const emptyCart: PublicCartItem[] = [];

export function readPublicCart(slug: string): PublicCartItem[] {
  try {
    const value = window.localStorage.getItem(cartKey(slug));
    if (!value) return [];
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) throw new Error("El carrito guardado no es válido.");
    return parsed.filter((item): item is PublicCartItem => (
      typeof item === "object"
      && item !== null
      && "id" in item && typeof item.id === "string"
      && "name" in item && typeof item.name === "string"
      && "price" in item && typeof item.price === "number"
      && "quantity" in item && typeof item.quantity === "number"
      && "stock" in item && typeof item.stock === "number"
    ));
  } catch (error) {
    console.error("No se pudo leer el carrito local.", error);
    return [];
  }
}

export function savePublicCart(slug: string, cart: PublicCartItem[]) {
  try {
    window.localStorage.setItem(cartKey(slug), JSON.stringify(cart));
    snapshots.set(slug, cart);
    window.dispatchEvent(new CustomEvent("barber-cart-updated", { detail: { slug } }));
  } catch (error) {
    console.error("No se pudo guardar el carrito local.", error);
    throw new Error("No pudimos guardar tu carrito en este dispositivo.");
  }
}

export function getPublicCartSnapshot(slug: string) {
  const cached = snapshots.get(slug);
  if (cached) return cached;
  const cart = readPublicCart(slug);
  snapshots.set(slug, cart);
  return cart;
}

export function subscribeToPublicCart(slug: string, onChange: () => void) {
  const listener = (event: Event) => {
    if (event instanceof CustomEvent && event.detail?.slug === slug) onChange();
  };
  const storageListener = (event: StorageEvent) => {
    if (event.key === cartKey(slug) || event.key === null) {
      snapshots.delete(slug);
      onChange();
    }
  };
  window.addEventListener("barber-cart-updated", listener);
  window.addEventListener("storage", storageListener);
  return () => {
    window.removeEventListener("barber-cart-updated", listener);
    window.removeEventListener("storage", storageListener);
  };
}

export function getServerCartSnapshot() {
  return emptyCart;
}

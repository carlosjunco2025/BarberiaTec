export type PublicCartItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string | null;
  stock: number;
};

const cartKey = (slug: string) => `barber-cart:${slug}`;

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
    window.dispatchEvent(new Event("barber-cart-updated"));
  } catch (error) {
    console.error("No se pudo guardar el carrito local.", error);
    throw new Error("No pudimos guardar tu carrito en este dispositivo.");
  }
}

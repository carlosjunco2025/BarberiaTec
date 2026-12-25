import { prisma } from "@/lib/prisma";
import { context, Field, Stat, Toggle, money } from "../common";
import { Edit, Method } from "../controls";
import type { Product } from "@prisma/client";

function ProductForm({ p }: { p?: Product }) {
  return (
    <Edit
      action="product"
      id={p?.id}
      label={p ? "Guardar producto" : "Crear producto"}
    >
      {p && (
        <input type="hidden" name="version" value={p.updatedAt.toISOString()} />
      )}
      <Field k="name" title="Producto" v={p?.name} />
      <Field
        k="price"
        title="Precio (S/)"
        type="number"
        min={0}
        step="0.01"
        v={p?.price.toString()}
      />
      <Field
        k="stock"
        title="Existencias"
        type="number"
        min={0}
        v={p?.stock ?? 0}
      />
      <Field
        k="lowStockAlert"
        title="Avisar al llegar a"
        type="number"
        min={0}
        v={p?.lowStockAlert ?? 3}
      />
      <Field
        k="imageUrl"
        title="Imagen (HTTPS)"
        type="url"
        optional
        v={p?.imageUrl}
      />
      <Toggle k="visible" on={p?.visible ?? true} yes="Publicado" no="Oculto" />
    </Edit>
  );
}

export default async function Inventory() {
  const { barbershopId } = await context(true);
  const rows = await prisma.product.findMany({
    where: { barbershopId },
    orderBy: { name: "asc" },
  });
  const low = rows.filter((p) => p.stock <= p.lowStockAlert);
  return (
    <>
      <h1>Inventario</h1>
      <div className="stats">
        <Stat title="Productos" value={rows.length} />
        <Stat title="Unidades" value={rows.reduce((n, p) => n + p.stock, 0)} />
        <Stat title="Por reponer" value={low.length} />
        <Stat
          title="Valor de venta"
          value={money(rows.reduce((n, p) => n + Number(p.price) * p.stock, 0))}
        />
      </div>
      {low.length > 0 && (
        <p className="stock-warning">
          <strong>Stock bajo</strong> {low.map((p) => p.name).join(", ")}
        </p>
      )}
      <details>
        <summary>Nuevo producto</summary>
        <ProductForm />
      </details>
      <p className="sub mb-4">
        Cada venta descuenta unidades y registra el ingreso en caja. Los pedidos
        por WhatsApp se registran aquí al cobrarlos.
      </p>
      {[...low, ...rows.filter((p) => p.stock > p.lowStockAlert)].map((p) => (
        <details id={"producto-" + p.id} key={p.id + p.updatedAt.toISOString()}>
          <summary>
            <b>{p.name}</b>
            <small>
              {money(p.price)} · {p.visible ? "Publicado" : "Oculto"}
            </small>
            <span
              className={
                p.stock <= p.lowStockAlert ? "badge PENDING" : "badge COMPLETED"
              }
            >
              {p.stock} uds. {p.stock <= p.lowStockAlert ? "· Reponer" : ""}
            </span>
          </summary>
          {p.stock > 0 && (
            <Edit
              action="sale"
              id={p.id}
              label="Registrar venta"
              ask={
                "¿Confirmas el cobro de " +
                p.name +
                " a " +
                money(p.price) +
                " por unidad?"
              }
            >
              <input
                type="hidden"
                name="version"
                value={p.updatedAt.toISOString()}
              />
              <Field
                k="quantity"
                type="number"
                title="Unidades a vender"
                v={1}
                min={1}
                max={p.stock}
              />
              <Method />
            </Edit>
          )}
          <h2>Editar ficha y reponer</h2>
          <ProductForm p={p} />
        </details>
      ))}
    </>
  );
}

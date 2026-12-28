import { describe, it, expect } from "vitest";
import { contacts, csvRows, phoneKey } from "../src/lib/customer-sheet";
describe("Importación de clientes", () => {
  it("respeta UTF-8, campos entre comillas, orden y teléfonos", () => {
    expect(
      contacts(
        csvRows('\uFEFFwhatsapp,nombre\r\n"+51 912-345-678","Ríos, Nicolás"'),
      ),
    ).toEqual([{ name: "Ríos, Nicolás", whatsapp: "+51912345678" }]);
    expect(phoneKey("+51 912345678")).toBe(phoneKey("912345678"));
  });
  it("rechaza fórmulas y datos incompletos", () => {
    for (const row of [
      "=1+1;987654321",
      "Juan;900",
      "Pedro;",
      "@uno;999999999",
    ])
      expect(() => contacts(csvRows("nombre;whatsapp\n" + row))).toThrow();
  });
  it("limita las filas y detecta comillas abiertas", () => {
    expect(() =>
      csvRows("nombre;whatsapp\n" + "A B;923456789\n".repeat(501)),
    ).toThrow();
    expect(() => csvRows('nombre,whatsapp\n"Ab,12345678')).toThrow();
  });
});

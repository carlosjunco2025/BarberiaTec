import { it, expect } from "vitest";
import { validPassword } from "../src/lib/password-policy.mjs";
it.each([
  "soloentexto123",
  "TodoEnLetras",
  "Corta1",
  "Á1" + "ñ".repeat(35),
  "A1" + "a".repeat(71),
])("rechaza %s", (s) => expect(validPassword(s)).toBe(false));
it("acepta mayúsculas Unicode y comprueba los límites reales", () => {
  expect(validPassword("Ñ" + "a".repeat(10) + "1")).toBe(true);
  expect(validPassword("A1" + "ñ".repeat(35))).toBe(true);
  expect(validPassword("A1" + "a".repeat(13), 16)).toBe(false);
  expect(validPassword("A1" + "a".repeat(14), 16)).toBe(true);
});

/** @param {string} value */
export function passwordChecks(value, minimum = 12) {
  return [
    [Array.from(value).length >= minimum, minimum + " caracteres como mínimo"],
    [/\p{Lu}/u.test(value), "Una mayúscula"],
    [/[0-9]/.test(value), "Un número"],
    [new TextEncoder().encode(value).length <= 72, "Máximo 72 bytes"],
  ].map(([ok, text]) => ({ ok: Boolean(ok), text: String(text) }));
}
/** @param {string} value */
export function validPassword(value, minimum = 12) {
  return passwordChecks(value, minimum).every((item) => item.ok);
}

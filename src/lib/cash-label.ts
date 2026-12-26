// Keep the appointment reference in storage for reconciliation only.
export function cashLabel(concept: string) {
  return concept.replace(/\s+·\s+c[a-z0-9]{24}\s*$/, "");
}

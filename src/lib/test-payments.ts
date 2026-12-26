export const providers = {
  taypi: { name: "TAYPI · QR", plan: true, qr: true },
  culqi: { name: "Culqi · Yape", plan: false, qr: false },
  demo: { name: "QR local", plan: false, qr: true },
} as const;
export const codes = Object.keys(providers) as (keyof typeof providers)[];
export type Provider = keyof typeof providers;
export const labels: Record<string, string> = {
  processing: "En proceso",
  failed: "Sin confirmar",
  completed: "Aprobado",
  pending: "Pendiente",
  expired: "Vencido",
  declined: "Rechazado",
  cancelled: "Cancelado",
};
export const sol = (n: number) => "S/ " + (n / 100).toFixed(2);
type Row = {
  status: string;
  cents: number;
  bps: number;
  refunded: number;
  reported: number | null;
};
export function amounts(p: Row) {
  const gross = p.status === "completed" ? p.cents : 0;
  const retained = gross - p.refunded;
  const fee = Math.round((retained * p.bps) / 10000);
  const net = retained - fee;
  const difference = p.reported === null ? null : p.reported - net;
  return { gross, retained, fee, net, difference };
}
export function summary(rows: Row[]) {
  return rows.reduce(
    (a, p) => {
      const r = amounts(p);
      a.gross += r.gross;
      a.refunds += p.refunded;
      a.fees += r.fee;
      a.net += r.net;
      if (p.status === "completed") {
        if (r.difference === null) a.pending++;
        else if (r.difference !== 0) a.conflicts++;
        else a.matched++;
      }
      return a;
    },
    {
      gross: 0,
      refunds: 0,
      fees: 0,
      net: 0,
      matched: 0,
      pending: 0,
      conflicts: 0,
    },
  );
}
export function forecast(active: number[], months: number) {
  const monthly = active.reduce((n, c) => n + c, 0);
  return { monthly, projected: monthly * months };
}

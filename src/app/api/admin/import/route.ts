import { requireAdmin } from "@/lib/admin";
import { quota } from "@/server/guard";
import { prisma } from "@/lib/prisma";
import { accessible, lockShop } from "@/server/saas";
import { contacts, phoneKey } from "@/lib/customer-sheet";
import { z } from "zod";
const schema = z
  .array(
    z
      .object({ name: z.string().max(100), whatsapp: z.string().max(20) })
      .strict(),
  )
  .min(1)
  .max(500);
export async function POST(req: Request) {
  const a = await requireAdmin();
  if (a?.role !== "OWNER") return Response.json({}, { status: 403 });
  const { barbershopId } = a;
  if (!(await quota("import:" + barbershopId, 12, 3600)))
    return Response.json({}, { status: 429 });
  const input = schema.safeParse(await req.json().catch(() => null));
  if (!input.success) return Response.json({}, { status: 400 });
  let rows;
  try {
    rows = contacts([
      ["nombre", "whatsapp"],
      ...input.data.map((r) => [r.name, r.whatsapp]),
    ]);
  } catch {
    return Response.json({}, { status: 400 });
  }
  const result = await prisma.$transaction(async (tx) => {
    await lockShop(tx, barbershopId);
    if (
      !accessible(await tx.subscription.findUnique({ where: { barbershopId } }))
    )
      return null;
    const existing = await tx.customer.findMany({
      where: { barbershopId },
      select: { whatsapp: true },
    });
    const seen = new Set(existing.map((c) => phoneKey(c.whatsapp)));
    const data = rows
      .filter((r) => {
        const k = phoneKey(r.whatsapp);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .map((r) => ({ ...r, barbershopId }));
    return data.length ? (await tx.customer.createMany({ data })).count : 0;
  });
  return result === null
    ? Response.json({}, { status: 403 })
    : Response.json({ added: result, skipped: rows.length - result });
}

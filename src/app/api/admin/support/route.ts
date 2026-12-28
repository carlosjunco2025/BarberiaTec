import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { requireAdmin } from "@/lib/admin";
import { quota } from "@/server/guard";
import { cleanPhoto } from "@/server/site-photo";
import { z } from "zod";
const schema = z.union([
  z
    .object({
      subject: z.string().trim().min(4).max(90),
      message: z.string().trim().min(10).max(1500),
      image: z.string().max(900000).optional(),
    })
    .strict(),
  z
    .object({
      id: z.string().max(40),
      reply: z.string().trim().min(3).max(1500),
    })
    .strict(),
]);
const fail = (status: number) => Response.json({ ok: false }, { status });
async function central() {
  const session = await auth();
  return (
    !!session?.user?.id &&
    !!(await prisma.user.findFirst({
      where: { id: session.user.id, role: "SUPER_ADMIN", barbershopId: null },
      select: { id: true },
    }))
  );
}
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id || id.length > 40) return fail(400);
  const user = await requireAdmin();
  const shopId =
    user && user.role !== "RECEPTION" ? user.barbershopId : undefined;
  if (!shopId && !(await central())) return fail(403);
  const item = await prisma.supportCase.findFirst({
    where: { id, ...(shopId ? { shopId } : {}) },
    select: { image: true },
  });
  if (!item?.image) return fail(404);
  return new Response(Buffer.from(item.image, "base64"), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
export async function POST(req: Request) {
  const body = schema.safeParse(await req.json().catch(() => null));
  if (!body.success) return fail(400);
  const d = body.data;
  if ("reply" in d) {
    if (!(await central())) return fail(403);
    const result = await prisma.supportCase.updateMany({
      where: { id: d.id, closed: false },
      data: { closed: true, reply: d.reply },
    });
    if (!result.count) return fail(409);
  } else {
    const a = await requireAdmin();
    if (!a || a.role === "RECEPTION") return fail(403);
    if (!(await quota("support:" + a.barbershopId, 10, 3600))) return fail(429);
    let image: string | undefined;
    try {
      if (d.image) image = (await cleanPhoto(d.image)).toString("base64");
    } catch {
      return fail(400);
    }
    await prisma.supportCase.create({
      data: {
        shopId: a.barbershopId,
        subject: d.subject,
        message: d.message,
        image,
      },
    });
  }
  return Response.json({ ok: true });
}

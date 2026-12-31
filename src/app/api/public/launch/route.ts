import { prisma } from "@/lib/prisma";
import { quota, readJson } from "@/server/guard";
import { localDateKey } from "@/lib/public-booking";
import { z } from "zod";
const schema = z.union([
  z.object({ event: z.enum(["visits", "demos", "errors"]) }).strict(),
  z
    .object({
      email: z.email().max(180),
      shop: z.string().trim().min(2).max(90),
    })
    .strict(),
]);
export async function POST(req: Request) {
  if (process.env.TRIMLY_PREVIEW === "on") return Response.json({ ok: true });
  const json = await readJson(req);
  if (!json.ok) return Response.json({}, { status: json.status });
  const body = schema.safeParse(json.value);
  if (!body.success) return Response.json({}, { status: 400 });
  const d = body.data;
  if ("event" in d) {
    if (
      !/bot|crawler|spider/i.test(req.headers.get("user-agent") || "") &&
      (await quota("launch:" + d.event, 600, 60))
    ) {
      const day = localDateKey(new Date());
      await prisma.launchDay.upsert({
        where: { day },
        create: { day, [d.event]: 1 },
        update: { [d.event]: { increment: 1 } },
      });
    }
  } else {
    if (
      !(await quota("sales:" + d.email.toLowerCase(), 1, 3600)) ||
      !(await quota("sales:total", 30, 300))
    )
      return Response.json({}, { status: 429 });
    await prisma.supportCase.create({
      data: { subject: d.shop, message: d.email },
    });
  }
  return Response.json({ ok: true });
}

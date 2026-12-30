import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import {
  snapshots,
  levelFor,
  planIssue,
  assetIds,
  getSite,
  photos,
  siteSchema,
  type Site,
} from "@/lib/site";
import { z } from "zod";
import { cleanPhoto } from "@/server/site-photo";
import { quota } from "@/server/guard";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { SITE_STORAGE_LIMIT } from "@/lib/site-storage";
import { recordPublicationEvent } from "@/server/publication-events";
import { lockShop } from "@/server/saas";
import { commitSiteAssets, queueRemovedSiteAssets, stageSiteAssets } from "@/server/site-assets";

const request = z.object({
  action: z.enum(["draft", "publish", "discard"]),
  version: z.number().int().nonnegative(),
  site: siteSchema.optional(),
});
const error = (error: string, status = 400) =>
  Response.json({ error }, { status });
class Conflict extends Error {}
export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth || auth.role === "RECEPTION")
    return error("Acceso restringido", 403);
  const id = auth.barbershopId;
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return error("Usa JSON", 415);
  const limit = 8 * 1024 * 1024;
  if (Number(req.headers.get("content-length")) > limit)
    return error("Guarda menos fotos a la vez", 413);
  if (!(await quota("design:" + id, 30, 60)))
    return error("Demasiados guardados. Espera un minuto.", 429);
  const reader = req.body?.getReader();
  if (!reader) return error("Faltan datos");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      return error("Guarda menos fotos a la vez", 413);
    }
    chunks.push(value);
  }
  const input = request.safeParse(
    await new Response(Buffer.concat(chunks)).json().catch(() => null),
  );
  if (!input.success)
    return error(
      "Revisa el campo " +
        input.error.issues[0].path.slice(1).join(" · ") +
        ". Comprueba los textos, imágenes y enlaces HTTPS.",
    );
  const { site, action, version } = input.data;
  if (!site && action !== "discard") return error("Falta el diseño");
  const uploads: { id: string; webp: string; barbershopId: string }[] = [];
  const converted = new Map<string, string>();
  async function convert(uri: string, logo = false) {
    if (!uri.startsWith("data:")) return uri;
    const prior = converted.get(uri);
    if (prior) return prior;
    const webp = await cleanPhoto(uri, logo);
    const key = randomUUID().replaceAll("-", "");
    uploads.push({ id: key, barbershopId: id, webp: webp.toString("base64") });
    converted.set(uri, "/api/fotos/" + key);
    return "/api/fotos/" + key;
  }
  try {
    if (site && action !== "discard") {
      site.logoUrl = await convert(site.logoUrl, true);
      for (const photo of photos(site))
        photo.image = await convert(photo.image);
      for (const [i, uri] of site.library.entries())
        site.library[i] = await convert(uri);
      site.library = [...new Set([...site.library, ...converted.values()])];
      if (site.library.length > 200)
        return error(
          "La biblioteca admite 200 imágenes. Quita las que ya no uses.",
        );
    }
  } catch {
    return error("Una imagen no es válida. Elige otra foto.");
  }
  let committed = false;
  try {
    const stored = await stageSiteAssets(uploads);
    const result = await prisma.$transaction(async (tx) => {
      await lockShop(tx, id);
      const shop = await tx.barbershop.findUniqueOrThrow({
        where: { id },
        include: {
          site: true,
          subscription: { select: { plan: { select: { name: true } } } },
        },
      });
      const current = getSite(shop, shop.site?.published);
      const next: Site = action === "discard" ? current : site!;
      const published = action === "publish" ? next : current;
      if (action !== "discard") {
        const issue = planIssue(next, levelFor(shop.subscription?.plan.name));
        if (issue) throw new Conflict(issue);
      }
      const previous = snapshots(shop.site?.published);
      const history =
        action === "publish"
          ? [
              { at: new Date().toISOString(), site: current },
              ...previous,
            ].slice(0, 5)
          : previous;
      const barbershopId = id;
      await tx.siteEdition.upsert({
        where: { barbershopId },
        update: {},
        create: { barbershopId },
      });
      const saved = await tx.siteEdition.updateMany({
        where: { barbershopId, version },
        data: {
          version: { increment: 1 },
          ...(action === "publish"
            ? { publishedRevision: { increment: 1 }, publishedAt: new Date() }
            : {}),
          draft: action === "draft" ? JSON.stringify(next) : null,
          published:
            action === "publish"
              ? JSON.stringify({ ...next, history })
              : undefined,
        },
      });
      if (!saved.count)
        throw new Conflict(
          "El diseño cambió en otra ventana. Recarga antes de guardar.",
        );
      await commitSiteAssets(tx, stored);
      const live = assetIds(published),
        keep = [
          ...new Set([
            ...live,
            ...assetIds(published, true),
            ...assetIds(next, true),
            ...history.flatMap((h) => assetIds(h.site, true)),
          ]),
        ];
      if (
        (await tx.siteAsset.count({
          where: { barbershopId, id: { in: keep } },
        })) !== keep.length
      )
        throw new Conflict(
          "Una foto ya no está disponible. Recarga el editor.",
        );
      const [usage] = await tx.$queryRaw<{ bytes: bigint }[]>`
        SELECT COALESCE(SUM(COALESCE("encodedBytes", length("webp"))),0)::bigint AS bytes FROM "SiteAsset"
        WHERE "barbershopId" = ${id} AND id = ANY(${keep}::text[])`;
      if (Number(usage.bytes) > SITE_STORAGE_LIMIT)
        throw new Conflict(
          "Límite de 64 MiB de almacenamiento, incluido el historial. Reduce las fotos antes de guardar.",
        );
      await queueRemovedSiteAssets(tx, barbershopId, keep);
      await tx.siteAsset.deleteMany({
        where: { barbershopId, id: { notIn: keep } },
      });
      await tx.siteAsset.updateMany({
        where: { barbershopId, id: { notIn: live }, published: true },
        data: { published: false },
      });
      await tx.siteAsset.updateMany({
        where: { barbershopId, id: { in: live } },
        data: { published: true },
      });
      if (action === "publish") {
        const { logoUrl, primaryColor, address, mapsUrl, instagram, facebook } =
          next;
        await tx.barbershop.update({
          where: { id },
          data: {
            primaryColor,
            logoUrl: logoUrl || null,
            address: address || null,
            mapsUrl: mapsUrl || null,
            instagram: instagram || null,
            facebook: facebook || null,
          },
        });
        await recordPublicationEvent(tx, id, "ok", (shop.site?.publishedRevision ?? 0) + 1);
      }
      return { slug: shop.slug, site: next, history, version: version + 1 };
    });
    committed = true;
    revalidatePath("/" + result.slug, "layout");
    return Response.json(result);
  } catch (e) {
    if (action === "publish" && !committed) {
      await recordPublicationEvent(prisma, id, e instanceof Conflict ? "conflict" : "failed").catch(() => undefined);
    }
    if (e instanceof Conflict) return error(e.message, 409);
    return error("No se pudo guardar. Vuelve a intentarlo.", 500);
  }
}

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { readAssetBytes } from "@/server/site-asset-store.mjs";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const info = await prisma.siteAsset.findUnique({
    where: { id },
    select: { barbershopId: true, published: true },
  });
  if (!info) return new Response(null, { status: 404 });
  if (!info.published) {
    const auth = await requireAdmin();
    if (
      !auth ||
      auth.role === "RECEPTION" ||
      auth.barbershopId !== info.barbershopId
    )
      return new Response(null, { status: 404 });
  }
  const asset = await prisma.siteAsset.findUnique({
    where: { id, published: info.published },
    select: { webp: true, storageProvider: true, storageKey: true },
  });
  if (!asset) return new Response(null, { status: 404 });
  let bytes: Buffer;
  try { bytes = await readAssetBytes(asset); }
  catch { return new Response(null, { status: 503 }); }
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": info.published
        ? "public, max-age=300"
        : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

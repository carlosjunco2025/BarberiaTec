import { prisma } from "@/lib/prisma";
import { version, allow } from "./access";
import { TOTP } from "otpauth";

export const loopback = () =>
  /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/.test(
    process.env.NEXTAUTH_URL || "",
  );
export async function quota(key: string, limit: number, seconds: number) {
  const hash = version(key);
  const bucket = Math.floor(Date.now() / (seconds * 1000));
  const [table] = await prisma.$queryRaw<
    { ok: boolean }[]
  >`SELECT to_regclass('"RequestQuota"') IS NOT NULL AS ok`;
  if (!table.ok) return loopback() && limit > 1 && allow(key);
  const entries = await prisma.$queryRaw<
    { hits: number }[]
  >`INSERT INTO "RequestQuota" ("key","bucket","hits","expires") VALUES (${hash},${bucket},1,NOW()+interval '2 days')
 ON CONFLICT ("key") DO UPDATE SET "hits"=CASE WHEN "RequestQuota"."bucket"=EXCLUDED."bucket" THEN "RequestQuota"."hits"+1 ELSE 1 END,
 "bucket"=EXCLUDED."bucket","expires"=EXCLUDED."expires" RETURNING "hits"`;
  if (Math.random() < 0.01)
    await prisma.$executeRaw`DELETE FROM "RequestQuota" WHERE expires<NOW()`;
  return entries[0].hits <= limit;
}
export async function centralFactor(id: string, code?: string) {
  const key = process.env.CENTRAL_TOTP_SECRET;
  if (!key) return loopback();
  if (!code || !/^\d{6}$/.test(code)) return false;
  const clock = Date.now();
  const totp = new TOTP({ secret: key, period: 30, digits: 6 });
  const drift = totp.validate({ token: code, timestamp: clock, window: 1 });
  if (drift === null) return false;
  const counter = Math.floor(clock / 30000) + drift;
  return quota("central:" + id + ":" + counter, 1, 86400 * 365 * 100);
}
/** Lee JSON con límite real de bytes incluso si falta Content-Length (chunked). */
export async function readJson<T = unknown>(
  req: Request,
  maxBytes = 32768,
): Promise<{ ok: true; value: T } | { ok: false; status: 400 | 413 }> {
  const reader = req.body?.getReader();
  if (!reader) return { ok: false, status: 400 };
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return { ok: false, status: 413 };
    }
    chunks.push(value);
  }
  if (!size) return { ok: false, status: 400 };
  try {
    return {
      ok: true,
      value: JSON.parse(Buffer.concat(chunks).toString("utf8")) as T,
    };
  } catch {
    return { ok: false, status: 400 };
  }
}
export function requestError(req: Request) {
  const origin = req.headers.get("origin");
  if (
    req.headers.get("sec-fetch-site") === "cross-site" ||
    (origin && origin !== new URL(process.env.NEXTAUTH_URL || req.url).origin)
  )
    return 403;
  const maxBytes =
    new URL(req.url).pathname === "/api/admin/diseno"
      ? 8 * 1024 * 1024
      : [
            "/api/barbero/ficha",
            "/api/admin/support",
            "/api/admin/prospect",
            "/api/admin/voucher",
          ].includes(new URL(req.url).pathname)
        ? 950000
        : new URL(req.url).pathname === "/api/admin/import"
          ? 240000
          : 32768;
  if (Number(req.headers.get("content-length")) > maxBytes) return 413;
  if (
    !/^application\/json(?:\s*;|$)/i.test(req.headers.get("content-type") || "")
  )
    return 415;
  return 0;
}

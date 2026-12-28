import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { TOTP } from "otpauth";
import { prisma } from "@/lib/prisma";
import { version } from "./access";

function key() {
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (!secret) throw Error("Configura la clave de la instalación");
  return createHash("sha256")
    .update("factor-v1:" + secret)
    .digest();
}
export function protect(id: string, secret: string) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(id));
  return Buffer.concat([
    iv,
    cipher.update(secret, "utf8"),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString("base64");
}
function open(id: string, box: string) {
  const raw = Buffer.from(box, "base64"),
    cipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
  cipher.setAAD(Buffer.from(id));
  cipher.setAuthTag(raw.subarray(-16));
  return Buffer.concat([
    cipher.update(raw.subarray(12, -16)),
    cipher.final(),
  ]).toString("utf8");
}
export function step(secret: string, token: string) {
  if (!/^\d{6}$/.test(token)) return -1;
  const timestamp = Date.now(),
    diff = new TOTP({ secret, period: 30, digits: 6 }).validate({
      token,
      timestamp,
      window: 1,
    });
  return diff === null ? -1 : Math.floor(timestamp / 30000) + diff;
}
export async function verify(id: string, code: string) {
  const f = await prisma.accountFactor.findUnique({ where: { userId: id } });
  if (!f) return false;
  if (/^[0-9a-f]{16}$/i.test(code)) {
    const hash = version(code.toLowerCase());
    if (!f.recovery.includes(hash)) return false;
    return (
      (
        await prisma.accountFactor.updateMany({
          where: {
            userId: id,
            encrypted: f.encrypted,
            recovery: { equals: f.recovery },
          },
          data: { recovery: f.recovery.filter((x) => x !== hash) },
        })
      ).count === 1
    );
  }
  const counter = step(open(id, f.encrypted), code);
  return (
    (
      await prisma.accountFactor.updateMany({
        where: {
          userId: id,
          encrypted: f.encrypted,
          lastStep: { lt: counter },
        },
        data: { lastStep: counter },
      })
    ).count === 1
  );
}
export function device(ua: string) {
  return [
    /Edg/.test(ua)
      ? "Edge"
      : /Firefox/.test(ua)
        ? "Firefox"
        : /Chrome/.test(ua)
          ? "Chrome"
          : /Safari/.test(ua)
            ? "Safari"
            : "Navegador",
    /Android/.test(ua)
      ? "Android"
      : /iPhone|iPad/.test(ua)
        ? "iOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Mac/.test(ua)
            ? "macOS"
            : /Linux/.test(ua)
              ? "Linux"
              : "Otro",
  ].join(" · ");
}
export async function record(
  userId: string,
  ua: string,
  failed = false,
  recovered = false,
) {
  const label = device(ua),
    now = Date.now();
  const known = await prisma.deviceAccess.findFirst({
    where: { userId, revoked: false, label },
    select: { id: true },
  });
  return prisma.deviceAccess.create({
    data: {
      userId,
      label,
      expires: new Date(now + (failed ? 0 : 28800000)),
      revoked: failed,
      alert: failed
        ? "Intento fallido"
        : recovered
          ? "Acceso con código de recuperación"
          : known
            ? null
            : "Nuevo navegador o sistema",
    },
  });
}

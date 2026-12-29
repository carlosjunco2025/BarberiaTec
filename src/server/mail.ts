import nodemailer from "nodemailer";
import { encode, decode } from "next-auth/jwt";
import { z } from "zod";
import { loopback } from "./guard";
import { version } from "./access";
import { prisma } from "@/lib/prisma";

export const preview = () =>
  loopback() && process.env.BT_MAIL_MODE === "preview";
export const mailOn = () =>
  preview() ||
  (!loopback() &&
    process.env.BT_MAIL_MODE === "smtp" &&
    !!process.env.SMTP_HOST &&
    !!process.env.SMTP_USER &&
    !!process.env.SMTP_PASSWORD &&
    !!process.env.SMTP_FROM);
export const registration = () =>
  process.env.TRIMLY_PREVIEW !== "on" &&
  process.env.SAAS_SIGNUP !== "off" &&
  (mailOn() || loopback());
export async function sendMail(to: string, subject: string, text: string) {
  if (!mailOn() || !z.string().email().safeParse(to).success) return false;
  const from = process.env.SMTP_FROM || "Trimly <local@example.invalid>";
  if (preview()) {
    const { writeFile, mkdir } = await import("node:fs/promises");
    const { randomUUID } = await import("node:crypto");
    const { resolve } = await import("node:path");
    const dir = resolve(".local-saas", "mail");
    await mkdir(dir, { recursive: true, mode: 0o700 });
    const transport = nodemailer.createTransport({
      streamTransport: true,
      buffer: true,
    });
    const r = await transport.sendMail({ to, from, subject, text });
    await writeFile(resolve(dir, randomUUID() + ".eml"), r.message, {
      mode: 0o600,
      flag: "wx",
    });
    return true;
  }
  const port = Number(process.env.SMTP_PORT || 465);
  const mail = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: true,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    connectionTimeout: 7000,
    socketTimeout: 10000,
    greetingTimeout: 7000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  await mail.sendMail({ from, to, subject, text });
  return true;
}
export async function sendCode(email: string, purpose: "signup" | "recovery") {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true, role: true },
  });
  if (purpose === "recovery" && (!user || user.role === "SUPER_ADMIN")) return;
  if (purpose === "signup" && user) return;
  const token = await encode({
    secret: process.env.NEXTAUTH_SECRET!,
    salt: user ? "barber-recovery-v1" : "bt-signup-v1",
    maxAge: 900,
    token: user
      ? { sub: user.id, version: version(user.passwordHash) }
      : { email },
  });
  await sendMail(
    email,
    user ? "Recuperar acceso a Trimly" : "Verifica tu correo de Trimly",
    "Pega este código en la pantalla donde lo solicitaste. Vence en 15 minutos. Si no lo pediste, ignora este mensaje.\n\n" +
      token +
      "\n",
  );
}
export async function verified(email: string, token?: string) {
  if (!token) return false;
  const payload = await decode({
    token,
    salt: "bt-signup-v1",
    secret: process.env.NEXTAUTH_SECRET!,
  }).catch(() => null);
  return payload?.email === email;
}

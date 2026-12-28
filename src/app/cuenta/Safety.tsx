import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Controls from "./Controls";
import "@/components/platform/pilot.css";
export default async function Safety() {
  const s = await auth();
  if (!s?.user.deviceId) return null;
  const userId = s.user.id,
    now = new Date();
  const [f, active, log] = await Promise.all([
    prisma.accountFactor.findUnique({
      where: { userId },
      select: { recovery: true },
    }),
    prisma.deviceAccess.findMany({
      where: { userId, revoked: false, expires: { gt: now } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.deviceAccess.findMany({
      where: { userId },
      take: 15,
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const map = (d: (typeof active)[number]) => ({
    id: d.id,
    label: d.label,
    date: d.createdAt.toLocaleString("es-PE", { timeZone: "America/Lima" }),
    alert: d.alert,
    current: d.id === s.user.deviceId,
  });
  return (
    <Controls
      central={s.user.role === "SUPER_ADMIN"}
      remaining={f?.recovery.length ?? -1}
      active={active.map(map)}
      log={log.map(map)}
    />
  );
}

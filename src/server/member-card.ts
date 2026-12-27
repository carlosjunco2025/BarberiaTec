import { encode, decode } from "next-auth/jwt";
const salt = "barberiatec.member.card.v1";
const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
export async function issueCard(id: string, barbershopId: string) {
  if (!secret) return null;
  return encode({
    secret,
    salt,
    maxAge: 7 * 86400,
    token: { pass: id, shop: barbershopId },
  });
}
export async function readCard(token: string, barbershopId: string) {
  if (!secret || typeof token !== "string" || token.length > 2048) return null;
  const result = await decode({ secret, salt, token }).catch(() => null);
  return result?.shop === barbershopId && typeof result.pass === "string"
    ? result.pass
    : null;
}

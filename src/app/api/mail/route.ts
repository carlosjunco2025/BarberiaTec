import { z } from "zod";
import { mailOn, sendCode, registration } from "@/server/mail";
import { quota } from "@/server/guard";
import { after } from "next/server";
export async function POST(req: Request) {
  if (!mailOn())
    return Response.json({ error: "Correo no configurado." }, { status: 503 });
  const input = z
    .object({
      email: z.string().trim().toLowerCase().email().max(200),
      purpose: z.enum(["signup", "recovery"]),
    })
    .safeParse(await req.json().catch(() => null));
  if (!input.success)
    return Response.json({ error: "Revisa el correo." }, { status: 400 });
  const { email, purpose } = input.data;
  if (purpose === "signup" && !registration())
    return Response.json({ error: "Alta cerrada." }, { status: 403 });
  if (
    !(await quota("mail:" + email, 3, 900)) ||
    !(await quota("mail:global", 40, 600))
  )
    return Response.json(
      { error: "Espera antes de solicitar otro código." },
      { status: 429 },
    );
  after(async () => {
    try {
      await sendCode(email, purpose);
    } catch {
      console.error("Entrega de código pendiente de revisión.");
    }
  });
  return Response.json({ ok: true }, { status: 202 });
}

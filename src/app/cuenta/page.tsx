import Safety from "./Safety";
import { auth } from "@/lib/auth";
import { Password } from "./password";
import { redirect } from "next/navigation";
import Link from "next/link";
export default async function Page() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return (
    <main className="max-w-xl mx-auto p-6 space-y-5">
      <Link
        href={
          session.user.role === "SUPER_ADMIN" && !session.user.barbershopId
            ? "/plataforma"
            : session.user.role === "BARBER"
              ? "/barbero"
              : "/admin"
        }
      >
        ← Volver
      </Link>
      <h1 className="text-3xl">Mi cuenta</h1>
      <Password />
      <Safety />
    </main>
  );
}

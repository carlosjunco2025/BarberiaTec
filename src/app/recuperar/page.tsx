import { Password } from "../cuenta/password";
import Link from "next/link";
export default function Page() {
  return (
    <main className="max-w-xl mx-auto p-6 space-y-5">
      <Link href="/login">← Volver</Link>
      <h1 className="text-3xl">Recuperar acceso</h1>
      <Password recover />
    </main>
  );
}

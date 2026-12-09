"use client";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await signIn("credentials", { email, password, redirect: false });
    if (res?.error) setError("Credenciales inválidas");
    else router.push("/admin");
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-4">
        <h1 className="text-2xl font-display text-[var(--accent)]">Iniciar sesión</h1>
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-3 rounded-lg bg-[var(--bg)] border border-[var(--border)]" required />
        <input type="password" placeholder="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-3 rounded-lg bg-[var(--bg)] border border-[var(--border)]" required />
        <button type="submit" className="w-full bg-[var(--accent)] text-black py-3 rounded-lg font-semibold">Entrar</button>
        <p className="text-[var(--muted)] text-xs">Demo: owner@donfilo.pe / Barber123!</p>
      </form>
    </div>
  );
}

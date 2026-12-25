"use client";
import Link from "next/link";
import { signIn, getSession } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [otp, setOtp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await signIn("credentials", {
      email,
      password,
      otp,
      redirect: false,
    });
    if (res?.error) setError("Credenciales inválidas");
    else {
      const user = (await getSession())?.user;
      router.push(
        user?.role === "SUPER_ADMIN" && !user.barbershopId
          ? "/plataforma"
          : user?.role === "BARBER"
            ? "/barbero"
            : user?.role === "OWNER" &&
                new URLSearchParams(window.location.search).get("alta") === "1"
              ? "/admin/inicio"
              : "/admin",
      );
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <form
        onSubmit={handleSubmit}
        className="card w-full max-w-sm p-6 space-y-4"
      >
        <p className="badge inline-block">Acceso</p>
        <h1 className="text-2xl font-display text-[var(--accent)]">
          Iniciar sesión
        </h1>
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input"
          required
        />
        <input
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="input"
          required
        />
        <details>
          <summary className="cursor-pointer text-sm">
            Código de administrador central
          </summary>
          <input
            placeholder="Código de 6 cifras"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            className="input"
            maxLength={6}
          />
        </details>
        <button type="submit" className="btn-primary w-full">
          Entrar
        </button>
        <Link className="block text-sm underline" href="/recuperar">
          Recuperar acceso
        </Link>
        <Link className="block text-sm text-[var(--accent)]" href="/">
          Ver planes y registrar barbería
        </Link>
      </form>
    </div>
  );
}

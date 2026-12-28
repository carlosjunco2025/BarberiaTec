"use client";
import Link from "next/link";
import { signIn, getSession } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [challenge, ask] = useState(false),
    [busy, wait] = useState(false);
  const [otp, setOtp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    wait(true);
    setError("");
    try {
      const res = await signIn("credentials", {
        email,
        password,
        otp,
        redirect: false,
      });
      if (res?.code === "factor") {
        ask(true);
        setOtp("");
        if (challenge) setError("Código incorrecto, vencido o ya utilizado.");
        return;
      }
      if (res?.error) setError("Credenciales inválidas");
      else {
        const user = (await getSession())?.user;
        router.push(
          user?.role === "SUPER_ADMIN" && !user.barbershopId
            ? "/plataforma"
            : user?.role === "BARBER"
              ? "/barbero"
              : user?.role === "OWNER" &&
                  new URLSearchParams(window.location.search).get("alta") ===
                    "1"
                ? "/admin/inicio"
                : "/admin",
        );
      }
    } catch {
      setError("Comprueba la conexión e inténtalo de nuevo.");
    } finally {
      wait(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <form
        onSubmit={handleSubmit}
        className="card w-full max-w-sm p-6 space-y-4"
        style={{
          borderTop: "3px solid var(--accent)",
          boxShadow: "0 25px 90px #0005",
        }}
      >
        <p className="text-xs tracking-[.2em] text-[var(--accent)]">
          BARBERIATEC / ACCESO
        </p>
        <h1 className="text-2xl font-display text-[var(--accent)]">
          {challenge ? "Verifica tu identidad" : "Iniciar sesión"}
        </h1>
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <input
          type="email"
          placeholder="Email"
          autoComplete="username"
          aria-label="Email"
          readOnly={challenge}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input"
          required
        />
        <input
          type="password"
          placeholder="Contraseña"
          autoComplete="current-password"
          aria-label="Contraseña"
          hidden={challenge}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="input"
          required
        />
        {challenge && (
          <>
            <label className="block text-sm">
              Código del autenticador o de recuperación
              <input
                autoFocus
                autoComplete="one-time-code"
                value={otp}
                onChange={(e) => setOtp(e.target.value.trim())}
                placeholder="Código de acceso"
                className="input mt-2"
                minLength={6}
                maxLength={16}
                required
              />
            </label>
            <button
              type="button"
              onClick={() => {
                ask(false);
                setOtp("");
                setError("");
              }}
            >
              ← Cambiar cuenta
            </button>
          </>
        )}
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? "Verificando…" : challenge ? "Verificar" : "Entrar"}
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

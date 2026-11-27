import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function getReturnPath(from) {
  const path = typeof from === "string" ? from : from?.pathname;
  return path && path.startsWith("/") && !path.startsWith("//") ? path : "/";
}

export function LoginPage() {
  const { login, loading: sessionLoading, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  if (sessionLoading) {
    return (
      <p className="py-12 text-center" role="status">
        Cargando tu sesión…
      </p>
    );
  }
  if (user && !sending) {
    return (
      <Navigate
        to={location.state?.from ? getReturnPath(location.state.from) : "/perfil"}
        replace
      />
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSending(true);
    try {
      await login({ email, password });
      navigate(getReturnPath(location.state?.from), { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="mx-auto max-w-lg rounded-xl border border-brand-borde bg-white p-6 shadow-soft md:p-10">
      <p className="text-sm font-medium uppercase tracking-[0.08em] text-brand-siena">Tu cuenta</p>
      <h1 className="mt-2 font-display text-3xl uppercase tracking-[0.1em]">Iniciar sesión</h1>
      {location.state?.message ? (
        <p className="mt-4 rounded bg-brand-alabastro p-3" role="status">
          {location.state.message}
        </p>
      ) : null}
      <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
        <div>
          <label className="mb-1 block font-medium" htmlFor="login-email">
            Email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded border border-brand-borde px-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-siena"
          />
        </div>
        <div>
          <label className="mb-1 block font-medium" htmlFor="login-password">
            Contraseña
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded border border-brand-borde px-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-siena"
          />
        </div>
        {error ? (
          <p className="rounded bg-red-50 p-3 text-red-800" role="alert" aria-live="polite">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={sending}
          className="w-full rounded bg-brand-siena px-5 py-3 font-medium uppercase tracking-[0.08em] text-brand-alabastro disabled:opacity-60"
        >
          {sending ? "Ingresando…" : "Ingresar"}
        </button>
      </form>
      <p className="mt-5 text-sm">
        ¿Todavía no tenés cuenta?{" "}
        <Link
          className="text-brand-siena underline"
          to="/registro"
          state={{ from: location.state?.from }}
        >
          Registrate
        </Link>
      </p>
    </section>
  );
}

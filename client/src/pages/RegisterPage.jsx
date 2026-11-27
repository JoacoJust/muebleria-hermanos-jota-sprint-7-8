import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function RegisterPage() {
  const { register, loading: sessionLoading, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ nombre: "", email: "", password: "", confirmPassword: "" });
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
    return <Navigate to="/perfil" replace />;
  }

  function handleChange(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (form.password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }

    setSending(true);
    try {
      await register({ nombre: form.nombre, email: form.email, password: form.password });
      const returnPath = location.state?.from?.pathname;
      navigate(
        returnPath && returnPath.startsWith("/") && !returnPath.startsWith("//") ? returnPath : "/",
        { replace: true },
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="mx-auto max-w-lg rounded-xl border border-brand-borde bg-white p-6 shadow-soft md:p-10">
      <p className="text-sm font-medium uppercase tracking-[0.08em] text-brand-siena">
        Bienvenido a casa
      </p>
      <h1 className="mt-2 font-display text-3xl uppercase tracking-[0.1em]">Crear cuenta</h1>
      <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
        <div>
          <label className="mb-1 block font-medium" htmlFor="register-name">
            Nombre
          </label>
          <input
            id="register-name"
            name="nombre"
            autoComplete="name"
            required
            maxLength={100}
            value={form.nombre}
            onChange={handleChange}
            className="w-full rounded border border-brand-borde px-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-siena"
          />
        </div>
        <div>
          <label className="mb-1 block font-medium" htmlFor="register-email">
            Email
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={handleChange}
            className="w-full rounded border border-brand-borde px-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-siena"
          />
        </div>
        <div>
          <label className="mb-1 block font-medium" htmlFor="register-password">
            Contraseña
          </label>
          <input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
            value={form.password}
            onChange={handleChange}
            className="w-full rounded border border-brand-borde px-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-siena"
          />
        </div>
        <div>
          <label className="mb-1 block font-medium" htmlFor="register-confirm-password">
            Confirmar contraseña
          </label>
          <input
            id="register-confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            value={form.confirmPassword}
            onChange={handleChange}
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
          {sending ? "Creando cuenta…" : "Crear cuenta"}
        </button>
      </form>
      <p className="mt-5 text-sm">
        ¿Ya tenés cuenta?{" "}
        <Link className="text-brand-siena underline" to="/login">
          Iniciá sesión
        </Link>
      </p>
    </section>
  );
}

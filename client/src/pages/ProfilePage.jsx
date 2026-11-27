import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <section className="mx-auto max-w-2xl">
      <p className="text-sm font-medium uppercase tracking-[0.08em] text-brand-siena">Tu cuenta</p>
      <h1 className="mt-2 font-display text-3xl uppercase tracking-[0.1em]">Mi perfil</h1>
      <dl className="mt-6 divide-y divide-brand-borde rounded-lg border border-brand-borde bg-white px-5">
        <div className="py-4">
          <dt className="text-sm text-brand-muted">Nombre</dt>
          <dd className="font-medium">{user.nombre}</dd>
        </div>
        <div className="py-4">
          <dt className="text-sm text-brand-muted">Email</dt>
          <dd className="font-medium">{user.email}</dd>
        </div>
      </dl>
      <button
        type="button"
        onClick={handleLogout}
        className="mt-6 rounded border border-brand-siena px-5 py-3 font-medium uppercase tracking-[0.08em] text-brand-siena hover:bg-brand-siena hover:text-white"
      >
        Cerrar sesión
      </button>
    </section>
  );
}

import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button } from "./ui/Button";

export function AdminRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <p className="py-12 text-center" role="status">
        Cargando tu sesión…
      </p>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (user.role !== "admin") {
    return (
      <section className="mx-auto max-w-2xl py-16 text-center">
        <h1 className="font-display text-3xl uppercase tracking-[0.1em]">Acceso denegado</h1>
        <p className="mt-4 text-brand-muted">
          Esta sección es sólo para administradores. Si necesitás acceder, contactá al equipo.
        </p>
        <Button className="mt-6" to="/">
          Volver a la tienda
        </Button>
      </section>
    );
  }

  return <Outlet />;
}

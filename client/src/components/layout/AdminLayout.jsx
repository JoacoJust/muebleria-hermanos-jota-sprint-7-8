import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const links = [
  { to: "/admin", label: "Resumen", end: true },
  { to: "/admin/productos", label: "Productos" },
  { to: "/admin/usuarios", label: "Usuarios" },
  { to: "/admin/ventas", label: "Ventas" },
];

export function AdminLayout() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-brand-alabastro text-brand-texto">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-white focus:px-4 focus:py-2"
      >
        Saltar al contenido
      </a>

      <header className="border-b border-brand-borde bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <Link
            to="/admin"
            className="font-display text-xl uppercase tracking-[0.1em] text-brand-siena"
          >
            Panel Hermanos Jota
          </Link>
          <div className="flex items-center gap-6">
            {user ? <span className="text-sm text-brand-muted">Hola, {user.nombre}</span> : null}
            <Link
              to="/"
              className="font-sans text-sm font-medium uppercase tracking-[0.08em] text-brand-siena hover:underline"
            >
              Volver a la tienda
            </Link>
          </div>
        </div>
        <nav className="mx-auto max-w-7xl px-4" aria-label="Administración">
          <ul className="flex flex-wrap gap-6">
            {links.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    `block border-b-2 py-3 font-sans text-sm font-medium uppercase tracking-[0.08em] transition-colors ${
                      isActive
                        ? "border-brand-siena text-brand-siena"
                        : "border-transparent text-brand-texto hover:border-brand-salvia hover:text-brand-siena"
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main id="contenido" className="mx-auto max-w-7xl px-4 py-10">
        <Outlet />
      </main>
    </div>
  );
}

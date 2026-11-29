import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, ShoppingBag, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

const links = [
  { to: "/", label: "Inicio" },
  { to: "/productos", label: "Catálogo" },
  { to: "/contacto", label: "Contacto" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, loading, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    setOpen(false);
    navigate("/", { replace: true });
  }

  return (
    <header className="sticky top-0 z-50 border-b border-brand-borde bg-brand-alabastro/95 backdrop-blur-sm shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
        <Link
          to="/"
          className="flex items-center gap-3 transition-transform duration-200 hover:scale-105"
        >
          <img
            src="/logo.svg"
            alt="Hermanos Jota"
            width="140"
            height="140"
            className="h-auto w-[140px] min-w-[120px]"
          />
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Principal">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `font-sans text-sm font-medium uppercase tracking-[0.08em] transition-colors duration-200 ${
                  isActive
                    ? "text-brand-siena border-b-2 border-brand-siena pb-1"
                    : "text-brand-texto hover:text-brand-siena hover:border-b-2 hover:border-brand-salvia pb-1"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          {!loading && user ? (
            <>
              <span className="text-sm text-brand-muted">Hola, {user.nombre}</span>
              <NavLink
                to="/perfil"
                className="font-sans text-sm font-medium uppercase tracking-[0.08em] text-brand-texto hover:text-brand-siena"
              >
                Mi perfil
              </NavLink>
              <NavLink
                to="/mis-pedidos"
                className="font-sans text-sm font-medium uppercase tracking-[0.08em] text-brand-texto hover:text-brand-siena"
              >
                Mis pedidos
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="font-sans text-sm font-medium uppercase tracking-[0.08em] text-brand-texto hover:text-brand-siena"
              >
                Cerrar sesión
              </button>
            </>
          ) : null}
          {!loading && !user ? (
            <>
              <NavLink
                to="/login"
                className="font-sans text-sm font-medium uppercase tracking-[0.08em] text-brand-texto hover:text-brand-siena"
              >
                Iniciar sesión
              </NavLink>
              <NavLink
                to="/registro"
                className="font-sans text-sm font-medium uppercase tracking-[0.08em] text-brand-texto hover:text-brand-siena"
              >
                Registrarse
              </NavLink>
            </>
          ) : null}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/carrito"
            className="relative rounded-full p-2 text-brand-texto transition-all duration-200 hover:bg-brand-salvia/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-siena"
            aria-label={`Carrito, ${itemCount} productos`}
          >
            <ShoppingBag
              aria-hidden="true"
              className="transition-transform duration-200 hover:scale-110"
            />
            {itemCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-siena text-xs font-semibold text-brand-alabastro transition-transform duration-200 hover:scale-110">
                {itemCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            className="rounded-full p-2 transition-all duration-200 hover:bg-brand-salvia/20 md:hidden"
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {open ? (
        <nav
          id="menu-movil"
          className="flex flex-col gap-3 border-t border-brand-borde bg-brand-alabastro px-4 py-4 md:hidden"
        >
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setOpen(false)}
              className="font-medium uppercase tracking-[0.08em] text-brand-texto transition-colors duration-200 hover:text-brand-siena"
            >
              {link.label}
            </NavLink>
          ))}
          {!loading && user ? (
            <>
              <span className="text-sm text-brand-muted">Hola, {user.nombre}</span>
              <NavLink
                to="/perfil"
                onClick={() => setOpen(false)}
                className="font-medium uppercase tracking-[0.08em] text-brand-texto"
              >
                Mi perfil
              </NavLink>
              <NavLink
                to="/mis-pedidos"
                onClick={() => setOpen(false)}
                className="font-medium uppercase tracking-[0.08em] text-brand-texto"
              >
                Mis pedidos
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="self-start font-medium uppercase tracking-[0.08em] text-brand-texto"
              >
                Cerrar sesión
              </button>
            </>
          ) : null}
          {!loading && !user ? (
            <>
              <NavLink
                to="/login"
                onClick={() => setOpen(false)}
                className="font-medium uppercase tracking-[0.08em] text-brand-texto"
              >
                Iniciar sesión
              </NavLink>
              <NavLink
                to="/registro"
                onClick={() => setOpen(false)}
                className="font-medium uppercase tracking-[0.08em] text-brand-texto"
              >
                Registrarse
              </NavLink>
            </>
          ) : null}
        </nav>
      ) : null}
    </header>
  );
}

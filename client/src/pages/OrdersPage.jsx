import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";
import { formatCurrency, imageUrl } from "../utils/format";

export function OrdersPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      try {
        const payload = await apiRequest("/api/orders/mine");
        if (active) {
          setOrders(payload.data);
        }
      } catch (requestError) {
        if (requestError.status === 401) {
          logout();
          navigate("/login", { replace: true, state: { from: { pathname: "/mis-pedidos" } } });
          return;
        }
        if (active) {
          setError(requestError.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadOrders();
    return () => {
      active = false;
    };
  }, [logout, navigate]);

  return (
    <section className="mx-auto max-w-3xl">
      <p className="text-sm font-medium uppercase tracking-[0.08em] text-brand-siena">
        Compras y entregas
      </p>
      <h1 className="mt-2 font-display text-3xl uppercase tracking-[0.1em]">Mis pedidos</h1>
      {loading ? (
        <p className="py-8" role="status">
          Cargando tus pedidos…
        </p>
      ) : null}
      {error ? (
        <p className="mt-6 rounded bg-red-50 p-4 text-red-800" role="alert">
          {error}
        </p>
      ) : null}
      {!loading && !error && orders.length === 0 ? (
        <div className="mt-6 rounded-lg border border-brand-borde bg-white p-8 text-center">
          <p>Todavía no hiciste ningún pedido.</p>
          <Link className="mt-4 inline-block text-brand-siena underline" to="/productos">
            Explorá el catálogo
          </Link>
        </div>
      ) : null}
      <div className="mt-6 space-y-5">
        {orders.map((order) => (
          <article key={order._id} className="rounded-lg border border-brand-borde bg-white p-5">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-borde pb-3">
              <div>
                <h2 className="font-display text-xl">
                  Pedido #{order._id.slice(-8).toUpperCase()}
                </h2>
                <p className="text-sm text-brand-muted">
                  {new Date(order.createdAt).toLocaleDateString("es-AR", { dateStyle: "long" })}
                </p>
              </div>
              <span className="rounded bg-brand-alabastro px-3 py-1 text-sm capitalize">
                {order.estado}
              </span>
            </header>
            <ul className="divide-y divide-brand-borde">
              {order.items.map((item) => (
                <li key={item.productId} className="flex items-center gap-3 py-3">
                  <img
                    src={imageUrl(item.imagen)}
                    alt=""
                    width="56"
                    height="48"
                    className="h-12 w-14 rounded object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    {item.cantidad} × {item.nombre}
                  </span>
                  <span className="whitespace-nowrap">
                    {formatCurrency(item.precio * item.cantidad)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-right font-semibold">Total: {formatCurrency(order.total)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

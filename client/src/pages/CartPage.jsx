import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CartView } from "../components/cart/CartView";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { apiRequest } from "../services/api";

export function CartPage() {
  const { items, subtotal, shipping, total, updateQuantity, removeFromCart, clearCart } = useCart();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");

  async function handleCheckout() {
    if (!user) {
      navigate("/login", {
        state: {
          from: { pathname: "/carrito" },
          message: "Iniciá sesión para finalizar tu compra",
        },
      });
      return;
    }

    setSending(true);
    setError("");
    setConfirmation("");
    try {
      const payload = await apiRequest("/api/orders", {
        method: "POST",
        body: { items: items.map((item) => ({ product: item.id, cantidad: item.cantidad })) },
      });
      clearCart();
      setConfirmation(payload.data.order._id);
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate("/login", {
          state: {
            from: { pathname: "/carrito" },
            message: "Tu sesión venció. Iniciá sesión para finalizar tu compra",
          },
        });
        return;
      }
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section>
      <h1 className="mb-8 font-display text-4xl uppercase tracking-[0.1em]">Carrito</h1>
      {confirmation ? (
        <div
          className="mb-6 rounded border border-brand-salvia bg-white p-4"
          role="status"
          aria-live="polite"
        >
          <p>¡Gracias por tu compra! Tu pedido quedó registrado.</p>
          <p className="mt-1 text-sm text-brand-muted">Número de pedido: {confirmation}</p>
          <Link className="mt-2 inline-block text-brand-siena underline" to="/mis-pedidos">
            Ver mis pedidos
          </Link>
        </div>
      ) : null}
      {error ? (
        <p className="mb-6 rounded bg-red-50 p-4 text-red-800" role="alert" aria-live="polite">
          {error}
        </p>
      ) : null}
      <CartView
        items={items}
        subtotal={subtotal}
        shipping={shipping}
        total={total}
        onUpdate={updateQuantity}
        onRemove={removeFromCart}
        onClear={clearCart}
      />
      {items.length > 0 ? (
        <div className="mt-6 flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={handleCheckout}
            disabled={sending}
            className="rounded bg-brand-siena px-6 py-3 font-medium uppercase tracking-[0.08em] text-brand-alabastro disabled:opacity-60"
          >
            {sending ? "Procesando compra…" : "Finalizar compra"}
          </button>
          {!user ? (
            <p className="text-sm text-brand-muted">
              Vas a iniciar sesión para completar la compra.
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

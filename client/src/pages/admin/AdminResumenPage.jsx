import { useEffect, useState } from "react";
import { fetchAdminResumen } from "../../services/adminApi";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { Spinner } from "../../components/ui/Spinner";
import { formatCurrency } from "../../utils/format";

const tarjetas = [
  { clave: "totalUsuarios", etiqueta: "Usuarios" },
  { clave: "totalProductos", etiqueta: "Productos" },
  { clave: "totalPedidos", etiqueta: "Pedidos totales" },
  { clave: "pedidosPendientes", etiqueta: "Pedidos pendientes" },
  { clave: "pedidosConfirmados", etiqueta: "Pedidos confirmados" },
  { clave: "ingresosTotales", etiqueta: "Ingresos totales", moneda: true },
];

export function AdminResumenPage() {
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const payload = await fetchAdminResumen({ signal: controller.signal });
        if (!cancelled) {
          setResumen(payload.data || {});
        }
      } catch (requestError) {
        if (requestError.name === "AbortError") {
          return;
        }
        if (!cancelled) {
          setError(requestError.message || "No pudimos cargar el resumen");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [reloadKey]);

  return (
    <section>
      <p className="text-sm font-medium uppercase tracking-[0.08em] text-brand-siena">
        Administración
      </p>
      <h1 className="mt-2 font-display text-3xl uppercase tracking-[0.1em]">Resumen</h1>

      {loading ? <Spinner label="Cargando resumen" /> : null}
      {error ? (
        <div className="mt-6">
          <ErrorMessage message={error} onRetry={() => setReloadKey((value) => value + 1)} />
        </div>
      ) : null}

      {!loading && !error && resumen ? (
        <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tarjetas.map((tarjeta) => (
            <div
              key={tarjeta.clave}
              className="rounded-lg border border-brand-borde bg-white p-6 shadow-soft"
            >
              <dt className="font-sans text-sm font-medium uppercase tracking-[0.08em] text-brand-muted">
                {tarjeta.etiqueta}
              </dt>
              <dd className="mt-2 font-display text-3xl text-brand-texto">
                {tarjeta.moneda
                  ? formatCurrency(resumen[tarjeta.clave] ?? 0)
                  : (resumen[tarjeta.clave] ?? 0)}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}

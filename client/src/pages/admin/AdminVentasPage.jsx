import { useEffect, useState } from "react";
import { fetchAdminVentas } from "../../services/adminApi";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { Spinner } from "../../components/ui/Spinner";
import { formatCurrency } from "../../utils/format";

const LIMIT = 20;
const ESTADOS = ["pendiente", "pagado", "enviado", "entregado", "cancelado"];

function nombreUsuario(usuario) {
  if (!usuario) {
    return "-";
  }
  if (typeof usuario === "object") {
    return usuario.nombre || usuario.email || usuario.id || "-";
  }
  return usuario;
}

export function AdminVentasPage() {
  const [ventas, setVentas] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [estado, setEstado] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const payload = await fetchAdminVentas(
          { page, limit: LIMIT, estado },
          { signal: controller.signal },
        );
        if (!cancelled) {
          setVentas(payload.data || []);
          setTotal(payload.pagination?.total ?? 0);
        }
      } catch (requestError) {
        if (requestError.name === "AbortError") {
          return;
        }
        if (!cancelled) {
          setError(requestError.message || "No pudimos cargar las ventas");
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
  }, [page, estado]);

  function handleEstado(event) {
    setPage(1);
    setEstado(event.target.value);
  }

  return (
    <section>
      <p className="text-sm font-medium uppercase tracking-[0.08em] text-brand-siena">
        Administración
      </p>
      <h1 className="mt-2 font-display text-3xl uppercase tracking-[0.1em]">Ventas</h1>

      <div className="mt-8 max-w-xs">
        <label htmlFor="filtro-estado" className="block text-sm font-medium">
          Filtrar por estado
        </label>
        <select
          id="filtro-estado"
          value={estado}
          onChange={handleEstado}
          className="mt-1 w-full rounded-md border border-brand-borde bg-white px-3 py-2"
        >
          <option value="">Todos</option>
          {ESTADOS.map((opcion) => (
            <option key={opcion} value={opcion}>
              {opcion}
            </option>
          ))}
        </select>
      </div>

      {loading ? <Spinner label="Cargando ventas" /> : null}
      {error ? (
        <div className="mt-6">
          <ErrorMessage message={error} />
        </div>
      ) : null}

      {!loading && !error && ventas.length === 0 ? (
        <div className="mt-8">
          <EmptyState title="No hay ventas">Probá con otro filtro.</EmptyState>
        </div>
      ) : null}

      {!loading && !error && ventas.length > 0 ? (
        <div className="mt-8 overflow-x-auto rounded-lg border border-brand-borde bg-white">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-brand-borde bg-brand-alabastro/60">
              <tr>
                <th scope="col" className="px-4 py-3">
                  ID
                </th>
                <th scope="col" className="px-4 py-3">
                  Usuario
                </th>
                <th scope="col" className="px-4 py-3">
                  Ítems
                </th>
                <th scope="col" className="px-4 py-3">
                  Subtotal
                </th>
                <th scope="col" className="px-4 py-3">
                  Envío
                </th>
                <th scope="col" className="px-4 py-3">
                  Total
                </th>
                <th scope="col" className="px-4 py-3">
                  Estado
                </th>
                <th scope="col" className="px-4 py-3">
                  Fecha
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-borde">
              {ventas.map((venta) => (
                <tr key={venta.id}>
                  <td className="px-4 py-3">{venta.id}</td>
                  <td className="px-4 py-3">{nombreUsuario(venta.usuario)}</td>
                  <td className="px-4 py-3">{venta.items?.length ?? 0}</td>
                  <td className="px-4 py-3">{formatCurrency(venta.subtotal)}</td>
                  <td className="px-4 py-3">{formatCurrency(venta.envio)}</td>
                  <td className="px-4 py-3">{formatCurrency(venta.total)}</td>
                  <td className="px-4 py-3 capitalize">{venta.estado}</td>
                  <td className="px-4 py-3">
                    {new Date(venta.createdAt).toLocaleDateString("es-AR")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {!loading && !error && total > LIMIT ? (
        <div className="mt-6 flex items-center gap-4">
          <Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
            Anterior
          </Button>
          <span className="text-sm text-brand-muted">
            Página {page} de {Math.ceil(total / LIMIT)}
          </span>
          <Button
            variant="outline"
            disabled={page >= Math.ceil(total / LIMIT)}
            onClick={() => setPage(page + 1)}
          >
            Siguiente
          </Button>
        </div>
      ) : null}
    </section>
  );
}

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { fetchAdminVentas, updateAdminVentaEstado } from "../../services/adminApi";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { Spinner } from "../../components/ui/Spinner";
import { formatCurrency } from "../../utils/format";

const LIMIT = 20;
const ESTADOS = ["pendiente", "pagado", "enviado", "entregado", "cancelado"];
const TRANSICIONES = {
  pendiente: ["pagado", "cancelado"],
  pagado: ["enviado", "cancelado"],
  enviado: ["entregado"],
  entregado: [],
  cancelado: [],
};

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
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [cambiandoId, setCambiandoId] = useState(null);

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

  async function handleCambiarEstado(venta, estadoNuevo) {
    if (cambiandoId === venta.id) {
      return;
    }

    const opciones = TRANSICIONES[venta.estado] || [];
    if (!estadoNuevo || !opciones.includes(estadoNuevo)) {
      return;
    }

    setCambiandoId(venta.id);
    setNotice("");
    setActionError("");

    try {
      await updateAdminVentaEstado(venta.id, estadoNuevo);
      flushSync(() => {
        setVentas((previas) =>
          previas.map((item) => (item.id === venta.id ? { ...item, estado: estadoNuevo } : item)),
        );
        setNotice(`Estado de la venta actualizado a ${estadoNuevo}.`);
        setCambiandoId(null);
      });
    } catch (requestError) {
      setActionError(requestError.message || "No se pudo actualizar el estado de la venta.");
    } finally {
      setCambiandoId(null);
    }
  }

  return (
    <section>
      <p className="text-sm font-medium uppercase tracking-[0.08em] text-brand-siena">
        Administración
      </p>
      <h1 className="mt-2 font-display text-3xl uppercase tracking-[0.1em]">Ventas</h1>

      {notice ? (
        <p
          role="status"
          className="mt-4 rounded border border-brand-borde bg-white px-3 py-2 text-sm"
        >
          {notice}
        </p>
      ) : null}
      {actionError ? (
        <p
          role="alert"
          className="mt-4 rounded border border-brand-rosa bg-white px-3 py-2 text-sm text-brand-rosa"
        >
          {actionError}
        </p>
      ) : null}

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
                  <td className="px-4 py-3">
                    <span className="capitalize">{venta.estado}</span>
                    {(TRANSICIONES[venta.estado] || []).length > 0 ? (
                      <div className="mt-2">
                        <select
                          aria-label={`Cambiar estado de la venta ${venta.id}`}
                          value=""
                          disabled={cambiandoId === venta.id}
                          onChange={(event) => handleCambiarEstado(venta, event.target.value)}
                          className="rounded-md border border-brand-borde bg-white px-2 py-1 text-sm"
                        >
                          <option value="">Seleccionar estado...</option>
                          {(TRANSICIONES[venta.estado] || []).map((opcion) => (
                            <option key={opcion} value={opcion}>
                              {opcion}
                            </option>
                          ))}
                        </select>
                        {cambiandoId === venta.id ? (
                          <span className="ml-2 text-xs text-brand-muted">Guardando...</span>
                        ) : null}
                      </div>
                    ) : null}
                  </td>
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

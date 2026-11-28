import { useEffect, useState } from "react";
import { fetchAdminUsuarios } from "../../services/adminApi";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { Spinner } from "../../components/ui/Spinner";

const LIMIT = 20;

export function AdminUsuariosPage() {
  const [usuarios, setUsuarios] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const payload = await fetchAdminUsuarios(
          { page, limit: LIMIT, q: busqueda },
          { signal: controller.signal },
        );
        if (!cancelled) {
          setUsuarios(payload.data || []);
          setTotal(payload.pagination?.total ?? 0);
        }
      } catch (requestError) {
        if (requestError.name === "AbortError") {
          return;
        }
        if (!cancelled) {
          setError(requestError.message || "No pudimos cargar los usuarios");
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
  }, [page, busqueda]);

  function handleBuscar(event) {
    event.preventDefault();
    setPage(1);
    setBusqueda(q.trim());
  }

  return (
    <section>
      <p className="text-sm font-medium uppercase tracking-[0.08em] text-brand-siena">
        Administración
      </p>
      <h1 className="mt-2 font-display text-3xl uppercase tracking-[0.1em]">Usuarios</h1>

      <form onSubmit={handleBuscar} className="mt-8 flex max-w-xl flex-wrap gap-3">
        <label htmlFor="buscar-usuario" className="sr-only">
          Buscar por nombre o email
        </label>
        <input
          id="buscar-usuario"
          type="search"
          placeholder="Buscar por nombre o email"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          className="min-w-[240px] flex-1 rounded-md border border-brand-borde bg-white px-3 py-2"
        />
        <Button type="submit">Buscar</Button>
      </form>

      {loading ? <Spinner label="Cargando usuarios" /> : null}
      {error ? (
        <div className="mt-6">
          <ErrorMessage message={error} />
        </div>
      ) : null}

      {!loading && !error && usuarios.length === 0 ? (
        <div className="mt-8">
          <EmptyState title="No hay usuarios">Probá con otra búsqueda.</EmptyState>
        </div>
      ) : null}

      {!loading && !error && usuarios.length > 0 ? (
        <div className="mt-8 overflow-x-auto rounded-lg border border-brand-borde bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-brand-borde bg-brand-alabastro/60">
              <tr>
                <th scope="col" className="px-4 py-3">
                  ID
                </th>
                <th scope="col" className="px-4 py-3">
                  Nombre
                </th>
                <th scope="col" className="px-4 py-3">
                  Email
                </th>
                <th scope="col" className="px-4 py-3">
                  Rol
                </th>
                <th scope="col" className="px-4 py-3">
                  Creado
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-borde">
              {usuarios.map((usuario) => (
                <tr key={usuario.id}>
                  <td className="px-4 py-3">{usuario.id}</td>
                  <td className="px-4 py-3">{usuario.nombre}</td>
                  <td className="px-4 py-3">{usuario.email}</td>
                  <td className="px-4 py-3 capitalize">{usuario.role}</td>
                  <td className="px-4 py-3">
                    {new Date(usuario.createdAt).toLocaleDateString("es-AR")}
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

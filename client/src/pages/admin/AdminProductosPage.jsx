import { useEffect, useState } from "react";
import {
  createAdminProducto,
  deactivateAdminProducto,
  fetchAdminProductos,
  updateAdminProducto,
  updateAdminStock,
} from "../../services/adminApi";
import { ProductoForm } from "../../components/admin/ProductoForm";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { Spinner } from "../../components/ui/Spinner";
import { formatCurrency } from "../../utils/format";

export function AdminProductosPage() {
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [formState, setFormState] = useState(null);
  const [stockProducto, setStockProducto] = useState(null);
  const [cantidadStock, setCantidadStock] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const payload = await fetchAdminProductos({ signal: controller.signal });
        if (!cancelled) {
          setProductos(payload.data || []);
        }
      } catch (requestError) {
        if (requestError.name === "AbortError") {
          return;
        }
        if (!cancelled) {
          setError(requestError.message || "No pudimos cargar los productos");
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

  function recargar() {
    setReloadKey((value) => value + 1);
  }

  function abrirStock(producto) {
    setNotice("");
    setActionError("");
    setStockProducto(producto);
    setCantidadStock(String(producto.cantidad));
  }

  async function handleFormSubmit(payload) {
    setNotice("");
    setActionError("");

    try {
      if (formState.mode === "create") {
        await createAdminProducto(payload);
        setNotice("Producto creado correctamente");
      } else {
        await updateAdminProducto(formState.producto.id, payload);
        setNotice("Producto actualizado correctamente");
      }
      setFormState(null);
      recargar();
    } catch (requestError) {
      setActionError(requestError.message || "No pudimos guardar el producto");
    }
  }

  async function handleStockSubmit(event) {
    event.preventDefault();
    setNotice("");
    setActionError("");

    if (!/^\d+$/.test(cantidadStock)) {
      setActionError("La cantidad debe ser un entero mayor o igual a cero");
      return;
    }

    try {
      await updateAdminStock(stockProducto.id, Number(cantidadStock));
      setNotice("Stock actualizado correctamente");
      setStockProducto(null);
      recargar();
    } catch (requestError) {
      setActionError(requestError.message || "No pudimos actualizar el stock");
    }
  }

  async function handleToggleActivo(producto) {
    setNotice("");
    setActionError("");

    try {
      if (producto.activo) {
        await deactivateAdminProducto(producto.id);
        setNotice("Producto desactivado correctamente");
      } else {
        await updateAdminProducto(producto.id, { activo: true });
        setNotice("Producto activado correctamente");
      }
      recargar();
    } catch (requestError) {
      setActionError(requestError.message || "No pudimos cambiar el estado del producto");
    }
  }

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.08em] text-brand-siena">
            Administración
          </p>
          <h1 className="mt-2 font-display text-3xl uppercase tracking-[0.1em]">Productos</h1>
        </div>
        <Button onClick={() => setFormState({ mode: "create", producto: null })}>
          Nuevo producto
        </Button>
      </div>

      {notice ? (
        <p
          role="status"
          className="mt-6 rounded-md border border-brand-salvia bg-white p-4 text-brand-texto"
        >
          {notice}
        </p>
      ) : null}
      {actionError ? (
        <p
          role="alert"
          className="mt-6 rounded-md border border-brand-rosa bg-white p-4 text-red-700"
        >
          {actionError}
        </p>
      ) : null}

      {formState ? (
        <div className="mt-8">
          <h2 className="mb-4 font-display text-2xl uppercase tracking-[0.1em]">
            {formState.mode === "create" ? "Crear producto" : `Editar ${formState.producto.nombre}`}
          </h2>
          <ProductoForm
            producto={formState.producto}
            onSubmit={handleFormSubmit}
            onCancel={() => setFormState(null)}
          />
        </div>
      ) : null}

      {stockProducto ? (
        <form
          onSubmit={handleStockSubmit}
          className="mt-8 max-w-md rounded-lg border border-brand-borde bg-white p-6"
        >
          <h2 className="font-display text-xl uppercase tracking-[0.1em]">
            Modificar stock de {stockProducto.nombre}
          </h2>
          <label htmlFor="stock-cantidad" className="mt-4 block text-sm font-medium">
            Nueva cantidad
          </label>
          <input
            id="stock-cantidad"
            type="number"
            min="0"
            value={cantidadStock}
            onChange={(event) => setCantidadStock(event.target.value)}
            className="mt-1 w-full rounded-md border border-brand-borde px-3 py-2"
          />
          <div className="mt-4 flex gap-3">
            <Button type="submit">Guardar stock</Button>
            <Button variant="outline" onClick={() => setStockProducto(null)}>
              Cancelar
            </Button>
          </div>
        </form>
      ) : null}

      {loading ? <Spinner label="Cargando productos" /> : null}
      {error ? (
        <div className="mt-6">
          <ErrorMessage message={error} onRetry={recargar} />
        </div>
      ) : null}

      {!loading && !error && productos.length === 0 ? (
        <div className="mt-8">
          <EmptyState title="No hay productos">Cargá el primero desde “Nuevo producto”.</EmptyState>
        </div>
      ) : null}

      {!loading && !error && productos.length > 0 ? (
        <div className="mt-8 overflow-x-auto rounded-lg border border-brand-borde bg-white">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-brand-borde bg-brand-alabastro/60">
              <tr>
                <th scope="col" className="px-4 py-3">
                  ID
                </th>
                <th scope="col" className="px-4 py-3">
                  Nombre
                </th>
                <th scope="col" className="px-4 py-3">
                  Categoría
                </th>
                <th scope="col" className="px-4 py-3">
                  Precio
                </th>
                <th scope="col" className="px-4 py-3">
                  Descuento
                </th>
                <th scope="col" className="px-4 py-3">
                  Precio final
                </th>
                <th scope="col" className="px-4 py-3">
                  Stock
                </th>
                <th scope="col" className="px-4 py-3">
                  Estado
                </th>
                <th scope="col" className="px-4 py-3">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-borde">
              {productos.map((producto) => (
                <tr key={producto.id}>
                  <td className="px-4 py-3">{producto.id}</td>
                  <td className="px-4 py-3">{producto.nombre}</td>
                  <td className="px-4 py-3">{producto.categoria}</td>
                  <td className="px-4 py-3">{formatCurrency(producto.precio)}</td>
                  <td className="px-4 py-3">{producto.descuento}%</td>
                  <td className="px-4 py-3">{formatCurrency(producto.precioFinal)}</td>
                  <td className="px-4 py-3">{producto.cantidad}</td>
                  <td className="px-4 py-3">{producto.activo ? "Activo" : "Inactivo"}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="ghost"
                        aria-label={`Editar ${producto.nombre}`}
                        onClick={() => setFormState({ mode: "edit", producto })}
                      >
                        Editar
                      </Button>
                      <Button
                        variant="ghost"
                        aria-label={`Modificar stock de ${producto.nombre}`}
                        onClick={() => abrirStock(producto)}
                      >
                        Stock
                      </Button>
                      <Button
                        variant="ghost"
                        aria-label={`${producto.activo ? "Desactivar" : "Activar"} ${producto.nombre}`}
                        onClick={() => handleToggleActivo(producto)}
                      >
                        {producto.activo ? "Desactivar" : "Activar"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

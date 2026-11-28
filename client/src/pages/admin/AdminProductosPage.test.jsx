import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import {
  createAdminProducto,
  deactivateAdminProducto,
  fetchAdminProductos,
  updateAdminProducto,
  updateAdminStock,
} from "../../services/adminApi";
import { AdminProductosPage } from "./AdminProductosPage";

jest.mock("../../services/adminApi", () => ({
  fetchAdminProductos: jest.fn(),
  createAdminProducto: jest.fn(),
  updateAdminProducto: jest.fn(),
  updateAdminStock: jest.fn(),
  deactivateAdminProducto: jest.fn(),
}));

const producto = {
  id: 1,
  nombre: "Mesa de prueba",
  categoria: "mesas",
  descripcion: "Mesa de prueba para tests",
  imagen: "/images/mesa.png",
  precio: 10000,
  descuento: 10,
  precioFinal: 9000,
  detalles: { material: "Madera" },
  cantidad: 5,
  activo: true,
};

function respuestaProductos(data) {
  return {
    success: true,
    count: data.length,
    data,
    pagination: { page: 1, limit: 20, total: data.length },
  };
}

function renderPage() {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AdminProductosPage />
    </MemoryRouter>,
  );
}

async function completarFormulario({ id, nombre }) {
  fireEvent.change(screen.getByLabelText("ID"), { target: { value: id } });
  fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: nombre } });
  fireEvent.change(screen.getByLabelText("Categoría"), { target: { value: "mesas" } });
  fireEvent.change(screen.getByLabelText("Precio"), { target: { value: "20000" } });
  fireEvent.change(screen.getByLabelText("Descuento"), { target: { value: "0" } });
  fireEvent.change(screen.getByLabelText("Cantidad"), { target: { value: "3" } });
  fireEvent.change(screen.getByLabelText("Imagen"), { target: { value: "/images/nueva.png" } });
  fireEvent.change(screen.getByLabelText("Descripción"), { target: { value: "Mesa nueva" } });
  fireEvent.change(screen.getByLabelText("Detalles (JSON)"), {
    target: { value: '{"material":"Roble"}' },
  });
}

describe("AdminProductosPage", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    fetchAdminProductos.mockResolvedValue(respuestaProductos([producto]));
    createAdminProducto.mockResolvedValue({ success: true, data: { id: 101 } });
    updateAdminProducto.mockResolvedValue({ success: true, data: producto });
    updateAdminStock.mockResolvedValue({ success: true, data: producto });
    deactivateAdminProducto.mockResolvedValue({ success: true, data: producto });
  });

  test("carga el listado de productos con precio final y estado", async () => {
    renderPage();

    expect(await screen.findByText("Mesa de prueba")).toBeInTheDocument();
    expect(screen.getByText(/9\.000/)).toBeInTheDocument();
    expect(screen.getByText("Activo")).toBeInTheDocument();
    expect(fetchAdminProductos).toHaveBeenCalledTimes(1);
  });

  test("crea un producto y muestra confirmación", async () => {
    renderPage();
    await screen.findByText("Mesa de prueba");

    fireEvent.click(screen.getByRole("button", { name: "Nuevo producto" }));
    await completarFormulario({ id: "101", nombre: "Mesa nueva" });
    fireEvent.click(screen.getByRole("button", { name: "Crear producto" }));

    await waitFor(() =>
      expect(createAdminProducto).toHaveBeenCalledWith(
        expect.objectContaining({ id: 101, nombre: "Mesa nueva", precio: 20000, cantidad: 3 }),
      ),
    );
    expect(await screen.findByRole("status")).toHaveTextContent("Producto creado correctamente");
  });

  test("edita un producto sin enviar id ni cantidad", async () => {
    renderPage();
    await screen.findByText("Mesa de prueba");

    fireEvent.click(screen.getByRole("button", { name: `Editar ${producto.nombre}` }));
    fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Mesa editada" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() =>
      expect(updateAdminProducto).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ nombre: "Mesa editada" }),
      ),
    );
    const payload = updateAdminProducto.mock.calls[0][1];
    expect(payload).not.toHaveProperty("id");
    expect(payload).not.toHaveProperty("cantidad");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Producto actualizado correctamente",
    );
  });

  test("modifica el stock con el endpoint específico", async () => {
    renderPage();
    await screen.findByText("Mesa de prueba");

    fireEvent.click(screen.getByRole("button", { name: `Modificar stock de ${producto.nombre}` }));
    fireEvent.change(screen.getByLabelText("Nueva cantidad"), { target: { value: "9" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar stock" }));

    await waitFor(() => expect(updateAdminStock).toHaveBeenCalledWith(1, 9));
    expect(await screen.findByRole("status")).toHaveTextContent("Stock actualizado correctamente");
  });

  test("desactiva un producto con DELETE", async () => {
    renderPage();
    await screen.findByText("Mesa de prueba");

    fireEvent.click(screen.getByRole("button", { name: `Desactivar ${producto.nombre}` }));

    await waitFor(() => expect(deactivateAdminProducto).toHaveBeenCalledWith(1));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Producto desactivado correctamente",
    );
  });

  test("muestra el error devuelto por el backend al crear", async () => {
    createAdminProducto.mockRejectedValue(new Error("Ya existe un producto con ese id"));
    renderPage();
    await screen.findByText("Mesa de prueba");

    fireEvent.click(screen.getByRole("button", { name: "Nuevo producto" }));
    await completarFormulario({ id: "101", nombre: "Mesa nueva" });
    fireEvent.click(screen.getByRole("button", { name: "Crear producto" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Ya existe un producto con ese id");
  });
});

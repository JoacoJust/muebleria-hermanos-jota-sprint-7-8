import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AdminVentasPage } from "./AdminVentasPage";
import { fetchAdminVentas, updateAdminVentaEstado } from "../../services/adminApi";

jest.mock("../../services/adminApi", () => ({
  fetchAdminVentas: jest.fn(),
  updateAdminVentaEstado: jest.fn(),
}));

const ventas = [
  {
    id: "v1",
    usuario: { id: "u1", nombre: "Ana", email: "ana@example.com", role: "cliente" },
    items: [],
    subtotal: 16000,
    envio: 5000,
    total: 21000,
    estado: "pendiente",
    createdAt: "2026-02-01T00:00:00.000Z",
  },
  {
    id: "v2",
    usuario: { id: "u2", nombre: "Bruna", email: "bruna@example.com", role: "cliente" },
    items: [],
    subtotal: 8000,
    envio: 0,
    total: 8000,
    estado: "pagado",
    createdAt: "2026-02-02T00:00:00.000Z",
  },
  {
    id: "v3",
    usuario: { id: "u3", nombre: "Carlos", email: "carlos@example.com", role: "cliente" },
    items: [],
    subtotal: 5000,
    envio: 2000,
    total: 7000,
    estado: "enviado",
    createdAt: "2026-02-03T00:00:00.000Z",
  },
  {
    id: "v4",
    usuario: { id: "u4", nombre: "Diana", email: "diana@example.com", role: "cliente" },
    items: [],
    subtotal: 3000,
    envio: 0,
    total: 3000,
    estado: "entregado",
    createdAt: "2026-02-04T00:00:00.000Z",
  },
  {
    id: "v5",
    usuario: { id: "u5", nombre: "Elena", email: "elena@example.com", role: "cliente" },
    items: [],
    subtotal: 1000,
    envio: 0,
    total: 1000,
    estado: "cancelado",
    createdAt: "2026-02-05T00:00:00.000Z",
  },
];

describe("AdminVentasPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fetchAdminVentas.mockResolvedValue({
      success: true,
      count: ventas.length,
      data: ventas,
      pagination: { page: 1, limit: 20, total: ventas.length },
    });
    updateAdminVentaEstado.mockResolvedValue({ success: true, data: {} });
  });

  async function renderPage() {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AdminVentasPage />
      </MemoryRouter>,
    );
    await screen.findByText("Ana");
  }

  test("muestra las ventas", async () => {
    await renderPage();

    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.getByText("Bruna")).toBeInTheDocument();
    expect(screen.getByText("Carlos")).toBeInTheDocument();
    expect(screen.getByText("Diana")).toBeInTheDocument();
    expect(screen.getByText("Elena")).toBeInTheDocument();
  });

  test("una venta pendiente permite pasar a pagado o cancelado", async () => {
    await renderPage();

    const select = screen.getByRole("combobox", { name: "Cambiar estado de la venta v1" });
    expect(within(select).getByRole("option", { name: "pagado" })).toBeInTheDocument();
    expect(within(select).getByRole("option", { name: "cancelado" })).toBeInTheDocument();
    expect(within(select).queryByRole("option", { name: "enviado" })).not.toBeInTheDocument();
  });

  test("una venta pagada permite pasar a enviado o cancelado", async () => {
    await renderPage();

    const select = screen.getByRole("combobox", { name: "Cambiar estado de la venta v2" });
    expect(within(select).getByRole("option", { name: "enviado" })).toBeInTheDocument();
    expect(within(select).getByRole("option", { name: "cancelado" })).toBeInTheDocument();
    expect(within(select).queryByRole("option", { name: "pagado" })).not.toBeInTheDocument();
  });

  test("una venta enviada permite pasar a entregado", async () => {
    await renderPage();

    const select = screen.getByRole("combobox", { name: "Cambiar estado de la venta v3" });
    expect(within(select).getByRole("option", { name: "entregado" })).toBeInTheDocument();
    expect(within(select).queryByRole("option", { name: "pagado" })).not.toBeInTheDocument();
  });

  test("ventas entregadas y canceladas no muestran opciones de cambio", async () => {
    await renderPage();

    expect(
      screen.queryByRole("combobox", { name: "Cambiar estado de la venta v4" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Cambiar estado de la venta v5" }),
    ).not.toBeInTheDocument();
  });

  test("al cambiar el estado llama al servicio y actualiza la vista", async () => {
    await renderPage();

    fireEvent.change(screen.getByRole("combobox", { name: "Cambiar estado de la venta v1" }), {
      target: { value: "pagado" },
    });

    await waitFor(() => expect(updateAdminVentaEstado).toHaveBeenCalledWith("v1", "pagado"));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Estado de la venta actualizado a pagado.",
    );

    const select = screen.getByRole("combobox", { name: "Cambiar estado de la venta v1" });
    expect(within(select).getByRole("option", { name: "enviado" })).toBeInTheDocument();
    expect(within(select).queryByRole("option", { name: "pagado" })).not.toBeInTheDocument();
  });

  test("ante un error mantiene el estado anterior y muestra el mensaje del backend", async () => {
    updateAdminVentaEstado.mockRejectedValueOnce(
      new Error("No se puede cambiar el estado de pendiente a pagado"),
    );
    await renderPage();

    fireEvent.change(screen.getByRole("combobox", { name: "Cambiar estado de la venta v1" }), {
      target: { value: "pagado" },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se puede cambiar el estado de pendiente a pagado",
    );
    const select = screen.getByRole("combobox", { name: "Cambiar estado de la venta v1" });
    expect(within(select).getByRole("option", { name: "pagado" })).toBeInTheDocument();
    expect(within(select).getByRole("option", { name: "cancelado" })).toBeInTheDocument();
  });

  test("evita cambios simultáneos sobre la misma venta", async () => {
    let resolver;
    updateAdminVentaEstado.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve;
        }),
    );
    await renderPage();

    const select = screen.getByRole("combobox", { name: "Cambiar estado de la venta v1" });
    fireEvent.change(select, { target: { value: "pagado" } });

    await waitFor(() => expect(select).toBeDisabled());
    fireEvent.change(select, { target: { value: "cancelado" } });
    expect(updateAdminVentaEstado).toHaveBeenCalledTimes(1);

    resolver({ success: true, data: {} });
    await waitFor(() => expect(screen.getByRole("status")).toBeInTheDocument());
  });
});

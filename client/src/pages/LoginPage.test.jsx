import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import { LoginPage } from "./LoginPage";

const user = { id: "test-user", nombre: "Cliente de prueba", email: "cliente@example.com" };

describe("LoginPage", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    window.localStorage.clear();
    global.fetch = jest.fn(async (url) => ({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: url.endsWith("/api/auth/me") ? { user } : { user, token: "token-de-prueba" },
      }),
    }));
  });

  afterEach(() => {
    cleanup();
    global.fetch = originalFetch;
  });

  test("guarda el token y vuelve a la ruta protegida solicitada", async () => {
    render(
      <AuthProvider>
        <MemoryRouter
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
          initialEntries={[{ pathname: "/login", state: { from: { pathname: "/carrito" } } }]}
        >
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/carrito" element={<h1>Carrito de compra</h1>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    fireEvent.change(await screen.findByLabelText("Email"), { target: { value: user.email } });
    fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "clave-segura" } });
    fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(await screen.findByRole("heading", { name: "Carrito de compra" })).toBeInTheDocument();
    await waitFor(() => expect(window.localStorage.getItem("jota_token")).toBe("token-de-prueba"));
  });
});

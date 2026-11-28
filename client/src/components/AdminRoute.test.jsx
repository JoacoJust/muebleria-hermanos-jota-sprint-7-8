import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { AdminRoute } from "./AdminRoute";

jest.mock("../context/AuthContext", () => ({ useAuth: jest.fn() }));

const admin = { id: "1", nombre: "Ana", role: "admin" };
const cliente = { id: "2", nombre: "Luis", role: "cliente" };

function renderPanel(user) {
  useAuth.mockReturnValue({ user, loading: false });
  return render(
    <MemoryRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      initialEntries={["/admin"]}
    >
      <Routes>
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<p>Panel administrativo</p>} />
        </Route>
        <Route path="/login" element={<p>Iniciá sesión para entrar</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("AdminRoute", () => {
  beforeEach(() => {
    useAuth.mockReset();
  });

  test("permite el acceso a un usuario admin", async () => {
    renderPanel(admin);
    expect(await screen.findByText("Panel administrativo")).toBeInTheDocument();
  });

  test("niega el acceso a un usuario cliente", async () => {
    renderPanel(cliente);
    expect(await screen.findByRole("heading", { name: "Acceso denegado" })).toBeInTheDocument();
    expect(screen.queryByText("Panel administrativo")).not.toBeInTheDocument();
  });

  test("redirige al login cuando no hay sesión", async () => {
    renderPanel(null);
    expect(await screen.findByText("Iniciá sesión para entrar")).toBeInTheDocument();
    expect(screen.queryByText("Panel administrativo")).not.toBeInTheDocument();
  });
});

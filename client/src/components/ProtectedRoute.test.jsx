import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import { ProtectedRoute } from "./ProtectedRoute";

describe("ProtectedRoute", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  test("redirige al login cuando no existe una sesión", async () => {
    render(
      <AuthProvider>
        <MemoryRouter
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
          initialEntries={["/perfil"]}
        >
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/perfil" element={<p>Contenido privado</p>} />
            </Route>
            <Route path="/login" element={<p>Iniciá sesión para entrar</p>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(await screen.findByText("Iniciá sesión para entrar")).toBeInTheDocument();
    expect(screen.queryByText("Contenido privado")).not.toBeInTheDocument();
  });
});

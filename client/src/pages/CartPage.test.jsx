import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { CartPage } from "./CartPage";
import { AuthProvider } from "../context/AuthContext";
import { CartProvider } from "../context/CartContext";

describe("CartPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  test("muestra carrito vacío", () => {
    render(
      <AuthProvider>
        <CartProvider>
          <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <CartPage />
          </MemoryRouter>
        </CartProvider>
      </AuthProvider>,
    );
    expect(screen.getByText(/tu carrito está vacío/i)).toBeInTheDocument();
  });

  test("muestra título de carrito", () => {
    render(
      <AuthProvider>
        <CartProvider>
          <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <CartPage />
          </MemoryRouter>
        </CartProvider>
      </AuthProvider>,
    );
    expect(screen.getByRole("heading", { level: 1, name: /carrito/i })).toBeInTheDocument();
  });
});

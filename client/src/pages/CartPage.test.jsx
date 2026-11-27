import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { CartPage } from "./CartPage";
import * as ReactRouterDom from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useOutletContext: jest.fn(),
}));

describe("CartPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    ReactRouterDom.useOutletContext.mockReturnValue({
      items: [],
      subtotal: 0,
      shipping: 0,
      total: 0,
      updateQuantity: jest.fn(),
      removeFromCart: jest.fn(),
      clearCart: jest.fn(),
      addToCart: jest.fn(),
      itemCount: 0,
    });
  });

  test("muestra carrito vacío", () => {
    render(
      <AuthProvider>
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <CartPage />
        </MemoryRouter>
      </AuthProvider>,
    );
    expect(screen.getByText(/tu carrito está vacío/i)).toBeInTheDocument();
  });

  test("muestra título de carrito", () => {
    render(
      <AuthProvider>
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <CartPage />
        </MemoryRouter>
      </AuthProvider>,
    );
    expect(screen.getByRole("heading", { level: 1, name: /carrito/i })).toBeInTheDocument();
  });
});

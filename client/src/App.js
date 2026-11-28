import { BrowserRouter, Route, Routes } from "react-router-dom";
import { useCart } from "./hooks/useCart";
import { Layout } from "./components/layout/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AdminRoute } from "./components/AdminRoute";
import { AdminLayout } from "./components/layout/AdminLayout";
import { useAuth } from "./context/AuthContext";
import { Home } from "./pages/Home";
import { Catalog } from "./pages/Catalog";
import { ProductPage } from "./pages/ProductPage";
import { CartPage } from "./pages/CartPage";
import { ContactPage } from "./pages/ContactPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ProfilePage } from "./pages/ProfilePage";
import { OrdersPage } from "./pages/OrdersPage";
import { NotFound } from "./pages/NotFound";
import { AdminResumenPage } from "./pages/admin/AdminResumenPage";
import { AdminProductosPage } from "./pages/admin/AdminProductosPage";
import { AdminUsuariosPage } from "./pages/admin/AdminUsuariosPage";
import { AdminVentasPage } from "./pages/admin/AdminVentasPage";

function AppContent() {
  const cart = useCart();
  const { loading } = useAuth();

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route element={<Layout cart={cart} />}>
          <Route path="/" element={<Home />} />
          <Route path="/productos" element={<Catalog />} />
          <Route path="/producto/:id" element={<ProductPage />} />
          <Route path="/carrito" element={<CartPage />} />
          <Route path="/contacto" element={<ContactPage />} />
          <Route path="/login" element={loading ? <p role="status">Cargando…</p> : <LoginPage />} />
          <Route
            path="/registro"
            element={loading ? <p role="status">Cargando…</p> : <RegisterPage />}
          />
          <Route element={<ProtectedRoute />}>
            <Route path="/perfil" element={<ProfilePage />} />
            <Route path="/mis-pedidos" element={<OrdersPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminResumenPage />} />
            <Route path="resumen" element={<AdminResumenPage />} />
            <Route path="productos" element={<AdminProductosPage />} />
            <Route path="usuarios" element={<AdminUsuariosPage />} />
            <Route path="ventas" element={<AdminVentasPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default function App() {
  return <AppContent />;
}

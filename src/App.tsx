import { Layout } from "./layouts/Layout";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import ProductList from "./pages/ProductList";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import OrderCompletePage from "./pages/OrderCompletePage";
import ProfilePage from "./pages/ProfilePage";
import OrdersPage from "./pages/OrdersPage";
import OrderDetailPage from "./pages/OrderDetailPage";
import AddressBookPage from "./pages/AddressBookPage";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import TeamPage from "./pages/TeamPage";
import LandingPage from "./pages/LandingPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProductManagement from "./pages/admin/AdminProductManagement";
import AdminCategoryManagement from "./pages/admin/AdminCategoryManagement";
import AdminOrderManagement from "./pages/admin/AdminOrderManagement";
import AdminCustomerManagement from "./pages/admin/AdminCustomerManagement";

export default function App() {
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";

  if (pathname === "/admin" || pathname === "/admin/dashboard") return <AdminDashboard />;
  if (pathname === "/admin/products") return <AdminProductManagement />;
  if (pathname === "/admin/categories") return <AdminCategoryManagement />;
  if (pathname === "/admin/orders") return <AdminOrderManagement />;
  if (pathname === "/admin/customers") return <AdminCustomerManagement />;

  return (
    <Layout>
      {pathname === "/dang-ky" ? (
        <RegisterPage />
      ) : pathname === "/dang-nhap" ? (
        <LoginPage />
      ) : pathname === "/gio-hang" ? (
        <CartPage />
      ) : pathname === "/thanh-toan" ? (
        <CheckoutPage />
      ) : pathname === "/hoan-tat" ? (
        <OrderCompletePage />
      ) : pathname === "/ho-so" ? (
        <ProfilePage />
      ) : pathname === "/don-hang/chi-tiet" ? (
        <OrderDetailPage />
      ) : pathname === "/don-hang" ? (
        <OrdersPage />
      ) : pathname === "/so-dia-chi" ? (
        <AddressBookPage />
      ) : pathname === "/doi-mat-khau" ? (
        <ChangePasswordPage />
      ) : pathname === "/ve-8threads-team" ? (
        <TeamPage />
      ) : pathname === "/san-pham/chi-tiet" ? (
        <ProductDetailPage />
      ) : pathname === "/landing" ? (
        <LandingPage />
      ) : (
        <ProductList />
      )}
    </Layout>
  );
}

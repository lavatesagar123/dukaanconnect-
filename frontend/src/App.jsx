import { Navigate, Route, Routes } from 'react-router-dom';
import AdminLayout from './components/AdminLayout.jsx';
import AdminProtectedRoute from './components/AdminProtectedRoute.jsx';
import DashboardLayout from './components/DashboardLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import AdminFeatureRequestsPage from './pages/admin/AdminFeatureRequestsPage.jsx';
import AdminOwnersPage from './pages/admin/AdminOwnersPage.jsx';
import AdminSettingsPage from './pages/admin/AdminSettingsPage.jsx';
import AdminShopsPage from './pages/admin/AdminShopsPage.jsx';
import AdminSubscriptionsPage from './pages/admin/AdminSubscriptionsPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import FeatureRequestsPage from './pages/FeatureRequestsPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MyStorePage from './pages/MyStorePage.jsx';
import MySubscriptionPage from './pages/MySubscriptionPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import PaymentsPage from './pages/PaymentsPage.jsx';
import ProductsPage from './pages/ProductsPage.jsx';
import PublicStorePage from './pages/PublicStorePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/shop/:slug" element={<PublicStorePage />} />
      <Route path="/admin/login" element={<Navigate to="/login" replace />} />
      <Route
        path="/admin"
        element={
          <AdminProtectedRoute>
            <AdminLayout />
          </AdminProtectedRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="shops" element={<AdminShopsPage />} />
        <Route path="owners" element={<AdminOwnersPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
        <Route path="features" element={<AdminFeatureRequestsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="my-store" element={<MyStorePage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="subscription" element={<MySubscriptionPage />} />
        <Route path="features" element={<FeatureRequestsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;

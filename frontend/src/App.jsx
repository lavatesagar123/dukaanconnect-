import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import DashboardSectionPage from './pages/DashboardSectionPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route
          path="orders"
          element={
            <DashboardSectionPage
              title="Orders"
              description="Manage customer orders, payment status, and order status."
            />
          }
        />
        <Route
          path="products"
          element={
            <DashboardSectionPage
              title="Products"
              description="Manage products, price, stock, and availability."
            />
          }
        />
        <Route
          path="payments"
          element={
            <DashboardSectionPage
              title="Payments"
              description="Track collected payments, pending payments, and payment history."
            />
          }
        />
        <Route
          path="settings"
          element={
            <DashboardSectionPage
              title="Settings"
              description="Manage shop profile, UPI, delivery, pickup, and account settings."
            />
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;

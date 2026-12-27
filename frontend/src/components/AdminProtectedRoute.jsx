import { Navigate } from 'react-router-dom';
import { getAccessToken, getUserRole } from '../api/auth';

function AdminProtectedRoute({ children }) {
  if (!getAccessToken()) {
    return <Navigate to="/login" replace />;
  }

  if (getUserRole() !== 'SUPER_ADMIN') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default AdminProtectedRoute;

import { Navigate } from 'react-router-dom';
import { getAccessToken, getUserRole } from '../api/auth';

function ProtectedRoute({ children }) {
  const token = getAccessToken();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (getUserRole() === 'SUPER_ADMIN') {
    return <Navigate to="/admin" replace />;
  }

  return children;
}

export default ProtectedRoute;

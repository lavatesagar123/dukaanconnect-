import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentOwner, logoutOwner } from '../api/auth';
import './DashboardPage.css';

function DashboardPage() {
  const navigate = useNavigate();
  const [owner, setOwner] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function fetchOwner() {
      try {
        const data = await getCurrentOwner();
        if (isMounted) {
          setOwner(data);
        }
      } catch (err) {
        if (err.response && err.response.status === 401) {
          logoutOwner();
          if (isMounted) {
            navigate('/login', { replace: true });
          }
          return;
        }
        if (isMounted) {
          setError(
            'Could not load shop details right now. Please try again later.'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    fetchOwner();

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  function handleLogout() {
    logoutOwner();
    navigate('/login', { replace: true });
  }

  return (
    <main className="dashboard-page">
      <section className="dashboard-card">
        <div className="dashboard-header">
          <h1 className="dashboard-title">DukaanConnect Dashboard</h1>
          <button
            type="button"
            className="dashboard-logout-button"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>

        {isLoading && (
          <p className="dashboard-status">Loading your shop profile...</p>
        )}

        {!isLoading && error && (
          <div className="dashboard-error" role="alert">
            {error}
          </div>
        )}

        {!isLoading && !error && owner && (
          <div className="dashboard-info">
            <p className="dashboard-welcome">
              Welcome, <strong>{owner.username || owner.user?.username}</strong>
            </p>
            {owner.shop && owner.shop.name ? (
              <p className="dashboard-shop">
                Shop: <strong>{owner.shop.name}</strong>
              </p>
            ) : (
              <p className="dashboard-shop">No shop is linked to this account yet.</p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}

export default DashboardPage;

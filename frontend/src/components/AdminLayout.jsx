import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { clearAdminTokens, fetchAdminMe } from '../api/admin';
import './AdminLayout.css';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/shops', label: 'Shops', end: false },
  { to: '/admin/owners', label: 'Owners', end: false },
  { to: '/admin/categories', label: 'Categories', end: false },
  { to: '/admin/subscriptions', label: 'Plans', end: false },
  { to: '/admin/features', label: 'Feature Requests', end: false },
  { to: '/admin/settings', label: 'Settings', end: false },
];

function AdminLayout() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchAdminMe();
        setAdmin(data.admin);
      } catch (err) {
        if (err.response && err.response.status === 403) {
          navigate('/dashboard', { replace: true });
          return;
        }
        clearAdminTokens();
        navigate('/login', { replace: true });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [navigate]);

  function handleLogout() {
    clearAdminTokens();
    navigate('/login', { replace: true });
  }

  return (
    <div className="adm-shell">
      {mobileOpen && (
        <div
          className="adm-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`adm-sidebar${mobileOpen ? ' adm-sidebar-open' : ''}`}>
        <div className="adm-brand">
          <div className="adm-brand-mark" aria-hidden="true">DC</div>
          <div className="adm-brand-text">
            <strong>DukaanConnect</strong>
            <span>Super Admin</span>
          </div>
          <button
            type="button"
            className="adm-close-btn"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
          >
            &times;
          </button>
        </div>

        <nav className="adm-nav" aria-label="Admin navigation">
          {ADMIN_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `adm-nav-link${isActive ? ' adm-nav-active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <button type="button" className="adm-logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      <div className="adm-main-wrap">
        <header className="adm-header">
          <div className="adm-header-left">
            <button
              type="button"
              className="adm-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              &#9776;
            </button>
            <h1 className="adm-header-title">Platform Administration</h1>
          </div>
          <div className="adm-header-user">
            {admin ? admin.full_name || admin.username : ''}
          </div>
        </header>

        <main className="adm-content">
          {loading ? (
            <div className="adm-card">Loading admin panel...</div>
          ) : (
            <Outlet context={{ admin, setAdmin }} />
          )}
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;

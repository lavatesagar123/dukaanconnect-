import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { getCurrentOwner, logoutOwner } from '../api/auth';
import './DashboardLayout.css';

const CATEGORY_LABELS = {
  kirana_grocery: 'Kirana / Grocery',
  home_food: 'Home Food',
  fish_seller: 'Fish Seller',
  vegetable_seller: 'Vegetable Seller',
  bakery: 'Bakery',
  dairy: 'Dairy',
  meat_seller: 'Meat Seller',
  general_store: 'General Store',
  other: 'Other',
};

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/dashboard/orders', label: 'Orders', icon: 'orders', end: false },
  { to: '/dashboard/products', label: 'Products', icon: 'products', end: false },
  { to: '/dashboard/payments', label: 'Payments', icon: 'payments', end: false },
  { to: '/dashboard/settings', label: 'Settings', icon: 'settings', end: false },
];

function BrandBagIcon() {
  return (
    <svg
      className="dashboard-layout-brand-svg"
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M16 15C16 10.029 19.582 6 24 6C28.418 6 32 10.029 32 15"
        stroke="#079B43"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <rect x="6" y="14" width="36" height="28" rx="7" fill="url(#dlBagGrad)" />
      <path
        d="M15 21H18.2L20.7 31.2H31.8L34.2 23.5H19.4"
        stroke="#FFFFFF"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="22" cy="35.6" r="2.1" fill="#FFFFFF" />
      <circle cx="30.5" cy="35.6" r="2.1" fill="#FFFFFF" />
      <defs>
        <linearGradient
          id="dlBagGrad"
          x1="6"
          y1="14"
          x2="42"
          y2="42"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#14B856" />
          <stop offset="1" stopColor="#058E3C" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function NavIcon({ name }) {
  switch (name) {
    case 'dashboard':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" />
        </svg>
      );
    case 'orders':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 4.5h2.4l2 10a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7.5H6.2" />
          <circle cx="9.5" cy="19" r="1.3" />
          <circle cx="16.8" cy="19" r="1.3" />
        </svg>
      );
    case 'products':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 8h14l-1 11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 8Z" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" />
        </svg>
      );
    case 'payments':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="6" width="18" height="12" rx="2.5" />
          <path d="M3 10.5h18" />
        </svg>
      );
    case 'settings':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z" />
        </svg>
      );
    case 'logout':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5" />
          <path d="M21 12H9" />
        </svg>
      );
    default:
      return null;
  }
}

function getInitials(name) {
  const parts = String(name || 'SO')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'SO';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function DashboardLayout() {
  const navigate = useNavigate();
  const [ownerData, setOwnerData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOwner = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getCurrentOwner();
      setOwnerData(data);
    } catch (err) {
      if (err.response && err.response.status === 401) {
        logoutOwner();
        navigate('/login', { replace: true });
        return;
      }
      setError('Unable to load your shop account. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchOwner();
  }, [fetchOwner]);

  function handleLogout() {
    logoutOwner();
    navigate('/login', { replace: true });
  }

  const user = ownerData?.user || { username: ownerData?.username || '' };
  const shop = ownerData?.shop || null;

  const ownerName = user.full_name || user.username || 'Owner';
  const shopName = shop?.name || 'My Shop';
  const categoryLabel = shop?.shop_category
    ? CATEGORY_LABELS[shop.shop_category] || ''
    : '';
  const shopMeta = [categoryLabel, shop?.city || ''].filter(Boolean).join(' • ');
  const isOpen = Boolean(shop?.is_open);

  return (
    <div className="dashboard-layout-shell">
      {/* Desktop & Tablet Sidebar */}
      <aside className="dashboard-layout-sidebar" aria-label="Sidebar navigation">
        <div className="dashboard-layout-brand">
          <BrandBagIcon />
          <span className="dashboard-layout-brand-text">
            <span className="dashboard-layout-brand-dukaan">Dukaan</span>
            <span className="dashboard-layout-brand-connect">Connect</span>
          </span>
        </div>

        <nav className="dashboard-layout-nav">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={item.label}
              className={({ isActive }) =>
                `dashboard-layout-link${
                  isActive ? ' dashboard-layout-link-active' : ''
                }`
              }
            >
              <span className="dashboard-layout-icon">
                <NavIcon name={item.icon} />
              </span>
              <span className="dashboard-layout-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          className="dashboard-layout-logout"
          onClick={handleLogout}
          title="Logout"
        >
          <span className="dashboard-layout-icon">
            <NavIcon name="logout" />
          </span>
          <span className="dashboard-layout-label">Logout</span>
        </button>
      </aside>

      {/* Main Content Area */}
      <div className="dashboard-layout-main-wrap">
        <header className="dashboard-layout-header">
          <div className="dashboard-layout-header-left">
            <h1 className="dashboard-layout-shop-name">
              {isLoading ? 'Loading shop...' : shopName}
            </h1>
            {!isLoading && shopMeta && (
              <p className="dashboard-layout-shop-meta">{shopMeta}</p>
            )}
          </div>

          <div className="dashboard-layout-header-right">
            {!isLoading && shop && (
              <span
                className={`dashboard-layout-status${
                  isOpen
                    ? ' dashboard-layout-status-open'
                    : ' dashboard-layout-status-closed'
                }`}
              >
                <span className="dashboard-layout-status-dot" aria-hidden="true" />
                {isOpen ? 'Open' : 'Closed'}
              </span>
            )}

            <div className="dashboard-layout-profile">
              {shop?.logo_url ? (
                <img
                  src={shop.logo_url}
                  alt={shopName}
                  className="dashboard-layout-avatar-img"
                />
              ) : (
                <span className="dashboard-layout-avatar" aria-hidden="true">
                  {getInitials(ownerName)}
                </span>
              )}
              <span className="dashboard-layout-owner-name">
                {isLoading ? '' : ownerName}
              </span>
            </div>

            <button
              type="button"
              className="dashboard-layout-mobile-logout"
              onClick={handleLogout}
              aria-label="Logout"
              title="Logout"
            >
              <NavIcon name="logout" />
            </button>
          </div>
        </header>

        <main className="dashboard-layout-content">
          {isLoading ? (
            <div className="dashboard-layout-state-card">
              <p className="dashboard-layout-state-text">
                Loading your dashboard...
              </p>
            </div>
          ) : error ? (
            <div className="dashboard-layout-state-card" role="alert">
              <p className="dashboard-layout-error-text">{error}</p>
              <button
                type="button"
                className="dashboard-layout-retry-btn"
                onClick={fetchOwner}
              >
                Retry
              </button>
            </div>
          ) : (
            <Outlet context={{ user, shop }} />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        className="dashboard-layout-bottom-nav"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `dashboard-layout-bottom-link${
                isActive ? ' dashboard-layout-bottom-active' : ''
              }`
            }
          >
            <span className="dashboard-layout-bottom-icon">
              <NavIcon name={item.icon} />
            </span>
            <span className="dashboard-layout-bottom-label">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export default DashboardLayout;

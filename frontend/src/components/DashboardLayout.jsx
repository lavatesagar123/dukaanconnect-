import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { getCurrentOwner, logoutOwner } from '../api/auth';
import { fetchPublicSubscriptionPlans } from '../api/subscriptions';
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
  { to: '/dashboard/my-store', label: 'My Store', icon: 'store', end: false },
  { to: '/dashboard/orders', label: 'Orders', icon: 'orders', end: false },
  { to: '/dashboard/products', label: 'Products', icon: 'products', end: false },
  { to: '/dashboard/payments', label: 'Payments', icon: 'payments', end: false },
  { to: '/dashboard/subscription', label: 'My Subscription', icon: 'subscription', end: false, requiresSubscriptions: true },
  { to: '/dashboard/features', label: 'Feature Requests', icon: 'features', end: false },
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
    case 'store':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 9.5L4.5 4h15L21 9.5" />
          <path d="M3 9.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
          <path d="M5 12.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6.5" />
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
    case 'features':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 18h6" />
          <path d="M10 22h4" />
          <path d="M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.2 1 2h6c0-.8.3-1.5 1-2A7 7 0 0 0 12 2Z" />
        </svg>
      );
    case 'subscription':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2l3 7h7l-5.5 4.2 2 7L12 16l-6.5 4.2 2-7L2 9h7l3-7Z" />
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
  const [subscriptionsEnabled, setSubscriptionsEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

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
    fetchPublicSubscriptionPlans()
      .then((d) => setSubscriptionsEnabled(Boolean(d.subscriptions_enabled)))
      .catch(() => setSubscriptionsEnabled(false));
  }, [fetchOwner]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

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

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.requiresSubscriptions || subscriptionsEnabled
  );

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
          {visibleNavItems.map((item) => (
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
            <div className="dashboard-layout-profile-wrap" ref={profileRef}>
              <button
                type="button"
                className="dashboard-layout-profile"
                onClick={() => setProfileOpen((prev) => !prev)}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >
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
              </button>

              {profileOpen && !isLoading && (
                <div className="dashboard-layout-profile-menu" role="menu">
                  <div className="dashboard-layout-menu-header">
                    {shop?.logo_url ? (
                      <img
                        src={shop.logo_url}
                        alt={shopName}
                        className="dashboard-layout-menu-avatar-img"
                      />
                    ) : (
                      <span className="dashboard-layout-menu-avatar" aria-hidden="true">
                        {getInitials(ownerName)}
                      </span>
                    )}
                    <div className="dashboard-layout-menu-meta">
                      <strong>{ownerName}</strong>
                      <span>{shopName}</span>
                    </div>
                  </div>

                  <div className="dashboard-layout-menu-details">
                    {user.mobile_number && (
                      <div className="dashboard-layout-menu-row">
                        <span>Mobile</span>
                        <strong>{user.mobile_number}</strong>
                      </div>
                    )}
                    {user.email && (
                      <div className="dashboard-layout-menu-row">
                        <span>Email</span>
                        <strong>{user.email}</strong>
                      </div>
                    )}
                    {categoryLabel && (
                      <div className="dashboard-layout-menu-row">
                        <span>Category</span>
                        <strong>{categoryLabel}</strong>
                      </div>
                    )}
                    {shop?.city && (
                      <div className="dashboard-layout-menu-row">
                        <span>City</span>
                        <strong>{shop.city}</strong>
                      </div>
                    )}
                  </div>

                  <div className="dashboard-layout-menu-actions">
                    <button
                      type="button"
                      className="dashboard-layout-menu-btn"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/dashboard/settings');
                      }}
                    >
                      Settings
                    </button>
                    <button
                      type="button"
                      className="dashboard-layout-menu-btn dashboard-layout-menu-logout"
                      onClick={handleLogout}
                    >
                      Logout
                    </button>
                  </div>
                </div>
              )}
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
        {visibleNavItems.map((item) => (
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

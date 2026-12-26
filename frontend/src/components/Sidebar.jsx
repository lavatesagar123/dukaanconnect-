import './Sidebar.css';

function BrandBagIcon() {
  return (
    <svg
      className="sidebar-brand-svg"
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
      <rect x="6" y="14" width="36" height="28" rx="7" fill="url(#sbBagGrad)" />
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
          id="sbBagGrad"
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
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="7.5" height="7.5" rx="2" fill="currentColor" />
          <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" fill="currentColor" />
          <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" fill="currentColor" />
          <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" fill="currentColor" />
        </svg>
      );
    case 'orders':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 4h2.5l2.1 10.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7.5H6.2" />
          <circle cx="9.5" cy="19" r="1.4" />
          <circle cx="17" cy="19" r="1.4" />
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
    default:
      return null;
  }
}

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'orders', label: 'Orders' },
  { key: 'products', label: 'Products' },
  { key: 'payments', label: 'Payments' },
  { key: 'settings', label: 'Settings' },
];

function Sidebar({
  activeKey = 'dashboard',
  ordersBadge = 0,
  isOpen = false,
  onClose,
  onComingSoon,
  onLogout,
}) {
  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar${isOpen ? ' sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <BrandBagIcon />
          <div className="sidebar-brand-text">
            <span className="sidebar-brand-name">
              <span className="sidebar-brand-dukaan">Dukaan</span>
              <span className="sidebar-brand-connect">Connect</span>
            </span>
            <span className="sidebar-brand-role">Shop Owner</span>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation"
          >
            &times;
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = item.key === activeKey;
            return (
              <button
                key={item.key}
                type="button"
                className={`sidebar-nav-item${
                  isActive ? ' sidebar-nav-active' : ''
                }`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  if (!isActive && onComingSoon) {
                    onComingSoon(item.label);
                  }
                  if (onClose) {
                    onClose();
                  }
                }}
              >
                <span className="sidebar-nav-icon">
                  <NavIcon name={item.key} />
                </span>
                <span className="sidebar-nav-label">{item.label}</span>
                {item.key === 'orders' && ordersBadge > 0 && (
                  <span className="sidebar-badge">{ordersBadge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-help-btn"
            onClick={() => onComingSoon && onComingSoon('Support')}
          >
            <span className="sidebar-help-icon" aria-hidden="true">?</span>
            <span className="sidebar-help-text">
              <strong>Need help?</strong>
              <span>View support</span>
            </span>
          </button>

          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={onLogout}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="M16 17l5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDashboardSummary, logoutOwner } from '../api/auth';
import Sidebar from '../components/Sidebar';
import './DashboardPage.css';

const CATEGORY_LABELS = {
  kirana_grocery: 'Kirana & Grocery',
  home_food: 'Home Food',
  fish_seller: 'Fish Seller',
  vegetable_seller: 'Vegetable Seller',
  bakery: 'Bakery',
  dairy: 'Dairy',
  meat_seller: 'Meat Seller',
  general_store: 'General Store',
  other: 'Local Store',
};

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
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

function formatTodayLabel() {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function SalesOverviewChart({ data }) {
  const points =
    Array.isArray(data) && data.length === 7
      ? data
      : [
          { day: 'Mon', amount: 0 },
          { day: 'Tue', amount: 0 },
          { day: 'Wed', amount: 0 },
          { day: 'Thu', amount: 0 },
          { day: 'Fri', amount: 0 },
          { day: 'Sat', amount: 0 },
          { day: 'Sun', amount: 0 },
        ];

  const width = 420;
  const height = 185;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 30;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxAmount = Math.max(...points.map((p) => Number(p.amount || 0)), 1000);
  const stepX = innerW / (points.length - 1);

  const coords = points.map((p, idx) => {
    const val = Number(p.amount || 0);
    const x = padLeft + idx * stepX;
    const y = padTop + innerH - (val / maxAmount) * innerH;
    return { ...p, x, y, val };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${
    padTop + innerH
  } L ${coords[0].x} ${padTop + innerH} Z`;

  return (
    <svg
      className="dashboard-chart-svg"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Sales overview chart for the last 7 days"
    >
      <defs>
        <linearGradient id="dcSalesAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0A9E47" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0A9E47" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {[0, 0.5, 1].map((ratio) => {
        const y = padTop + innerH - ratio * innerH;
        const label =
          ratio === 0 ? '₹0' : `₹${Math.round((maxAmount * ratio) / 100) / 10}k`;
        return (
          <g key={ratio}>
            <line
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="#E6EEE8"
              strokeWidth="1"
              strokeDasharray={ratio === 0 ? undefined : '4 4'}
            />
            <text
              x={padLeft - 8}
              y={y + 4}
              textAnchor="end"
              fontSize="10.5"
              fill="#66766C"
            >
              {label}
            </text>
          </g>
        );
      })}

      <path d={areaPath} fill="url(#dcSalesAreaGrad)" />
      <path
        d={linePath}
        fill="none"
        stroke="#0F6B43"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {coords.map((c) => (
        <g key={c.day}>
          <circle
            cx={c.x}
            cy={c.y}
            r="4"
            fill="#FFFFFF"
            stroke="#0F6B43"
            strokeWidth="2.2"
          />
          <text
            x={c.x}
            y={height - 8}
            textAnchor="middle"
            fontSize="11"
            fill="#66766C"
          >
            {c.day}
          </text>
        </g>
      ))}
    </svg>
  );
}

function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadDashboard() {
      try {
        const data = await getDashboardSummary();
        if (isMounted) {
          setSummary(data);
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
            'Could not load dashboard data right now. Please make sure the backend server is running.'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  function handleLogout() {
    logoutOwner();
    navigate('/login', { replace: true });
  }

  function showComingSoon(feature) {
    setNotice(`${feature} page is coming soon.`);
    setTimeout(() => {
      setNotice((prev) =>
        prev === `${feature} page is coming soon.` ? '' : prev
      );
    }, 3500);
  }

  const user = summary?.user || {};
  const shop = summary?.shop || null;
  const stats = summary?.stats || {
    today_orders: 0,
    today_orders_change: 0,
    today_sales: 0,
    today_sales_change: 0,
    pending_payments: 0,
    pending_orders_count: 0,
    week_total_sales: 0,
    week_sales_change: 0,
  };
  const recentOrders = summary?.recent_orders || [];
  const salesOverview = summary?.sales_overview || [];

  const ownerName = user.full_name || user.username || 'Shop Owner';
  const shopName = shop?.name || 'Your Shop';
  const shopSubtitle = [
    shop?.shop_category ? CATEGORY_LABELS[shop.shop_category] || 'Store' : 'Store',
    shop?.city || '',
  ]
    .filter(Boolean)
    .join(' • ');

  return (
    <div className="dashboard-layout">
      <Sidebar
        activeKey="dashboard"
        ordersBadge={stats.today_orders}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onComingSoon={showComingSoon}
        onLogout={handleLogout}
      />

      <div className="dashboard-content-wrap">
        {/* Top Header Bar */}
        <header className="dashboard-topbar">
          <div className="dashboard-shop-block">
            <button
              type="button"
              className="dashboard-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="dashboard-shop-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9.5L4.5 4h15L21 9.5" />
                <path d="M3 9.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
                <path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7" />
              </svg>
            </div>
            <div className="dashboard-shop-meta">
              <span className="dashboard-shop-name">{shopName}</span>
              <span className="dashboard-shop-sub">
                <span className="dashboard-status-dot" aria-hidden="true" />
                {shopSubtitle}
              </span>
            </div>
          </div>

          <div className="dashboard-search-wrap">
            <svg className="dashboard-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              type="search"
              className="dashboard-search-input"
              placeholder="Search orders, products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search orders or products"
            />
          </div>

          <div className="dashboard-topbar-right">
            <button
              type="button"
              className="dashboard-bell-btn"
              onClick={() => showComingSoon('Notifications')}
              aria-label="Notifications"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.7 21a2 2 0 0 1-3.4 0" />
              </svg>
            </button>

            <div className="dashboard-owner-chip">
              <span className="dashboard-owner-avatar" aria-hidden="true">
                {getInitials(ownerName)}
              </span>
              <div className="dashboard-owner-info">
                <span className="dashboard-owner-name">{ownerName}</span>
                <span className="dashboard-owner-role">Owner</span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="dashboard-main">
          {notice && (
            <div className="dashboard-notice" role="status">
              {notice}
            </div>
          )}

          {error && (
            <div className="dashboard-error" role="alert">
              {error}
            </div>
          )}

          <section className="dashboard-heading-row">
            <div>
              <h1 className="dashboard-title">Dashboard</h1>
              <p className="dashboard-subtitle">
                Here&apos;s what&apos;s happening at your store today.
              </p>
            </div>
            <div className="dashboard-heading-actions">
              <div className="dashboard-date-pill">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M16 3v4M8 3v4M3 10h18" />
                </svg>
                <span>Today, {formatTodayLabel()}</span>
              </div>
              <button
                type="button"
                className="dashboard-add-btn"
                onClick={() => showComingSoon('Add Product')}
              >
                + Add Product
              </button>
            </div>
          </section>

          {isLoading ? (
            <p className="dashboard-loading">Loading dashboard summary...</p>
          ) : (
            <>
              {/* 3 KPI Stat Cards */}
              <section className="dashboard-stats-grid" aria-label="Store summary">
                <article className="dashboard-stat-card">
                  <div className="dashboard-stat-icon dashboard-icon-green" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 4h2.5l2.1 10.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7.5H6.2" />
                      <circle cx="9.5" cy="19" r="1.4" />
                      <circle cx="17" cy="19" r="1.4" />
                    </svg>
                  </div>
                  <div className="dashboard-stat-body">
                    <p className="dashboard-stat-label">Today&apos;s Orders</p>
                    <p className="dashboard-stat-value">{stats.today_orders}</p>
                    <p className="dashboard-stat-meta">
                      No orders received yet today
                    </p>
                  </div>
                </article>

                <article className="dashboard-stat-card">
                  <div className="dashboard-stat-icon dashboard-icon-mint" aria-hidden="true">
                    <span className="dashboard-rupee-icon">₹</span>
                  </div>
                  <div className="dashboard-stat-body">
                    <p className="dashboard-stat-label">Today&apos;s Sales</p>
                    <p className="dashboard-stat-value">
                      {formatCurrency(stats.today_sales)}
                    </p>
                    <p className="dashboard-stat-meta">
                      Updates as orders are placed
                    </p>
                  </div>
                </article>

                <article className="dashboard-stat-card">
                  <div className="dashboard-stat-icon dashboard-icon-amber" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="8.5" />
                      <path d="M12 7.5v4.5l3 2" />
                    </svg>
                  </div>
                  <div className="dashboard-stat-body">
                    <p className="dashboard-stat-label">Pending Payments</p>
                    <p className="dashboard-stat-value">
                      {formatCurrency(stats.pending_payments)}
                    </p>
                    <p className="dashboard-stat-meta">
                      {stats.pending_orders_count} orders awaiting payment
                    </p>
                  </div>
                </article>
              </section>

              {/* Bottom 2-Column Section */}
              <section className="dashboard-bottom-grid">
                {/* Recent Orders */}
                <article className="dashboard-panel">
                  <div className="dashboard-panel-header">
                    <div>
                      <h2 className="dashboard-panel-title">Recent Orders</h2>
                      <p className="dashboard-panel-subtitle">
                        Latest customer orders from your store
                      </p>
                    </div>
                    <button
                      type="button"
                      className="dashboard-panel-link"
                      onClick={() => showComingSoon('Orders')}
                    >
                      View all orders &rarr;
                    </button>
                  </div>

                  {recentOrders.length === 0 ? (
                    <div className="dashboard-empty-state">
                      <p className="dashboard-empty-title">No orders yet</p>
                      <p className="dashboard-empty-text">
                        Once customers start ordering on WhatsApp, their latest
                        orders will appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="dashboard-table-wrap">
                      <table className="dashboard-table">
                        <thead>
                          <tr>
                            <th>Customer</th>
                            <th>Order Amount</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentOrders.map((order) => (
                            <tr key={order.id}>
                              <td>{order.customer_name}</td>
                              <td>{formatCurrency(order.amount)}</td>
                              <td>
                                <span
                                  className={`dashboard-status-pill dashboard-pill-${String(
                                    order.status || 'pending'
                                  ).toLowerCase()}`}
                                >
                                  {order.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </article>

                {/* Sales Overview */}
                <article className="dashboard-panel">
                  <div className="dashboard-panel-header">
                    <div>
                      <h2 className="dashboard-panel-title">Sales Overview</h2>
                      <p className="dashboard-panel-subtitle">Last 7 days</p>
                    </div>
                    <span className="dashboard-week-pill">This week</span>
                  </div>

                  <div className="dashboard-sales-summary">
                    <span className="dashboard-sales-total">
                      {formatCurrency(stats.week_total_sales)}
                    </span>
                    <span className="dashboard-growth-pill">
                      &uarr; {stats.week_sales_change}%
                    </span>
                  </div>
                  <p className="dashboard-sales-caption">Total sales</p>

                  <SalesOverviewChart data={salesOverview} />
                </article>
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default DashboardPage;

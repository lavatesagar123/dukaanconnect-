import { useCallback, useEffect, useState } from 'react';
import { fetchDashboardSummary } from '../api/dashboard';
import './DashboardPage.css';

const REFRESH_INTERVAL_MS = 30000;

function formatCurrency(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setIsLoading(true);
    }
    setError('');
    try {
      const data = await fetchDashboardSummary();
      setSummary(data);
    } catch {
      setError('Could not load dashboard data. Please check the server and try again.');
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadDashboard();

    const intervalId = window.setInterval(() => {
      loadDashboard({ silent: true });
    }, REFRESH_INTERVAL_MS);

    function handleRefreshOnReturn() {
      if (document.visibilityState === 'visible') {
        loadDashboard({ silent: true });
      }
    }

    window.addEventListener('focus', handleRefreshOnReturn);
    document.addEventListener('visibilitychange', handleRefreshOnReturn);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleRefreshOnReturn);
      document.removeEventListener('visibilitychange', handleRefreshOnReturn);
    };
  }, [loadDashboard]);

  const stats = summary?.stats || null;
  const recentOrders = summary?.recent_orders || [];
  const salesOverview = summary?.sales_overview || [];
  const maxSale = salesOverview.reduce(
    (max, item) => Math.max(max, Number(item.amount || 0)),
    0
  );
  const hasAnySales = maxSale > 0;

  return (
    <div className="dashboard-home-page">
      {error && (
        <div className="dashboard-home-alert" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="dashboard-home-retry-btn"
            onClick={() => loadDashboard()}
          >
            Retry
          </button>
        </div>
      )}

      {/* Three compact summary cards */}
      <section className="dashboard-home-stats" aria-label="Summary cards">
        <article className="dashboard-home-stat-card">
          <div className="dashboard-home-stat-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 4.5h2.4l2 10a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7.5H6.2" />
              <circle cx="9.5" cy="19" r="1.3" />
              <circle cx="16.8" cy="19" r="1.3" />
            </svg>
          </div>
          <div>
            <p className="dashboard-home-stat-label">Today&apos;s Orders</p>
            <p className="dashboard-home-stat-value">
              {isLoading && !stats ? '...' : stats?.today_orders ?? 0}
            </p>
            <p className="dashboard-home-stat-sub">Orders received today</p>
          </div>
        </article>

        <article className="dashboard-home-stat-card">
          <div className="dashboard-home-stat-icon" aria-hidden="true">
            <span className="dashboard-home-rupee">₹</span>
          </div>
          <div>
            <p className="dashboard-home-stat-label">Today&apos;s Sales</p>
            <p className="dashboard-home-stat-value">
              {isLoading && !stats ? '...' : formatCurrency(stats?.today_sales)}
            </p>
            <p className="dashboard-home-stat-sub">Paid sales completed today</p>
          </div>
        </article>

        <article className="dashboard-home-stat-card">
          <div
            className="dashboard-home-stat-icon dashboard-home-stat-icon-amber"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="8.5" />
              <path d="M12 7.5v4.5l3 2" />
            </svg>
          </div>
          <div>
            <p className="dashboard-home-stat-label">Pending Payments</p>
            <p className="dashboard-home-stat-value">
              {isLoading && !stats
                ? '...'
                : formatCurrency(stats?.pending_payments)}
            </p>
            <p className="dashboard-home-stat-sub">
              {stats?.pending_orders_count
                ? `${stats.pending_orders_count} order${
                    stats.pending_orders_count === 1 ? '' : 's'
                  } awaiting payment`
                : 'Amount yet to collect'}
            </p>
          </div>
        </article>
      </section>

      {/* Lower two-column section */}
      <section className="dashboard-home-lower">
        <article className="dashboard-home-card">
          <div className="dashboard-home-card-header">
            <h2 className="dashboard-home-card-title">Recent Orders</h2>
          </div>

          <div className="dashboard-home-table-wrap">
            <table className="dashboard-home-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {isLoading && !summary ? (
                  <tr>
                    <td colSpan={3} className="dashboard-home-empty-cell">
                      Loading recent orders...
                    </td>
                  </tr>
                ) : recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="dashboard-home-empty-cell">
                      No orders yet. New customer orders will appear here.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order) => (
                    <tr key={order.id} className="dashboard-home-order-row">
                      <td>
                        <div className="dashboard-home-order-customer">
                          <strong>{order.customer_name}</strong>
                          <span>{order.order_code}</span>
                        </div>
                      </td>
                      <td>{formatCurrency(order.total_amount)}</td>
                      <td>
                        <span
                          className={`dashboard-home-status dashboard-home-status-${order.order_status}`}
                        >
                          {order.order_status_display}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className="dashboard-home-card">
          <div className="dashboard-home-card-header">
            <h2 className="dashboard-home-card-title">Sales Overview</h2>
            <p className="dashboard-home-card-subtitle">
              Last 7 days
              {stats && hasAnySales
                ? ` • ${formatCurrency(stats.week_total_sales)}`
                : ''}
            </p>
          </div>

          <div
            className="dashboard-home-bars"
            role="img"
            aria-label="Sales bar chart for the last 7 days"
          >
            {(salesOverview.length > 0
              ? salesOverview
              : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => ({
                  date: d,
                  day: d,
                  amount: 0,
                }))
            ).map((item) => {
              const amount = Number(item.amount || 0);
              const heightPct = hasAnySales && amount > 0
                ? Math.max(8, Math.round((amount / maxSale) * 100))
                : 0;
              return (
                <div
                  key={item.date || item.day}
                  className="dashboard-home-bar-col"
                  title={`${item.day}: ${formatCurrency(amount)}`}
                >
                  <div className="dashboard-home-bar-track">
                    <div
                      className={`dashboard-home-bar${
                        amount > 0 ? ' dashboard-home-bar-filled' : ''
                      }`}
                      style={
                        amount > 0 ? { height: `${heightPct}%` } : undefined
                      }
                    />
                  </div>
                  <span className="dashboard-home-bar-day">{item.day}</span>
                </div>
              );
            })}
          </div>

          {!isLoading && !hasAnySales && (
            <p className="dashboard-home-chart-empty">
              Sales chart will update after your first paid orders.
            </p>
          )}
        </article>
      </section>
    </div>
  );
}

export default DashboardPage;

import './DashboardPage.css';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function DashboardPage() {
  return (
    <div className="dashboard-home-page">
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
            <p className="dashboard-home-stat-value">0</p>
            <p className="dashboard-home-stat-sub">Orders received today</p>
          </div>
        </article>

        <article className="dashboard-home-stat-card">
          <div className="dashboard-home-stat-icon" aria-hidden="true">
            <span className="dashboard-home-rupee">₹</span>
          </div>
          <div>
            <p className="dashboard-home-stat-label">Today&apos;s Sales</p>
            <p className="dashboard-home-stat-value">₹0</p>
            <p className="dashboard-home-stat-sub">Sales completed today</p>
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
            <p className="dashboard-home-stat-value">₹0</p>
            <p className="dashboard-home-stat-sub">Amount yet to collect</p>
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
                <tr>
                  <td colSpan={3} className="dashboard-home-empty-cell">
                    No orders yet. New customer orders will appear here.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>

        <article className="dashboard-home-card">
          <div className="dashboard-home-card-header">
            <h2 className="dashboard-home-card-title">Sales Overview</h2>
            <p className="dashboard-home-card-subtitle">Last 7 days</p>
          </div>

          <div
            className="dashboard-home-bars"
            role="img"
            aria-label="Sales bar chart for Monday through Sunday with no sales yet"
          >
            {DAYS.map((day) => (
              <div key={day} className="dashboard-home-bar-col">
                <div className="dashboard-home-bar-track">
                  <div className="dashboard-home-bar" />
                </div>
                <span className="dashboard-home-bar-day">{day}</span>
              </div>
            ))}
          </div>

          <p className="dashboard-home-chart-empty">
            Sales chart will update after your first completed orders.
          </p>
        </article>
      </section>
    </div>
  );
}

export default DashboardPage;

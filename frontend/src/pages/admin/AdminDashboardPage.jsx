import { useEffect, useState } from 'react';
import { fetchAdminDashboard } from '../../api/admin';

function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        setData(await fetchAdminDashboard());
      } catch {
        setError('Could not load platform dashboard.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div className="adm-card">Loading dashboard...</div>;
  if (error) return <div className="adm-alert">{error}</div>;

  const stats = data?.stats || {};
  const recentLogs = data?.recent_logs || [];

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h2 className="adm-page-title">Platform Dashboard</h2>
          <p className="adm-page-sub">Platform-level shop and owner overview.</p>
        </div>
      </div>

      <div className="adm-stats-grid">
        <article className="adm-stat-card">
          <p className="adm-stat-label">Total Shops</p>
          <p className="adm-stat-value">{stats.total_shops ?? 0}</p>
        </article>
        <article className="adm-stat-card">
          <p className="adm-stat-label">Active Shops</p>
          <p className="adm-stat-value">{stats.active_shops ?? 0}</p>
        </article>
        <article className="adm-stat-card">
          <p className="adm-stat-label">Pending Shops</p>
          <p className="adm-stat-value">{stats.pending_shops ?? 0}</p>
        </article>
        <article className="adm-stat-card">
          <p className="adm-stat-label">Suspended Shops</p>
          <p className="adm-stat-value">{stats.suspended_shops ?? 0}</p>
        </article>
        <article className="adm-stat-card">
          <p className="adm-stat-label">Registered Owners</p>
          <p className="adm-stat-value">{stats.registered_owners ?? 0}</p>
        </article>
      </div>

      <section className="adm-card">
        <h3 className="adm-card-title">Recent Admin Activity</h3>
        {recentLogs.length === 0 ? (
          <p className="adm-page-sub">No audit logs yet.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {recentLogs.map((log) => (
                  <tr key={log.id}>
                    <td><strong>{log.action}</strong></td>
                    <td>{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

export default AdminDashboardPage;

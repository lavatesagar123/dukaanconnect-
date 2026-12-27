import { useCallback, useEffect, useState } from 'react';
import { fetchAdminShops, updateAdminShop } from '../../api/admin';

function statusPillClass(status) {
  if (status === 'approved') return 'adm-pill adm-pill-green';
  if (status === 'pending') return 'adm-pill adm-pill-amber';
  if (status === 'suspended') return 'adm-pill adm-pill-red';
  return 'adm-pill adm-pill-gray';
}

function AdminShopsPage() {
  const [shops, setShops] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadShops = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      setShops(await fetchAdminShops(params));
    } catch {
      setError('Could not load shops.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadShops();
  }, [loadShops]);

  async function handleUpdate(shop, payload) {
    setBusyId(shop.id);
    setError('');
    try {
      const updated = await updateAdminShop(shop.id, payload);
      setShops((prev) =>
        prev.map((s) => (s.id === shop.id ? { ...s, ...updated } : s))
      );
    } catch {
      setError('Could not update shop status.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h2 className="adm-page-title">Shop Management</h2>
          <p className="adm-page-sub">Search, approve, activate, or suspend shops.</p>
        </div>

        <div className="adm-toolbar">
          <input
            type="search"
            className="adm-input"
            placeholder="Search shop, city, owner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="adm-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </div>

      {error && <div className="adm-alert">{error}</div>}

      <div className="adm-card">
        {loading ? (
          <p className="adm-page-sub">Loading shops...</p>
        ) : shops.length === 0 ? (
          <p className="adm-page-sub">No matching shops found.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Shop</th>
                  <th>Owner</th>
                  <th>Category</th>
                  <th>Products</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {shops.map((shop) => (
                  <tr key={shop.id}>
                    <td>
                      <strong>{shop.name}</strong>
                      <div className="adm-page-sub">{shop.city || shop.slug}</div>
                    </td>
                    <td>{shop.owner_name}</td>
                    <td>{shop.shop_category_display}</td>
                    <td>{shop.product_count}</td>
                    <td>
                      <span className={statusPillClass(shop.approval_status)}>
                        {shop.approval_status_display}
                      </span>
                    </td>
                    <td>
                      <div className="adm-toolbar">
                        {shop.approval_status !== 'approved' && (
                          <button
                            type="button"
                            className="adm-btn adm-btn-primary adm-btn-sm"
                            disabled={busyId === shop.id}
                            onClick={() =>
                              handleUpdate(shop, { approval_status: 'approved' })
                            }
                          >
                            Approve / Activate
                          </button>
                        )}
                        {shop.approval_status !== 'suspended' && (
                          <button
                            type="button"
                            className="adm-btn adm-btn-danger adm-btn-sm"
                            disabled={busyId === shop.id}
                            onClick={() =>
                              handleUpdate(shop, { approval_status: 'suspended' })
                            }
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

export default AdminShopsPage;

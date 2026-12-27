import { useCallback, useEffect, useState } from 'react';
import { fetchAdminOwners, updateAdminOwner } from '../../api/admin';

function AdminOwnersPage() {
  const [owners, setOwners] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadOwners = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = search.trim() ? { search: search.trim() } : {};
      setOwners(await fetchAdminOwners(params));
    } catch {
      setError('Could not load shop owners.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadOwners();
  }, [loadOwners]);

  async function toggleOwner(owner) {
    setBusyId(owner.id);
    setError('');
    try {
      const updated = await updateAdminOwner(owner.id, {
        is_active: !owner.is_active,
      });
      setOwners((prev) =>
        prev.map((o) =>
          o.id === owner.id ? { ...o, is_active: updated.is_active } : o
        )
      );
    } catch {
      setError('Could not update owner account status.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h2 className="adm-page-title">Shop Owners</h2>
          <p className="adm-page-sub">View owner details and manage account access.</p>
        </div>
        <input
          type="search"
          className="adm-input"
          placeholder="Search name, email, mobile..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && <div className="adm-alert">{error}</div>}

      <div className="adm-card">
        {loading ? (
          <p className="adm-page-sub">Loading owners...</p>
        ) : owners.length === 0 ? (
          <p className="adm-page-sub">No owners found.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Owner</th>
                  <th>Mobile</th>
                  <th>Shop</th>
                  <th>Account</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {owners.map((owner) => (
                  <tr key={owner.id}>
                    <td>
                      <strong>{owner.full_name}</strong>
                      <div className="adm-page-sub">{owner.email || owner.username}</div>
                    </td>
                    <td>{owner.mobile_number || '-'}</td>
                    <td>{owner.shop_name || 'No shop'}</td>
                    <td>
                      <span
                        className={`adm-pill ${
                          owner.is_active ? 'adm-pill-green' : 'adm-pill-red'
                        }`}
                      >
                        {owner.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`adm-btn adm-btn-sm ${
                          owner.is_active ? 'adm-btn-danger' : 'adm-btn-primary'
                        }`}
                        disabled={busyId === owner.id}
                        onClick={() => toggleOwner(owner)}
                      >
                        {owner.is_active ? 'Disable' : 'Activate'}
                      </button>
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

export default AdminOwnersPage;

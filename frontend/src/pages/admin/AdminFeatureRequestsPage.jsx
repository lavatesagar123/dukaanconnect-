import { useCallback, useEffect, useState } from 'react';
import { fetchAdminFeatures, updateAdminFeature } from '../../api/features';

const STATUS_OPTIONS = [
  { value: 'pending_review', label: 'Pending Review' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'planned', label: 'Planned' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'rejected', label: 'Rejected' },
];

const CATEGORIES = [
  { value: 'orders', label: 'Orders & Checkout' },
  { value: 'products', label: 'Products & Inventory' },
  { value: 'payments', label: 'Payments & UPI' },
  { value: 'whatsapp', label: 'WhatsApp Integration' },
  { value: 'storefront', label: 'Public Shop Page' },
  { value: 'analytics', label: 'Dashboard & Analytics' },
  { value: 'other', label: 'Other' },
];

function statusPillClass(status) {
  if (status === 'completed') return 'adm-pill adm-pill-green';
  if (status === 'rejected') return 'adm-pill adm-pill-red';
  if (status === 'planned' || status === 'in_progress') return 'adm-pill adm-pill-amber';
  return 'adm-pill adm-pill-gray';
}

function AdminFeatureRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sort, setSort] = useState('popular');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selected, setSelected] = useState(null);
  const [editStatus, setEditStatus] = useState('pending_review');
  const [editPublic, setEditPublic] = useState(false);
  const [editResponse, setEditResponse] = useState('');
  const [saving, setSaving] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { sort };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (categoryFilter) params.category = categoryFilter;
      setRequests(await fetchAdminFeatures(params));
    } catch {
      setError('Could not load feature requests.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, categoryFilter, sort]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  function openReview(item) {
    setSelected(item);
    setEditStatus(item.status);
    setEditPublic(Boolean(item.is_public));
    setEditResponse(item.admin_response || '');
    setError('');
  }

  async function handleSaveReview(e) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError('');
    try {
      const updated = await updateAdminFeature(selected.id, {
        status: editStatus,
        is_public: editPublic,
        admin_response: editResponse.trim(),
      });
      setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setSelected(null);
    } catch {
      setError('Could not save review updates.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h2 className="adm-page-title">Feature Requests</h2>
          <p className="adm-page-sub">
            Review, approve, respond to, and prioritize shop owner feature requests.
          </p>
        </div>

        <div className="adm-toolbar">
          <input
            type="search"
            className="adm-input"
            placeholder="Search title, shop, owner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="adm-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          <select
            className="adm-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
          <select
            className="adm-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="popular">Most Voted</option>
            <option value="newest">Newest</option>
          </select>
        </div>
      </div>

      {error && <div className="adm-alert">{error}</div>}

      <div className="adm-card">
        {loading ? (
          <p className="adm-page-sub">Loading feature requests...</p>
        ) : requests.length === 0 ? (
          <p className="adm-page-sub">No feature requests found.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Shop / Owner</th>
                  <th>Votes</th>
                  <th>Community</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.title}</strong></td>
                    <td>{item.category_display}</td>
                    <td>
                      <strong>{item.shop_name}</strong>
                      <div className="adm-page-sub">{item.owner_name}</div>
                    </td>
                    <td><strong>{item.vote_count}</strong></td>
                    <td>
                      <span
                        className={`adm-pill ${
                          item.is_public ? 'adm-pill-green' : 'adm-pill-gray'
                        }`}
                      >
                        {item.is_public ? 'Public' : 'Hidden'}
                      </span>
                    </td>
                    <td>
                      <span className={statusPillClass(item.status)}>
                        {item.status_display}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="adm-btn adm-btn-sm adm-btn-primary"
                        onClick={() => openReview(item)}
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <form className="adm-card" onSubmit={handleSaveReview}>
          <div className="adm-page-head" style={{ marginBottom: 12 }}>
            <div>
              <h3 className="adm-card-title" style={{ margin: 0 }}>
                Review: {selected.title}
              </h3>
              <p className="adm-page-sub">
                Submitted by {selected.owner_name} ({selected.shop_name}) •{' '}
                {selected.vote_count} votes
              </p>
            </div>
            <button
              type="button"
              className="adm-btn adm-btn-sm"
              onClick={() => setSelected(null)}
            >
              Close
            </button>
          </div>

          <p style={{ margin: '0 0 14px', fontSize: '0.92rem' }}>
            {selected.description}
          </p>

          <div className="adm-form-grid">
            <label className="adm-field">
              <span>Status</span>
              <select
                className="adm-select"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </label>

            <label className="adm-field" style={{ justifyContent: 'center' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={editPublic}
                  onChange={(e) => setEditPublic(e.target.checked)}
                />
                Show on Community Feature Board
              </span>
            </label>
          </div>

          <label className="adm-field" style={{ marginTop: 12 }}>
            <span>Admin Response</span>
            <textarea
              rows={3}
              className="adm-textarea"
              value={editResponse}
              onChange={(e) => setEditResponse(e.target.value)}
              placeholder="Write a response visible to the shop owner (and community if public)..."
            />
          </label>

          <div style={{ marginTop: 12, display: 'flex', gap: 10 }}>
            <button
              type="submit"
              className="adm-btn adm-btn-primary"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Review'}
            </button>
            <button
              type="button"
              className="adm-btn"
              onClick={() => setSelected(null)}
            >
              Cancel
            </button>
          </div>

          {selected.status_history && selected.status_history.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h4 className="adm-card-title" style={{ fontSize: '0.9rem' }}>
                Status History
              </h4>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem', color: '#4f6156' }}>
                {selected.status_history.map((h) => (
                  <li key={h.id}>
                    <strong>{h.new_status}</strong> by {h.changed_by_name}
                    {h.note ? ` — ${h.note}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>
      )}
    </>
  );
}

export default AdminFeatureRequestsPage;

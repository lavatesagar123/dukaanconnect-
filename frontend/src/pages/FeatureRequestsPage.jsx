import { useCallback, useEffect, useState } from 'react';
import {
  createFeatureRequest,
  fetchCommunityFeatures,
  fetchMyFeatureRequests,
  removeFeatureVote,
  upvoteFeature,
} from '../api/features';
import './FeatureRequestsPage.css';

const CATEGORIES = [
  { value: 'orders', label: 'Orders & Checkout' },
  { value: 'products', label: 'Products & Inventory' },
  { value: 'payments', label: 'Payments & UPI' },
  { value: 'whatsapp', label: 'WhatsApp Integration' },
  { value: 'storefront', label: 'Public Shop Page' },
  { value: 'analytics', label: 'Dashboard & Analytics' },
  { value: 'other', label: 'Other' },
];

function statusClass(status) {
  if (status === 'completed') return 'feat-pill feat-pill-green';
  if (status === 'in_progress' || status === 'planned') return 'feat-pill feat-pill-blue';
  if (status === 'rejected') return 'feat-pill feat-pill-red';
  return 'feat-pill feat-pill-amber';
}

function FeatureRequestsPage() {
  const [tab, setTab] = useState('community'); // 'community' | 'mine'
  const [myRequests, setMyRequests] = useState([]);
  const [community, setCommunity] = useState([]);
  const [sort, setSort] = useState('popular');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    title: '',
    category: 'orders',
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [votingId, setVotingId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { sort };
      if (categoryFilter) params.category = categoryFilter;
      const [mineData, commData] = await Promise.all([
        fetchMyFeatureRequests(),
        fetchCommunityFeatures(params),
      ]);
      setMyRequests(mineData);
      setCommunity(commData);
    } catch {
      setError('Could not load feature requests. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [sort, categoryFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const created = await createFeatureRequest({
        title: form.title.trim(),
        category: form.category,
        description: form.description.trim(),
      });
      setMyRequests((prev) => [created, ...prev]);
      setForm({ title: '', category: 'orders', description: '' });
      setSuccess('Feature request submitted! It is now pending admin review.');
      setTab('mine');
    } catch (err) {
      const data = err.response?.data;
      const first =
        data && typeof data === 'object' ? Object.values(data).flat()[0] : null;
      setError(first || 'Could not submit feature request.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleVote(item) {
    setVotingId(item.id);
    setError('');
    try {
      const res = item.has_voted
        ? await removeFeatureVote(item.id)
        : await upvoteFeature(item.id);
      setCommunity((prev) => {
        const updated = prev.map((f) =>
          f.id === item.id
            ? { ...f, vote_count: res.vote_count, has_voted: res.has_voted }
            : f
        );
        if (sort === 'popular') {
          return [...updated].sort((a, b) => b.vote_count - a.vote_count);
        }
        return updated;
      });
      setMyRequests((prev) =>
        prev.map((f) =>
          f.id === item.id
            ? { ...f, vote_count: res.vote_count, has_voted: res.has_voted }
            : f
        )
      );
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not update vote.');
    } finally {
      setVotingId(null);
    }
  }

  return (
    <section className="feat-page">
      <div className="feat-header">
        <div>
          <h2 className="feat-title">Feature Requests</h2>
          <p className="feat-subtitle">
            Suggest improvements for DukaanConnect and vote on community ideas.
          </p>
        </div>
      </div>

      {error && <div className="feat-alert feat-alert-error" role="alert">{error}</div>}
      {success && <div className="feat-alert feat-alert-success" role="status">{success}</div>}

      <form className="feat-card" onSubmit={handleSubmit}>
        <h3 className="feat-card-title">Submit a Feature Request</h3>
        <div className="feat-form-grid">
          <label className="feat-field">
            <span>Title *</span>
            <input
              type="text"
              className="feat-input"
              required
              minLength={4}
              maxLength={150}
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Bulk price update for products"
            />
          </label>
          <label className="feat-field">
            <span>Category</span>
            <select
              className="feat-input"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="feat-field">
          <span>Description *</span>
          <textarea
            rows={3}
            className="feat-input feat-textarea"
            required
            minLength={10}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Describe how this feature will help your shop..."
          />
        </label>
        <div className="feat-form-actions">
          <button type="submit" className="feat-btn-primary" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Request'}
          </button>
        </div>
      </form>

      <div className="feat-tabs-bar">
        <div className="feat-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'community'}
            className={`feat-tab${tab === 'community' ? ' feat-tab-active' : ''}`}
            onClick={() => setTab('community')}
          >
            Community Board ({community.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'mine'}
            className={`feat-tab${tab === 'mine' ? ' feat-tab-active' : ''}`}
            onClick={() => setTab('mine')}
          >
            My Requests ({myRequests.length})
          </button>
        </div>

        {tab === 'community' && (
          <div className="feat-filters">
            <select
              className="feat-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
            <select
              className="feat-select"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="popular">Most Voted</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <div className="feat-card feat-empty">Loading feature requests...</div>
      ) : tab === 'community' ? (
        community.length === 0 ? (
          <div className="feat-card feat-empty">
            No approved community feature requests yet. Submit one above!
          </div>
        ) : (
          <div className="feat-list">
            {community.map((item) => (
              <article key={item.id} className="feat-card feat-item">
                <button
                  type="button"
                  className={`feat-vote-btn${item.has_voted ? ' feat-vote-active' : ''}`}
                  disabled={votingId === item.id}
                  onClick={() => handleToggleVote(item)}
                  aria-label={item.has_voted ? 'Remove vote' : 'Upvote feature request'}
                >
                  <span className="feat-vote-arrow" aria-hidden="true">▲</span>
                  <span className="feat-vote-count">{item.vote_count}</span>
                </button>
                <div className="feat-item-body">
                  <div className="feat-item-head">
                    <h4 className="feat-item-title">{item.title}</h4>
                    <span className={statusClass(item.status)}>{item.status_display}</span>
                  </div>
                  <p className="feat-item-meta">{item.category_display}</p>
                  <p className="feat-item-desc">{item.description}</p>
                  {item.admin_response && (
                    <div className="feat-response">
                      <strong>Admin Response:</strong> {item.admin_response}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )
      ) : myRequests.length === 0 ? (
        <div className="feat-card feat-empty">
          You have not submitted any feature requests yet.
        </div>
      ) : (
        <div className="feat-list">
          {myRequests.map((item) => (
            <article key={item.id} className="feat-card feat-item">
              <div className="feat-vote-static" title="Total votes">
                <span className="feat-vote-arrow" aria-hidden="true">▲</span>
                <span className="feat-vote-count">{item.vote_count}</span>
              </div>
              <div className="feat-item-body">
                <div className="feat-item-head">
                  <h4 className="feat-item-title">{item.title}</h4>
                  <span className={statusClass(item.status)}>{item.status_display}</span>
                </div>
                <p className="feat-item-meta">
                  {item.category_display}
                  {item.is_public ? ' • Visible on Community Board' : ' • Private (Pending Approval)'}
                </p>
                <p className="feat-item-desc">{item.description}</p>
                {item.admin_response && (
                  <div className="feat-response">
                    <strong>Admin Response:</strong> {item.admin_response}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default FeatureRequestsPage;

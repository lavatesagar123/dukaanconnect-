import { useEffect, useState } from 'react';
import {
  createAdminPlan,
  fetchAdminPlans,
  updateAdminPlan,
} from '../../api/admin';

function AdminSubscriptionsPage() {
  const [plans, setPlans] = useState([]);
  const [form, setForm] = useState({
    name: '',
    monthly_price: '0',
    max_products: '',
    description: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        setPlans(await fetchAdminPlans());
      } catch {
        setError('Could not load subscription plans.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: form.name.trim(),
        monthly_price: form.monthly_price || '0',
        max_products: form.max_products ? Number(form.max_products) : null,
        description: form.description.trim(),
      };
      const created = await createAdminPlan(payload);
      setPlans((prev) => [...prev, created]);
      setForm({ name: '', monthly_price: '0', max_products: '', description: '' });
    } catch {
      setError('Could not create subscription plan.');
    } finally {
      setSaving(false);
    }
  }

  async function togglePlan(plan) {
    try {
      const updated = await updateAdminPlan(plan.id, {
        is_active: !plan.is_active,
      });
      setPlans((prev) => prev.map((p) => (p.id === plan.id ? updated : p)));
    } catch {
      setError('Could not update plan.');
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h2 className="adm-page-title">Subscription Plans</h2>
          <p className="adm-page-sub">Prepare monetization plans for future billing.</p>
        </div>
      </div>

      {error && <div className="adm-alert">{error}</div>}

      <form className="adm-card" onSubmit={handleCreate}>
        <h3 className="adm-card-title">Create Plan</h3>
        <div className="adm-form-grid">
          <label className="adm-field">
            <span>Plan Name *</span>
            <input
              type="text"
              className="adm-input"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Growth"
            />
          </label>
          <label className="adm-field">
            <span>Monthly Price (₹)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              className="adm-input"
              value={form.monthly_price}
              onChange={(e) =>
                setForm((p) => ({ ...p, monthly_price: e.target.value }))
              }
            />
          </label>
          <label className="adm-field">
            <span>Max Products (optional)</span>
            <input
              type="number"
              min="1"
              className="adm-input"
              value={form.max_products}
              onChange={(e) =>
                setForm((p) => ({ ...p, max_products: e.target.value }))
              }
              placeholder="Unlimited"
            />
          </label>
        </div>
        <label className="adm-field" style={{ marginTop: 12 }}>
          <span>Description</span>
          <textarea
            rows={2}
            className="adm-textarea"
            value={form.description}
            onChange={(e) =>
              setForm((p) => ({ ...p, description: e.target.value }))
            }
          />
        </label>
        <div style={{ marginTop: 12 }}>
          <button
            type="submit"
            className="adm-btn adm-btn-primary"
            disabled={saving}
          >
            {saving ? 'Creating...' : 'Create Plan'}
          </button>
        </div>
      </form>

      <div className="adm-card">
        {loading ? (
          <p className="adm-page-sub">Loading plans...</p>
        ) : plans.length === 0 ? (
          <p className="adm-page-sub">No subscription plans created yet.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Price</th>
                  <th>Max Products</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((plan) => (
                  <tr key={plan.id}>
                    <td>
                      <strong>{plan.name}</strong>
                      {plan.description && (
                        <div className="adm-page-sub">{plan.description}</div>
                      )}
                    </td>
                    <td>₹{Number(plan.monthly_price).toLocaleString('en-IN')}/mo</td>
                    <td>{plan.max_products ?? 'Unlimited'}</td>
                    <td>
                      <span
                        className={`adm-pill ${
                          plan.is_active ? 'adm-pill-green' : 'adm-pill-gray'
                        }`}
                      >
                        {plan.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="adm-btn adm-btn-sm"
                        onClick={() => togglePlan(plan)}
                      >
                        {plan.is_active ? 'Disable' : 'Enable'}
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

export default AdminSubscriptionsPage;

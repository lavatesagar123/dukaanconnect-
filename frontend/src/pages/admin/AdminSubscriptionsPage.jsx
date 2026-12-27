import { useCallback, useEffect, useState } from 'react';
import {
  createAdminPlan,
  fetchAdminPlans,
  updateAdminPlan,
} from '../../api/admin';
import {
  fetchAdminShopSubscriptions,
  updateAdminShopSubscription,
} from '../../api/subscriptions';

function formatCurrency(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function statusPillClass(status) {
  if (status === 'active') return 'adm-pill adm-pill-green';
  if (status === 'pending_payment') return 'adm-pill adm-pill-amber';
  return 'adm-pill adm-pill-red';
}

const EMPTY_PLAN = {
  name: '',
  description: '',
  monthly_price: '0',
  yearly_price: '0',
  duration_days: '30',
  max_products: '',
  max_orders: '',
  featuresText: '',
  is_published: true,
  is_active: true,
};

function AdminSubscriptionsPage() {
  const [tab, setTab] = useState('plans'); // 'plans' | 'shops'
  const [plans, setPlans] = useState([]);
  const [shopSubs, setShopSubs] = useState([]);
  const [form, setForm] = useState(EMPTY_PLAN);
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const [selectedShopSub, setSelectedShopSub] = useState(null);
  const [assignForm, setAssignForm] = useState({
    action: 'assign',
    plan_id: '',
    billing_cycle: 'monthly',
    verify_payment: true,
    transaction_reference: '',
    note: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [planData, subData] = await Promise.all([
        fetchAdminPlans(),
        fetchAdminShopSubscriptions(),
      ]);
      setPlans(planData);
      setShopSubs(subData);
    } catch {
      setError('Could not load subscription data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function startEditPlan(plan) {
    setEditingPlanId(plan.id);
    setForm({
      name: plan.name,
      description: plan.description || '',
      monthly_price: String(plan.monthly_price),
      yearly_price: String(plan.yearly_price || 0),
      duration_days: String(plan.duration_days || 30),
      max_products: plan.max_products !== null ? String(plan.max_products) : '',
      max_orders: plan.max_orders !== null ? String(plan.max_orders) : '',
      featuresText: (plan.features || []).join('\n'),
      is_published: Boolean(plan.is_published),
      is_active: Boolean(plan.is_active),
    });
    setMsg('');
    setError('');
  }

  async function handleSavePlan(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMsg('');
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        monthly_price: form.monthly_price || '0',
        yearly_price: form.yearly_price || '0',
        duration_days: Number(form.duration_days || 30),
        max_products: form.max_products === '' ? null : Number(form.max_products),
        max_orders: form.max_orders === '' ? null : Number(form.max_orders),
        features: form.featuresText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        is_published: form.is_published,
        is_active: form.is_active,
      };
      if (editingPlanId) {
        await updateAdminPlan(editingPlanId, payload);
        setMsg('Subscription plan updated.');
      } else {
        await createAdminPlan(payload);
        setMsg('Subscription plan created.');
      }
      setEditingPlanId(null);
      setForm(EMPTY_PLAN);
      await loadAll();
    } catch {
      setError('Could not save subscription plan.');
    } finally {
      setSaving(false);
    }
  }

  async function togglePlanField(plan, field) {
    try {
      const updated = await updateAdminPlan(plan.id, { [field]: !plan[field] });
      setPlans((prev) => prev.map((p) => (p.id === plan.id ? updated : p)));
    } catch {
      setError('Could not update plan.');
    }
  }

  function openManageShop(sub) {
    setSelectedShopSub(sub);
    setAssignForm({
      action: 'assign',
      plan_id: String(sub.plan),
      billing_cycle: sub.billing_cycle || 'monthly',
      verify_payment: true,
      transaction_reference: '',
      note: '',
    });
    setMsg('');
    setError('');
  }

  async function handleManageShop(e) {
    e.preventDefault();
    if (!selectedShopSub) return;
    setSaving(true);
    setError('');
    setMsg('');
    try {
      await updateAdminShopSubscription(selectedShopSub.shop_id, {
        ...assignForm,
        plan_id: assignForm.plan_id ? Number(assignForm.plan_id) : undefined,
      });
      setMsg(`Updated subscription for ${selectedShopSub.shop_name}.`);
      setSelectedShopSub(null);
      await loadAll();
    } catch {
      setError('Could not update shop subscription.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h2 className="adm-page-title">Subscription Management</h2>
          <p className="adm-page-sub">
            Configure plans and manage shop subscriptions across DukaanConnect.
          </p>
        </div>
        <div className="adm-toolbar">
          <button
            type="button"
            className={`adm-btn${tab === 'plans' ? ' adm-btn-primary' : ''}`}
            onClick={() => setTab('plans')}
          >
            Plans ({plans.length})
          </button>
          <button
            type="button"
            className={`adm-btn${tab === 'shops' ? ' adm-btn-primary' : ''}`}
            onClick={() => setTab('shops')}
          >
            Shop Subscriptions ({shopSubs.length})
          </button>
        </div>
      </div>

      {error && <div className="adm-alert">{error}</div>}
      {msg && <div className="adm-alert adm-alert-success">{msg}</div>}

      {tab === 'plans' ? (
        <>
          <form className="adm-card" onSubmit={handleSavePlan}>
            <h3 className="adm-card-title">
              {editingPlanId ? 'Edit Subscription Plan' : 'Create Subscription Plan'}
            </h3>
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
                  onChange={(e) => setForm((p) => ({ ...p, monthly_price: e.target.value }))}
                />
              </label>
              <label className="adm-field">
                <span>Yearly Price (₹)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="adm-input"
                  value={form.yearly_price}
                  onChange={(e) => setForm((p) => ({ ...p, yearly_price: e.target.value }))}
                />
              </label>
              <label className="adm-field">
                <span>Duration (days)</span>
                <input
                  type="number"
                  min="1"
                  className="adm-input"
                  value={form.duration_days}
                  onChange={(e) => setForm((p) => ({ ...p, duration_days: e.target.value }))}
                />
              </label>
              <label className="adm-field">
                <span>Max Products (blank = unlimited)</span>
                <input
                  type="number"
                  min="0"
                  className="adm-input"
                  value={form.max_products}
                  onChange={(e) => setForm((p) => ({ ...p, max_products: e.target.value }))}
                  placeholder="Unlimited"
                />
              </label>
              <label className="adm-field">
                <span>Max Orders (blank = unlimited)</span>
                <input
                  type="number"
                  min="0"
                  className="adm-input"
                  value={form.max_orders}
                  onChange={(e) => setForm((p) => ({ ...p, max_orders: e.target.value }))}
                  placeholder="Unlimited"
                />
              </label>
            </div>
            <div className="adm-form-grid" style={{ marginTop: 12 }}>
              <label className="adm-field">
                <span>Description</span>
                <textarea
                  rows={2}
                  className="adm-textarea"
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                />
              </label>
              <label className="adm-field">
                <span>Features (one per line)</span>
                <textarea
                  rows={2}
                  className="adm-textarea"
                  value={form.featuresText}
                  onChange={(e) => setForm((p) => ({ ...p, featuresText: e.target.value }))}
                  placeholder="Up to 100 products&#10;Priority support"
                />
              </label>
            </div>
            <div className="adm-toolbar" style={{ marginTop: 12, alignItems: 'center' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.88rem' }}>
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) => setForm((p) => ({ ...p, is_published: e.target.checked }))}
                />
                Published
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.88rem' }}>
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
                />
                Active
              </label>
              <button type="submit" className="adm-btn adm-btn-primary" disabled={saving}>
                {saving ? 'Saving...' : editingPlanId ? 'Update Plan' : 'Create Plan'}
              </button>
              {editingPlanId && (
                <button
                  type="button"
                  className="adm-btn"
                  onClick={() => {
                    setEditingPlanId(null);
                    setForm(EMPTY_PLAN);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="adm-card">
            {loading ? (
              <p className="adm-page-sub">Loading plans...</p>
            ) : (
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Plan</th>
                      <th>Monthly / Yearly</th>
                      <th>Products</th>
                      <th>Published</th>
                      <th>Active</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plans.map((plan) => (
                      <tr key={plan.id}>
                        <td>
                          <strong>{plan.name}</strong>
                          <div className="adm-page-sub">{plan.description}</div>
                        </td>
                        <td>
                          {formatCurrency(plan.monthly_price)} / {formatCurrency(plan.yearly_price)}
                        </td>
                        <td>{plan.max_products ?? 'Unlimited'}</td>
                        <td>
                          <span className={`adm-pill ${plan.is_published ? 'adm-pill-green' : 'adm-pill-gray'}`}>
                            {plan.is_published ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td>
                          <span className={`adm-pill ${plan.is_active ? 'adm-pill-green' : 'adm-pill-red'}`}>
                            {plan.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          <div className="adm-toolbar">
                            <button
                              type="button"
                              className="adm-btn adm-btn-sm"
                              onClick={() => startEditPlan(plan)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="adm-btn adm-btn-sm"
                              onClick={() => togglePlanField(plan, 'is_published')}
                            >
                              {plan.is_published ? 'Unpublish' : 'Publish'}
                            </button>
                            <button
                              type="button"
                              className="adm-btn adm-btn-sm"
                              onClick={() => togglePlanField(plan, 'is_active')}
                            >
                              {plan.is_active ? 'Deactivate' : 'Activate'}
                            </button>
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
      ) : (
        <>
          <div className="adm-card">
            {loading ? (
              <p className="adm-page-sub">Loading shop subscriptions...</p>
            ) : shopSubs.length === 0 ? (
              <p className="adm-page-sub">No shops registered yet.</p>
            ) : (
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Shop</th>
                      <th>Owner</th>
                      <th>Plan</th>
                      <th>Status</th>
                      <th>Start</th>
                      <th>Expiry</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shopSubs.map((sub) => (
                      <tr key={sub.id}>
                        <td><strong>{sub.shop_name}</strong></td>
                        <td>{sub.owner_name}</td>
                        <td>{sub.plan_details?.name} ({sub.billing_cycle_display})</td>
                        <td>
                          <span className={statusPillClass(sub.status)}>
                            {sub.status_display}
                          </span>
                        </td>
                        <td>{formatDate(sub.start_date)}</td>
                        <td>{formatDate(sub.expiry_date)}</td>
                        <td>
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm adm-btn-primary"
                            onClick={() => openManageShop(sub)}
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {selectedShopSub && (
            <form className="adm-card" onSubmit={handleManageShop}>
              <div className="adm-page-head" style={{ marginBottom: 12 }}>
                <div>
                  <h3 className="adm-card-title" style={{ margin: 0 }}>
                    Manage: {selectedShopSub.shop_name}
                  </h3>
                  <p className="adm-page-sub">
                    Current: {selectedShopSub.plan_details?.name} ({selectedShopSub.status_display})
                  </p>
                </div>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() => setSelectedShopSub(null)}
                >
                  Close
                </button>
              </div>
              <div className="adm-form-grid">
                <label className="adm-field">
                  <span>Action</span>
                  <select
                    className="adm-select"
                    value={assignForm.action}
                    onChange={(e) => setAssignForm((p) => ({ ...p, action: e.target.value }))}
                  >
                    <option value="assign">Assign / Upgrade / Downgrade</option>
                    <option value="renew">Renew Subscription</option>
                    <option value="cancel">Cancel Subscription</option>
                  </select>
                </label>
                <label className="adm-field">
                  <span>Plan</span>
                  <select
                    className="adm-select"
                    value={assignForm.plan_id}
                    onChange={(e) => setAssignForm((p) => ({ ...p, plan_id: e.target.value }))}
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatCurrency(p.monthly_price)}/mo)
                      </option>
                    ))}
                  </select>
                </label>
                <label className="adm-field">
                  <span>Billing Cycle</span>
                  <select
                    className="adm-select"
                    value={assignForm.billing_cycle}
                    onChange={(e) => setAssignForm((p) => ({ ...p, billing_cycle: e.target.value }))}
                  >
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </label>
                <label className="adm-field">
                  <span>Payment Ref (optional)</span>
                  <input
                    type="text"
                    className="adm-input"
                    value={assignForm.transaction_reference}
                    onChange={(e) => setAssignForm((p) => ({ ...p, transaction_reference: e.target.value }))}
                  />
                </label>
              </div>
              <div className="adm-toolbar" style={{ marginTop: 12, alignItems: 'center' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.88rem' }}>
                  <input
                    type="checkbox"
                    checked={assignForm.verify_payment}
                    onChange={(e) => setAssignForm((p) => ({ ...p, verify_payment: e.target.checked }))}
                  />
                  Mark subscription payment as verified
                </label>
                <button type="submit" className="adm-btn adm-btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>

              {selectedShopSub.payments?.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <h4 className="adm-card-title" style={{ fontSize: '0.9rem' }}>
                    Subscription Payment Records
                  </h4>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem', color: '#4f6156' }}>
                    {selectedShopSub.payments.map((p) => (
                      <li key={p.id}>
                        {p.plan_name} — {formatCurrency(p.amount)} ({p.verification_status_display})
                        {p.transaction_reference ? ` • Ref: ${p.transaction_reference}` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </form>
          )}
        </>
      )}
    </>
  );
}

export default AdminSubscriptionsPage;

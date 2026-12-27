import { useCallback, useEffect, useState } from 'react';
import {
  fetchMySubscription,
  requestSubscriptionChange,
} from '../api/subscriptions';
import './MySubscriptionPage.css';

function formatCurrency(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

function formatDate(iso) {
  if (!iso) return 'Never expires';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function statusPillClass(status) {
  if (status === 'active') return 'sub-pill sub-pill-green';
  if (status === 'pending_payment') return 'sub-pill sub-pill-amber';
  return 'sub-pill sub-pill-red';
}

function MySubscriptionPage() {
  const [data, setData] = useState(null);
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [txRef, setTxRef] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyPlanId, setBusyPlanId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadSubscription = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await fetchMySubscription());
    } catch {
      setError('Could not load subscription details.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubscription();
  }, [loadSubscription]);

  async function handlePlanChange(plan) {
    setBusyPlanId(plan.id);
    setError('');
    setSuccess('');
    try {
      const updated = await requestSubscriptionChange({
        plan_id: plan.id,
        billing_cycle: billingCycle,
        transaction_reference: txRef.trim(),
      });
      setTxRef('');
      setSuccess(
        updated.status === 'active'
          ? `Your shop is now on the ${plan.name} plan.`
          : `${plan.name} plan requested! Status is Pending Payment until verified by Super Admin.`
      );
      await loadSubscription();
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Could not update subscription plan.'
      );
    } finally {
      setBusyPlanId(null);
    }
  }

  if (loading) return <div className="sub-card">Loading subscription...</div>;

  const subscriptionRequired = Boolean(data?.subscription_required);
  const usage = data?.usage || {};
  const sub = data?.subscription;
  const plans = data?.available_plans || [];
  const history = data?.history || [];
  const payments = data?.payments || [];

  if (!subscriptionRequired) {
    return (
      <section className="sub-page">
        <div className="sub-header">
          <div>
            <h2 className="sub-title">My Subscription</h2>
            <p className="sub-sub">Current access status for your shop.</p>
          </div>
        </div>
        <div className="sub-card">
          <p className="sub-label">Access Status</p>
          <h3 className="sub-plan-heading">
            {data?.notice_title || 'Subscription Not Required'}{' '}
            <span className="sub-pill sub-pill-green">
              {data?.access_status || 'Full Access – Unlimited'}
            </span>
          </h3>
          <p className="sub-sub" style={{ marginTop: 8 }}>
            {data?.notice_message ||
              'The subscription system is currently disabled by the administrator. Your shop has full access to all features without any subscription limits or payment requirements.'}
          </p>
        </div>
      </section>
    );
  }

  const productPct =
    usage.max_products > 0
      ? Math.min(100, Math.round((usage.products_count / usage.max_products) * 100))
      : 0;

  return (
    <section className="sub-page">
      <div className="sub-header">
        <div>
          <h2 className="sub-title">My Subscription</h2>
          <p className="sub-sub">
            Manage your shop plan, product usage limits, and payment history.
          </p>
        </div>
        {plans.length > 0 && (
          <div className="sub-cycle-toggle">
            <button
              type="button"
              className={`sub-cycle-btn${billingCycle === 'monthly' ? ' sub-cycle-active' : ''}`}
              onClick={() => setBillingCycle('monthly')}
            >
              Monthly
            </button>
            <button
              type="button"
              className={`sub-cycle-btn${billingCycle === 'yearly' ? ' sub-cycle-active' : ''}`}
              onClick={() => setBillingCycle('yearly')}
            >
              Yearly
            </button>
          </div>
        )}
      </div>

      {error && <div className="sub-alert sub-alert-error">{error}</div>}
      {success && <div className="sub-alert sub-alert-success">{success}</div>}

      {sub && (
        <div className="sub-card sub-current-grid">
          <div>
            <p className="sub-label">Current Plan</p>
            <h3 className="sub-plan-heading">
              {sub.plan_details?.name}{' '}
              <span className={statusPillClass(sub.status)}>
                {sub.status_display}
              </span>
            </h3>
            <p className="sub-meta">
              Billing: {sub.billing_cycle_display} • Start: {formatDate(sub.start_date)} • Expiry:{' '}
              {formatDate(sub.expiry_date)}
            </p>
          </div>
          <div className="sub-usage-box">
            <div className="sub-usage-row">
              <span>Products Used</span>
              <strong>
                {usage.products_count} / {usage.max_products ?? 'Unlimited'}
              </strong>
            </div>
            {usage.max_products !== null && usage.max_products !== undefined && (
              <div className="sub-progress-track">
                <div
                  className="sub-progress-fill"
                  style={{ width: `${productPct}%` }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {plans.length > 0 && (
        <div className="sub-card">
          <div className="sub-ref-row">
            <h3 className="sub-card-title">Available Plans</h3>
            <input
              type="text"
              className="sub-input"
              placeholder="Optional UTR / Payment Ref for paid plan"
              value={txRef}
              onChange={(e) => setTxRef(e.target.value)}
            />
          </div>
          <div className="sub-plans-grid">
            {plans.map((plan) => {
              const isCurrent =
                sub && sub.plan === plan.id && sub.status === 'active';
              const price =
                billingCycle === 'yearly'
                  ? plan.yearly_price || plan.monthly_price * 12
                  : plan.monthly_price;
              return (
                <article
                  key={plan.id}
                  className={`sub-plan-card${isCurrent ? ' sub-plan-current' : ''}`}
                >
                  <h4 className="sub-plan-name">{plan.name}</h4>
                  <p className="sub-plan-price">
                    {Number(price) === 0 ? 'Free' : formatCurrency(price)}
                    {Number(price) > 0 && (
                      <span>/{billingCycle === 'yearly' ? 'yr' : 'mo'}</span>
                    )}
                  </p>
                  <p className="sub-plan-desc">{plan.description}</p>
                  <ul className="sub-feature-list">
                    <li>
                      {plan.max_products === null
                        ? 'Unlimited products'
                        : `Up to ${plan.max_products} products`}
                    </li>
                    <li>
                      {plan.max_orders === null
                        ? 'Unlimited orders'
                        : `Up to ${plan.max_orders} orders/cycle`}
                    </li>
                    {(plan.features || []).map((f, idx) => (
                      <li key={idx}>{f}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="sub-action-btn"
                    disabled={busyPlanId === plan.id || isCurrent}
                    onClick={() => handlePlanChange(plan)}
                  >
                    {isCurrent
                      ? 'Current Plan'
                      : busyPlanId === plan.id
                      ? 'Updating...'
                      : Number(price) === 0
                      ? 'Switch to Free'
                      : 'Request Plan'}
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      )}

      <div className="sub-two-col">
        <div className="sub-card">
          <h3 className="sub-card-title">Subscription Payments</h3>
          {payments.length === 0 ? (
            <p className="sub-sub">No payment records yet.</p>
          ) : (
            <div className="sub-table-wrap">
              <table className="sub-table">
                <thead>
                  <tr>
                    <th>Plan</th>
                    <th>Amount</th>
                    <th>Ref</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td>{p.plan_name}</td>
                      <td>{formatCurrency(p.amount)}</td>
                      <td>{p.transaction_reference || '-'}</td>
                      <td>{p.verification_status_display}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="sub-card">
          <h3 className="sub-card-title">Subscription History</h3>
          {history.length === 0 ? (
            <p className="sub-sub">No history yet.</p>
          ) : (
            <div className="sub-table-wrap">
              <table className="sub-table">
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Plan</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td>{h.action}</td>
                      <td>{h.new_plan_name}</td>
                      <td>{h.new_status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default MySubscriptionPage;

import { useCallback, useEffect, useState } from 'react';
import { fetchPaymentsSummary } from '../api/payments';
import './PaymentsPage.css';

function formatCurrency(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

function PaymentsPage() {
  const [summary, setSummary] = useState({
    total_collected: 0,
    pending_payments: 0,
    history: [],
  });
  const [filter, setFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPayments = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchPaymentsSummary(filter);
      setSummary(data);
    } catch {
      setError(
        'Could not load payments. Please make sure the server is running.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  return (
    <section className="payments-page">
      <div className="payments-header">
        <div>
          <h2 className="payments-title">Payments</h2>
          <p className="payments-subtitle">
            Track collected payments, pending payments, and payment history.
          </p>
        </div>

        <select
          className="payments-select"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label="Filter payments by status"
        >
          <option value="">All Payments</option>
          <option value="paid">Paid</option>
          <option value="pending_verification">Pending Verification</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      {error && (
        <div className="payments-alert" role="alert">
          {error}
        </div>
      )}

      <div className="payments-stats">
        <article className="payments-stat-card">
          <p className="payments-stat-label">Total Collected</p>
          <p className="payments-stat-value payments-val-green">
            {formatCurrency(summary.total_collected)}
          </p>
          <p className="payments-stat-sub">Confirmed paid orders</p>
        </article>

        <article className="payments-stat-card">
          <p className="payments-stat-label">Pending Payments</p>
          <p className="payments-stat-value payments-val-amber">
            {formatCurrency(summary.pending_payments)}
          </p>
          <p className="payments-stat-sub">Awaiting payment from customers</p>
        </article>
      </div>

      <div className="payments-card">
        <div className="payments-card-header">
          <h3 className="payments-card-title">Payment History</h3>
        </div>

        {isLoading ? (
          <p className="payments-empty">Loading payment history...</p>
        ) : summary.history.length === 0 ? (
          <p className="payments-empty">
            No payment records yet. Payments will appear here as orders come in.
          </p>
        ) : (
          <div className="payments-table-wrap">
            <table className="payments-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {summary.history.map((row) => (
                  <tr key={row.id}>
                    <td className="payments-code">{row.order_code}</td>
                    <td>{row.customer_name}</td>
                    <td>{row.payment_method_display}</td>
                    <td>{row.upi_reference || '-'}</td>
                    <td>{formatCurrency(row.total_amount)}</td>
                    <td>
                      <span
                        className={`payments-pill payments-${row.payment_status}`}
                      >
                        {row.payment_status_display}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default PaymentsPage;

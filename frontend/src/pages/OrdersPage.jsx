import { useCallback, useEffect, useState } from 'react';
import { fetchOrders, updateOrderStatus } from '../api/orders';
import './OrdersPage.css';

const ORDER_STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PAYMENT_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'pending_verification', label: 'Pending Verification' },
  { value: 'paid', label: 'Paid' },
];

function formatCurrency(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchOrders(statusFilter);
      setOrders(data);
    } catch {
      setError('Could not load orders. Please make sure the server is running.');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleOrderUpdate(orderId, payload) {
    setIsUpdating(true);
    setError('');
    try {
      const updated = await updateOrderStatus(orderId, payload);
      setOrders((prev) =>
        prev.map((item) => (item.id === orderId ? updated : item))
      );
      setSelectedOrder((prev) =>
        prev && prev.id === orderId ? updated : prev
      );
    } catch {
      setError('Could not update order status. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <section className="orders-page">
      <div className="orders-header">
        <div>
          <h2 className="orders-title">Orders</h2>
          <p className="orders-subtitle">
            Manage customer orders, payment status, and order status.
          </p>
        </div>

        <div className="orders-filter-row">
          <select
            className="orders-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter orders by status"
          >
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="orders-alert" role="alert">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="orders-card orders-empty">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="orders-card orders-empty">
          <p className="orders-empty-title">No orders yet</p>
          <p className="orders-empty-text">
            New customer orders will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="orders-card">
          <div className="orders-table-wrap">
            <table className="orders-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="orders-code">{order.order_code}</td>
                    <td>{order.customer_name}</td>
                    <td>{order.items?.length || 0}</td>
                    <td>{formatCurrency(order.total_amount)}</td>
                    <td>
                      <span
                        className={`orders-pill orders-pay-${order.payment_status}`}
                      >
                        {order.payment_status_display}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`orders-pill orders-status-${order.order_status}`}
                      >
                        {order.order_status_display}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="orders-view-btn"
                        onClick={() => setSelectedOrder(order)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div className="orders-modal-backdrop" role="dialog" aria-modal="true">
          <div className="orders-modal">
            <div className="orders-modal-header">
              <div>
                <h3 className="orders-modal-title">
                  Order {selectedOrder.order_code}
                </h3>
                <p className="orders-modal-sub">
                  {selectedOrder.customer_name}
                  {selectedOrder.customer_phone
                    ? ` • ${selectedOrder.customer_phone}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                className="orders-close-btn"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close details"
              >
                &times;
              </button>
            </div>

            <div className="orders-detail-section">
              <h4 className="orders-detail-heading">Ordered Products</h4>
              {selectedOrder.items && selectedOrder.items.length > 0 ? (
                <ul className="orders-item-list">
                  {selectedOrder.items.map((item) => (
                    <li key={item.id} className="orders-item-row">
                      <span>
                        {item.product_name} × {item.quantity}
                      </span>
                      <strong>{formatCurrency(item.line_total)}</strong>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="orders-empty-text">No line items recorded.</p>
              )}
              <div className="orders-total-row">
                <span>Subtotal</span>
                <strong>
                  {formatCurrency(
                    selectedOrder.subtotal_amount || selectedOrder.total_amount
                  )}
                </strong>
              </div>
              <div className="orders-total-row">
                <span>Delivery Charge</span>
                <strong>
                  {Number(selectedOrder.delivery_charge || 0) > 0
                    ? formatCurrency(selectedOrder.delivery_charge)
                    : 'Free'}
                </strong>
              </div>
              <div className="orders-total-row">
                <span>Total Amount</span>
                <strong>{formatCurrency(selectedOrder.total_amount)}</strong>
              </div>
            </div>

            <div className="orders-controls-grid">
              <label className="orders-field">
                <span>Order Status</span>
                <select
                  className="orders-select"
                  disabled={isUpdating}
                  value={selectedOrder.order_status}
                  onChange={(e) =>
                    handleOrderUpdate(selectedOrder.id, {
                      order_status: e.target.value,
                    })
                  }
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="orders-field">
                <span>Payment Status</span>
                <select
                  className="orders-select"
                  disabled={isUpdating}
                  value={selectedOrder.payment_status}
                  onChange={(e) =>
                    handleOrderUpdate(selectedOrder.id, {
                      payment_status: e.target.value,
                    })
                  }
                >
                  {PAYMENT_STATUSES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {selectedOrder.fulfillment_type_display && (
              <p className="orders-notes">
                <strong>Order Type:</strong> {selectedOrder.fulfillment_type_display}
                {selectedOrder.customer_address
                  ? ` — ${selectedOrder.customer_address}`
                  : ''}
              </p>
            )}

            {selectedOrder.payment_method && (
              <p className="orders-notes">
                <strong>Payment Method:</strong>{' '}
                {selectedOrder.payment_method_display}
                {selectedOrder.upi_reference
                  ? ` • Ref: ${selectedOrder.upi_reference}`
                  : ''}
              </p>
            )}

            {selectedOrder.payment_status === 'pending_verification' && (
              <button
                type="button"
                className="orders-view-btn"
                disabled={isUpdating}
                onClick={() =>
                  handleOrderUpdate(selectedOrder.id, {
                    payment_status: 'paid',
                  })
                }
              >
                {isUpdating ? 'Confirming...' : 'Confirm Payment Received'}
              </button>
            )}

            {selectedOrder.notes && (
              <p className="orders-notes">
                <strong>Notes:</strong> {selectedOrder.notes}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default OrdersPage;

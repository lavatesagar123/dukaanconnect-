import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  addCartItem,
  fetchCart,
  removeCartItem,
  submitCheckout,
  updateCartItemQuantity,
} from '../api/cart';
import { fetchPublicStore } from '../api/store';
import './PublicStorePage.css';

function formatCurrency(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

function buildWhatsAppOrderUrl(shop, order) {
  const waDigits = String(shop?.whatsapp_number || '').replace(/\D/g, '');
  if (!waDigits) return '';

  const lines = [
    `Hello ${shop.name}, I placed an order on DukaanConnect!`,
    '',
    `Order ID: ${order.order_code}`,
    `Name: ${order.customer_name}`,
    `Mobile: ${order.customer_phone}`,
    `Type: ${order.fulfillment_type_display || order.fulfillment_type}`,
  ];

  if (order.fulfillment_type === 'delivery' && order.customer_address) {
    lines.push(`Address: ${order.customer_address}`);
  }

  lines.push('', 'Items:');
  (order.items || []).forEach((item) => {
    lines.push(
      `- ${item.product_name} x ${item.quantity} = ${formatCurrency(
        item.line_total
      )}`
    );
  });

  lines.push(
    '',
    `Subtotal: ${formatCurrency(order.subtotal_amount || order.total_amount)}`,
    `Delivery Charge: ${
      Number(order.delivery_charge || 0) > 0
        ? formatCurrency(order.delivery_charge)
        : 'Free'
    }`,
    `Total: ${formatCurrency(order.total_amount)}`,
    `Payment Method: ${order.payment_method_display || order.payment_method}`,
    `Payment Status: ${order.payment_status_display || 'Pending'}`
  );

  if (order.upi_reference) {
    lines.push(`UPI Ref: ${order.upi_reference}`);
  }

  if (order.notes) {
    lines.push(`Notes: ${order.notes}`);
  }

  return `https://wa.me/${waDigits}?text=${encodeURIComponent(
    lines.join('\n')
  )}`;
}

function extractErrorMessage(err, fallback) {
  const data = err?.response?.data;
  if (!data) return fallback;
  if (typeof data.detail === 'string') return data.detail;
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    if (Array.isArray(val) && val.length > 0) return String(val[0]);
    if (typeof val === 'string') return val;
  }
  return fallback;
}

function PublicStorePage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get('preview') === '1';

  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [previewBanner, setPreviewBanner] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [cart, setCart] = useState({
    items: [],
    item_count: 0,
    subtotal_amount: 0,
    total_amount: 0,
  });
  const [cartBusyId, setCartBusyId] = useState(null);
  const [cartError, setCartError] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerStep, setDrawerStep] = useState('cart'); // 'cart' | 'checkout' | 'success'

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [fulfillmentType, setFulfillmentType] = useState('pickup');
  const [customerAddress, setCustomerAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [upiReference, setUpiReference] = useState('');
  const [upiCopied, setUpiCopied] = useState(false);
  const [notes, setNotes] = useState('');
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [confirmedWaUrl, setConfirmedWaUrl] = useState('');

  const loadStore = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchPublicStore(slug, isPreview);
      setStore(data.store);
      setProducts(data.products || []);
      setPreviewBanner(Boolean(data.is_preview));

      if (data.store?.pickup_available) {
        setFulfillmentType('pickup');
      } else if (data.store?.delivery_available) {
        setFulfillmentType('delivery');
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'This store is unavailable or could not be found.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [slug, isPreview]);

  const loadCart = useCallback(async () => {
    try {
      const data = await fetchCart(slug);
      setCart(data);
    } catch {
      // Unpublished or unavailable store: leave cart empty
      setCart({
        items: [],
        item_count: 0,
        subtotal_amount: 0,
        total_amount: 0,
      });
    }
  }, [slug]);

  useEffect(() => {
    loadStore();
  }, [loadStore]);

  useEffect(() => {
    if (store?.is_published) {
      loadCart();
    }
  }, [store?.is_published, loadCart]);

  const cartByProductId = useMemo(() => {
    const map = {};
    (cart.items || []).forEach((item) => {
      map[item.product_id] = item;
    });
    return map;
  }, [cart.items]);

  async function handleAddToCart(productId) {
    setCartError('');
    setCartBusyId(productId);
    try {
      const updated = await addCartItem(slug, productId, 1);
      setCart(updated);
    } catch (err) {
      setCartError(extractErrorMessage(err, 'Could not add item to cart.'));
    } finally {
      setCartBusyId(null);
    }
  }

  async function handleUpdateQuantity(item, nextQty) {
    setCartError('');
    setCartBusyId(item.product_id);
    try {
      const updated = await updateCartItemQuantity(slug, item.id, nextQty);
      setCart(updated);
    } catch (err) {
      setCartError(extractErrorMessage(err, 'Could not update quantity.'));
    } finally {
      setCartBusyId(null);
    }
  }

  async function handleRemoveItem(item) {
    setCartError('');
    setCartBusyId(item.product_id);
    try {
      const updated = await removeCartItem(slug, item.id);
      setCart(updated);
    } catch (err) {
      setCartError(extractErrorMessage(err, 'Could not remove item.'));
    } finally {
      setCartBusyId(null);
    }
  }

  function openCartDrawer() {
    setCartError('');
    setDrawerStep(confirmedOrder && cart.item_count === 0 ? 'success' : 'cart');
    setDrawerOpen(true);
  }

  function closeDrawer() {
    setDrawerOpen(false);
    setCartError('');
  }

  async function handleCheckoutSubmit(event) {
    event.preventDefault();
    setCartError('');
    if (!/^\d{10}$/.test(customerPhone)) {
      setCartError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setIsCheckingOut(true);
    try {
      const result = await submitCheckout(slug, {
        customer_name: customerName,
        customer_phone: customerPhone,
        fulfillment_type: fulfillmentType,
        customer_address: fulfillmentType === 'delivery' ? customerAddress : '',
        payment_method: paymentMethod,
        upi_reference: paymentMethod === 'upi' ? upiReference.trim() : '',
        notes,
      });

      const order = result.order;
      const shopInfo = result.shop || store;
      const waUrl = buildWhatsAppOrderUrl(shopInfo, order);

      setConfirmedOrder(order);
      setConfirmedWaUrl(waUrl);
      setCart({
        items: [],
        item_count: 0,
        subtotal_amount: 0,
        total_amount: 0,
      });
      setDrawerStep('success');
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
      setUpiReference('');
      setUpiCopied(false);
      setNotes('');

      // Refresh live product stock
      const refreshed = await fetchPublicStore(slug, isPreview);
      setProducts(refreshed.products || []);

      if (waUrl) {
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setCartError(
        extractErrorMessage(
          err,
          'Could not place your order. Please check your details and try again.'
        )
      );
    } finally {
      setIsCheckingOut(false);
    }
  }

  if (isLoading) {
    return (
      <main className="pubstore-page">
        <div className="pubstore-state-card">Loading store...</div>
      </main>
    );
  }

  if (error || !store) {
    return (
      <main className="pubstore-page">
        <div className="pubstore-state-card">
          <h1 className="pubstore-state-title">Store Unavailable</h1>
          <p className="pubstore-state-text">{error}</p>
        </div>
      </main>
    );
  }

  const canOrder = Boolean(store.is_published);
  const waDigits = String(store.whatsapp_number || '').replace(/\D/g, '');
  const generalWaUrl = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Hi ${store.name}, I would like to inquire about your products.`
      )}`
    : '';
  const hasFulfillmentOption = Boolean(
    store.delivery_available || store.pickup_available
  );
  const cartSubtotal = Number(cart.subtotal_amount || 0);
  const shopDeliveryCharge = Number(store.delivery_charge || 0);
  const freeThreshold =
    store.free_delivery_threshold !== null &&
    store.free_delivery_threshold !== undefined &&
    store.free_delivery_threshold !== ''
      ? Number(store.free_delivery_threshold)
      : null;
  const computedDeliveryCharge =
    fulfillmentType === 'delivery'
      ? freeThreshold !== null && cartSubtotal >= freeThreshold
        ? 0
        : shopDeliveryCharge
      : 0;
  const estimatedTotal = cartSubtotal + computedDeliveryCharge;
  const hasUpiConfigured = Boolean(store.upi_id || store.upi_qr_code_url);

  async function handleCopyUpiId() {
    if (!store.upi_id) return;
    try {
      await navigator.clipboard.writeText(store.upi_id);
      setUpiCopied(true);
      setTimeout(() => setUpiCopied(false), 2000);
    } catch {
      setUpiCopied(false);
    }
  }

  return (
    <div className="pubstore-page">
      {previewBanner && (
        <div className="pubstore-preview-banner">
          Preview Mode — This store is currently unpublished and only visible to
          you. Ordering is disabled until you publish the store.
        </div>
      )}

      <header className="pubstore-hero">
        <div className="pubstore-container pubstore-hero-inner">
          {store.logo_url ? (
            <img
              src={store.logo_url}
              alt={store.name}
              className="pubstore-logo"
            />
          ) : (
            <div className="pubstore-logo-placeholder" aria-hidden="true">
              {(store.name || 'S').slice(0, 1).toUpperCase()}
            </div>
          )}

          <div className="pubstore-hero-meta">
            <h1 className="pubstore-name">{store.name}</h1>
            <p className="pubstore-category">{store.shop_category_display}</p>
            {store.description && (
              <p className="pubstore-desc">{store.description}</p>
            )}
            <p className="pubstore-address">
              {store.address}
              {store.city ? `, ${store.city}` : ''}
              {store.pin_code ? ` - ${store.pin_code}` : ''}
            </p>
            <div className="pubstore-badges">
              <span
                className={`pubstore-pill${
                  store.is_open ? ' pubstore-pill-green' : ' pubstore-pill-gray'
                }`}
              >
                {store.is_open ? 'Open Now' : 'Closed'}
              </span>
              {store.delivery_available && (
                <span className="pubstore-pill pubstore-pill-green">
                  Delivery Available
                </span>
              )}
              {store.pickup_available && (
                <span className="pubstore-pill pubstore-pill-green">
                  Pickup Available
                </span>
              )}
            </div>
          </div>

          <div className="pubstore-hero-actions">
            {canOrder && (
              <button
                type="button"
                className="pubstore-cart-btn"
                onClick={openCartDrawer}
                aria-label={`Open shopping cart with ${cart.item_count} items`}
              >
                <svg
                  className="pubstore-cart-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="9" cy="21" r="1" />
                  <circle cx="20" cy="21" r="1" />
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
                <span>Cart</span>
                <span className="pubstore-cart-badge">{cart.item_count}</span>
              </button>
            )}

            {generalWaUrl && (
              <a
                href={generalWaUrl}
                target="_blank"
                rel="noreferrer"
                className="pubstore-wa-btn"
              >
                Chat on WhatsApp
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="pubstore-container pubstore-main">
        <div className="pubstore-section-head">
          <h2 className="pubstore-section-title">Products</h2>
          {cartError && !drawerOpen && (
            <p className="pubstore-inline-error" role="alert">
              {cartError}
            </p>
          )}
        </div>

        {products.length === 0 ? (
          <div className="pubstore-state-card">
            <p className="pubstore-state-text">
              No products are listed in this store yet.
            </p>
          </div>
        ) : (
          <div className="pubstore-grid">
            {products.map((product) => {
              const inCart = cartByProductId[product.id];
              const isBusy = cartBusyId === product.id;

              return (
                <article key={product.id} className="pubstore-product-card">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="pubstore-product-img"
                    />
                  ) : (
                    <div
                      className="pubstore-product-placeholder"
                      aria-hidden="true"
                    >
                      {product.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}

                  <div className="pubstore-product-body">
                    {product.category_name && (
                      <span className="pubstore-product-cat">
                        {product.category_name}
                      </span>
                    )}
                    <h3 className="pubstore-product-name">{product.name}</h3>
                    <p className="pubstore-product-price">
                      {formatCurrency(product.price)}{' '}
                      <span>/ {product.unit || 'pcs'}</span>
                    </p>

                    {product.stock <= 0 ? (
                      <span className="pubstore-out-stock">Out of Stock</span>
                    ) : !canOrder ? (
                      <span className="pubstore-out-stock">
                        Publish store to enable cart
                      </span>
                    ) : inCart ? (
                      <div className="pubstore-qty-control">
                        <button
                          type="button"
                          className="pubstore-qty-btn"
                          disabled={isBusy}
                          onClick={() =>
                            handleUpdateQuantity(inCart, inCart.quantity - 1)
                          }
                          aria-label={`Decrease quantity of ${product.name}`}
                        >
                          −
                        </button>
                        <span className="pubstore-qty-val">
                          {inCart.quantity}
                        </span>
                        <button
                          type="button"
                          className="pubstore-qty-btn"
                          disabled={isBusy || inCart.quantity >= product.stock}
                          onClick={() =>
                            handleUpdateQuantity(inCart, inCart.quantity + 1)
                          }
                          aria-label={`Increase quantity of ${product.name}`}
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="pubstore-add-btn"
                        disabled={isBusy}
                        onClick={() => handleAddToCart(product.id)}
                      >
                        {isBusy ? 'Adding...' : 'Add to Cart'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {drawerOpen && (
        <div
          className="pubstore-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Cart"
        >
          <div className="pubstore-drawer">
            <div className="pubstore-drawer-header">
              <h2 className="pubstore-drawer-title">
                {drawerStep === 'cart' && `Your Cart (${cart.item_count})`}
                {drawerStep === 'checkout' && 'Checkout'}
                {drawerStep === 'success' && 'Order Confirmed'}
              </h2>
              <button
                type="button"
                className="pubstore-drawer-close"
                onClick={closeDrawer}
                aria-label="Close cart"
              >
                &times;
              </button>
            </div>

            {cartError && (
              <div className="pubstore-drawer-alert" role="alert">
                {cartError}
              </div>
            )}

            {drawerStep === 'cart' && (
              <>
                <div className="pubstore-drawer-body">
                  {cart.items.length === 0 ? (
                    <div className="pubstore-cart-empty">
                      <p>Your cart is empty.</p>
                      <button
                        type="button"
                        className="pubstore-secondary-btn"
                        onClick={closeDrawer}
                      >
                        Browse Products
                      </button>
                    </div>
                  ) : (
                    <ul className="pubstore-cart-list">
                      {cart.items.map((item) => {
                        const isBusy = cartBusyId === item.product_id;
                        return (
                          <li key={item.id} className="pubstore-cart-item">
                            <div className="pubstore-cart-item-info">
                              <p className="pubstore-cart-item-name">
                                {item.product_name}
                              </p>
                              <p className="pubstore-cart-item-meta">
                                {formatCurrency(item.unit_price)} /{' '}
                                {item.unit || 'pcs'}
                              </p>
                              {!item.is_available && (
                                <span className="pubstore-out-stock">
                                  Unavailable — please remove
                                </span>
                              )}
                            </div>

                            <div className="pubstore-cart-item-actions">
                              <div className="pubstore-qty-control pubstore-qty-sm">
                                <button
                                  type="button"
                                  className="pubstore-qty-btn"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleUpdateQuantity(item, item.quantity - 1)
                                  }
                                  aria-label={`Decrease quantity of ${item.product_name}`}
                                >
                                  −
                                </button>
                                <span className="pubstore-qty-val">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  className="pubstore-qty-btn"
                                  disabled={
                                    isBusy || item.quantity >= item.stock
                                  }
                                  onClick={() =>
                                    handleUpdateQuantity(item, item.quantity + 1)
                                  }
                                  aria-label={`Increase quantity of ${item.product_name}`}
                                >
                                  +
                                </button>
                              </div>
                              <p className="pubstore-cart-line-total">
                                {formatCurrency(item.line_total)}
                              </p>
                              <button
                                type="button"
                                className="pubstore-remove-btn"
                                disabled={isBusy}
                                onClick={() => handleRemoveItem(item)}
                              >
                                Remove
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {cart.items.length > 0 && (
                  <div className="pubstore-drawer-footer">
                    <div className="pubstore-summary-row">
                      <span>Subtotal</span>
                      <strong>{formatCurrency(cart.subtotal_amount)}</strong>
                    </div>
                    <div className="pubstore-summary-row pubstore-summary-total">
                      <span>Total</span>
                      <strong>{formatCurrency(cart.total_amount)}</strong>
                    </div>
                    <button
                      type="button"
                      className="pubstore-primary-btn"
                      onClick={() => {
                        setCartError('');
                        setDrawerStep('checkout');
                      }}
                    >
                      Proceed to Checkout
                    </button>
                  </div>
                )}
              </>
            )}

            {drawerStep === 'checkout' && (
              <form
                className="pubstore-checkout-form"
                onSubmit={handleCheckoutSubmit}
              >
                <div className="pubstore-drawer-body">
                  {!hasFulfillmentOption ? (
                    <p className="pubstore-inline-error">
                      This store has not enabled delivery or pickup yet.
                    </p>
                  ) : (
                    <>
                      <label className="pubstore-field">
                        <span>Full Name *</span>
                        <input
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Enter your name"
                        />
                      </label>

                      <label className="pubstore-field">
                        <span>Mobile Number *</span>
                        <input
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          pattern="[0-9]{10}"
                          required
                          value={customerPhone}
                          onChange={(e) =>
                            setCustomerPhone(
                              e.target.value.replace(/\D/g, '').slice(0, 10)
                            )
                          }
                          placeholder="10-digit mobile number"
                        />
                      </label>

                      <div className="pubstore-field">
                        <span>Order Type *</span>
                        <div className="pubstore-radio-row">
                          {store.pickup_available && (
                            <label className="pubstore-radio-pill">
                              <input
                                type="radio"
                                name="fulfillment_type"
                                value="pickup"
                                checked={fulfillmentType === 'pickup'}
                                onChange={() => setFulfillmentType('pickup')}
                              />
                              <span>Store Pickup</span>
                            </label>
                          )}
                          {store.delivery_available && (
                            <label className="pubstore-radio-pill">
                              <input
                                type="radio"
                                name="fulfillment_type"
                                value="delivery"
                                checked={fulfillmentType === 'delivery'}
                                onChange={() => setFulfillmentType('delivery')}
                              />
                              <span>Home Delivery</span>
                            </label>
                          )}
                        </div>
                      </div>

                      {fulfillmentType === 'delivery' && (
                        <label className="pubstore-field">
                          <span>Delivery Address *</span>
                          <textarea
                            required
                            rows={3}
                            value={customerAddress}
                            onChange={(e) => setCustomerAddress(e.target.value)}
                            placeholder="House no., street, landmark, pin code"
                          />
                        </label>
                      )}

                      <div className="pubstore-field">
                        <span>Payment Method *</span>
                        <div className="pubstore-radio-row">
                          <label className="pubstore-radio-pill">
                            <input
                              type="radio"
                              name="payment_method"
                              value="cash"
                              checked={paymentMethod === 'cash'}
                              onChange={() => setPaymentMethod('cash')}
                            />
                            <span>Cash on Delivery</span>
                          </label>
                          {hasUpiConfigured && (
                            <label className="pubstore-radio-pill">
                              <input
                                type="radio"
                                name="payment_method"
                                value="upi"
                                checked={paymentMethod === 'upi'}
                                onChange={() => setPaymentMethod('upi')}
                              />
                              <span>UPI</span>
                            </label>
                          )}
                        </div>

                        {paymentMethod === 'upi' && hasUpiConfigured && (
                          <div className="pubstore-upi-box">
                            {store.upi_qr_code_url && (
                              <img
                                src={store.upi_qr_code_url}
                                alt={`${store.name} UPI QR Code`}
                                className="pubstore-upi-qr"
                              />
                            )}
                            {store.upi_id && (
                              <div className="pubstore-upi-id-row">
                                <span className="pubstore-upi-id-text">
                                  UPI ID: <strong>{store.upi_id}</strong>
                                </span>
                                <button
                                  type="button"
                                  className="pubstore-copy-btn"
                                  onClick={handleCopyUpiId}
                                >
                                  {upiCopied ? 'Copied!' : 'Copy UPI ID'}
                                </button>
                              </div>
                            )}
                            <label className="pubstore-field pubstore-upi-ref-field">
                              <span>
                                UPI Transaction Reference / UTR (optional)
                              </span>
                              <input
                                type="text"
                                maxLength={100}
                                value={upiReference}
                                onChange={(e) =>
                                  setUpiReference(e.target.value)
                                }
                                placeholder="e.g. 123456789012"
                              />
                            </label>
                            <small className="pubstore-field-hint">
                              Payment status defaults to{' '}
                              <strong>Pending Verification</strong> until
                              confirmed by the shop owner.
                            </small>
                          </div>
                        )}

                        {paymentMethod === 'cash' && (
                          <small className="pubstore-field-hint">
                            Pay with cash when you receive or pick up your
                            order.
                          </small>
                        )}
                      </div>

                      <label className="pubstore-field">
                        <span>Notes (optional)</span>
                        <textarea
                          rows={2}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Any special instruction"
                        />
                      </label>
                    </>
                  )}
                </div>

                <div className="pubstore-drawer-footer">
                  <div className="pubstore-summary-row">
                    <span>Subtotal</span>
                    <strong>{formatCurrency(cartSubtotal)}</strong>
                  </div>
                  <div className="pubstore-summary-row">
                    <span>
                      Delivery Charge (
                      {fulfillmentType === 'delivery' ? 'Delivery' : 'Pickup'})
                    </span>
                    <strong>
                      {computedDeliveryCharge > 0
                        ? formatCurrency(computedDeliveryCharge)
                        : 'Free'}
                    </strong>
                  </div>
                  {fulfillmentType === 'delivery' &&
                    freeThreshold !== null &&
                    cartSubtotal < freeThreshold && (
                      <small className="pubstore-field-hint">
                        Add {formatCurrency(freeThreshold - cartSubtotal)} more
                        for free delivery.
                      </small>
                    )}
                  <div className="pubstore-summary-row pubstore-summary-total">
                    <span>Final Total</span>
                    <strong>{formatCurrency(estimatedTotal)}</strong>
                  </div>
                  <div className="pubstore-checkout-btns">
                    <button
                      type="button"
                      className="pubstore-secondary-btn"
                      onClick={() => {
                        setCartError('');
                        setDrawerStep('cart');
                      }}
                      disabled={isCheckingOut}
                    >
                      Back to Cart
                    </button>
                    <button
                      type="submit"
                      className="pubstore-primary-btn"
                      disabled={isCheckingOut || !hasFulfillmentOption}
                    >
                      {isCheckingOut ? 'Placing Order...' : 'Place Order'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {drawerStep === 'success' && confirmedOrder && (
              <div className="pubstore-drawer-body pubstore-success-box">
                <p className="pubstore-success-badge">
                  Order {confirmedOrder.order_code} Saved
                </p>
                <p className="pubstore-success-text">
                  Thank you, <strong>{confirmedOrder.customer_name}</strong>!
                  Your order has been saved with total{' '}
                  <strong>{formatCurrency(confirmedOrder.total_amount)}</strong>.
                </p>
                <p className="pubstore-success-note">
                  Payment Status:{' '}
                  <strong>{confirmedOrder.payment_status_display}</strong>{' '}
                  (payment is not marked completed until verified by the shop).
                </p>

                {confirmedWaUrl && (
                  <a
                    href={confirmedWaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="pubstore-primary-btn pubstore-wa-link"
                  >
                    Open WhatsApp Order Summary
                  </a>
                )}

                <button
                  type="button"
                  className="pubstore-secondary-btn"
                  onClick={closeDrawer}
                >
                  Continue Shopping
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <footer className="pubstore-footer">
        Powered by <strong>DukaanConnect</strong>
      </footer>
    </div>
  );
}

export default PublicStorePage;

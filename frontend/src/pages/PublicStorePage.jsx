import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { fetchPublicStore } from '../api/store';
import './PublicStorePage.css';

function PublicStorePage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get('preview') === '1';

  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [previewBanner, setPreviewBanner] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      setError('');
      try {
        const data = await fetchPublicStore(slug, isPreview);
        setStore(data.store);
        setProducts(data.products || []);
        setPreviewBanner(Boolean(data.is_preview));
      } catch (err) {
        setError(
          err.response?.data?.detail ||
            'This store is unavailable or could not be found.'
        );
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [slug, isPreview]);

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

  const waDigits = String(store.whatsapp_number || '').replace(/\D/g, '');
  const generalWaUrl = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Hi ${store.name}, I would like to place an order.`
      )}`
    : '';

  return (
    <div className="pubstore-page">
      {previewBanner && (
        <div className="pubstore-preview-banner">
          Preview Mode — This store is currently unpublished and only visible to
          you.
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

          {generalWaUrl && (
            <a
              href={generalWaUrl}
              target="_blank"
              rel="noreferrer"
              className="pubstore-wa-btn"
            >
              Order on WhatsApp
            </a>
          )}
        </div>
      </header>

      <main className="pubstore-container pubstore-main">
        <h2 className="pubstore-section-title">Products</h2>

        {products.length === 0 ? (
          <div className="pubstore-state-card">
            <p className="pubstore-state-text">
              No products are listed in this store yet.
            </p>
          </div>
        ) : (
          <div className="pubstore-grid">
            {products.map((product) => {
              const orderText = `Hi ${store.name}, I want to order: ${product.name} (₹${product.price}/${product.unit || 'pcs'}).`;
              const orderUrl = waDigits
                ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
                    orderText
                  )}`
                : '';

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
                      ₹{Number(product.price).toLocaleString('en-IN')}{' '}
                      <span>/ {product.unit || 'pcs'}</span>
                    </p>
                    {orderUrl && product.stock > 0 ? (
                      <a
                        href={orderUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="pubstore-order-link"
                      >
                        Order on WhatsApp
                      </a>
                    ) : (
                      <span className="pubstore-out-stock">Out of Stock</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <footer className="pubstore-footer">
        Powered by <strong>DukaanConnect</strong>
      </footer>
    </div>
  );
}

export default PublicStorePage;

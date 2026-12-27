import { useEffect, useState } from 'react';
import { fetchMyStore, updateMyStore } from '../api/store';
import './MyStorePage.css';

function MyStorePage() {
  const [store, setStore] = useState(null);
  const [form, setForm] = useState({
    name: '',
    slug: '',
    description: '',
    address: '',
    whatsapp_number: '',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isTogglingPublish, setIsTogglingPublish] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [success, setSuccess] = useState('');
  const [copied, setCopied] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  useEffect(() => {
    async function loadStore() {
      setIsLoading(true);
      setError('');
      try {
        const data = await fetchMyStore();
        setStore(data);
        setForm({
          name: data.name || '',
          slug: data.slug || '',
          description: data.description || '',
          address: data.address || '',
          whatsapp_number: data.whatsapp_number || '',
        });
        setLogoPreview(data.logo_url || '');
      } catch {
        setError('Could not load your store details. Please try again.');
      } finally {
        setIsLoading(false);
      }
    }
    loadStore();
  }, []);

  const publicPath = store?.slug ? `/shop/${store.slug}` : '';
  const fullPublicUrl = publicPath
    ? `${window.location.origin}${publicPath}`
    : '';
  const previewUrl = store?.is_published
    ? publicPath
    : `${publicPath}?preview=1`;
  const qrImageUrl = fullPublicUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(
        fullPublicUrl
      )}`
    : '';

  async function handleCopyLink() {
    if (!fullPublicUrl) return;
    try {
      await navigator.clipboard.writeText(fullPublicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy link automatically. Please copy it manually.');
    }
  }

  async function handleTogglePublish() {
    if (!store) return;
    setError('');
    setSuccess('');
    setIsTogglingPublish(true);
    try {
      const payload = new FormData();
      payload.append('is_published', String(!store.is_published));
      const updated = await updateMyStore(payload);
      setStore(updated);
      setSuccess(
        updated.is_published
          ? 'Your store is now published and visible to customers.'
          : 'Your store has been unpublished.'
      );
    } catch {
      setError('Could not update publish status.');
    } finally {
      setIsTogglingPublish(false);
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    setError('');
    setFieldErrors({});
    setSuccess('');

    const payload = new FormData();
    payload.append('name', form.name.trim());
    payload.append('slug', form.slug.trim());
    payload.append('description', form.description.trim());
    payload.append('address', form.address.trim());
    payload.append('whatsapp_number', form.whatsapp_number.trim());
    if (logoFile) {
      payload.append('logo', logoFile);
    }

    setIsSaving(true);
    try {
      const updated = await updateMyStore(payload);
      setStore(updated);
      setForm({
        name: updated.name || '',
        slug: updated.slug || '',
        description: updated.description || '',
        address: updated.address || '',
        whatsapp_number: updated.whatsapp_number || '',
      });
      setLogoPreview(updated.logo_url || '');
      setLogoFile(null);
      setSuccess('Store details saved successfully.');
    } catch (err) {
      if (err.response?.status === 400 && err.response.data) {
        const mapped = {};
        Object.entries(err.response.data).forEach(([key, val]) => {
          mapped[key] = Array.isArray(val) ? val.join(' ') : String(val);
        });
        setFieldErrors(mapped);
        setError('Please fix the highlighted fields.');
      } else {
        setError('Could not save store details. Please try again.');
      }
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <section className="mystore-page">
        <div className="mystore-card mystore-loading">Loading your store...</div>
      </section>
    );
  }

  return (
    <section className="mystore-page">
      <div className="mystore-header">
        <div>
          <h2 className="mystore-title">My Store</h2>
          <p className="mystore-subtitle">
            Manage your public store link, branding, and visibility.
          </p>
        </div>

        <div className="mystore-status-wrap">
          <span
            className={`mystore-badge${
              store?.is_published
                ? ' mystore-badge-live'
                : ' mystore-badge-draft'
            }`}
          >
            {store?.is_published ? 'Published' : 'Unpublished'}
          </span>
          <button
            type="button"
            className={`mystore-btn${
              store?.is_published
                ? ' mystore-btn-outline'
                : ' mystore-btn-primary'
            }`}
            onClick={handleTogglePublish}
            disabled={isTogglingPublish}
          >
            {isTogglingPublish
              ? 'Updating...'
              : store?.is_published
              ? 'Unpublish'
              : 'Publish Store'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mystore-alert mystore-alert-error" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="mystore-alert mystore-alert-success" role="status">
          {success}
        </div>
      )}

      {/* Public URL & Quick Actions Card */}
      <article className="mystore-card">
        <h3 className="mystore-card-title">Public Store Link</h3>
        <div className="mystore-url-row">
          <div className="mystore-url-box">{fullPublicUrl}</div>
          <div className="mystore-quick-actions">
            <button
              type="button"
              className="mystore-btn mystore-btn-outline"
              onClick={handleCopyLink}
            >
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="mystore-btn mystore-btn-outline"
            >
              Preview Store
            </a>
            <button
              type="button"
              className="mystore-btn mystore-btn-primary"
              onClick={() => setShowQrModal(true)}
            >
              Generate QR Code
            </button>
          </div>
        </div>
      </article>

      {/* Edit Store Details Form */}
      <form className="mystore-card" onSubmit={handleSave}>
        <h3 className="mystore-card-title">Store Details</h3>

        <div className="mystore-grid-2">
          <label className="mystore-field">
            <span>Shop Name *</span>
            <input
              type="text"
              className={`mystore-input${
                fieldErrors.name ? ' mystore-input-error' : ''
              }`}
              value={form.name}
              onChange={(e) => {
                setForm((p) => ({ ...p, name: e.target.value }));
                setFieldErrors((p) => ({ ...p, name: '' }));
              }}
            />
            {fieldErrors.name && (
              <small className="mystore-field-error">{fieldErrors.name}</small>
            )}
          </label>

          <label className="mystore-field">
            <span>Store URL Slug *</span>
            <div className="mystore-slug-wrap">
              <span className="mystore-slug-prefix">/shop/</span>
              <input
                type="text"
                className={`mystore-input mystore-slug-input${
                  fieldErrors.slug ? ' mystore-input-error' : ''
                }`}
                value={form.slug}
                onChange={(e) => {
                  setForm((p) => ({
                    ...p,
                    slug: e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, '-'),
                  }));
                  setFieldErrors((p) => ({ ...p, slug: '' }));
                }}
              />
            </div>
            {fieldErrors.slug && (
              <small className="mystore-field-error">{fieldErrors.slug}</small>
            )}
          </label>
        </div>

        <label className="mystore-field">
          <span>Description</span>
          <textarea
            rows={3}
            className="mystore-input mystore-textarea"
            placeholder="Tell customers what your store offers..."
            value={form.description}
            onChange={(e) =>
              setForm((p) => ({ ...p, description: e.target.value }))
            }
          />
        </label>

        <div className="mystore-grid-2">
          <label className="mystore-field">
            <span>WhatsApp Number *</span>
            <input
              type="tel"
              className={`mystore-input${
                fieldErrors.whatsapp_number ? ' mystore-input-error' : ''
              }`}
              value={form.whatsapp_number}
              onChange={(e) => {
                setForm((p) => ({ ...p, whatsapp_number: e.target.value }));
                setFieldErrors((p) => ({ ...p, whatsapp_number: '' }));
              }}
            />
            {fieldErrors.whatsapp_number && (
              <small className="mystore-field-error">
                {fieldErrors.whatsapp_number}
              </small>
            )}
          </label>

          <div className="mystore-field">
            <span>Shop Logo</span>
            <div className="mystore-logo-row">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt="Shop logo preview"
                  className="mystore-logo-img"
                />
              ) : (
                <span className="mystore-logo-placeholder">
                  {(form.name || 'S').slice(0, 1).toUpperCase()}
                </span>
              )}
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setLogoFile(file);
                    setLogoPreview(URL.createObjectURL(file));
                    setFieldErrors((p) => ({ ...p, logo: '' }));
                  }
                }}
              />
            </div>
            {fieldErrors.logo && (
              <small className="mystore-field-error">{fieldErrors.logo}</small>
            )}
          </div>
        </div>

        <label className="mystore-field">
          <span>Shop Address *</span>
          <textarea
            rows={2}
            className="mystore-input mystore-textarea"
            value={form.address}
            onChange={(e) =>
              setForm((p) => ({ ...p, address: e.target.value }))
            }
          />
        </label>

        <div className="mystore-actions">
          <button
            type="submit"
            className="mystore-btn mystore-btn-primary"
            disabled={isSaving}
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* QR Code Modal */}
      {showQrModal && (
        <div
          className="mystore-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="mystore-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mystore-modal-header">
              <h3 className="mystore-modal-title">Store QR Code</h3>
              <button
                type="button"
                className="mystore-close-btn"
                onClick={() => setShowQrModal(false)}
                aria-label="Close QR modal"
              >
                &times;
              </button>
            </div>
            <p className="mystore-modal-sub">
              Customers can scan this QR code to open your store directly.
            </p>
            <div className="mystore-qr-wrap">
              <img
                src={qrImageUrl}
                alt={`QR code for ${store?.name}`}
                className="mystore-qr-img"
              />
            </div>
            <p className="mystore-qr-url">{fullPublicUrl}</p>
            <div className="mystore-modal-actions">
              <a
                href={qrImageUrl}
                download={`${store?.slug || 'store'}-qr.png`}
                target="_blank"
                rel="noreferrer"
                className="mystore-btn mystore-btn-primary"
              >
                Open / Download QR
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default MyStorePage;

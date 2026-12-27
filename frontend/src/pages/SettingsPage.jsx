import { useEffect, useState } from 'react';
import {
  changeOwnerPassword,
  fetchShopSettings,
  updateShopSettings,
} from '../api/settings';
import './SettingsPage.css';

const SHOP_CATEGORIES = [
  { value: 'kirana_grocery', label: 'Kirana / Grocery' },
  { value: 'home_food', label: 'Home Food' },
  { value: 'fish_seller', label: 'Fish Seller' },
  { value: 'vegetable_seller', label: 'Vegetable Seller' },
  { value: 'bakery', label: 'Bakery' },
  { value: 'dairy', label: 'Dairy' },
  { value: 'meat_seller', label: 'Meat Seller' },
  { value: 'general_store', label: 'General Store' },
  { value: 'other', label: 'Other' },
];

function SettingsPage() {
  const [form, setForm] = useState({
    name: '',
    shop_category: 'other',
    whatsapp_number: '',
    address: '',
    city: '',
    pin_code: '',
    upi_id: '',
    gst_number: '',
    delivery_available: false,
    pickup_available: true,
    delivery_charge: '0',
    free_delivery_threshold: '',
    is_open: true,
  });

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [qrFile, setQrFile] = useState(null);
  const [qrPreview, setQrPreview] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [pwForm, setPwForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [isChangingPw, setIsChangingPw] = useState(false);

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      setError('');
      try {
        const data = await fetchShopSettings();
        const shop = data.shop || {};
        setForm({
          name: shop.name || '',
          shop_category: shop.shop_category || 'other',
          whatsapp_number: shop.shop_mobile_number || '',
          address: shop.address || '',
          city: shop.city || '',
          pin_code: shop.pin_code || '',
          upi_id: shop.upi_id || '',
          gst_number: shop.gst_number || '',
          delivery_available: Boolean(shop.delivery_available),
          pickup_available: Boolean(shop.pickup_available),
          delivery_charge:
            shop.delivery_charge !== undefined && shop.delivery_charge !== null
              ? String(shop.delivery_charge)
              : '0',
          free_delivery_threshold:
            shop.free_delivery_threshold !== undefined &&
            shop.free_delivery_threshold !== null
              ? String(shop.free_delivery_threshold)
              : '',
          is_open: Boolean(shop.is_open),
        });
        setLogoPreview(shop.logo_url || '');
        setQrPreview(shop.upi_qr_code_url || '');
      } catch {
        setError('Could not load shop settings.');
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  async function handleSaveSettings(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!form.delivery_available && !form.pickup_available) {
      setError('Enable at least Delivery or Pickup.');
      return;
    }
    if (
      form.delivery_charge !== '' &&
      Number(form.delivery_charge) < 0
    ) {
      setError('Delivery charge cannot be negative.');
      return;
    }
    if (
      form.free_delivery_threshold !== '' &&
      Number(form.free_delivery_threshold) < 0
    ) {
      setError('Free delivery threshold cannot be negative.');
      return;
    }

    const payload = new FormData();
    payload.append('name', form.name.trim());
    payload.append('shop_category', form.shop_category);
    payload.append('whatsapp_number', form.whatsapp_number.trim());
    payload.append('address', form.address.trim());
    payload.append('city', form.city.trim());
    payload.append('pin_code', form.pin_code.trim());
    payload.append('upi_id', form.upi_id.trim());
    payload.append('gst_number', form.gst_number.trim().toUpperCase());
    payload.append('delivery_available', String(form.delivery_available));
    payload.append('pickup_available', String(form.pickup_available));
    payload.append(
      'delivery_charge',
      form.delivery_charge === '' ? '0' : form.delivery_charge
    );
    payload.append(
      'free_delivery_threshold',
      form.free_delivery_threshold === '' ? '' : form.free_delivery_threshold
    );
    payload.append('is_open', String(form.is_open));
    if (logoFile) {
      payload.append('logo', logoFile);
    }
    if (qrFile) {
      payload.append('upi_qr_code', qrFile);
    }

    setIsSaving(true);
    try {
      const updated = await updateShopSettings(payload);
      if (updated.shop?.logo_url) {
        setLogoPreview(updated.shop.logo_url);
      }
      if (updated.shop?.upi_qr_code_url) {
        setQrPreview(updated.shop.upi_qr_code_url);
      }
      setLogoFile(null);
      setQrFile(null);
      setSuccess('Shop settings saved successfully.');
    } catch (err) {
      const data = err.response?.data;
      const firstErr =
        data && typeof data === 'object'
          ? Object.values(data).flat()[0]
          : null;
      setError(firstErr || 'Could not save settings. Please check your inputs.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleChangePassword(event) {
    event.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (
      !pwForm.current_password ||
      !pwForm.new_password ||
      !pwForm.confirm_password
    ) {
      setPwError('All password fields are required.');
      return;
    }
    if (pwForm.new_password !== pwForm.confirm_password) {
      setPwError('New passwords do not match.');
      return;
    }

    setIsChangingPw(true);
    try {
      await changeOwnerPassword(pwForm);
      setPwForm({
        current_password: '',
        new_password: '',
        confirm_password: '',
      });
      setPwSuccess('Password updated successfully.');
    } catch (err) {
      const data = err.response?.data;
      const firstErr =
        data && typeof data === 'object'
          ? Object.values(data).flat()[0]
          : null;
      setPwError(firstErr || 'Could not update password.');
    } finally {
      setIsChangingPw(false);
    }
  }

  return (
    <section className="settings-page">
      <div>
        <h2 className="settings-title">Settings</h2>
        <p className="settings-subtitle">
          Manage shop profile, UPI, delivery, pickup, and account settings.
        </p>
      </div>

      {isLoading ? (
        <div className="settings-card">Loading settings...</div>
      ) : (
        <>
          <form className="settings-card" onSubmit={handleSaveSettings}>
            <h3 className="settings-card-title">Shop Configuration</h3>

            {error && (
              <div className="settings-alert settings-alert-error" role="alert">
                {error}
              </div>
            )}
            {success && (
              <div
                className="settings-alert settings-alert-success"
                role="status"
              >
                {success}
              </div>
            )}

            <div className="settings-grid-2">
              <label className="settings-field">
                <span>Shop Name</span>
                <input
                  type="text"
                  className="settings-input"
                  value={form.name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, name: e.target.value }))
                  }
                />
              </label>

              <label className="settings-field">
                <span>Category</span>
                <select
                  className="settings-input"
                  value={form.shop_category}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, shop_category: e.target.value }))
                  }
                >
                  {SHOP_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="settings-field">
                <span>WhatsApp Number</span>
                <input
                  type="tel"
                  className="settings-input"
                  value={form.whatsapp_number}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, whatsapp_number: e.target.value }))
                  }
                />
              </label>

              <label className="settings-field">
                <span>UPI ID</span>
                <input
                  type="text"
                  className="settings-input"
                  placeholder="yourname@bank"
                  value={form.upi_id}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, upi_id: e.target.value }))
                  }
                />
              </label>
            </div>

            <label className="settings-field">
              <span>Shop Address</span>
              <textarea
                rows={2}
                className="settings-input settings-textarea"
                value={form.address}
                onChange={(e) =>
                  setForm((p) => ({ ...p, address: e.target.value }))
                }
              />
            </label>

            <div className="settings-grid-3">
              <label className="settings-field">
                <span>City</span>
                <input
                  type="text"
                  className="settings-input"
                  value={form.city}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, city: e.target.value }))
                  }
                />
              </label>

              <label className="settings-field">
                <span>PIN Code</span>
                <input
                  type="text"
                  maxLength={6}
                  className="settings-input"
                  value={form.pin_code}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      pin_code: e.target.value.replace(/\D/g, '').slice(0, 6),
                    }))
                  }
                />
              </label>

              <label className="settings-field">
                <span>GST Number</span>
                <input
                  type="text"
                  maxLength={15}
                  className="settings-input"
                  value={form.gst_number}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      gst_number: e.target.value.toUpperCase(),
                    }))
                  }
                />
              </label>
            </div>

            <div className="settings-grid-2">
              <div className="settings-field">
                <span>Shop Logo</span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setLogoFile(file);
                      setLogoPreview(URL.createObjectURL(file));
                    }
                  }}
                />
                {logoPreview && (
                  <img
                    src={logoPreview}
                    alt="Shop logo"
                    className="settings-preview-img"
                  />
                )}
              </div>

              <div className="settings-field">
                <span>UPI QR Code</span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setQrFile(file);
                      setQrPreview(URL.createObjectURL(file));
                    }
                  }}
                />
                {qrPreview && (
                  <img
                    src={qrPreview}
                    alt="UPI QR code"
                    className="settings-preview-img"
                  />
                )}
              </div>
            </div>

            <div className="settings-toggles">
              <label className="settings-checkbox">
                <input
                  type="checkbox"
                  checked={form.is_open}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, is_open: e.target.checked }))
                  }
                />
                <span>Shop is Open for orders</span>
              </label>

              <label className="settings-checkbox">
                <input
                  type="checkbox"
                  checked={form.delivery_available}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      delivery_available: e.target.checked,
                    }))
                  }
                />
                <span>Delivery Available</span>
              </label>

              <label className="settings-checkbox">
                <input
                  type="checkbox"
                  checked={form.pickup_available}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      pickup_available: e.target.checked,
                    }))
                  }
                />
                <span>Pickup Available</span>
              </label>
            </div>

            {form.delivery_available && (
              <div className="settings-grid-2">
                <label className="settings-field">
                  <span>Fixed Delivery Charge (₹)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="settings-input"
                    value={form.delivery_charge}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        delivery_charge: e.target.value,
                      }))
                    }
                    placeholder="e.g. 40"
                  />
                </label>

                <label className="settings-field">
                  <span>Free Delivery Above (₹, optional)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="settings-input"
                    value={form.free_delivery_threshold}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        free_delivery_threshold: e.target.value,
                      }))
                    }
                    placeholder="Leave blank for no free delivery"
                  />
                </label>
              </div>
            )}

            <div className="settings-actions">
              <button
                type="submit"
                className="settings-save-btn"
                disabled={isSaving}
              >
                {isSaving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>

          <form className="settings-card" onSubmit={handleChangePassword}>
            <h3 className="settings-card-title">Change Password</h3>

            {pwError && (
              <div className="settings-alert settings-alert-error" role="alert">
                {pwError}
              </div>
            )}
            {pwSuccess && (
              <div
                className="settings-alert settings-alert-success"
                role="status"
              >
                {pwSuccess}
              </div>
            )}

            <div className="settings-grid-3">
              <label className="settings-field">
                <span>Current Password</span>
                <input
                  type="password"
                  className="settings-input"
                  autoComplete="current-password"
                  value={pwForm.current_password}
                  onChange={(e) =>
                    setPwForm((p) => ({
                      ...p,
                      current_password: e.target.value,
                    }))
                  }
                />
              </label>

              <label className="settings-field">
                <span>New Password</span>
                <input
                  type="password"
                  className="settings-input"
                  autoComplete="new-password"
                  value={pwForm.new_password}
                  onChange={(e) =>
                    setPwForm((p) => ({ ...p, new_password: e.target.value }))
                  }
                />
              </label>

              <label className="settings-field">
                <span>Confirm New Password</span>
                <input
                  type="password"
                  className="settings-input"
                  autoComplete="new-password"
                  value={pwForm.confirm_password}
                  onChange={(e) =>
                    setPwForm((p) => ({
                      ...p,
                      confirm_password: e.target.value,
                    }))
                  }
                />
              </label>
            </div>

            <div className="settings-actions">
              <button
                type="submit"
                className="settings-save-btn"
                disabled={isChangingPw}
              >
                {isChangingPw ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </>
      )}
    </section>
  );
}

export default SettingsPage;

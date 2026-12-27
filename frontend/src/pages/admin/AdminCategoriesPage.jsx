import { useEffect, useState } from 'react';
import {
  createAdminCategory,
  fetchAdminCategories,
  updateAdminCategory,
} from '../../api/admin';

function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      setCategories(await fetchAdminCategories());
    } catch {
      setError('Could not load shop categories.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    if (name.trim().length < 2) return;
    setSaving(true);
    setError('');
    try {
      const created = await createAdminCategory({ name: name.trim() });
      setCategories((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      setName('');
    } catch (err) {
      setError(
        err.response?.data?.name?.[0] || 'Could not create category.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(cat) {
    try {
      const updated = await updateAdminCategory(cat.id, {
        is_active: !cat.is_active,
      });
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? updated : c)));
    } catch {
      setError('Could not update category.');
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h2 className="adm-page-title">Category Management</h2>
          <p className="adm-page-sub">Manage platform shop categories.</p>
        </div>
      </div>

      {error && <div className="adm-alert">{error}</div>}

      <form className="adm-card adm-toolbar" onSubmit={handleCreate}>
        <input
          type="text"
          className="adm-input"
          placeholder="New category name (e.g. Organic Store)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <button
          type="submit"
          className="adm-btn adm-btn-primary"
          disabled={saving}
        >
          {saving ? 'Adding...' : 'Add Category'}
        </button>
      </form>

      <div className="adm-card">
        {loading ? (
          <p className="adm-page-sub">Loading categories...</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Code</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td><strong>{cat.name}</strong></td>
                    <td>{cat.code}</td>
                    <td>
                      <span
                        className={`adm-pill ${
                          cat.is_active ? 'adm-pill-green' : 'adm-pill-gray'
                        }`}
                      >
                        {cat.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="adm-btn adm-btn-sm"
                        onClick={() => toggleActive(cat)}
                      >
                        {cat.is_active ? 'Disable' : 'Enable'}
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

export default AdminCategoriesPage;

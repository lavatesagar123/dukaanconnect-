import { useEffect, useRef, useState } from 'react';
import {
  createCategory,
  createProduct,
  deleteProduct,
  fetchCategories,
  fetchProducts,
  searchProductImages,
  updateProduct,
} from '../api/products';
import './ProductsPage.css';

const EMPTY_FORM = {
  name: '',
  category: '',
  price: '',
  stock: '0',
  unit: 'pcs',
  is_active: true,
};

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

function ProductsPage() {
  const fileRef = useRef(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [imageMode, setImageMode] = useState('upload'); // 'upload' | 'search'
  const [selectedOnlineImage, setSelectedOnlineImage] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchProvider, setSearchProvider] = useState('');
  const [isSearchingImages, setIsSearchingImages] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  async function loadData() {
    setIsLoading(true);
    setError('');
    try {
      const [prodData, catData] = await Promise.all([
        fetchProducts(),
        fetchCategories(),
      ]);
      setProducts(prodData);
      setCategories(catData);
    } catch {
      setError('Could not load products. Please make sure the server is running.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function resetImageSearchState() {
    setImageMode('upload');
    setSelectedOnlineImage(null);
    setSearchQuery('');
    setSearchResults([]);
    setSearchProvider('');
    setSearchError('');
    setHasSearched(false);
    setIsSearchingImages(false);
  }

  function openAddModal() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setImageFile(null);
    setImagePreview('');
    resetImageSearchState();
    setFormError('');
    setNewCategoryName('');
    setShowModal(true);
  }

  function openEditModal(product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      category: product.category ? String(product.category) : '',
      price: String(product.price),
      stock: String(product.stock),
      unit: product.unit || 'pcs',
      is_active: Boolean(product.is_active),
    });
    setImageFile(null);
    setImagePreview(product.image_url || '');
    resetImageSearchState();
    setFormError('');
    setNewCategoryName('');
    setShowModal(true);
  }

  function closeModal() {
    if (isSaving) return;
    setShowModal(false);
  }

  function handleImageSelect(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setFormError('Only JPG, PNG, and WEBP images are allowed.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setFormError('Image must be 2 MB or smaller.');
      return;
    }
    setImageFile(file);
    setSelectedOnlineImage(null);
    setImagePreview(URL.createObjectURL(file));
    setFormError('');
  }

  async function handleImageSearch() {
    const cleaned = (searchQuery || form.name).trim();
    if (cleaned.length < 2) {
      setSearchError('Enter at least 2 characters to search images.');
      return;
    }
    if (!searchQuery.trim()) {
      setSearchQuery(cleaned);
    }
    setIsSearchingImages(true);
    setSearchError('');
    setHasSearched(true);
    try {
      const data = await searchProductImages(cleaned);
      setSearchResults(data.results || []);
      setSearchProvider(data.provider || '');
    } catch (err) {
      setSearchResults([]);
      setSearchError(
        err.response?.data?.detail ||
          'Could not search images right now. Please try again.'
      );
    } finally {
      setIsSearchingImages(false);
    }
  }

  function handleSelectOnlineImage(item) {
    setSelectedOnlineImage(item);
    setImageFile(null);
    if (fileRef.current) {
      fileRef.current.value = '';
    }
    setImagePreview(item.thumbnail_url || item.image_url);
    setFormError('');
  }

  function handleClearSelectedImage() {
    setSelectedOnlineImage(null);
    setImageFile(null);
    if (fileRef.current) {
      fileRef.current.value = '';
    }
    setImagePreview('');
  }

  async function handleAddCategory() {
    const cleaned = newCategoryName.trim();
    if (cleaned.length < 2) {
      setFormError('Category name must be at least 2 characters.');
      return;
    }
    setAddingCategory(true);
    setFormError('');
    try {
      const created = await createCategory(cleaned);
      setCategories((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      setForm((prev) => ({ ...prev, category: String(created.id) }));
      setNewCategoryName('');
    } catch (err) {
      const msg =
        err.response?.data?.name?.[0] || 'Could not create category.';
      setFormError(msg);
    } finally {
      setAddingCategory(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    if (form.name.trim().length < 2) {
      setFormError('Product name must be at least 2 characters.');
      return;
    }
    if (form.price === '' || Number(form.price) < 0) {
      setFormError('Enter a valid price.');
      return;
    }
    if (form.stock === '' || Number(form.stock) < 0) {
      setFormError('Enter a valid stock quantity.');
      return;
    }

    const payload = new FormData();
    payload.append('name', form.name.trim());
    if (form.category) {
      payload.append('category', form.category);
    }
    payload.append('price', form.price);
    payload.append('stock', form.stock);
    payload.append('unit', form.unit.trim() || 'pcs');
    payload.append('is_active', String(form.is_active));
    if (imageFile) {
      payload.append('image', imageFile);
    } else if (selectedOnlineImage?.image_url) {
      payload.append('remote_image_url', selectedOnlineImage.image_url);
    }

    setIsSaving(true);
    try {
      if (editingId) {
        const updated = await updateProduct(editingId, payload);
        setProducts((prev) =>
          prev.map((item) => (item.id === editingId ? updated : item))
        );
      } else {
        const created = await createProduct(payload);
        setProducts((prev) => [created, ...prev]);
      }
      setShowModal(false);
    } catch (err) {
      const data = err.response?.data;
      const firstErr =
        data && typeof data === 'object'
          ? Object.values(data).flat()[0]
          : null;
      setFormError(firstErr || 'Could not save product. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(product) {
    if (!window.confirm(`Delete "${product.name}"?`)) {
      return;
    }
    try {
      await deleteProduct(product.id);
      setProducts((prev) => prev.filter((item) => item.id !== product.id));
    } catch {
      setError('Could not delete product. Please try again.');
    }
  }

  return (
    <section className="products-page">
      <div className="products-header">
        <div>
          <h2 className="products-title">Products</h2>
          <p className="products-subtitle">
            Manage products, price, stock, and availability.
          </p>
        </div>
        <button
          type="button"
          className="products-add-btn"
          onClick={openAddModal}
        >
          + Add Product
        </button>
      </div>

      {error && (
        <div className="products-alert" role="alert">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="products-card products-empty">Loading products...</div>
      ) : products.length === 0 ? (
        <div className="products-card products-empty">
          <p className="products-empty-title">No products yet</p>
          <p className="products-empty-text">
            Click &quot;+ Add Product&quot; to add items to your shop inventory.
          </p>
        </div>
      ) : (
        <div className="products-card">
          <div className="products-table-wrap">
            <table className="products-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const isActive = product.status === 'Active';
                  return (
                    <tr key={product.id}>
                      <td>
                        <div className="products-item-cell">
                          {product.image_url ? (
                            <img
                              src={product.image_url}
                              alt={product.name}
                              className="products-thumb"
                            />
                          ) : (
                            <span className="products-thumb-placeholder" aria-hidden="true">
                              {product.name.slice(0, 1).toUpperCase()}
                            </span>
                          )}
                          <span className="products-item-name">
                            {product.name}
                          </span>
                        </div>
                      </td>
                      <td>{product.category_name || '-'}</td>
                      <td>₹{Number(product.price).toLocaleString('en-IN')}</td>
                      <td>
                        {product.stock} {product.unit || 'pcs'}
                      </td>
                      <td>
                        <span
                          className={`products-status-pill${
                            isActive
                              ? ' products-status-active'
                              : ' products-status-out'
                          }`}
                        >
                          {product.status}
                        </span>
                      </td>
                      <td>
                        <div className="products-row-actions">
                          <button
                            type="button"
                            className="products-action-btn"
                            onClick={() => openEditModal(product)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="products-action-btn products-action-delete"
                            onClick={() => handleDelete(product)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="products-modal-backdrop" role="dialog" aria-modal="true">
          <div className="products-modal">
            <div className="products-modal-header">
              <h3 className="products-modal-title">
                {editingId ? 'Edit Product' : 'Add Product'}
              </h3>
              <button
                type="button"
                className="products-close-btn"
                onClick={closeModal}
                aria-label="Close modal"
              >
                &times;
              </button>
            </div>

            {formError && (
              <div className="products-alert" role="alert">
                {formError}
              </div>
            )}

            <form className="products-form" onSubmit={handleSubmit}>
              <div className="products-field">
                <label htmlFor="prod-name">Product Name *</label>
                <input
                  id="prod-name"
                  type="text"
                  className="products-input"
                  placeholder="e.g. Basmati Rice"
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                />
              </div>

              <div className="products-field">
                <label htmlFor="prod-category">Category</label>
                <select
                  id="prod-category"
                  className="products-input"
                  value={form.category}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, category: e.target.value }))
                  }
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <div className="products-quick-cat">
                  <input
                    type="text"
                    className="products-input products-input-sm"
                    placeholder="New category name"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                  />
                  <button
                    type="button"
                    className="products-action-btn"
                    onClick={handleAddCategory}
                    disabled={addingCategory}
                  >
                    {addingCategory ? 'Adding...' : 'Add'}
                  </button>
                </div>
              </div>

              <div className="products-grid-3">
                <div className="products-field">
                  <label htmlFor="prod-price">Price (₹) *</label>
                  <input
                    id="prod-price"
                    type="number"
                    min="0"
                    step="0.01"
                    className="products-input"
                    value={form.price}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, price: e.target.value }))
                    }
                  />
                </div>
                <div className="products-field">
                  <label htmlFor="prod-stock">Stock *</label>
                  <input
                    id="prod-stock"
                    type="number"
                    min="0"
                    className="products-input"
                    value={form.stock}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, stock: e.target.value }))
                    }
                  />
                </div>
                <div className="products-field">
                  <label htmlFor="prod-unit">Unit</label>
                  <input
                    id="prod-unit"
                    type="text"
                    className="products-input"
                    placeholder="pcs / kg / L"
                    value={form.unit}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, unit: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="products-field">
                <span>Product Image (Optional)</span>
                <div className="products-image-tabs" role="tablist" aria-label="Product image source">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={imageMode === 'upload'}
                    className={`products-image-tab${
                      imageMode === 'upload' ? ' products-image-tab-active' : ''
                    }`}
                    onClick={() => setImageMode('upload')}
                  >
                    Upload from Device
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={imageMode === 'search'}
                    className={`products-image-tab${
                      imageMode === 'search' ? ' products-image-tab-active' : ''
                    }`}
                    onClick={() => {
                      setImageMode('search');
                      if (!searchQuery && form.name.trim().length >= 2) {
                        setSearchQuery(form.name.trim());
                      }
                    }}
                  >
                    Search Online
                  </button>
                </div>

                {imageMode === 'upload' ? (
                  <input
                    ref={fileRef}
                    id="prod-image"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={handleImageSelect}
                  />
                ) : (
                  <div className="products-image-search-box">
                    <div className="products-quick-cat">
                      <input
                        type="text"
                        className="products-input products-input-sm"
                        placeholder="Search e.g. Basmati Rice, Fresh Milk"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleImageSearch();
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="products-action-btn"
                        onClick={handleImageSearch}
                        disabled={isSearchingImages}
                      >
                        {isSearchingImages ? 'Searching...' : 'Search'}
                      </button>
                    </div>

                    {searchError && (
                      <p className="products-search-error" role="alert">
                        {searchError}
                      </p>
                    )}

                    {isSearchingImages ? (
                      <p className="products-search-hint">Searching licensed images...</p>
                    ) : searchResults.length > 0 ? (
                      <>
                        <div className="products-search-grid">
                          {searchResults.map((item) => {
                            const isSelected =
                              selectedOnlineImage?.id === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                className={`products-search-item${
                                  isSelected
                                    ? ' products-search-item-selected'
                                    : ''
                                }`}
                                onClick={() => handleSelectOnlineImage(item)}
                                title={item.title}
                              >
                                <img
                                  src={item.thumbnail_url || item.image_url}
                                  alt={item.title}
                                  className="products-search-thumb"
                                  loading="lazy"
                                />
                                <span className="products-search-license">
                                  {item.license}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        <p className="products-search-hint">
                          Source:{' '}
                          {searchProvider === 'pexels'
                            ? 'Pexels (free to use)'
                            : 'Openverse (Creative Commons — commercial use)'}
                          . Selected image is downloaded and stored securely.
                        </p>
                      </>
                    ) : hasSearched && !searchError ? (
                      <p className="products-search-hint">
                        No matching images found. Try a simpler keyword.
                      </p>
                    ) : (
                      <p className="products-search-hint">
                        Search for a product photo and click any result to select it.
                      </p>
                    )}
                  </div>
                )}

                {imagePreview && (
                  <div className="products-preview-row">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="products-preview-img"
                    />
                    <div className="products-preview-meta">
                      {selectedOnlineImage ? (
                        <span className="products-search-hint">
                          Selected: <strong>{selectedOnlineImage.source}</strong>{' '}
                          ({selectedOnlineImage.license}
                          {selectedOnlineImage.creator
                            ? ` • ${selectedOnlineImage.creator}`
                            : ''}
                          )
                        </span>
                      ) : (
                        <span className="products-search-hint">
                          Image ready to save
                        </span>
                      )}
                      <button
                        type="button"
                        className="products-remove-preview-btn"
                        onClick={handleClearSelectedImage}
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <label className="products-checkbox-row" htmlFor="prod-active">
                <input
                  id="prod-active"
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      is_active: e.target.checked,
                    }))
                  }
                />
                <span>Product is active for customers</span>
              </label>

              <div className="products-modal-actions">
                <button
                  type="button"
                  className="products-btn-cancel"
                  onClick={closeModal}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="products-add-btn"
                  disabled={isSaving}
                >
                  {isSaving
                    ? 'Saving...'
                    : editingId
                    ? 'Save Changes'
                    : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default ProductsPage;

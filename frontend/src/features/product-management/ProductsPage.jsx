
import { useCallback, useEffect, useState } from 'react';
import './products.css';

const API_URL = 'http://localhost:5000/api/products';
const TENANT_ID = 1;
const STORE_ID = 1;

const initialForm = {
  sku: '',
  title: '',
  category: '',
  price: '',
  stockQty: '0',
  isActive: true
};

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');

  const busy = saving || deletingId !== null;

  const fetchProducts = useCallback(async (signal) => {
    const response = await fetch(
      `${API_URL}?tenantId=${TENANT_ID}&storeId=${STORE_ID}`,
      { signal }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || 'Failed to fetch products'
      );
    }

    setProducts(result.data);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      try {
        await fetchProducts(controller.signal);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => controller.abort();
  }, [fetchProducts]);

  function resetForm() {
    setForm({ ...initialForm });
    setEditingId(null);
    setShowForm(false);
    setFormError('');
  }

  function handleAddClick() {
    if (busy) return;

    if (showForm) {
      resetForm();
    } else {
      setForm({ ...initialForm });
      setEditingId(null);
      setFormError('');
      setSuccess('');
      setShowForm(true);
    }
  }

  function handleEditClick(product) {
    if (busy) return;

    setEditingId(product.id);

    setForm({
      sku: product.sku,
      title: product.title,
      category: product.category,
      price: String(product.price),
      stockQty: String(product.stock_qty),
      isActive: Boolean(product.is_active)
    });

    setFormError('');
    setSuccess('');
    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  function handleInputChange(event) {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (busy) return;

    setSaving(true);
    setFormError('');
    setSuccess('');
    setError('');

    const isEditing = editingId !== null;

    try {
      const response = await fetch(
        isEditing ? `${API_URL}/${editingId}` : API_URL,
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            tenantId: TENANT_ID,
            storeId: STORE_ID,
            sku: form.sku.trim(),
            title: form.title.trim(),
            category: form.category.trim(),
            price: form.price,
            stockQty: form.stockQty,
            isActive: form.isActive
          })
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Failed to save product'
        );
      }

      resetForm();

      setSuccess(
        isEditing
          ? 'Product updated successfully!'
          : 'Product added successfully!'
      );

      try {
        await fetchProducts();
      } catch (refreshError) {
        setError(
          `Product saved, but list refresh failed: ${refreshError.message}`
        );
      }
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteClick(product) {
    if (busy) return;

    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${product.title}" (ID: ${product.id})?`
    );

    if (!confirmed) return;

    setDeletingId(product.id);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `${API_URL}/${product.id}?tenantId=${TENANT_ID}&storeId=${STORE_ID}`,
        {
          method: 'DELETE'
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Failed to delete product'
        );
      }

      setProducts((previous) =>
        previous.filter((item) => item.id !== product.id)
      );

      if (editingId === product.id) {
        resetForm();
      }

      setSuccess('Product deleted successfully!');

      try {
        await fetchProducts();
      } catch (refreshError) {
        setError(
          `Product deleted, but list refresh failed: ${refreshError.message}`
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  const categories = [
    'All',
    ...new Set(
      products.map((product) => product.category)
    )
  ];

  const filteredProducts = products.filter((product) => {
    const searchTerm = search.trim().toLowerCase();

    const matchesSearch =
      product.title.toLowerCase().includes(searchTerm) ||
      product.sku.toLowerCase().includes(searchTerm);

    const matchesCategory =
      category === 'All' || product.category === category;

    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return <p>Loading products...</p>;
  }

  if (error && products.length === 0) {
    return (
      <div className="products-page">
        <p role="alert">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="products-page">
      <h1>Product Management</h1>
      <p>Manage your store products</p>

      <button
        type="button"
        onClick={handleAddClick}
        disabled={busy}
      >
        {showForm ? 'Cancel' : 'Add Product'}
      </button>

      {success && (
        <p role="status">{success}</p>
      )}

      {error && (
        <p role="alert">{error}</p>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="product-form"
        >
          <h2>
            {editingId !== null
              ? `Edit Product #${editingId}`
              : 'Add New Product'}
          </h2>

          <label>
            SKU
            <input
              name="sku"
              value={form.sku}
              onChange={handleInputChange}
              maxLength={40}
              required
            />
          </label>

          <label>
            Product Name
            <input
              name="title"
              value={form.title}
              onChange={handleInputChange}
              maxLength={200}
              required
            />
          </label>

          <label>
            Category
            <input
              name="category"
              value={form.category}
              onChange={handleInputChange}
              maxLength={60}
              required
            />
          </label>

          <label>
            Price
            <input
              type="number"
              name="price"
              value={form.price}
              onChange={handleInputChange}
              min="0"
              max="99999999.99"
              step="0.01"
              required
            />
          </label>

          <label>
            Stock Quantity
            <input
              type="number"
              name="stockQty"
              value={form.stockQty}
              onChange={handleInputChange}
              min="0"
              max="2147483647"
              step="1"
              required
            />
          </label>

          <label>
            <input
              type="checkbox"
              name="isActive"
              checked={form.isActive}
              onChange={handleInputChange}
            />
            Active
          </label>

          {formError && (
            <p role="alert">{formError}</p>
          )}

          <button
            type="submit"
            disabled={busy}
          >
            {saving
              ? 'Saving...'
              : editingId !== null
                ? 'Update Product'
                : 'Save Product'}
          </button>
        </form>
      )}

      <div className="product-filters">
        <input
          type="text"
          placeholder="Search by name or SKU..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="products-table-wrapper">
        <table className="products-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Product Name</th>
              <th>SKU</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredProducts.map((product) => (
              <tr key={product.id}>
                <td>{product.id}</td>
                <td>{product.title}</td>
                <td>{product.sku}</td>
                <td>{product.category}</td>
                <td>${product.price}</td>
                <td>{product.stock_qty}</td>
                <td>
                  {product.is_active
                    ? 'Active'
                    : 'Inactive'}
                </td>
                <td>
                  <button
                    type="button"
                    className="edit-product-btn"
                    onClick={() => handleEditClick(product)}
                    disabled={busy}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className="delete-product-btn"
                    onClick={() => handleDeleteClick(product)}
                    disabled={busy}
                  >
                    {deletingId === product.id
                      ? 'Deleting...'
                      : 'Delete'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredProducts.length === 0 && (
        <p>No matching products found.</p>
      )}
    </div>
  );
}

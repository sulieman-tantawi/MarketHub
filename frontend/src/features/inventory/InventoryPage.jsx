import { useCallback, useEffect, useRef, useState } from 'react';
import './inventory.css';

const API_URL = 'http://localhost:5000/api/inventory';
const TENANT_ID = 1;
const STORE_ID = 1;

export default function InventoryPage() {
  const [products, setProducts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantityChange, setQuantityChange] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!selectedProduct || !dialog) return;

    if (!dialog.open) dialog.showModal();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
    };
  }, [selectedProduct]);

  const loadData = useCallback(async (signal) => {
    const [inventoryResponse, movementsResponse] = await Promise.all([
      fetch(`${API_URL}?tenantId=${TENANT_ID}&storeId=${STORE_ID}`, { signal }),
      fetch(`${API_URL}/movements?tenantId=${TENANT_ID}&storeId=${STORE_ID}`, { signal })
    ]);

    const inventory = await inventoryResponse.json();
    const history = await movementsResponse.json();

    if (!inventoryResponse.ok || !inventory.success) {
      throw new Error(inventory.message || 'Failed to load inventory');
    }

    if (!movementsResponse.ok || !history.success) {
      throw new Error(history.message || 'Failed to load stock history');
    }

    return { inventory: inventory.data, history: history.data };
  }, []);

  const showInventory = useCallback(({ inventory, history }) => {
    setProducts(inventory.products);
    setSummary(inventory.summary);
    setMovements(history);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    loadData(controller.signal)
      .then(data => { if (!controller.signal.aborted) showInventory(data); })
      .catch(err => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [loadData, showInventory]);

  async function handleAdjustment(event) {
    event.preventDefault();
    if (saving || !selectedProduct) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`${API_URL}/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: TENANT_ID,
          storeId: STORE_ID,
          productId: selectedProduct.id,
          quantityChange: Number(quantityChange),
          reason
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to adjust stock');
      }

      setSelectedProduct(null);
      setQuantityChange('');
      setReason('');
      setSuccess('Stock updated successfully!');

      try {
        showInventory(await loadData());
      } catch (refreshError) {
        setError(`Stock updated, but refresh failed: ${refreshError.message}`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const filteredProducts = products.filter(product => {
    const term = search.trim().toLowerCase();

    const matchesSearch =
      product.title.toLowerCase().includes(term) ||
      product.sku.toLowerCase().includes(term);

    const matchesFilter =
      filter === 'all' ||
      (filter === 'low' && product.stock_qty > 0 && product.stock_qty <= 10) ||
      (filter === 'out' && product.stock_qty === 0) ||
      (filter === 'healthy' && product.stock_qty > 10);

    return matchesSearch && matchesFilter;
  });

  if (loading) return <p>Loading inventory...</p>;

  return (
    <main className="inventory-page">
      <h1>Inventory Management</h1>
      <p>Monitor stock levels and track inventory changes.</p>

      {error && !selectedProduct && <p role="alert" className="inventory-error">{error}</p>}
      {success && <p role="status" className="inventory-success">{success}</p>}

      {summary && (
        <div className="inventory-stats">
          <div><span>Total Products</span><strong>{summary.totalProducts}</strong></div>
          <div><span>Total Units</span><strong>{summary.totalUnits}</strong></div>
          <div><span>Low Stock</span><strong>{summary.lowStock}</strong></div>
          <div><span>Out of Stock</span><strong>{summary.outOfStock}</strong></div>
        </div>
      )}

      <div className="inventory-filters">
        <input
          placeholder="Search by product name or SKU..."
          value={search}
          onChange={event => setSearch(event.target.value)}
        />

        <select value={filter} onChange={event => setFilter(event.target.value)}>
          <option value="all">All Products</option>
          <option value="healthy">In Stock</option>
          <option value="low">Low Stock</option>
          <option value="out">Out of Stock</option>
        </select>
      </div>

      <div className="inventory-table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Category</th>
              <th>Quantity</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredProducts.map(product => {
              const status =
                product.stock_qty === 0 ? 'Out of Stock' :
                product.stock_qty <= 10 ? 'Low Stock' : 'In Stock';

              return (
                <tr key={product.id}>
                  <td>{product.title}</td>
                  <td>{product.sku}</td>
                  <td>{product.category}</td>
                  <td>{product.stock_qty}</td>
                  <td>{status}</td>
                  <td>
                    <button onClick={() => {
                      setError('');
                      setSuccess('');
                      setSelectedProduct(product);
                      setQuantityChange('');
                      setReason('');
                    }}>
                      Adjust Stock
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {filteredProducts.length === 0 && <p>No matching products found.</p>}

      {selectedProduct && (
        <dialog
          ref={dialogRef}
          className="inventory-modal"
          aria-labelledby="adjust-stock-title"
          onCancel={event => {
            event.preventDefault();
            if (!saving) {
              setSelectedProduct(null);
              setError('');
            }
          }}
        >
        <form className="inventory-form" onSubmit={handleAdjustment}>
          <h2 id="adjust-stock-title">Adjust Stock</h2>
          <strong>{selectedProduct.title}</strong>
          <p>Current quantity: {selectedProduct.stock_qty}</p>

          <label>
            Quantity Change
            <input
              type="number"
              value={quantityChange}
              onChange={event => setQuantityChange(event.target.value)}
              placeholder="Example: 10 or -5"
              min="-2147483647"
              max="2147483647"
              step="1"
              required
            />
          </label>

          <label>
            Reason
            <input
              value={reason}
              onChange={event => setReason(event.target.value)}
              maxLength={255}
              placeholder="Example: New shipment"
              required
            />
          </label>

          {error && (
            <p role="alert" className="inventory-error">{error}</p>
          )}

          <div className="inventory-form-actions">
            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Adjustment'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setSelectedProduct(null);
                setError('');
              }}
            >
              Cancel
            </button>
          </div>
        </form>
        </dialog>
      )}

      <h2>Recent Stock Movements</h2>

      <div className="inventory-table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Type</th>
              <th>Change</th>
              <th>Before</th>
              <th>After</th>
              <th>Reason</th>
              <th>Date</th>
            </tr>
          </thead>

          <tbody>
            {movements.map(movement => (
              <tr key={movement.id}>
                <td>{movement.product_title}</td>
                <td>{movement.movement_type}</td>
                <td>{movement.quantity_change}</td>
                <td>{movement.quantity_before}</td>
                <td>{movement.quantity_after}</td>
                <td>{movement.reason}</td>
                <td>{new Date(movement.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {movements.length === 0 && <p>No stock movements recorded yet.</p>}
    </main>
  );
}


import { useEffect, useState } from 'react';
import './products.css';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  useEffect(() => {
    const controller = new AbortController();

    async function fetchProducts() {
      try {
        const response = await fetch(
          'http://localhost:5000/api/products?tenantId=1&storeId=1',
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error('Failed to fetch products');
        }

        const result = await response.json();

        if (!result.success) {
          throw new Error(result.message || 'Request failed');
        }

        setProducts(result.data);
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

    fetchProducts();

    return () => controller.abort();
  }, []);

  // Get available categories
  const categories = [
    'All',
    ...new Set(products.map((product) => product.category))
  ];

  // Filter products by name, SKU and category
  const filteredProducts = products.filter((product) => {
    const searchTerm = search.trim().toLowerCase();

    const matchesSearch =
      product.title.toLowerCase().includes(searchTerm) ||
      product.sku.toLowerCase().includes(searchTerm);

    const matchesCategory =
      category === 'All' || product.category === category;

    return matchesSearch && matchesCategory;
  });

  if (loading) return <p>Loading products...</p>;
  if (error) return <p>Error: {error}</p>;

  return (
    <div className="products-page">
      <h1>Product Management</h1>
      <p>Manage your store products</p>

      {/* Search and category filters */}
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

      {/* Products table */}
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
                {product.is_active ? 'Active' : 'Inactive'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Empty results message */}
      {filteredProducts.length === 0 && (
        <p>No matching products found.</p>
      )}
    </div>
  );
}

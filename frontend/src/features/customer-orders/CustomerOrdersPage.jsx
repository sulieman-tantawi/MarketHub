import { useEffect, useState } from 'react';
import { getCustomerOrders } from './orders.api';
import OrderDetails from './OrderDetails';
import './orders.css';

const statuses = [
    'pending',
    'paid',
    'fulfilled',
    'shipped',
    'delivered',
    'cancelled',
    'refunded'
];

export default function CustomerOrdersPage() {
    const [orders, setOrders] = useState([]);
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState('');
    const [hasMore, setHasMore] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;

        async function loadOrders() {
            setLoading(true);
            setError('');

            try {
                const data = await getCustomerOrders(page, 10, status);

                if (active) {
                    setOrders(data.orders);
                    setHasMore(data.hasMore);
                }
            } catch (err) {
                if (active) setError(err.message);
            } finally {
                if (active) setLoading(false);
            }
        }

        loadOrders();

        return () => {
            active = false;
        };
    }, [page, status]);

    return (
        <main className="customer-orders">
            <header className="orders-header">
                <div>
                    <h1>My Orders</h1>
                    <p>View and track your previous orders.</p>
                </div>

                <select
                    value={status}
                    aria-label="Filter by order status"
                    onChange={e => {
                        setStatus(e.target.value);
                        setPage(1);
                    }}
                >
                    <option value="">All statuses</option>

                    {statuses.map(value => (
                        <option key={value} value={value}>
                            {value}
                        </option>
                    ))}
                </select>
            </header>

            {loading ? (
                <p>Loading orders...</p>
            ) : error ? (
                <p className="orders-error">{error}</p>
            ) : orders.length === 0 ? (
                <p>No orders found.</p>
            ) : (
                <div className="orders-table-wrapper">
                    <table className="orders-table">
                        <thead>
                            <tr>
                                <th>Order Number</th>
                                <th>Date</th>
                                <th>Status</th>
                                <th>Items</th>
                                <th>Total</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {orders.map(order => (
                                <tr key={order.id}>
                                    <td>{order.order_number}</td>
                                    <td>
                                        {new Date(
                                            order.created_at
                                        ).toLocaleDateString()}
                                    </td>
                                    <td>
                                        <span className={`order-status ${order.status}`}>
                                            {order.status}
                                        </span>
                                    </td>
                                    <td>{order.item_count}</td>
                                    <td>
                                        {order.total} {order.currency}
                                    </td>
                                    <td>
                                        <button
                                            onClick={() => setSelectedOrder(order.id)}
                                        >
                                            View Details
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="orders-pagination">
                <button
                    disabled={page === 1 || loading}
                    onClick={() => setPage(p => p - 1)}
                >
                    Previous
                </button>

                <span>Page {page}</span>

                <button
                    disabled={!hasMore || loading || Boolean(error)}
                    onClick={() => setPage(p => p + 1)}
                >
                    Next
                </button>
            </div>

            {selectedOrder !== null && (
                <OrderDetails
                    key={selectedOrder}
                    orderId={selectedOrder}
                    onClose={() => setSelectedOrder(null)}
                />
            )}
        </main>
    );
}
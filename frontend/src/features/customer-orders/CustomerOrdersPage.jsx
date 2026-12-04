import { useEffect, useState } from 'react';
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

export default function CustomerOrdersPage({ api, initialOrderId = null }) {
    const [orders, setOrders] = useState([]);
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState('');
    const [hasMore, setHasMore] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(initialOrderId);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();

        async function loadOrders() {

            try {
                const data = await api.list(page, 10, status, controller.signal);

                if (!controller.signal.aborted) {
                    setOrders(data.orders);
                    setHasMore(data.hasMore);
                }
            } catch (err) {
                if (!controller.signal.aborted) setError(err.message);
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }

        loadOrders();

        return () => controller.abort();
    }, [api, page, status]);

    function changePage(nextPage) {
        setLoading(true);
        setError('');
        setPage(nextPage);
    }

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
                        if (status === e.target.value) return;
                        setStatus(e.target.value);
                        changePage(1);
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
                <p role="status">Loading orders…</p>
            ) : error ? (
                <p className="orders-error" role="alert">{error}</p>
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
                    onClick={() => changePage(page - 1)}
                >
                    Previous
                </button>

                <span>Page {page}</span>

                <button
                    disabled={!hasMore || loading || Boolean(error)}
                    onClick={() => changePage(page + 1)}
                >
                    Next
                </button>
            </div>

            {selectedOrder !== null && (
                <OrderDetails
                    key={selectedOrder}
                    api={api}
                    orderId={selectedOrder}
                    onClose={() => setSelectedOrder(null)}
                />
            )}
        </main>
    );
}

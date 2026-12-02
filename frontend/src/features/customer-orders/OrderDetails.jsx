import { useEffect, useState } from 'react';
import { getOrderDetails } from './orders.api';

export default function OrderDetails({ orderId, onClose }) {
    const [order, setOrder] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;

        getOrderDetails(orderId)
            .then(data => {
                if (active) setOrder(data);
            })
            .catch(err => {
                if (active) setError(err.message);
            });

        return () => {
            active = false;
        };
    }, [orderId]);

    return (
        <div className="order-modal-overlay">
            <section
                className="order-modal"
                role="dialog"
                aria-modal="true"
                aria-label="Order details"
            >
                <header className="order-modal-header">
                    <h2>Order Details</h2>
                    <button onClick={onClose}>Close</button>
                </header>

                {error ? (
                    <p className="orders-error">{error}</p>
                ) : !order ? (
                    <p>Loading order...</p>
                ) : (
                    <>
                        <div className="order-information">
                            <p><strong>Order:</strong> {order.order_number}</p>
                            <p><strong>Status:</strong> {order.status}</p>
                            <p><strong>City:</strong> {order.shipping_city}</p>
                            <p><strong>Country:</strong> {order.shipping_country}</p>
                        </div>

                        <div className="orders-table-wrapper">
                            <table className="orders-table">
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Quantity</th>
                                        <th>Unit Price</th>
                                        <th>Total</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {order.items.map((item, index) => (
                                        <tr key={`${item.sku}-${index}`}>
                                            <td>{item.title}</td>
                                            <td>{item.quantity}</td>
                                            <td>{item.unit_price}</td>
                                            <td>{item.line_total}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="order-summary">
                            <p>Subtotal: {order.subtotal} {order.currency}</p>
                            <p>Shipping: {order.shipping_fee} {order.currency}</p>
                            <p>Discount: {order.discount} {order.currency}</p>

                            <h3>
                                Total: {order.total} {order.currency}
                            </h3>
                        </div>
                    </>
                )}
            </section>
        </div>
    );
}
import { useEffect, useRef, useState } from 'react';

export default function OrderDetails({ api, orderId, onClose }) {
    const [order, setOrder] = useState(null);
    const [error, setError] = useState('');
    const dialog = useRef(null);

    useEffect(() => { dialog.current.showModal(); }, []);

    useEffect(() => {
        const controller = new AbortController();

        api.details(orderId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) setOrder(data);
            })
            .catch(err => {
                if (!controller.signal.aborted) setError(err.message);
            });

        return () => controller.abort();
    }, [api, orderId]);

    return (
        <dialog ref={dialog} className="order-modal" onCancel={onClose} aria-label="Order details">
                <header className="order-modal-header">
                    <h2>Order Details</h2>
                    <button onClick={onClose}>Close</button>
                </header>

                {error ? (
                    <p className="orders-error" role="alert">{error}</p>
                ) : !order ? (
                    <p role="status">Loading order…</p>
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
        </dialog>
    );
}

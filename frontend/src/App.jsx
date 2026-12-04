import CustomerOrdersPage from './features/customer-orders/CustomerOrdersPage.jsx';
import { customerOrdersApi, historyOrderId } from './features/customer-orders/orders.api.js';
import './styles/theme.css';

const params = new URLSearchParams(window.location.search);
const scope = Object.fromEntries(['tenantId', 'storeId', 'customerId'].map((key) => [key, Number(params.get(key))]));
const validScope = Object.values(scope).every((id) => Number.isSafeInteger(id) && id > 0);
const api = customerOrdersApi(scope);

export default function App() {
    return import.meta.env.DEV && validScope
        ? <CustomerOrdersPage api={api} initialOrderId={historyOrderId(window.location.search)} />
        : <main className="customer-orders"><h1>My Orders</h1><p>Order history requires an authorized customer session.</p></main>;
}

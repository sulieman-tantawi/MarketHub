const BASE_URL = 'http://localhost:5000/api/customer-orders';

// Temporary customer identity for local testing
const customer = {
    tenantId: 124,
    storeId: 124,
    customerId: 285476
};

async function request(url) {
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Request failed');
    }

    return data;
}

export async function getCustomerOrders(
    page = 1,
    limit = 10,
    status = ''
) {
    const params = new URLSearchParams({
        ...customer,
        page,
        limit
    });

    if (status) {
        params.set('status', status);
    }

    return request(`${BASE_URL}?${params}`);
}

export async function getOrderDetails(orderId) {
    const params = new URLSearchParams(customer);

    return request(`${BASE_URL}/${orderId}?${params}`);
}
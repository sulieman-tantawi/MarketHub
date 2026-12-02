const repository = require('./orders.repository');

const validStatuses = [
    'pending',
    'paid',
    'fulfilled',
    'shipped',
    'delivered',
    'cancelled',
    'refunded'
];

function createError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function validateIds(...ids) {
    if (!ids.every(id => Number.isSafeInteger(id) && id > 0)) {
        throw createError('Invalid ID', 400);
    }
}

async function getCustomerOrders(
    tenantId, storeId, customerId,
    page = 1, limit = 20, status
) {
    validateIds(tenantId, storeId, customerId);

    if (!Number.isSafeInteger(page) || page < 1) {
        throw createError('Invalid page', 400);
    }

    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
        throw createError('Limit must be between 1 and 100', 400);
    }

    if (!Number.isSafeInteger((page - 1) * limit)) {
        throw createError('Invalid pagination offset', 400);
    }

    if (status !== undefined && !validStatuses.includes(status)) {
        throw createError('Invalid order status', 400);
    }

    return repository.getCustomerOrders(
        tenantId,
        storeId,
        customerId,
        page,
        limit,
        status
    );
}

async function getOrderDetails(
    tenantId, storeId, customerId, orderId
) {
    validateIds(tenantId, storeId, customerId, orderId);

    const order = await repository.getOrderDetails(
        tenantId,
        storeId,
        customerId,
        orderId
    );

    if (!order) {
        throw createError('Order not found', 404);
    }

    return order;
}

module.exports = {
    getCustomerOrders,
    getOrderDetails
};
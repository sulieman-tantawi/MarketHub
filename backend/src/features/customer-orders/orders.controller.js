const service = require('./orders.service');

function handleError(error, res) {
    res.status(error.statusCode || 500).json({
        message: error.statusCode
            ? error.message
            : 'Internal server error'
    });
}

async function getCustomerOrders(req, res) {
    try {
        const tenantId = Number(req.query.tenantId);
        const storeId = Number(req.query.storeId);
        const customerId = Number(req.query.customerId);
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 20);
        const status = req.query.status;

        const result = await service.getCustomerOrders(
            tenantId,
            storeId,
            customerId,
            page,
            limit,
            status
        );

        res.status(200).json(result);

    } catch (error) {
        handleError(error, res);
    }
}

async function getOrderDetails(req, res) {
    try {
        const tenantId = Number(req.query.tenantId);
        const storeId = Number(req.query.storeId);
        const customerId = Number(req.query.customerId);
        const orderId = Number(req.params.orderId);

        const result = await service.getOrderDetails(
            tenantId,
            storeId,
            customerId,
            orderId
        );

        res.status(200).json(result);

    } catch (error) {
        handleError(error, res);
    }
}

module.exports = {
    getCustomerOrders,
    getOrderDetails
};
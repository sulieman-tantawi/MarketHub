const express = require('express');
const controller = require('./orders.controller');

const router = express.Router();

router.get('/', controller.getCustomerOrders);

router.get('/:orderId', controller.getOrderDetails);

module.exports = router;
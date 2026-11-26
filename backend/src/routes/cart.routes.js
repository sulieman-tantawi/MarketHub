const express = require('express');

const {
    authenticate
} = require('../middleware/auth.middleware');

const {
    createCartController
} = require('../controllers/cart.controller');

function createCartRouter(cartService) {
    const router = express.Router();

    const controller =
        createCartController(cartService);

    router.use(authenticate);

    router.get(
        '/:storeId',
        controller.getCart
    );

    router.post(
        '/:storeId/items',
        controller.addItem
    );

    router.patch(
        '/:storeId/items/:productId',
        controller.updateItem
    );

    router.delete(
        '/:storeId/items/:productId',
        controller.removeItem
    );

    router.delete(
        '/:storeId',
        controller.clearCart
    );

    return router;
}

module.exports = {
    createCartRouter
};
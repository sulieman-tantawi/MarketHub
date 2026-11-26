const {
    CartError
} = require('../services/cart.service');

const {
    ValidationError
} = require('../utils/auth.validation');

function createCartController(cartService) {

    function handleError(error, res) {
        if (
            error instanceof CartError ||
            error instanceof ValidationError
        ) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        console.error('Cart operation failed');

        return res.status(500).json({
            message: 'Internal server error'
        });
    }

    async function getCart(req, res) {
        try {
            const result = await cartService.getCart(
                req.user.id,
                req.params.storeId
            );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(error, res);
        }
    }

    async function addItem(req, res) {
        try {
            const result = await cartService.addItem(
                req.user.id,
                req.params.storeId,
                req.body
            );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(error, res);
        }
    }

    async function updateItem(req, res) {
        try {
            const result = await cartService.updateItem(
                req.user.id,
                req.params.storeId,
                req.params.productId,
                req.body
            );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(error, res);
        }
    }

    async function removeItem(req, res) {
        try {
            const result = await cartService.removeItem(
                req.user.id,
                req.params.storeId,
                req.params.productId
            );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(error, res);
        }
    }

    async function clearCart(req, res) {
        try {
            const result = await cartService.clearCart(
                req.user.id,
                req.params.storeId
            );

            return res.status(200).json(result);

        } catch (error) {
            return handleError(error, res);
        }
    }

    return {
        getCart,
        addItem,
        updateItem,
        removeItem,
        clearCart
    };
}

module.exports = {
    createCartController
};
const {
    validateId,
    validateAddItem,
    validateUpdateItem
} = require('../utils/cart.validation');

class CartError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.name = 'CartError';
        this.statusCode = statusCode;
    }
}

function createCartService(
    cartRepository,
    accessRepository
) {
    if (
        !accessRepository ||
        typeof accessRepository.canAccessStore !== 'function' ||
        typeof accessRepository.productExistsInStore !== 'function'
    ) {
        throw new Error('Invalid cart access repository');
    }

    async function requireAccess(userId, storeId) {
        if (!userId) {
            throw new CartError(
                'Authentication required',
                401
            );
        }

        const user = validateId(userId, 'user ID');
        const store = validateId(storeId, 'store ID');

        const allowed =
            await accessRepository.canAccessStore(
                user,
                store
            );

        if (allowed !== true) {
            throw new CartError(
                'Store access denied',
                403
            );
        }

        return {
            userId: user,
            storeId: store
        };
    }

    async function requireProduct(storeId, productId) {
        const exists =
            await accessRepository.productExistsInStore(
                storeId,
                productId
            );

        if (exists !== true) {
            throw new CartError(
                'Product not found in this store',
                404
            );
        }
    }

    async function buildCart(storeId, userId) {
        const items = await cartRepository.getCart(
            storeId,
            userId
        );

        return {
            storeId,
            items,
            totalItems: items.reduce(
                (total, item) => total + item.quantity,
                0
            )
        };
    }

    async function getCart(userId, storeId) {
        const context = await requireAccess(
            userId,
            storeId
        );

        return buildCart(
            context.storeId,
            context.userId
        );
    }

    async function addItem(userId, storeId, body) {
        const context = await requireAccess(
            userId,
            storeId
        );

        const data = validateAddItem(body);

        await requireProduct(
            context.storeId,
            data.productId
        );

        const result = await cartRepository.addItem(
            context.storeId,
            context.userId,
            data.productId,
            data.quantity
        );

        if (Number(result) === -1) {
            throw new CartError(
                'Maximum product quantity exceeded',
                409
            );
        }

        return {
            message: 'Product added to cart',
            cart: await buildCart(
                context.storeId,
                context.userId
            )
        };
    }

    async function updateItem(
        userId,
        storeId,
        productId,
        body
    ) {
        const context = await requireAccess(
            userId,
            storeId
        );

        const product = validateId(
            productId,
            'product ID'
        );

        const data = validateUpdateItem(body);

        await requireProduct(
            context.storeId,
            product
        );

        const result = await cartRepository.updateItem(
            context.storeId,
            context.userId,
            product,
            data.quantity
        );

        if (Number(result) === 0) {
            throw new CartError(
                'Product not found in cart',
                404
            );
        }

        return {
            message: 'Cart quantity updated',
            cart: await buildCart(
                context.storeId,
                context.userId
            )
        };
    }

    async function removeItem(
        userId,
        storeId,
        productId
    ) {
        const context = await requireAccess(
            userId,
            storeId
        );

        const product = validateId(
            productId,
            'product ID'
        );

        const result = await cartRepository.removeItem(
            context.storeId,
            context.userId,
            product
        );

        if (Number(result) === 0) {
            throw new CartError(
                'Product not found in cart',
                404
            );
        }

        return {
            message: 'Product removed from cart',
            cart: await buildCart(
                context.storeId,
                context.userId
            )
        };
    }

    async function clearCart(userId, storeId) {
        const context = await requireAccess(
            userId,
            storeId
        );

        await cartRepository.clearCart(
            context.storeId,
            context.userId
        );

        return {
            message: 'Cart cleared successfully',
            cart: await buildCart(
                context.storeId,
                context.userId
            )
        };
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
    CartError,
    createCartService
};
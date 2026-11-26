const {
    MAX_QUANTITY,
    validateId
} = require('../utils/cart.validation');

const DEFAULT_TTL = 7 * 24 * 60 * 60;

const ADD_ITEM_SCRIPT = `
    local current = tonumber(
        redis.call('HGET', KEYS[1], ARGV[1]) or '0'
    )

    local quantity = current + tonumber(ARGV[2])

    if quantity > tonumber(ARGV[3]) then
        return -1
    end

    redis.call(
        'HSET', KEYS[1], ARGV[1], quantity
    )

    redis.call(
        'EXPIRE', KEYS[1], ARGV[4]
    )

    return quantity
`;

const UPDATE_ITEM_SCRIPT = `
    if redis.call(
        'HEXISTS', KEYS[1], ARGV[1]
    ) == 0 then
        return 0
    end

    redis.call(
        'HSET', KEYS[1], ARGV[1], ARGV[2]
    )

    redis.call(
        'EXPIRE', KEYS[1], ARGV[3]
    )

    return 1
`;

const REMOVE_ITEM_SCRIPT = `
    local removed = redis.call(
        'HDEL', KEYS[1], ARGV[1]
    )

    if removed == 1 then
        redis.call(
            'EXPIRE', KEYS[1], ARGV[2]
        )
    end

    return removed
`;

function createCartRepository(
    redisClient,
    {
        ttl = DEFAULT_TTL,
        prefix = 'markethub:cart'
    } = {}
) {
    if (!Number.isSafeInteger(ttl) || ttl < 1) {
        throw new Error('Invalid cart TTL');
    }

    function getKey(storeId, userId) {
        const store = validateId(storeId, 'store ID');
        const user = validateId(userId, 'user ID');

        return `${prefix}:store:${store}:user:${user}`;
    }

    async function getCart(storeId, userId) {
        const key = getKey(storeId, userId);

        const data = await redisClient.hGetAll(key);

        return Object.entries(data).map(
            ([productId, quantity]) => ({
                productId,
                quantity: Number(quantity)
            })
        );
    }

    async function addItem(
        storeId,
        userId,
        productId,
        quantity
    ) {
        return redisClient.eval(ADD_ITEM_SCRIPT, {
            keys: [getKey(storeId, userId)],
            arguments: [
                String(productId),
                String(quantity),
                String(MAX_QUANTITY),
                String(ttl)
            ]
        });
    }

    async function updateItem(
        storeId,
        userId,
        productId,
        quantity
    ) {
        return redisClient.eval(UPDATE_ITEM_SCRIPT, {
            keys: [getKey(storeId, userId)],
            arguments: [
                String(productId),
                String(quantity),
                String(ttl)
            ]
        });
    }

    async function removeItem(
        storeId,
        userId,
        productId
    ) {
        return redisClient.eval(REMOVE_ITEM_SCRIPT, {
            keys: [getKey(storeId, userId)],
            arguments: [
                String(productId),
                String(ttl)
            ]
        });
    }

    async function clearCart(storeId, userId) {
        await redisClient.del(
            getKey(storeId, userId)
        );
    }

    return {
        getKey,
        getCart,
        addItem,
        updateItem,
        removeItem,
        clearCart
    };
}

module.exports = {
    createCartRepository
};
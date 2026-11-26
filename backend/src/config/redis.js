const { createClient } = require('redis');

function createRedisClient(
    url = process.env.REDIS_URL ||
        'redis://127.0.0.1:6379'
) {

    const client = createClient({

        url,

        socket: {
            connectTimeout: 5000,
            reconnectStrategy: false
        },

        disableOfflineQueue: true
    });

    client.on('error', () => {
        console.error('Redis client error');
    });

    return client;
}

module.exports = {
    createRedisClient
};
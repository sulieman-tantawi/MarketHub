const mysql = require('mysql2/promise');

const enabled = process.env.REPLICA_ENABLED === 'true';

const replicaPool = enabled
    ? mysql.createPool({
        host: process.env.REPLICA_HOST || '127.0.0.1',
        port: Number(process.env.REPLICA_PORT || 3308),
        user: process.env.REPLICA_USER,
        password: process.env.REPLICA_PASSWORD,
        database: process.env.DB_NAME,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 100,
        connectTimeout: 2000
    })
    : null;

module.exports = replicaPool;

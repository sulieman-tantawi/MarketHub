const express = require('express');
const cors = require('cors');

const ordersRoutes = require('./features/customer-orders/orders.routes');

const app = express();

app.use(cors({
    origin: 'http://localhost:5173'
}));

app.use(express.json());

app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'ok',
        message: 'MarketHub API is running'
    });
});

// Temporary local development routes
if (process.env.NODE_ENV === 'development') {
    app.use('/api/customer-orders', (req, res, next) => {
        const localAddresses = [
            '127.0.0.1',
            '::1',
            '::ffff:127.0.0.1'
        ];

        if (!localAddresses.includes(req.socket.remoteAddress)) {
            return res.sendStatus(403);
        }

        next();
    }, ordersRoutes);
}

module.exports = app;

const express = require('express');
const cors = require('cors');

const inventoryRoutes = require('./features/inventory/inventory.routes');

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

app.use('/api/inventory', inventoryRoutes);

module.exports = app;

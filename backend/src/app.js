
const express = require('express');
const cors = require('cors');

const app = express();
const productRoutes = require('./features/product-management/product.routes');

app.use(cors({
  origin: 'http://localhost:5173'
}));

app.use(express.json());
app.use('/api/products', productRoutes);

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'MarketHub API is running'
  });
});

module.exports = app;

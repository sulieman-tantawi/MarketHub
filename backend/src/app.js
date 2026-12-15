const express = require('express');
const cors = require('cors');

const monitoringRoutes = require(
  './features/monitoring/monitoring.routes'
);

const { monitoringMiddleware } = require(
  './features/monitoring/monitoring.middleware'
);

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173'
}));

app.use(monitoringMiddleware);
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'MarketHub API is running'
  });
});

app.use('/api/monitoring', monitoringRoutes);

require('./features/monitoring/database-monitor.service').start();

module.exports = app;

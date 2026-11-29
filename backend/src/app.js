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
  origin: 'http://localhost:5173'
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

module.exports = app;

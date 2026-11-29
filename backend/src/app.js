const express = require('express');
const cors = require('cors');

const {
  loggingMiddleware,
  errorLoggingMiddleware
} = require('./features/centralized-logging/log.middleware');

const app = express();

app.use(loggingMiddleware);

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

app.use(errorLoggingMiddleware);

module.exports = app;

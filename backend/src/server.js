
require('dotenv').config();

const app = require('./app');
const pool = require('./config/database');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    const [rows] = await pool.query('SELECT DATABASE() AS db');

    console.log(`Connected to MySQL: ${rows[0].db}`);

    app.listen(PORT, () => {
      console.log(`MarketHub API running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Database connection failed:', error.message);
    process.exit(1);
  }
}

startServer();

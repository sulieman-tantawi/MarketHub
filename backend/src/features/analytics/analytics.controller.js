const service = require('./analytics.service');

async function getDashboard(req, res) {
  try {
    const data = await service.getDashboard(req.query);

    return res.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Analytics error:', error.message);

    return res.status(error.status || 500).json({
      success: false,
      message: error.status
        ? error.message
        : 'Internal server error'
    });
  }
}

module.exports = { getDashboard };

const service = require('./monitoring.service');

async function getDashboard(req, res) {
  try {
    const data = await service.getDashboard();

    res.set('Cache-Control', 'no-store');

    res.status(200).json({
      success: true,
      data
    });
  } catch {
    res.status(500).json({
      success: false,
      message: 'Failed to load monitoring dashboard'
    });
  }
}

module.exports = { getDashboard };

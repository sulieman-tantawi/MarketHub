const service = require('./inventory.service');

function handleError(res, error) {
  console.error('Inventory error:', error.message);

  return res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : 'Internal server error'
  });
}

async function getInventory(req, res) {
  try {
    const data = await service.listInventory(req.query);
    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}

async function getMovements(req, res) {
  try {
    const data = await service.listMovements(req.query);
    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
}

async function adjustStock(req, res) {
  try {
    const data = await service.adjustStock(req.body);
    return res.status(201).json({
      success: true,
      message: 'Stock updated successfully',
      data
    });
  } catch (error) {
    return handleError(res, error);
  }
}

module.exports = { getInventory, getMovements, adjustStock };

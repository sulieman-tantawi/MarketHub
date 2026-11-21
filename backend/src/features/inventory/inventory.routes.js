const express = require('express');
const controller = require('./inventory.controller');

const router = express.Router();

router.get('/', controller.getInventory);
router.get('/movements', controller.getMovements);
router.post('/adjust', controller.adjustStock);

module.exports = router;

const express = require('express');
const controller = require('./analytics.controller');

const router = express.Router();

router.get('/dashboard', controller.getDashboard);

module.exports = router;

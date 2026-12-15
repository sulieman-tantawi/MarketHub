const express = require('express');
const controller = require('./monitoring.controller');

const router = express.Router();
const monitoringAccess = require(
  './monitoring-access.middleware'
);

router.use(monitoringAccess);


router.get('/dashboard', controller.getDashboard);

module.exports = router;

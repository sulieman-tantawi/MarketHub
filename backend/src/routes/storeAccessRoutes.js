
'use strict';

const express = require('express');
const {
  createStoreAccessController
} = require('../controllers/storeAccessController');

function createStoreAccessRouter({
  storeAccessService,
  authenticate,
  authorization,
  administratorRoles
}) {
  if (typeof authenticate !== 'function') {
    throw new Error('Authentication middleware is required');
  }

  if (
    !authorization ||
    typeof authorization.requireActiveAccount !== 'function' ||
    typeof authorization.requireRoles !== 'function'
  ) {
    throw new Error('Authorization middleware is required');
  }

  if (
    !Array.isArray(administratorRoles) ||
    administratorRoles.length === 0
  ) {
    throw new Error('Administrator roles are required');
  }

  const router = express.Router();
  const controller = createStoreAccessController(storeAccessService);

  // Every Store Access endpoint requires an authenticated active account.
  router.use(authenticate, authorization.requireActiveAccount);

  // Only platform administrators can manage Store Access.
  router.use(
    authorization.requireRoles(...administratorRoles)
  );

  router.get('/store-access', controller.getStoreAccess);

  router.get('/merchant-access', controller.getMerchantAccess);

  router.post('/store-access', controller.grantStoreAccess);

  router.delete(
    '/store-access/:merchantId/:storeId',
    controller.revokeStoreAccess
  );

  return router;
}

module.exports = { createStoreAccessRouter };

'use strict';

const { sendSuccess } = require('../utils/response');

function createStoreAccessController(storeAccessService) {
  if (!storeAccessService) {
    throw new Error('Store Access service is required');
  }

  async function getStoreAccess(req, res, next) {
    try {
      const data = await storeAccessService.getStoreAccess({
        storeId: req.query.storeId
      });

      return sendSuccess(res, data);
    } catch (error) {
      return next(error);
    }
  }

  async function getMerchantAccess(req, res, next) {
    try {
      const data = await storeAccessService.getMerchantAccess({
        merchantId: req.query.merchantId
      });

      return sendSuccess(res, data);
    } catch (error) {
      return next(error);
    }
  }

  async function grantStoreAccess(req, res, next) {
    try {
      const { merchantId, storeId } = req.body ?? {};

      const data = await storeAccessService.grantStoreAccess({
        merchantId,
        storeId,
        // Always use the authenticated account, never a client-supplied admin ID.
        adminId: req.account.id
      });

      return sendSuccess(
        res,
        data,
        'Store access granted successfully',
        201
      );
    } catch (error) {
      return next(error);
    }
  }

  async function revokeStoreAccess(req, res, next) {
    try {
      const data = await storeAccessService.revokeStoreAccess({
        assignmentId: req.params.assignmentId,
        // Always use the authenticated account, never a client-supplied admin ID.
        adminId: req.account.id
      });

      return sendSuccess(
        res,
        data,
        'Store access revoked successfully'
      );
    } catch (error) {
      return next(error);
    }
  }

  return {
    getStoreAccess,
    getMerchantAccess,
    grantStoreAccess,
    revokeStoreAccess
  };
}

module.exports = { createStoreAccessController };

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
      const { merchantId, storeId, permissions } = req.body ?? {};

      const data = await storeAccessService.grantStoreAccess({
        merchantId,
        storeId,
        permissions,
        adminId: req.account.id
      });

      return sendSuccess(
        res,
        data,
        'Store permissions granted successfully',
        201
      );
    } catch (error) {
      return next(error);
    }
  }

  async function revokeStoreAccess(req, res, next) {
    try {
      const { merchantId, storeId } = req.params;

      const data = await storeAccessService.revokeStoreAccess({
        merchantId,
        storeId,
        adminId: req.account.id
      });

      return sendSuccess(
        res,
        data,
        'Store permissions revoked successfully'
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

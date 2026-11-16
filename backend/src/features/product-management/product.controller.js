
const productService = require('./product.service');

async function getProducts(req, res) {
  try {
    const tenantId = Number(req.query.tenantId);
    const storeId = Number(req.query.storeId);

    const products = await productService.getProducts(
      tenantId,
      storeId
    );

    return res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });
  } catch (error) {
    console.error('Get products error:', error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode === 400
        ? error.message
        : 'Internal server error'
    });
  }
}

module.exports = {
  getProducts
};

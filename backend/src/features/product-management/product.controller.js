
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
      message: error.statusCode
        ? error.message
        : 'Internal server error'
    });
  }
}

// POST /api/products
async function createProduct(req, res) {
  try {
    const productId = await productService.createProduct(
      req.body
    );

    return res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: {
        id: productId
      }
    });
  } catch (error) {
    console.error('Create product error:', error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : 'Internal server error'
    });
  }
}


 // PUT /api/products/:id
async function updateProduct(req, res) {
  try {
    const productId = req.params.id;

    const updatedProductId = await productService.updateProduct(
      productId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: {
        id: updatedProductId
      }
    });
  } catch (error) {
    console.error('Update product error:', error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : 'Internal server error'
    });
  }
}

async function deleteProduct(req, res) {
  try {
    const productId = await productService.deleteProduct(
      req.params.id,
      req.query.tenantId,
      req.query.storeId
    );

    return res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
      data: { id: productId }
    });
  } catch (error) {
    console.error('Delete product error:', error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : 'Internal server error'
    });
  }
}


module.exports = {
  getProducts,
  createProduct,
  deleteProduct,
  updateProduct
};

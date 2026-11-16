
const productRepository = require('./product.repository');

async function getProducts(tenantId, storeId) {
  // Validate tenant and store IDs
  const isValidId = (id) =>
    Number.isSafeInteger(id) && id > 0;

  if (!isValidId(tenantId) || !isValidId(storeId)) {
    const error = new Error('Invalid tenant or store ID');
    error.statusCode = 400;
    throw error;
  }

  // Retrieve products from database
  const products = await productRepository.getProducts(
    tenantId,
    storeId
  );

  return products;
}

module.exports = {
  getProducts
};

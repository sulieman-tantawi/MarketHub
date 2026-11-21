
const productRepository = require('./product.repository');

function createError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function isValidId(id) {
  return Number.isSafeInteger(id) && id > 0;
}

async function getProducts(tenantId, storeId) {
  if (!isValidId(tenantId) || !isValidId(storeId)) {
    throw createError('Invalid tenant or store ID', 400);
  }

  return productRepository.getProducts(tenantId, storeId);
}

// Shared validation for creating and updating products
function validateProductData(data) {
  const tenantId = Number(data.tenantId);
  const storeId = Number(data.storeId);

  if (!isValidId(tenantId) || !isValidId(storeId)) {
    throw createError('Invalid tenant or store ID', 400);
  }

  const sku = typeof data.sku === 'string'
    ? data.sku.trim()
    : '';

  const title = typeof data.title === 'string'
    ? data.title.trim()
    : '';

  const category = typeof data.category === 'string'
    ? data.category.trim()
    : '';

  if (!sku || sku.length > 40) {
    throw createError('SKU must be 1-40 characters', 400);
  }

  if (!title || title.length > 200) {
    throw createError('Title must be 1-200 characters', 400);
  }

  if (!category || category.length > 60) {
    throw createError('Category must be 1-60 characters', 400);
  }

  const price = Number(data.price);
  const stockQty = data.stockQty === undefined
    ? 0
    : Number(data.stockQty);

  if (
    data.price === undefined ||
    data.price === null ||
    data.price === '' ||
    !Number.isFinite(price) ||
    price < 0 ||
    price > 99999999.99 ||
    Math.abs(price * 100 - Math.round(price * 100)) > 1e-6
  ) {
    throw createError('Invalid product price', 400);
  }

  if (
    !Number.isInteger(stockQty) ||
    stockQty < 0 ||
    stockQty > 2147483647
  ) {
    throw createError('Invalid stock quantity', 400);
  }

  const isActive = data.isActive === undefined
    ? 1
    : data.isActive === true || data.isActive === 1
      ? 1
      : data.isActive === false || data.isActive === 0
        ? 0
        : null;

  if (isActive === null) {
    throw createError('Invalid active status', 400);
  }

  return {
    tenantId,
    storeId,
    sku,
    title,
    category,
    price,
    stockQty,
    isActive
  };
}

async function verifyStore(tenantId, storeId) {
  const storeExists =
    await productRepository.storeBelongsToTenant(
      tenantId,
      storeId
    );

  if (!storeExists) {
    throw createError('Store does not belong to tenant', 404);
  }
}

async function saveProduct(operation) {
  try {
    return await operation();
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw createError('SKU already exists in this store', 409);
    }

    throw error;
  }
}

// Create a new product
async function createProduct(data) {
  const product = validateProductData(data);

  await verifyStore(product.tenantId, product.storeId);

  return saveProduct(() =>
    productRepository.createProduct(product)
  );
}

// Update an existing product
async function updateProduct(productId, data) {
  const id = Number(productId);

  if (!isValidId(id)) {
    throw createError('Invalid product ID', 400);
  }

  const product = validateProductData(data);

  await verifyStore(product.tenantId, product.storeId);

  const existingProduct =
    await productRepository.getProductById(
      product.tenantId,
      product.storeId,
      id
    );

  if (!existingProduct) {
    throw createError('Product not found', 404);
  }

  const affectedRows = await saveProduct(() =>
    productRepository.updateProduct({
      ...product,
      productId: id
    })
  );

  if (affectedRows === 0) {
    throw createError('Product not found', 404);
  }

  return id;
}

async function deleteProduct(productId, tenantId, storeId) {
  const id = Number(productId);
  const tenant = Number(tenantId);
  const store = Number(storeId);

  if (!isValidId(id) || !isValidId(tenant) || !isValidId(store)) {
    throw createError('Invalid product, tenant or store ID', 400);
  }

  await verifyStore(tenant, store);

  try {
    const affectedRows = await productRepository.deleteProduct(
      tenant,
      store,
      id
    );

    if (affectedRows === 0) {
      throw createError('Product not found', 404);
    }

    return id;
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      throw createError(
        'Cannot delete product because it is referenced by other records',
        409
      );
    }

    throw error;
  }
}


module.exports = {
  getProducts,
  createProduct,
  deleteProduct,
  updateProduct
};

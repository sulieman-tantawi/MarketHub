
const express = require('express');
const productController = require('./product.controller');

const router = express.Router();

// GET /api/products - Retrieve products
router.get('/', productController.getProducts);

// POST /api/products - Create a new product
router.post('/', productController.createProduct);

// PUT /api/products/:id - Update an existing product
router.put('/:id', productController.updateProduct);

router.delete('/:id', productController.deleteProduct);

module.exports = router;

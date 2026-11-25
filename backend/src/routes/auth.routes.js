const express = require('express');

const {
  createAuthController
} = require('../controllers/auth.controller');

function createAuthRouter(authService) {
  const router = express.Router();

  const controller = createAuthController(authService);

  router.post('/register', controller.register);

  router.post('/login', controller.login);

  return router;
}

module.exports = {
  createAuthRouter
};
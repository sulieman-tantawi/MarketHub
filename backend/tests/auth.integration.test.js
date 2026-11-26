require('dotenv').config({ quiet: true });

const express = require('express');
const assert = require('node:assert/strict');
const { test } = require('node:test');

const {
  createAuthService
} = require('../src/services/auth.service');

const {
  createAuthRouter
} = require('../src/routes/auth.routes');

const {
  authenticate
} = require('../src/middleware/auth.middleware');

test('Authentication API integration', async (t) => {
  const users = [];

  const repository = {
    async findByEmail(email) {
      return users.find(user => user.email === email);
    },

    async createCustomer(data) {
      const user = {
        ...data,
        id: users.length + 1,
        role: 'customer',
        isActive: true
      };

      users.push(user);

      return user;
    }
  };

  const app = express();
    const { sessionService, createTestToken } = require('./helpers/session.helper').createTestSessionHelper();
    app.locals.sessionService = sessionService;

  app.use(express.json());

  const authService = createAuthService(repository, sessionService);

  app.use('/api/auth', createAuthRouter(authService));

  app.get('/api/test/protected', authenticate, (req, res) => {
    res.json({ userId: req.user.id });
  });

  const server = app.listen(0, '127.0.0.1');

  t.after(() => new Promise(resolve => {
    server.close(resolve);
  }));

  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  const baseUrl =
    `http://127.0.0.1:${server.address().port}`;

  async function post(path, body) {
    const response = await fetch(baseUrl + path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    return {
      status: response.status,
      data: await response.json()
    };
  }

  const credentials = {
    fullName: 'Test Customer',
    email: 'customer@example.com',
    password: 'TestPassword123',
    role: 'admin'
  };

  let token;

  await t.test('Register customer', async () => {
    const result = await post(
      '/api/auth/register',
      credentials
    );

    assert.equal(result.status, 201);
    assert.equal(result.data.user.role, 'customer');
    assert.equal(result.data.user.passwordHash, undefined);
  });

  await t.test('Reject duplicate registration', async () => {
    const result = await post(
      '/api/auth/register',
      credentials
    );

    assert.equal(result.status, 409);
  });

  await t.test('Reject invalid registration', async () => {
    const result = await post('/api/auth/register', {
      ...credentials,
      email: 'invalid-email'
    });

    assert.equal(result.status, 400);
  });

  await t.test('Login successfully', async () => {
    const result = await post(
      '/api/auth/login',
      credentials
    );

    assert.equal(result.status, 200);
    assert.equal(typeof result.data.token, 'string');

    token = result.data.token;
  });

  await t.test('Reject wrong password', async () => {
    const result = await post('/api/auth/login', {
      ...credentials,
      password: 'WrongPassword'
    });

    assert.equal(result.status, 401);
  });

  await t.test('Access protected route', async () => {
    const response = await fetch(
      baseUrl + '/api/test/protected',
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    assert.equal(response.status, 200);

    const data = await response.json();

    assert.equal(data.userId, '1');
  });

  await t.test('Reject missing token', async () => {
    const response = await fetch(
      baseUrl + '/api/test/protected'
    );

    assert.equal(response.status, 401);
  });

  await t.test('Reject invalid token', async () => {
    const response = await fetch(
      baseUrl + '/api/test/protected',
      {
        headers: {
          Authorization: 'Bearer invalid-token'
        }
      }
    );

    assert.equal(response.status, 401);
  });
});
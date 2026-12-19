
const RAW_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000';
const BASE_URL = String(RAW_BASE).replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status; // 0 = network failure
  }
}

/** A malformed id (400) and an unknown resource (404) both mean "this page doesn't exist". */
export const isNotFoundError = (error) =>
  error instanceof ApiError && (error.status === 404 || error.status === 400);

function buildUrl(path, params) {
  const url = new URL(path, BASE_URL || window.location.origin);

  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  });

  return url;
}

async function request(path, { method = 'GET', params, data, signal } = {}) {
  const url = buildUrl(path, params);

  const headers = {
    Accept: 'application/json',
  };

  const options = {
    method,
    headers,
    signal,
  };

  if (data !== undefined) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(data);
  }

  let response;

  try {
    response = await fetch(url, options);
  } catch (error) {
    if (error?.name === 'AbortError') throw error;

    throw new ApiError(
      0,
      'Unable to reach the server. Check your connection and try again.'
    );
  }

  let body = null;

  try {
    body = await response.json();
  } catch {
    // Non-JSON body: handled below.
  }

  if (!response.ok || !body || body.success !== true) {
    throw new ApiError(
      response.status,
      body?.message ?? 'The server returned an unexpected response.'
    );
  }

  return body.data;
}

/** GET helper. Resolves with the API's `data` field. */
export async function apiGet(path, { params, signal } = {}) {
  return request(path, { method: 'GET', params, signal });
}

/** POST helper. Sends a JSON request body. */
export async function apiPost(path, data, { params, signal } = {}) {
  return request(path, { method: 'POST', params, data, signal });
}

/** DELETE helper. */
export async function apiDelete(path, { params, signal } = {}) {
  return request(path, { method: 'DELETE', params, signal });
}

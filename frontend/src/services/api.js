const API_BASE = (
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000'
).replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiRequest(
  path,
  {
    method = 'GET',
    token,
    body,
    signal
  } = {}
) {
  const headers = {
    Accept: 'application/json'
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response

  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      signal,
      ...(body !== undefined
        ? { body: JSON.stringify(body) }
        : {})
    })
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error
    }

    throw new ApiError(
      'Unable to connect to MarketHub server.',
      0
    )
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Request failed (${response.status}).`,
      response.status
    )
  }

  if (data === null && response.status !== 204) {
    throw new ApiError('Invalid server response.', response.status)
  }

  return data
}

export const authApi = {
  register(data) {
    return apiRequest('/api/auth/register', {
      method: 'POST',
      body: data
    })
  },

  login(data) {
    return apiRequest('/api/auth/login', {
      method: 'POST',
      body: data
    })
  },

  logout(token) {
    return apiRequest('/api/auth/logout', {
      method: 'POST',
      token
    })
  }
}

export const profileApi = {
  get(token) {
    return apiRequest('/api/profile/me', {
      token
    })
  },

  update(token, data) {
    return apiRequest('/api/profile/me', {
      method: 'PATCH',
      token,
      body: data
    })
  }
}

export const accountApi = {
  getMe(token) {
    return apiRequest('/api/accounts/me', {
      token
    })
  },

  getAccount(token, userId) {
    return apiRequest(
      `/api/accounts/${encodeURIComponent(userId)}`,
      { token }
    )
  },

  updateRole(token, userId, role) {
    return apiRequest(
      `/api/accounts/${encodeURIComponent(userId)}/role`,
      {
        method: 'PATCH',
        token,
        body: { role }
      }
    )
  },

  updateStatus(token, userId, isActive) {
    return apiRequest(
      `/api/accounts/${encodeURIComponent(userId)}/status`,
      {
        method: 'PATCH',
        token,
        body: { isActive }
      }
    )
  }
}
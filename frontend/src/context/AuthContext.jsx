import { useState, useEffect } from 'react'
import { authApi, profileApi } from '../services/api'

import { AuthContext } from './auth-context'

function AuthProvider({ children }) {
  const [session, setSession] = useState(null)

  const token = session?.token || null
  const user = session?.user || null
  const expiresAt = session?.expiresAt || null

  useEffect(() => {
    if (!expiresAt) return

    const timer = window.setTimeout(() => {
      setSession(null)
    }, Math.max(0, expiresAt - Date.now()))

    return () => window.clearTimeout(timer)
  }, [expiresAt])

  async function login(credentials) {
    const data = await authApi.login(credentials)

    if (
      !data?.token ||
      !data?.user ||
      !Number.isFinite(data.expiresIn) ||
      data.expiresIn <= 0
    ) {
      throw new Error('Invalid authentication response.')
    }

    setSession({
      token: data.token,
      user: data.user,
      expiresAt: Date.now() + data.expiresIn * 1000
    })

    return data.user
  }

  async function register(data) {
    return authApi.register(data)
  }

  async function logout() {
    if (!token) return

    try {
      await authApi.logout(token)
    } catch (error) {
      if (error.status !== 401) {
        throw error
      }
    }

    setSession(current =>
      current?.token === token ? null : current
    )
  }

  async function updateProfile(data) {
    if (!token) {
      throw new Error('Please log in first.')
    }

    try {
      const result = await profileApi.update(token, data)

      setSession(current =>
        current?.token === token
          ? { ...current, user: result.user }
          : current
      )

      return result.user
    } catch (error) {
      if (error.status === 401) {
        setSession(current =>
          current?.token === token ? null : current
        )
      }

      throw error
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
        updateProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export { AuthProvider }

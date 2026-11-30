import { useState, useContext } from 'react'
import { AuthContext } from '../context/auth-context'

function Login({ onSuccess }) {
  const { login } = useContext(AuthContext)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()

    if (loading) return

    setError('')
    setLoading(true)

    try {
      const user = await login({
        email: email.trim(),
        password
      })

      setPassword('')
      onSuccess?.(user)
    } catch (err) {
      setError(err.message || 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="auth-page">
      <h1>Login</h1>
      <p>Welcome to MarketHub!</p>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="loginEmail">Email</label>

          <input
            id="loginEmail"
            type="email"
            autoComplete="email"
            value={email}
            onChange={event =>
              setEmail(event.target.value)
            }
            required
            disabled={loading}
          />
        </div>

        <div>
          <label htmlFor="loginPassword">
            Password
          </label>

          <input
            id="loginPassword"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={event =>
              setPassword(event.target.value)
            }
            required
            disabled={loading}
          />
        </div>

        {error && (
          <p role="alert" className="error-message">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </section>
  )
}

export default Login

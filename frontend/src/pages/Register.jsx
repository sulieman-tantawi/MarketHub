import { useState, useContext } from 'react'
import { AuthContext } from '../context/auth-context'

function Register({ onSuccess }) {
  const { register } = useContext(AuthContext)

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: ''
  })

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target

    setFormData(previous => ({
      ...previous,
      [name]: value
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (loading) return

    setError('')
    setMessage('')

    const fullName = formData.fullName.trim()

    if (fullName.length < 2 || fullName.length > 100) {
      setError('Full name must be between 2 and 100 characters.')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    if (new TextEncoder().encode(formData.password).length > 72) {
      setError('Password is too long.')
      return
    }

    setLoading(true)

    try {
      await register({
        fullName,
        email: formData.email.trim(),
        password: formData.password
      })

      setFormData({
        fullName: '',
        email: '',
        password: '',
        confirmPassword: ''
      })

      setMessage('Account created successfully. You can now log in.')
    } catch (err) {
      setError(err.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="auth-page">
      <h1>Create Account</h1>
      <p>Join MarketHub today!</p>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="registerName">
            Full Name
          </label>

          <input
            id="registerName"
            name="fullName"
            type="text"
            autoComplete="name"
            value={formData.fullName}
            onChange={handleChange}
            minLength={2}
            maxLength={100}
            required
            disabled={loading}
          />
        </div>

        <div>
          <label htmlFor="registerEmail">
            Email
          </label>

          <input
            id="registerEmail"
            name="email"
            type="email"
            autoComplete="email"
            value={formData.email}
            onChange={handleChange}
            required
            disabled={loading}
          />
        </div>

        <div>
          <label htmlFor="registerPassword">
            Password
          </label>

          <input
            id="registerPassword"
            name="password"
            type="password"
            autoComplete="new-password"
            value={formData.password}
            onChange={handleChange}
            minLength={8}
            required
            disabled={loading}
          />
        </div>

        <div>
          <label htmlFor="confirmPassword">
            Confirm Password
          </label>

          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={formData.confirmPassword}
            onChange={handleChange}
            required
            disabled={loading}
          />
        </div>

        {error && (
          <p role="alert" className="error-message">
            {error}
          </p>
        )}

        {message && (
          <p role="status" className="success-message">
            {message}
          </p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>

        {message && (
          <button
            type="button"
            onClick={() => onSuccess?.()}
          >
            Go to Login
          </button>
        )}
      </form>
    </section>
  )
}

export default Register

import { useState, useEffect } from 'react'

function Profile({ user, onUpdate, onLogout }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '')
      setEmail(user.email || '')
    }
  }, [user])

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setError('')

    const name = fullName.trim()

    if (name.length < 2 || name.length > 100) {
      setError('Full name must be between 2 and 100 characters.')
      return
    }

    if (typeof onUpdate !== 'function') {
      setError('Profile service is not connected yet.')
      return
    }

    try {
      setLoading(true)

      await onUpdate({
        fullName: name
      })

      setMessage('Profile updated successfully.')
    } catch (err) {
      setError(err.message || 'Failed to update profile.')
    } finally {
      setLoading(false)
    }
  }

  if (!user) {
    return (
      <section>
        <h2>My Profile</h2>
        <p>Please log in to access your profile.</p>
      </section>
    )
  }

  return (
    <section className="profile-page">
      <h2>My Profile</h2>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="fullName">Full Name</label>

          <input
            id="fullName"
            type="text"
            value={fullName}
            onChange={(event) =>
              setFullName(event.target.value)
            }
            minLength={2}
            maxLength={100}
            required
          />
        </div>

        <div>
          <label htmlFor="email">Email Address</label>

          <input
            id="email"
            type="email"
            value={email}
            readOnly
          />
        </div>

        <div>
          <label>Account Role</label>
          <p>{user.role || 'Unavailable'}</p>
        </div>

        {error && (
          <p role="alert" style={{ color: 'red' }}>
            {error}
          </p>
        )}

        {message && (
          <p role="status" style={{ color: 'green' }}>
            {message}
          </p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? 'Saving...' : 'Save Changes'}
        </button>

        <button
          type="button"
          onClick={onLogout}
          disabled={loading || !onLogout}
        >
          Logout
        </button>
      </form>
    </section>
  )
}

export default Profile
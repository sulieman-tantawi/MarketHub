import { useState, useEffect, useContext } from 'react'
import { AuthContext } from '../context/auth-context'
import { profileApi } from '../services/api'

function ProfileForm({ user, onUpdate }) {
  const [fullName, setFullName] = useState(user.fullName || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()

    if (loading) return

    setError('')
    setMessage('')

    const name = fullName.trim()

    if (name.length < 2 || name.length > 100) {
      setError('Full name must be between 2 and 100 characters.')
      return
    }

    setLoading(true)

    try {
      await onUpdate({ fullName: name })
      setMessage('Profile updated successfully.')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="profile-page">
      <h1>My Profile</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="profileName">Full Name</label>
          <input
            id="profileName"
            value={fullName}
            onChange={event => setFullName(event.target.value)}
            minLength={2}
            maxLength={100}
            disabled={loading}
            required
          />
        </div>

        <div>
          <label htmlFor="profileEmail">Email Address</label>
          <input
            id="profileEmail"
            type="email"
            value={user.email || ''}
            readOnly
          />
        </div>

        <div>
          <label>Account Role</label>
          <p>{user.role}</p>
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
          {loading ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </section>
  )
}

function Profile() {
  const { token, user, updateProfile } = useContext(AuthContext)

  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token || user?.role !== 'customer') return

    const controller = new AbortController()

    profileApi.get(token)
      .then(data => {
        if (!controller.signal.aborted) {
          setProfile(data.user)
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(err.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()
  }, [token, user?.role])

  async function handleUpdate(data) {
    const updatedUser = await updateProfile(data)
    setProfile(updatedUser)
  }

  if (!token) {
    return <p>Please log in first.</p>
  }

  if (user?.role !== 'customer') {
    return <p>This page is available to customers only.</p>
  }

  if (loading) {
    return <p>Loading profile...</p>
  }

  if (error) {
    return <p role="alert">{error}</p>
  }

  if (!profile) {
    return <p>Profile unavailable.</p>
  }

  return (
    <ProfileForm
      key={profile.id}
      user={profile}
      onUpdate={handleUpdate}
    />
  )
}

export default Profile

import { useState, useContext } from 'react'
import { AuthContext } from '../context/auth-context'
import { accountApi } from '../services/api'

function AccountManagement({ preview = false }) {
  const { token, user } = useContext(AuthContext)

  const [userId, setUserId] = useState('')
  const [account, setAccount] = useState(null)
  const [role, setRole] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const enabled =
    (import.meta.env.DEV && preview) || import.meta.env.VITE_ENABLE_ACCOUNT_MANAGEMENT === 'true'

  const manageableRoles = ['customer', 'staff']

  async function findAccount(event) {
    event.preventDefault()

    if (loading) return

    setError('')
    setMessage('')
    setAccount(null)

    const id = userId.trim()

    if (!/^[1-9]\d{0,19}$/.test(id)) {
      setError('Invalid user ID.')
      return
    }

    setLoading(true)

    try {
      const data = await accountApi.getAccount(token, id)

      setAccount(data.account)
      setRole(data.account.role)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function changeRole(event) {
    event.preventDefault()

    if (!account || loading) return

    if (!manageableRoles.includes(role)) {
      setError('Unsupported account role.')
      return
    }

    setError('')
    setMessage('')
    setLoading(true)

    try {
      const data = await accountApi.updateRole(
        token,
        account.id,
        role
      )

      setAccount(data.account)
      setRole(data.account.role)
      setMessage('Account role updated successfully.')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function changeStatus() {
    if (!account || loading) return

    const nextStatus = !account.isActive

    if (!window.confirm(
      nextStatus
        ? 'Activate this account?'
        : 'Deactivate this account?'
    )) return

    setError('')
    setMessage('')
    setLoading(true)

    try {
      const data = await accountApi.updateStatus(
        token,
        account.id,
        nextStatus
      )

      setAccount(data.account)
      setMessage('Account status updated successfully.')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return <p>Please log in first.</p>
  }

  if (user?.role !== 'admin') {
    return <p role="alert">Access denied.</p>
  }

  if (!enabled) {
    return (
      <section>
        <h1>Account Management</h1>
        <p>
          Account management is disabled until
          administrator permissions are configured.
        </p>
      </section>
    )
  }

  return (
    <section className="account-page">
      <h1>Account Management</h1>

      <form onSubmit={findAccount}>
        <div>
          <label htmlFor="accountId">User ID</label>

          <input
            id="accountId"
            value={userId}
            onChange={event => setUserId(event.target.value)}
            disabled={loading}
            required
          />
        </div>

        <button type="submit" disabled={loading}>
          Find Account
        </button>
      </form>

      {loading && <p>Processing...</p>}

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

      {account && (
        <div className="account-details">
          <h2>Account Details</h2>

          <p>ID: {account.id}</p>
          <p>Name: {account.fullName}</p>
          <p>Email: {account.email}</p>
          <p>Role: {account.role}</p>
          <p>
            Status: {account.isActive ? 'Active' : 'Inactive'}
          </p>

          <form onSubmit={changeRole}>
            <div>
              <label htmlFor="accountRole">Change Role</label>

              <select
                id="accountRole"
                value={role}
                onChange={event => setRole(event.target.value)}
                disabled={loading}
              >
                {!manageableRoles.includes(role) && (
                  <option value={role} disabled>
                    {role}
                  </option>
                )}

                {manageableRoles.map(item => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={
                loading ||
                role === account.role ||
                !manageableRoles.includes(role)
              }
            >
              Update Role
            </button>
          </form>

          <button
            type="button"
            disabled={loading}
            onClick={changeStatus}
          >
            {account.isActive
              ? 'Deactivate Account'
              : 'Activate Account'}
          </button>
        </div>
      )}
    </section>
  )
}

export default AccountManagement

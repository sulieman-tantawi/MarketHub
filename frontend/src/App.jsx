
import { useState, useEffect, useContext } from 'react'

import { AuthContext } from './context/auth-context'
import { AuthProvider } from './context/AuthContext'

import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import Cart from './pages/Cart'
import AccountManagement from './pages/AccountManagement'

import './App.css'

const pages = [
  'login',
  'register',
  'profile',
  'cart',
  'accounts'
]

function getCurrentPage() {
  const path = window.location.pathname
    .replace(/^\/+|\/+$/g, '')

  return pages.includes(path) ? path : 'login'
}

function StoreCart({ token }) {
  const [input, setInput] = useState('')
  const [storeId, setStoreId] = useState('')
  const [error, setError] = useState('')

  function selectStore(event) {
    event.preventDefault()

    const id = input.trim()

    if (!/^[1-9]\d{0,19}$/.test(id)) {
      setError('Invalid store ID.')
      return
    }

    setError('')
    setStoreId(id)
  }

  return (
    <section>
      <form onSubmit={selectStore}>
        <div>
          <label htmlFor="storeId">Store ID</label>

          <input
            id="storeId"
            value={input}
            onChange={event => setInput(event.target.value)}
            required
          />
        </div>

        <button type="submit">
          Select Store
        </button>
      </form>

      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}

      <Cart
        key={storeId}
        storeId={storeId}
        token={token}
      />
    </section>
  )
}

function MarketHubApp() {
  const {
    user,
    token,
    isAuthenticated,
    logout
  } = useContext(AuthContext)

  const [page, setPage] = useState(getCurrentPage)
  const [logoutError, setLogoutError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  const accountManagementEnabled =
    import.meta.env.VITE_ENABLE_ACCOUNT_MANAGEMENT === 'true'

  const canManageAccounts =
    isAuthenticated &&
    accountManagementEnabled &&
    user?.role === 'admin'

  useEffect(() => {
    function handlePopState() {
      setPage(getCurrentPage())
    }

    window.addEventListener('popstate', handlePopState)

    return () => {
      window.removeEventListener('popstate', handlePopState)
    }
  }, [])

  function navigate(nextPage) {
    setPage(nextPage)

    if (window.location.pathname !== `/${nextPage}`) {
      window.history.pushState({}, '', `/${nextPage}`)
    }
  }

  async function handleLogout() {
    if (loggingOut) return

    setLogoutError('')
    setLoggingOut(true)

    try {
      await logout()
      navigate('login')
    } catch (err) {
      setLogoutError(err.message)
    } finally {
      setLoggingOut(false)
    }
  }

  function handleLoginSuccess(loggedInUser) {
    if (
      loggedInUser.role === 'admin' &&
      accountManagementEnabled
    ) {
      navigate('accounts')
    } else {
      navigate('profile')
    }
  }

  function renderPage() {
    if (!isAuthenticated) {
      if (page === 'register') {
        return (
          <Register onSuccess={() => navigate('login')} />
        )
      }

      return <Login onSuccess={handleLoginSuccess} />
    }

    if (page === 'accounts') {
      if (!canManageAccounts) {
        return (
          <section>
            <h1>Account Management</h1>
            <p role="alert" className="error-message">
              You do not have permission to access this page.
            </p>
          </section>
        )
      }

      return <AccountManagement />
    }

    if (user.role !== 'customer') {
      return (
        <section>
          <h1>Welcome, {user.fullName}</h1>
          <p>Account role: {user.role}</p>
        </section>
      )
    }

    if (page === 'cart') {
      return <StoreCart key={user.id} token={token} />
    }

    return <Profile key={user.id} />
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <h2>MarketHub</h2>

        <nav aria-label="Main navigation">
          {!isAuthenticated ? (
            <>
              <button
                type="button"
                className={page !== 'register' ? 'active' : ''}
                onClick={() => navigate('login')}
              >
                Login
              </button>

              <button
                type="button"
                className={page === 'register' ? 'active' : ''}
                onClick={() => navigate('register')}
              >
                Register
              </button>
            </>
          ) : (
            <>
              {user.role === 'customer' && (
                <>
                  <button
                    type="button"
                    className={page === 'profile' ? 'active' : ''}
                    onClick={() => navigate('profile')}
                  >
                    My Profile
                  </button>

                  <button
                    type="button"
                    className={page === 'cart' ? 'active' : ''}
                    onClick={() => navigate('cart')}
                  >
                    Shopping Cart
                  </button>
                </>
              )}

              {canManageAccounts && (
                <button
                  type="button"
                  className={page === 'accounts' ? 'active' : ''}
                  onClick={() => navigate('accounts')}
                >
                  Manage Accounts
                </button>
              )}

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                {loggingOut ? 'Logging out...' : 'Logout'}
              </button>
            </>
          )}
        </nav>
      </header>

      <main className="app-content">
        {isAuthenticated && (
          <p className="welcome-message">
            Signed in as {user.fullName}
          </p>
        )}

        {logoutError && (
          <p role="alert" className="error-message">
            {logoutError}
          </p>
        )}

        {renderPage()}
      </main>

      <footer className="app-footer">
        MarketHub | Multi-Tenant eCommerce Platform
      </footer>
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <MarketHubApp />
    </AuthProvider>
  )
}

export default App


import { useState } from 'react'
import Login from './pages/Login'
import Register from './pages/Register'
import './App.css'

function App() {
  const [page, setPage] = useState(
    window.location.pathname === '/register'
      ? 'register'
      : 'login'
  )

  function navigate(nextPage) {
    setPage(nextPage)
    window.history.pushState({}, '', `/${nextPage}`)
  }

  return (
    <main>
      <nav aria-label="Account navigation">
        <button
          type="button"
          onClick={() => navigate('login')}
        >
          Login
        </button>

        <button
          type="button"
          onClick={() => navigate('register')}
        >
          Register
        </button>
      </nav>

      {page === 'login' ? <Login /> : <Register />}
    </main>
  )
}

export default App

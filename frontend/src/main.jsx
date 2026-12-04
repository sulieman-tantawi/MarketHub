import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/theme.css'
import App from './App.jsx'

const root = createRoot(document.getElementById('root'))

async function render() {
  if (import.meta.env.DEV && /^\/preview\/?$/.test(window.location.pathname)) {
    const [{ default: PreviewApp }, { installPreviewTransport }] = await Promise.all([
      import('./preview/PreviewApp.jsx'),
      import('./preview/preview-transport.js'),
    ])
    installPreviewTransport()
    root.render(<StrictMode><PreviewApp /></StrictMode>)
    return
  }

  root.render(<StrictMode><App /></StrictMode>)
}

render()

import { useEffect, useId, useRef } from 'react'
import { orderLabel } from './order-display.js'
import './order-ui.css'

export function PageHeading({ title, description, action }) {
  return (
    <header className="mh-page-heading">
      <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {action}
    </header>
  )
}

const tones = {
  pending: 'warning', unpaid: 'warning', failed: 'danger', cancelled: 'danger',
  delivered: 'success', paid: 'success', captured: 'success',
  confirmed: 'info', processing: 'info', fulfilled: 'info', shipped: 'info', authorized: 'info',
}

export function StatusBadge({ status }) {
  return <span className="mh-status" data-tone={tones[status] ?? 'neutral'}>{orderLabel(status)}</span>
}

export function OrderDialog({ onClose, children, loading, subtitle }) {
  const dialog = useRef(null)
  const title = useId()
  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog ref={dialog} className="mh-order-dialog" aria-labelledby={title}
      onCancel={(event) => { event.preventDefault(); if (!loading) onClose() }}>
      <header className="mh-dialog-header">
        <div><h2 id={title}>Order details</h2>{subtitle && <p>{subtitle}</p>}</div>
        <button type="button" className="mh-button mh-button--outline" disabled={loading} onClick={onClose}>Close</button>
      </header>
      {children}
    </dialog>
  )
}

export function OrderFilter({ statuses, value, onChange }) {
  const id = useId()
  return (
    <div className="mh-filter">
      <label htmlFor={id}>Order status</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">All statuses</option>
        {statuses.map((status) => <option key={status} value={status}>{orderLabel(status)}</option>)}
      </select>
    </div>
  )
}

export function Pagination({ label, page, previous, next, onChange }) {
  return (
    <nav className="mh-pagination" aria-label={label}>
      <button type="button" className="mh-button mh-button--outline" disabled={!previous} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page}</span>
      <button type="button" className="mh-button mh-button--outline" disabled={!next} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  )
}

export function OrderMessage({ type = 'empty', children }) {
  return <p className="mh-order-message" data-type={type}
    role={type === 'error' ? 'alert' : type === 'loading' ? 'status' : undefined}>{children}</p>
}

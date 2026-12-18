// src/components/admin/GrantAccessDialog.jsx
import { useId, useState } from 'react';
import Modal from '../common/Modal.jsx';
import { MERCHANT_STATUS, getErrorMessage } from '../../services/access/accessTypes.js';

/**
 * Grants one merchant access to one store.
 * Duplicate and suspended choices are disabled here as a convenience only.
 * The service rejects them too, and the backend must as well, because stale
 * data or a direct API call can bypass this UI.
 */
export default function GrantAccessDialog({ merchants, stores, initial = {}, hasActiveGrant, onSubmit, onClose }) {
  const merchantFieldId = useId();
  const storeFieldId = useId();

  const [merchantId, setMerchantId] = useState(initial.merchantId ?? '');
  const [storeId, setStoreId] = useState(initial.storeId ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const selectedMerchant = merchants.find((m) => m.id === merchantId);
  const selectedStore = stores.find((s) => s.id === storeId);
  const isDuplicate = Boolean(merchantId && storeId && hasActiveGrant(merchantId, storeId));
  const focusStoreFirst = Boolean(initial.merchantId);

  const clearError = () => setError(null);

  const submit = async (event) => {
    event.preventDefault();
    if (!merchantId || !storeId) {
      setError('Choose both a merchant and a store.');
      return;
    }
    if (isDuplicate) {
      setError(`${selectedMerchant.name} already has access to ${selectedStore.name}.`);
      return;
    }

    setBusy(true);
    setError(null);
    const result = await onSubmit({ merchantId, storeId });
    setBusy(false);
    if (result.ok) onClose();
    else setError(getErrorMessage(result.error));
  };

  return (
    <Modal
      title="Grant store access"
      description="Choose a merchant and the one store they should be able to manage."
      onClose={onClose}
      dismissible={!busy}
    >
      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor={merchantFieldId}>Merchant</label>
          <select
            id={merchantFieldId}
            value={merchantId}
            data-autofocus={focusStoreFirst ? undefined : ''}
            onChange={(e) => {
              setMerchantId(e.target.value);
              clearError();
            }}
          >
            <option value="">Select a merchant…</option>
            {merchants.map((m) => {
              const suspended = m.status === MERCHANT_STATUS.SUSPENDED;
              const assigned = Boolean(storeId) && hasActiveGrant(m.id, storeId);
              const note = suspended ? ' (account suspended)' : assigned ? ' (already has access)' : '';
              return (
                <option key={m.id} value={m.id} disabled={(suspended || assigned) && m.id !== merchantId}>
                  {`${m.name}${m.email ? ` (${m.email})` : ''}${note}`}
                </option>
              );
            })}
          </select>
        </div>

        <div className="field">
          <label htmlFor={storeFieldId}>Store</label>
          <select
            id={storeFieldId}
            value={storeId}
            data-autofocus={focusStoreFirst ? '' : undefined}
            onChange={(e) => {
              setStoreId(e.target.value);
              clearError();
            }}
          >
            <option value="">Select a store…</option>
            {stores.map((s) => {
              const assigned = Boolean(merchantId) && hasActiveGrant(merchantId, s.id);
              return (
                <option key={s.id} value={s.id} disabled={assigned && s.id !== storeId}>
                  {`${s.name}${assigned ? ' (already assigned)' : ''}`}
                </option>
              );
            })}
          </select>
        </div>

        {selectedMerchant && selectedStore && !isDuplicate && (
          <p className="form-hint">
            {selectedMerchant.name} will be able to manage <strong>{selectedStore.name}</strong> only. Access to
            other stores doesn’t change.
          </p>
        )}

        {isDuplicate && (
          <p className="form-error" role="alert">
            {selectedMerchant.name} already has access to {selectedStore.name}.
          </p>
        )}

        {error && !isDuplicate && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={busy || !merchantId || !storeId || isDuplicate}>
            {busy ? 'Granting…' : 'Grant access'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
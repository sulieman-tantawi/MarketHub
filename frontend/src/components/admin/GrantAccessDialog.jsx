
import { useId, useState } from 'react';
import Modal from '../common/Modal.jsx';

import {
  ALLOWED_PERMISSIONS,
  PERMISSION_LABELS,
  MERCHANT_STATUS,
  getErrorMessage,
} from '../../services/access/accessTypes.js';

export default function GrantAccessDialog({
  merchants,
  stores,
  initial = {},
  hasActiveGrant,
  onSubmit,
  onClose,
}) {
  const merchantFieldId = useId();
  const storeFieldId = useId();
  const permissionsFieldId = useId();

  const [merchantId, setMerchantId] = useState(
    initial.merchantId == null ? '' : String(initial.merchantId)
  );

  const [storeId, setStoreId] = useState(
    initial.storeId == null ? '' : String(initial.storeId)
  );

  const [permissions, setPermissions] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const selectedMerchant = merchants.find(
    (merchant) => String(merchant.id) === merchantId
  );

  const selectedStore = stores.find(
    (store) => String(store.id) === storeId
  );

  const hasExistingAccess = Boolean(
    merchantId &&
    storeId &&
    hasActiveGrant(merchantId, storeId)
  );

  const focusStoreFirst = Boolean(initial.merchantId);

  const clearError = () => setError(null);

  const togglePermission = (permission) => {
    setPermissions((current) =>
      current.includes(permission)
        ? current.filter((item) => item !== permission)
        : [...current, permission]
    );

    clearError();
  };

  const submit = async (event) => {
    event.preventDefault();

    if (!merchantId || !storeId) {
      setError('Choose both a merchant and a store.');
      return;
    }

    if (permissions.length === 0) {
      setError('Select at least one permission.');
      return;
    }

    if (selectedMerchant?.status !== MERCHANT_STATUS.ACTIVE) {
      setError('Only active merchants can receive store permissions.');
      return;
    }

    if (selectedStore?.status !== 'active') {
      setError('Only active stores can receive permissions.');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const result = await onSubmit({
        merchantId,
        storeId,
        permissions,
      });

      if (result.ok) {
        onClose();
      } else {
        setError(getErrorMessage(result.error));
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Grant store permissions"
      description="Choose a merchant, a store, and the permissions to grant."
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
            disabled={busy}
            onChange={(event) => {
              setMerchantId(event.target.value);
              clearError();
            }}
          >
            <option value="">Select a merchant...</option>

            {merchants.map((merchant) => {
              const suspended =
                merchant.status !== MERCHANT_STATUS.ACTIVE;

              return (
                <option
                  key={merchant.id}
                  value={String(merchant.id)}
                  disabled={suspended}
                >
                  {`${merchant.name}${merchant.email ? ` (${merchant.email})` : ''}${suspended ? ' (account suspended)' : ''}`}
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
            disabled={busy}
            onChange={(event) => {
              setStoreId(event.target.value);
              clearError();
            }}
          >
            <option value="">Select a store...</option>

            {stores.map((store) => {
              const inactive = store.status !== 'active';

              return (
                <option
                  key={store.id}
                  value={String(store.id)}
                  disabled={inactive}
                >
                  {`${store.name}${inactive ? ' (inactive)' : ''}`}
                </option>
              );
            })}
          </select>
        </div>

        <fieldset
          className="field"
          disabled={busy}
          aria-describedby={`${permissionsFieldId}-hint`}
        >
          <legend>Permissions</legend>

          <p
            id={`${permissionsFieldId}-hint`}
            className="form-hint"
          >
            Select one or more permissions. No permissions are granted by default.
          </p>

          <div className="permission-options">
            {ALLOWED_PERMISSIONS.map((permission) => (
              <label
                className="permission-option"
                key={permission}
              >
                <input
                  type="checkbox"
                  checked={permissions.includes(permission)}
                  onChange={() => togglePermission(permission)}
                />

                <span>{PERMISSION_LABELS[permission]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {hasExistingAccess && (
          <p className="form-hint">
            This merchant already has access to this store.
            The selected permissions will be added without removing
            existing permissions.
          </p>
        )}

        {selectedMerchant && selectedStore && (
          <p className="form-hint">
            Permissions will apply to{' '}
            <strong>{selectedMerchant.name}</strong> on{' '}
            <strong>{selectedStore.name}</strong> only.
          </p>
        )}

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="modal__actions">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="btn btn--primary"
            disabled={
              busy ||
              !merchantId ||
              !storeId ||
              permissions.length === 0
            }
          >
            {busy ? 'Granting...' : 'Grant permissions'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

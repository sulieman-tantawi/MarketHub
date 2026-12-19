
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AccessStats from './AccessStats.jsx';
import AccessFilters from './AccessFilters.jsx';
import StoreAccessList from './StoreAccessList.jsx';
import MerchantAccessList from './MerchantAccessList.jsx';
import GrantAccessDialog from './GrantAccessDialog.jsx';
import StoreAccessTable from './StoreAccessTable.jsx';
import ConfirmDialog from '../common/ConfirmDialog.jsx';
import EmptyState from '../common/EmptyState.jsx';
import Notice from '../common/Notice.jsx';
import useStoreAccess from '../../hooks/useStoreAccess.js';
import { getErrorMessage } from '../../services/access/accessTypes.js';
import {
  COVERAGE,
  EMPTY_MERCHANT_FILTERS,
  EMPTY_STORE_FILTERS,
  filterMerchantAccess,
  filterStoreAccess,
  hasActiveMerchantFilters,
  hasActiveStoreFilters,
} from '../../services/access/accessFilters.js';
import { pluralize } from '../../utils/format.js';

const TABS = [
  { id: 'stores', label: 'Stores' },
  { id: 'merchants', label: 'Merchants' },
  { id: 'status', label: 'Store status' },
];

const STORE_COVERAGE_OPTIONS = [
  { value: COVERAGE.ALL, label: 'All stores' },
  { value: COVERAGE.WITH, label: 'Has merchants' },
  { value: COVERAGE.WITHOUT, label: 'No merchants' },
];

const MERCHANT_STATUS_OPTIONS = [
  { value: 'all', label: 'All accounts' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
];

const MERCHANT_COVERAGE_OPTIONS = [
  { value: COVERAGE.ALL, label: 'All merchants' },
  { value: COVERAGE.WITH, label: 'Has store access' },
  { value: COVERAGE.WITHOUT, label: 'No store access' },
];

const countText = (shown, total, noun) =>
  `Showing ${shown} of ${pluralize(total, noun)}`;

export default function StoreAccessManager() {
  const [params, setParams] = useSearchParams();
  const requestedTab = params.get('tab');
  const tab = TABS.some((t) => t.id === requestedTab)
    ? requestedTab
    : 'stores';

  const access = useStoreAccess();
  const { storeAccess, merchantAccess, loading, error } = access;
  const ready = Boolean(storeAccess && merchantAccess);

  const [storeFilters, setStoreFilters] = useState(EMPTY_STORE_FILTERS);
  const [merchantFilters, setMerchantFilters] = useState(
    EMPTY_MERCHANT_FILTERS
  );

  const [grantDialog, setGrantDialog] = useState(null);
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [revokeBusy, setRevokeBusy] = useState(false);
  const [revokeError, setRevokeError] = useState(null);

  const filteredStores = useMemo(
    () => (storeAccess ? filterStoreAccess(storeAccess, storeFilters) : []),
    [storeAccess, storeFilters]
  );

  const filteredMerchants = useMemo(
    () =>
      merchantAccess
        ? filterMerchantAccess(merchantAccess, merchantFilters)
        : [],
    [merchantAccess, merchantFilters]
  );

  const selectTab = (id) => setParams(id === 'stores' ? {} : { tab: id });

  const updateStoreFilters = (patch) =>
    setStoreFilters((prev) => ({ ...prev, ...patch }));

  const updateMerchantFilters = (patch) =>
    setMerchantFilters((prev) => ({ ...prev, ...patch }));

  const clearStoreFilters = () => setStoreFilters(EMPTY_STORE_FILTERS);

  const clearMerchantFilters = () =>
    setMerchantFilters(EMPTY_MERCHANT_FILTERS);

  const openRevoke = (target) => {
    setRevokeError(null);
    setRevokeTarget(target);
  };

  const closeRevoke = () => {
    if (revokeBusy) return;
    setRevokeTarget(null);
    setRevokeError(null);
  };

  const confirmRevoke = async () => {
    if (!revokeTarget || revokeBusy) return;

    setRevokeBusy(true);
    setRevokeError(null);

    const result = await access.revoke({
      merchantId: revokeTarget.merchantId,
      storeId: revokeTarget.storeId,
    });

    setRevokeBusy(false);

    if (result.ok) {
      setRevokeTarget(null);
    } else {
      setRevokeError(getErrorMessage(result.error));
    }
  };

  return (
    <div className="access-manager">
      <div className="admin-bar">
        <nav className="admin-tabs" aria-label="Admin sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-current={tab === t.id ? 'true' : undefined}
              onClick={() => selectTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {tab !== 'status' && (
          <button
            type="button"
            className="btn btn--primary"
            disabled={!ready}
            onClick={() => setGrantDialog({})}
          >
            + Grant access
          </button>
        )}
      </div>

      {access.notice && (
        <Notice type={access.notice.type} onDismiss={access.dismissNotice}>
          {access.notice.text}
        </Notice>
      )}

      {tab === 'status' && (
        <>
          <p className="admin-intro">
            Suspend or reactivate a store's storefront. This is separate from
            merchant access: it controls whether the store is available, not
            who manages it.
          </p>
          <StoreAccessTable />
        </>
      )}

      {tab !== 'status' && loading && !ready && (
        <div className="access-loading" role="status">
          <span className="spinner" aria-hidden="true" />
          Loading access data…
        </div>
      )}

      {tab !== 'status' && error && !ready && (
        <Notice type="error">
          We couldn't load access data.{' '}
          <button type="button" className="link-btn" onClick={access.reload}>
            Try again
          </button>
        </Notice>
      )}

      {tab !== 'status' && ready && (
        <>
          <AccessStats
            storeAccess={storeAccess}
            merchantAccess={merchantAccess}
          />

          {tab === 'stores' && (
            <section aria-label="Stores and assigned merchants">
              <AccessFilters
                searchValue={storeFilters.q}
                searchPlaceholder="Search stores or assigned merchants…"
                onSearchChange={(q) => updateStoreFilters({ q })}
                selects={[
                  {
                    id: 'coverage',
                    label: 'Coverage',
                    value: storeFilters.coverage,
                    options: STORE_COVERAGE_OPTIONS,
                    onChange: (coverage) =>
                      updateStoreFilters({ coverage }),
                  },
                ]}
                hasActive={hasActiveStoreFilters(storeFilters)}
                onClear={clearStoreFilters}
                resultText={countText(
                  filteredStores.length,
                  storeAccess.length,
                  'store'
                )}
              />

              {filteredStores.length > 0 ? (
                <StoreAccessList
                  items={filteredStores}
                  onGrant={setGrantDialog}
                  onRevoke={openRevoke}
                />
              ) : (
                <EmptyState
                  title="No stores match"
                  message="Try a different search or remove a filter."
                  action={
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={clearStoreFilters}
                    >
                      Clear all filters
                    </button>
                  }
                />
              )}
            </section>
          )}

          {tab === 'merchants' && (
            <section aria-label="Merchants and accessible stores">
              <AccessFilters
                searchValue={merchantFilters.q}
                searchPlaceholder="Search merchants or stores…"
                onSearchChange={(q) => updateMerchantFilters({ q })}
                selects={[
                  {
                    id: 'status',
                    label: 'Account',
                    value: merchantFilters.status,
                    options: MERCHANT_STATUS_OPTIONS,
                    onChange: (status) =>
                      updateMerchantFilters({ status }),
                  },
                  {
                    id: 'coverage',
                    label: 'Access',
                    value: merchantFilters.coverage,
                    options: MERCHANT_COVERAGE_OPTIONS,
                    onChange: (coverage) =>
                      updateMerchantFilters({ coverage }),
                  },
                ]}
                hasActive={hasActiveMerchantFilters(merchantFilters)}
                onClear={clearMerchantFilters}
                resultText={countText(
                  filteredMerchants.length,
                  merchantAccess.length,
                  'merchant'
                )}
              />

              {filteredMerchants.length > 0 ? (
                <MerchantAccessList
                  items={filteredMerchants}
                  onGrant={setGrantDialog}
                  onRevoke={openRevoke}
                />
              ) : (
                <EmptyState
                  title="No merchants match"
                  message="Try a different search or remove a filter."
                  action={
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={clearMerchantFilters}
                    >
                      Clear all filters
                    </button>
                  }
                />
              )}
            </section>
          )}
        </>
      )}

      {grantDialog && ready && (
        <GrantAccessDialog
          merchants={merchantAccess.map((item) => item.merchant)}
          stores={storeAccess.map((item) => item.store)}
          initial={grantDialog}
          hasActiveGrant={access.hasActiveGrant}
          onSubmit={access.grant}
          onClose={() => setGrantDialog(null)}
        />
      )}

      {revokeTarget && (
        <ConfirmDialog
          title="Revoke store access?"
          message={
            <>
              <strong>{revokeTarget.merchant.name}</strong> will lose all
              permissions for <strong>{revokeTarget.store.name}</strong>.
              Their access to other stores won't change, and permissions can
              be granted again later.
            </>
          }
          confirmLabel="Revoke access"
          busy={revokeBusy}
          error={revokeError}
          onConfirm={confirmRevoke}
          onCancel={closeRevoke}
        />
      )}
    </div>
  );
}

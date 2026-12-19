
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  getMerchantAccess,
  getStoreAccess,
  grantStoreAccess,
  revokeStoreAccess,
} from '../services/access/accessService.js';

export default function useStoreAccess() {
  const [storeAccess, setStoreAccess] = useState(null);
  const [merchantAccess, setMerchantAccess] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const latestRequest = useRef(0);

  const load = useCallback(async ({ silent = false } = {}) => {
    const requestId = ++latestRequest.current;

    if (!silent) {
      setLoading(true);
      setError(null);
    }

    try {
      const [stores, merchants] = await Promise.all([
        getStoreAccess(),
        getMerchantAccess(),
      ]);

      if (requestId !== latestRequest.current) {
        return;
      }

      setStoreAccess(stores);
      setMerchantAccess(merchants);
      setError(null);
    } catch (err) {
      if (requestId !== latestRequest.current) {
        return;
      }

      if (!silent) {
        setError(err);
      }
    } finally {
      if (requestId === latestRequest.current) {
        setLoading(false);
      }
    }
  }, []);

  // Initial load.
  useEffect(() => {
    let cancelled = false;

    Promise.resolve().then(() => {
      if (!cancelled) {
        load();
      }
    });

    return () => {
      cancelled = true;
      latestRequest.current += 1;
    };
  }, [load]);

  // Auto-dismiss success messages.
  useEffect(() => {
    if (!notice || notice.type !== 'success') {
      return undefined;
    }

    const timer = setTimeout(() => {
      setNotice(null);
    }, 6000);

    return () => clearTimeout(timer);
  }, [notice]);

  const grant = useCallback(
    async ({ merchantId, storeId, permissions }) => {
      try {
        const { merchant, store } = await grantStoreAccess({
          merchantId,
          storeId,
          permissions,
        });

        await load({ silent: true });

        setNotice({
          type: 'success',
          text: `${merchant.name} now has access to ${store.name}.`,
        });

        return { ok: true };
      } catch (err) {
        void load({ silent: true });

        return {
          ok: false,
          error: err,
        };
      }
    },
    [load]
  );

  const revoke = useCallback(
    async ({ merchantId, storeId }) => {
      try {
        const { merchant, store } = await revokeStoreAccess({
          merchantId,
          storeId,
        });

        await load({ silent: true });

        setNotice({
          type: 'success',
          text: `${merchant.name}'s access to ${store.name} was revoked.`,
        });

        return { ok: true };
      } catch (err) {
        void load({ silent: true });

        return {
          ok: false,
          error: err,
        };
      }
    },
    [load]
  );

  const hasActiveGrant = useCallback(
    (merchantId, storeId) => {
      const entry = storeAccess?.find(
        (item) => String(item.store.id) === String(storeId)
      );

      return Boolean(
        entry?.grants.some(
          (grantItem) =>
            String(grantItem.merchant.id) === String(merchantId) &&
            grantItem.permissions.length > 0
        )
      );
    },
    [storeAccess]
  );

  const dismissNotice = useCallback(() => {
    setNotice(null);
  }, []);

  const reload = useCallback(() => {
    return load();
  }, [load]);

  return {
    storeAccess,
    merchantAccess,
    loading,
    error,
    notice,
    dismissNotice,
    reload,
    grant,
    revoke,
    hasActiveGrant,
  };
}

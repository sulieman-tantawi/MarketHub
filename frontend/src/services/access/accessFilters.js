
export const COVERAGE = Object.freeze({
  ALL: 'all',
  WITH: 'with',
  WITHOUT: 'without',
});

export const EMPTY_STORE_FILTERS = Object.freeze({
  q: '',
  coverage: COVERAGE.ALL,
});

export const EMPTY_MERCHANT_FILTERS = Object.freeze({
  q: '',
  status: 'all',
  coverage: COVERAGE.ALL,
});

export const hasActiveStoreFilters = (filters) =>
  Boolean(filters.q.trim()) ||
  filters.coverage !== COVERAGE.ALL;

export const hasActiveMerchantFilters = (filters) =>
  Boolean(filters.q.trim()) ||
  filters.status !== 'all' ||
  filters.coverage !== COVERAGE.ALL;

const normalize = (value) =>
  String(value ?? '').toLowerCase().trim();

const tokensOf = (query) =>
  normalize(query).split(/\s+/).filter(Boolean);

const matchesAll = (tokens, ...fields) => {
  const haystack = normalize(fields.join(' '));
  return tokens.every((token) => haystack.includes(token));
};

const hasPermissions = (grant) =>
  Array.isArray(grant.permissions) &&
  grant.permissions.length > 0;

/**
 * Filters store groups.
 * A store has access when at least one merchant has permissions.
 */
export function filterStoreAccess(items, filters) {
  const tokens = tokensOf(filters.q);

  return items.reduce((result, item) => {
    const { store } = item;

    const activeCount = item.grants.filter(hasPermissions).length;

    if (
      filters.coverage === COVERAGE.WITH &&
      activeCount === 0
    ) {
      return result;
    }

    if (
      filters.coverage === COVERAGE.WITHOUT &&
      activeCount > 0
    ) {
      return result;
    }

    let grants = item.grants;

    if (tokens.length > 0) {
      const storeMatches = matchesAll(
        tokens,
        store.name,
        store.slug
      );

      if (!storeMatches) {
        grants = grants.filter((grant) =>
          matchesAll(
            tokens,
            grant.merchant.name,
            grant.merchant.email
          )
        );

        if (grants.length === 0) {
          return result;
        }
      }
    }

    result.push({
      ...item,
      grants,
      activeCount,
    });

    return result;
  }, []);
}

/**
 * Filters merchant groups.
 * Coverage is based on the number of stores with permissions.
 */
export function filterMerchantAccess(items, filters) {
  const tokens = tokensOf(filters.q);

  return items.reduce((result, item) => {
    const { merchant } = item;

    const activeCount = item.grants.filter(hasPermissions).length;

    if (
      filters.status !== 'all' &&
      merchant.status !== filters.status
    ) {
      return result;
    }

    if (
      filters.coverage === COVERAGE.WITH &&
      activeCount === 0
    ) {
      return result;
    }

    if (
      filters.coverage === COVERAGE.WITHOUT &&
      activeCount > 0
    ) {
      return result;
    }

    let grants = item.grants;

    if (tokens.length > 0) {
      const merchantMatches = matchesAll(
        tokens,
        merchant.name,
        merchant.email
      );

      if (!merchantMatches) {
        grants = grants.filter((grant) =>
          matchesAll(
            tokens,
            grant.store.name,
            grant.store.slug
          )
        );

        if (grants.length === 0) {
          return result;
        }
      }
    }

    result.push({
      ...item,
      grants,
      activeCount,
    });

    return result;
  }, []);
}
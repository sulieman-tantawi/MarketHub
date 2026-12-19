
import AccessRow from './AccessRow.jsx';
import { MERCHANT_STATUS } from '../../services/access/accessTypes.js';
import { pluralize } from '../../utils/format.js';

/** Merchants and the stores each one can access. */
export default function MerchantAccessList({ items, onGrant, onRevoke }) {
  return (
    <div className="access-cards">
      {items.map(({ merchant, grants, activeCount }) => {
        const suspended = merchant.status === MERCHANT_STATUS.SUSPENDED;

        return (
          <article
            key={merchant.id}
            className="access-card"
            aria-label={`${merchant.name} access`}
          >
            <header className="access-card__head">
              <div className="access-card__title">
                <h3>{merchant.name}</h3>
                {merchant.email && <p>{merchant.email}</p>}
              </div>

              <span className={`status status--${merchant.status}`}>
                {merchant.status}
              </span>

              <span className="access-card__count">
                {pluralize(activeCount, 'store')}
              </span>

              <button
                type="button"
                className="btn btn--ghost btn--sm"
                disabled={suspended}
                title={
                  suspended
                    ? "Suspended accounts can't be granted new access"
                    : undefined
                }
                onClick={() => onGrant({ merchantId: merchant.id })}
              >
                Grant store access
              </button>
            </header>

            {grants.length === 0 ? (
              <p className="access-card__empty">
                This merchant can't access any stores yet.
              </p>
            ) : (
              <ul className="access-grants">
                {grants.map((grant) => (
                  <li key={`${merchant.id}-${grant.store.id}`}>
                    <AccessRow
                      title={grant.store.name}
                      titleTo={`/store/${grant.store.slug}`}
                      subtitle={`/store/${grant.store.slug}`}
                      grant={grant}
                      revokeLabel={`Revoke ${merchant.name}'s access to ${grant.store.name}`}
                      onRevoke={() =>
                        onRevoke({
                          merchant,
                          store: grant.store,
                          merchantId: merchant.id,
                          storeId: grant.store.id,
                        })
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
          </article>
        );
      })}
    </div>
  );
}

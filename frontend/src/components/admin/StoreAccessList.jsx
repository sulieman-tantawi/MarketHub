
import { Link } from 'react-router-dom';
import AccessRow from './AccessRow.jsx';
import { pluralize } from '../../utils/format.js';

/** Stores and the merchants assigned to each. */
export default function StoreAccessList({ items, onGrant, onRevoke }) {
  return (
    <div className="access-cards">
      {items.map(({ store, grants, activeCount }) => (
        <article
          key={store.id}
          className="access-card"
          aria-label={`${store.name} access`}
        >
          <header className="access-card__head">
            <div className="access-card__title">
              <h3>
                <Link to={`/store/${store.slug}`}>{store.name}</Link>
              </h3>
              <p>{`/store/${store.slug}`}</p>
            </div>

            <span className="access-card__count">
              {pluralize(activeCount, 'merchant')} with access
            </span>

            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => onGrant({ storeId: store.id })}
            >
              Grant access
            </button>
          </header>

          {grants.length === 0 ? (
            <p className="access-card__empty">
              No merchants have access to this store yet.
            </p>
          ) : (
            <ul className="access-grants">
              {grants.map((grant) => (
                <li key={`${grant.merchant.id}-${store.id}`}>
                  <AccessRow
                    title={grant.merchant.name}
                    subtitle={grant.merchant.email}
                    grant={grant}
                    revokeLabel={`Revoke ${grant.merchant.name}'s access to ${store.name}`}
                    onRevoke={() =>
                      onRevoke({
                        merchant: grant.merchant,
                        store,
                        merchantId: grant.merchant.id,
                        storeId: store.id,
                      })
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </article>
      ))}
    </div>
  );
}

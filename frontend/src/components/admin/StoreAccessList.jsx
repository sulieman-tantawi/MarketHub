
import { Link } from 'react-router-dom';
import AccessRow from './AccessRow.jsx';
import AccessImage from './AccessImage.jsx';
import { pluralize } from '../../utils/format.js';

/** Stores and the merchants assigned to each. */
export default function StoreAccessList({ items, onGrant, onRevoke }) {
  return (
    <div className="access-cards">
      {items.map(({ store, grants, activeCount }) => {
        const storeDetails = [
          store.location,
          `/store/${store.slug}`,
        ].filter(Boolean).join(' | ');

        return (
          <article
            key={store.id}
            className="access-card"
            aria-label={`${store.name} access`}
          >
            <header className="access-card__head">
              <AccessImage src={store.logo} label={store.name} />

              <div className="access-card__title">
                <h3>
                  <Link to={`/store/${store.slug}`}>{store.name}</Link>
                </h3>
                {storeDetails && <p>{storeDetails}</p>}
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
                No merchants are assigned to this store yet.
              </p>
            ) : (
              <ul className="access-grants">
                {grants.map((grant) => {
                  const merchantDetails = [
                    grant.merchant.email,
                    grant.merchant.company,
                  ].filter(Boolean).join(' | ');

                  return (
                    <li key={grant.id}>
                      <AccessRow
                        image={grant.merchant.avatar}
                        title={grant.merchant.name}
                        subtitle={merchantDetails}
                        grant={grant}
                        revokeLabel={`Revoke ${grant.merchant.name}'s access to ${store.name}`}
                        onRevoke={() =>
                          onRevoke({
                            grantId: grant.id,
                            merchant: grant.merchant,
                            store,
                          })
                        }
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </article>
        );
      })}
    </div>
  );
}


import AccessRow from './AccessRow.jsx';
import AccessImage from './AccessImage.jsx';
import { MERCHANT_STATUS } from '../../services/access/accessTypes.js';
import { pluralize } from '../../utils/format.js';

/** Merchants and the stores each one can access. */
export default function MerchantAccessList({ items, onGrant, onRevoke }) {
  return (
    <div className="access-cards">
      {items.map(({ merchant, grants, activeCount }) => {
        const suspended = merchant.status === MERCHANT_STATUS.SUSPENDED;

        const merchantDetails = [
          merchant.email,
          merchant.company,
        ].filter(Boolean).join(' | ');

        return (
          <article
            key={merchant.id}
            className="access-card"
            aria-label={`${merchant.name} access`}
          >
            <header className="access-card__head">
              <AccessImage
                src={merchant.avatar}
                label={merchant.name}
                className="access-card__avatar"
              />

              <div className="access-card__title">
                <h3>{merchant.name}</h3>
                {merchantDetails && <p>{merchantDetails}</p>}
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
                {grants.map((grant) => {
                  const storeDetails = [
                    grant.store.location,
                    `/store/${grant.store.slug}`,
                  ].filter(Boolean).join(' | ');

                  return (
                    <li key={grant.id}>
                      <AccessRow
                        image={grant.store.logo}
                        title={grant.store.name}
                        titleTo={`/store/${grant.store.slug}`}
                        subtitle={storeDetails}
                        grant={grant}
                        revokeLabel={`Revoke ${merchant.name}'s access to ${grant.store.name}`}
                        onRevoke={() =>
                          onRevoke({
                            grantId: grant.id,
                            merchant,
                            store: grant.store,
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

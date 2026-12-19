
import { MERCHANT_STATUS } from '../../services/access/accessTypes.js';

export default function AccessStats({ storeAccess, merchantAccess }) {
  const accessPairs = storeAccess.reduce(
    (sum, { grants }) => sum + grants.length,
    0
  );

  const totalPermissions = storeAccess.reduce(
    (sum, { grants }) =>
      sum +
      grants.reduce(
        (permissionSum, grant) =>
          permissionSum + grant.permissions.length,
        0
      ),
    0
  );

  const unassignedMerchants = merchantAccess.filter(
    ({ merchant, grants }) =>
      merchant.status === MERCHANT_STATUS.ACTIVE &&
      grants.length === 0
  ).length;

  const stats = [
    { label: 'Stores', value: storeAccess.length },
    { label: 'Merchants', value: merchantAccess.length },
    { label: 'Access pairs', value: accessPairs },
    { label: 'Granted permissions', value: totalPermissions },
    { label: 'Active merchants without access', value: unassignedMerchants },
  ];

  return (
    <dl className="access-stats">
      {stats.map(({ label, value }) => (
        <div className="access-stat" key={label}>
          <dt>{label}</dt>
          <dd>{value.toLocaleString()}</dd>
        </div>
      ))}
    </dl>
  );
}

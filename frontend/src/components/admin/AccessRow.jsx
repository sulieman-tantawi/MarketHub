
import { Link } from 'react-router-dom';
import { ACCESS_STATUS } from '../../services/access/accessTypes.js';
import { formatDate } from '../../utils/format.js';
import AccessImage from './AccessImage.jsx';

/** One assignment line. Used by both store and merchant views. */
export default function AccessRow({
  image,
  title,
  titleTo,
  subtitle,
  grant,
  revokeLabel,
  onRevoke,
}) {
  const isActive = grant.status === ACCESS_STATUS.ACTIVE;

  return (
    <div className={`access-row ${isActive ? '' : 'is-revoked'}`}>
      <AccessImage src={image} label={title} />

      <div className="access-row__main">
        <strong>
          {titleTo ? <Link to={titleTo}>{title}</Link> : title}
        </strong>
        {subtitle && <span>{subtitle}</span>}
      </div>

      <div className="access-row__meta">
        <span className={`status status--${grant.status}`}>
          {grant.status}
        </span>
        <small>
          {isActive
            ? `Granted ${formatDate(grant.grantedAt)} by ${grant.grantedBy}`
            : `Revoked ${formatDate(grant.revokedAt)} by ${grant.revokedBy}`}
        </small>
      </div>

      {isActive && (
        <button
          type="button"
          className="btn btn--danger-ghost btn--sm"
          onClick={onRevoke}
          aria-label={revokeLabel}
        >
          Revoke
        </button>
      )}
    </div>
  );
}

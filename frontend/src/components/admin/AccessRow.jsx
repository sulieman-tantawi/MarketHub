
import { Link } from 'react-router-dom';
import { PERMISSION_LABELS } from '../../services/access/accessTypes.js';
import AccessImage from './AccessImage.jsx';

export default function AccessRow({
  image,
  title,
  titleTo,
  subtitle,
  grant,
  revokeLabel,
  onRevoke,
}) {
  return (
    <div className="access-row">
      <AccessImage src={image} label={title} />

      <div className="access-row__main">
        <strong>
          {titleTo ? <Link to={titleTo}>{title}</Link> : title}
        </strong>

        {subtitle && <span>{subtitle}</span>}

        <div className="access-row__permissions">
          {grant.permissions.map((permission) => (
            <span className="access-permission" key={permission}>
              {PERMISSION_LABELS[permission] ?? permission}
            </span>
          ))}
        </div>
      </div>

      <button
        type="button"
        className="btn btn--danger btn--sm"
        aria-label={revokeLabel}
        onClick={onRevoke}
      >
        Revoke
      </button>
    </div>
  );
}


import { useState } from 'react';

/**
 * Displays an image when available, otherwise a neutral initials fallback.
 */
export default function AccessImage({ src, label, className = '' }) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;
  const initial = String(label ?? '?').trim().charAt(0).toUpperCase() || '?';

  if (!showImage) {
    return (
      <div
        className={`access-image access-image--fallback ${className}`}
        aria-hidden="true"
      >
        {initial}
      </div>
    );
  }

  return (
    <img
      className={`access-image ${className}`}
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}


/**
 * Search + select filters shared by the Stores and Merchants views.
 * selects: [{ id, label, value, options: [{ value, label }], onChange }]
 */
export default function AccessFilters({
  searchValue,
  searchPlaceholder,
  onSearchChange,
  selects,
  hasActive,
  onClear,
  resultText,
}) {
  return (
    <div className="access-filters">
      <div className="access-filters__row">
        <div className="access-search">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d="M10.5 3a7.5 7.5 0 105.3 12.8l4.2 4.2 1.4-1.4-4.2-4.2A7.5 7.5 0 0010.5 3zm0 2a5.5 5.5 0 110 11 5.5 5.5 0 010-11z"
              fill="currentColor"
            />
          </svg>

          <input
            type="search"
            value={searchValue}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        {selects.map((select) => (
          <label key={select.id} className="select">
            <span>{select.label}</span>
            <select
              value={select.value}
              onChange={(e) => select.onChange(e.target.value)}>
              {select.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <div className="access-filters__row access-filters__row--meta">
        <p className="access-filters__count" aria-live="polite">
          {resultText}
        </p>
        {hasActive && (
          <button type="button" className="link-btn" onClick={onClear}>
            Clear all filters
          </button>
        )}
      </div>
    </div>
  );
}
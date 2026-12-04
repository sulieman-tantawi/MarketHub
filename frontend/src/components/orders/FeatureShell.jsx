import './order-ui.css'

export default function FeatureShell({ links, children }) {
  return (
    <div className="mh-feature-shell">
      <nav className="mh-feature-nav" aria-label="MarketHub navigation">
        <div>
          <a href="/"><strong>MarketHub</strong></a>
          {links.map(({ href, label }) => <a href={href} key={href}>{label}</a>)}
        </div>
      </nav>
      {children}
    </div>
  )
}

import Icon from './Icon.jsx'

export default function DashboardSidebar({ apiRoutes, activeNav, isOpen, onNavigate, onClose }) {
  return (
    <>
      <aside className={`app-sidebar ${isOpen ? 'is-open' : ''}`} id="app-navigation" aria-label="Dashboard sidebar">
        <div className="sidebar-brand">
          <a className="brand" href="#planner" aria-label="HaulSafe home" onClick={() => onNavigate('planner')}>
            <span className="brand-mark"><Icon name="shield" size={21} /></span>
            <span>haul<span>safe</span><small>WEATHER-AWARE ROUTING</small></span>
          </a>
          <button className="sidebar-close" type="button" onClick={onClose} aria-label="Close navigation"><Icon name="close" size={18} /></button>
        </div>
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          <a className={activeNav === 'planner' ? 'active' : ''} href="#planner" aria-current={activeNav === 'planner' ? 'page' : undefined} onClick={() => onNavigate('planner')}>
            <Icon name="route" size={17} /><span>Route planner</span><Icon name="chevron" size={14} />
          </a>
          <a className={activeNav === 'forecast' ? 'active' : ''} href="#forecast" aria-current={activeNav === 'forecast' ? 'page' : undefined} onClick={() => onNavigate('forecast')}>
            <Icon name="cloud" size={17} /><span>Forecast</span><Icon name="chevron" size={14} />
          </a>
          <a className={activeNav === 'guide' ? 'active' : ''} href="#guide" aria-current={activeNav === 'guide' ? 'page' : undefined} onClick={() => onNavigate('guide')}>
            <Icon name="shield" size={17} /><span>Risk guide</span><Icon name="chevron" size={14} />
          </a>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <div className="sidebar-status-heading"><span className="status-pulse" />{apiRoutes ? 'LIVE API DATA' : 'DEMO CORRIDOR'}</div>
            <div className="sidebar-status-detail">{apiRoutes ? 'OSRM + OPEN-METEO' : 'US MIDWEST'} <span>·</span> ROUTING</div>
          </div>
          <div className="sidebar-user">
            <span className="profile-button" aria-hidden="true">JD</span>
            <span className="sidebar-user-copy"><strong>Driver dashboard</strong><small>Active session</small></span>
            <Icon name="chevronDown" size={15} />
          </div>
        </div>
      </aside>
      {isOpen && <button className="sidebar-backdrop" type="button" onClick={onClose} aria-label="Close navigation" />}
    </>
  )
}

import Icon from './Icon.jsx'
import RouteCard from './RouteCard.jsx'

export default function Sidebar({ results, best, activeRoute, interval, onSelectRoute, onIntervalChange }) {
  return (
    <aside className="sidebar">
      <div className="section-heading">
        <div><div className="section-kicker">ROUTE OPTIONS <span>{String(results.length).padStart(2, '0')}</span></div><h2>Choose your way.</h2></div>
        <button className="sort-button" title="Routes ordered by safety, then time" type="button"><span>SAFEST</span><Icon name="chevronDown" size={13} /></button>
      </div>
      <div className="route-list">
        {results.map((route, index) => (
          <RouteCard
            key={route.id}
            route={route}
            index={index}
            active={route.id === activeRoute.id}
            recommended={index === 0}
            onClick={() => onSelectRoute(route.id)}
          />
        ))}
      </div>
      <div className="recommendation">
        <div className="recommendation-label"><Icon name="shield" size={14} /> HAULSAFE RECOMMENDS</div>
        <p><strong>{best.name}</strong> avoids the most severe conditions along your corridor.</p>
        <div className="rec-reason"><span className="rec-check">✓</span> Fewest severe-weather miles <b>{best.severeMiles.toFixed(0)} mi</b></div>
        <div className="rec-reason"><span className="rec-check">✓</span> Lower overall exposure <b>{best.averageRisk.toFixed(1)} / 4</b></div>
      </div>
      <div className="sampling-control">
        <div className="sampling-title"><span>WEATHER SAMPLING</span><span className="sampling-info">i</span></div>
        <div className="sampling-options" role="group" aria-label="Weather sampling interval">
          {[10, 25, 50].map((miles) => (
            <button key={miles} className={interval === miles ? 'chosen' : ''} onClick={() => onIntervalChange(miles)} type="button">
              {miles} mi
            </button>
          ))}
        </div>
        <p>Checkpoints estimated along route at {interval}-mile intervals.</p>
      </div>
    </aside>
  )
}

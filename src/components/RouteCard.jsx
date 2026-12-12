import { severityOrder, routeColor } from '../utils/riskEngine.js'
import Icon from './Icon.jsx'
import RiskBadge from './RiskBadge.jsx'

export default function RouteCard({ route, index, active, recommended, onClick }) {
  const highestRisk = route.checkpoints.reduce(
    (worst, point) => severityOrder[point.risk] > severityOrder[worst] ? point.risk : worst,
    'Low',
  )

  return (
    <button className={`route-card ${active ? 'selected' : ''}`} onClick={onClick}>
      <div className="route-card-top">
        <span className="route-index" style={{ '--route-color': routeColor(route) }}>0{index + 1}</span>
        <div className="route-title"><strong>{route.name}</strong><span>{route.highway}</span></div>
        {recommended && <span className="recommend-tag">SAFEST</span>}
        <Icon name="chevron" size={17} />
      </div>
      <div className="route-card-stats">
        <span><b>{route.miles.toLocaleString()}</b><small>mi</small></span>
        <span><b>{route.duration.toFixed(1)}</b><small>hrs</small></span>
        <span><b>{route.severeMiles.toFixed(0)}</b><small> severe mi</small></span>
        <span className="route-card-risk"><RiskBadge risk={highestRisk} /></span>
      </div>
      <div className="route-eta"><Icon name="clock" size={13} /> ETA {route.eta} <span>·</span> {route.highMiles.toFixed(0)} mi high risk</div>
    </button>
  )
}

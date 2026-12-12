import { routeColor, severityColors } from '../utils/riskEngine.js'
import Icon from './Icon.jsx'
import RiskBadge from './RiskBadge.jsx'

export default function MapCanvas({
  results,
  activeId,
  onSelect,
  forecastHour,
  showWeather,
  onToggleWeather,
  selectedPoint,
  setSelectedPoint,
  origin,
  destination,
  interval,
  departure,
}) {
  const active = results.find((route) => route.id === activeId) ?? results[0]
  const activeColor = routeColor(active)
  const start = active.startPoint ?? { x: 620, y: 249 }
  const end = active.endPoint ?? { x: 380, y: 294 }
  const startLabel = origin.split(',')[0].trim().toUpperCase()
  const endLabel = destination.split(',')[0].trim().toUpperCase()
  const checkpoint = selectedPoint === null ? null : active.checkpoints[selectedPoint]
  const checkpointEta = checkpoint
    ? new Date(checkpoint.eta ?? new Date(departure).getTime() + active.duration * 3600000 * checkpoint.mile / active.miles)
    : null

  return (
    <section className="map-panel" aria-label="Route map">
      <div className="map-topline">
        <div className="map-key">
          <span><i className="key-line safe" style={{ background: activeColor }} /> Selected route</span>
          <span><i className="key-line alt" /> Alternatives</span>
          <span><i className="key-dot" /> Weather checkpoint</span>
        </div>
        <button className="map-layer" onClick={onToggleWeather} aria-pressed={showWeather} type="button"><Icon name="layers" size={15} /> Map layers <Icon name="chevronDown" size={14} /></button>
      </div>
      <div className="map-viewport">
        <svg className="route-map" viewBox="0 0 800 440" role="img" aria-label={`Map showing route options from ${origin} to ${destination}`}>
          <defs>
            <pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M 36 0 L 0 0 0 36" fill="none" stroke="#30403a" strokeWidth=".55" /></pattern>
            <linearGradient id="corridor" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b5f36d" stopOpacity=".09" /><stop offset="1" stopColor="#70c8d6" stopOpacity=".02" /></linearGradient>
            <filter id="glow"><feGaussianBlur stdDeviation="3" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          </defs>
          <rect width="800" height="440" fill="url(#grid)" />
          <path d="M78 52 132 35 191 40 242 30 290 39 333 31 383 44 435 34 476 51 515 49 552 64 586 58 613 77 643 78 664 96 698 99 716 117 725 142 740 156 735 181 747 198 726 216 710 238 701 259 680 274 665 301 642 315 631 339 601 344 580 370 552 371 535 394 499 389 476 403 443 392 414 402 387 387 356 390 330 373 301 374 281 356 249 358 227 340 197 339 181 319 154 318 140 298 119 287 111 264 95 250 98 228 81 210 88 189 73 168 84 146 76 129 89 108 75 90Z" fill="#19231f" stroke="#47564e" strokeWidth="1.4" />
          <path d="M78 52 132 35 191 40 242 30 290 39 333 31 383 44 435 34 476 51 515 49 552 64 586 58 613 77 643 78 664 96 698 99 716 117 725 142 740 156 735 181 747 198 726 216 710 238 701 259 680 274 665 301 642 315 631 339 601 344 580 370 552 371 535 394 499 389 476 403 443 392 414 402 387 387 356 390 330 373 301 374 281 356 249 358 227 340 197 339 181 319 154 318 140 298 119 287 111 264 95 250 98 228 81 210 88 189 73 168 84 146 76 129 89 108 75 90Z" fill="url(#corridor)" />
          <path d="M120 144h560M142 190h560M157 235h510M190 281h440M230 326h345" stroke="#33443b" strokeWidth=".8" strokeDasharray="3 7" opacity=".8" />
          <path d="m195 96 74 77 64-14 62 47 74-23 45 67m-266-98 45 67 52 51 56 65m-112-152-5 74 72 43 26 50m131-115 42 39 22 63" fill="none" stroke="#43534a" strokeWidth="1" opacity=".8" />
          <text x="288" y="126" className="map-label">NORTH DAKOTA</text>
          <text x="362" y="179" className="map-label">SOUTH DAKOTA</text>
          <text x="468" y="250" className="map-label">IOWA</text>
          <text x="396" y="327" className="map-label">KANSAS</text>
          <text x="242" y="280" className="map-label">COLORADO</text>
          <text x="568" y="304" className="map-label">MISSOURI</text>
          <text x="599" y="162" className="city-label">MINNEAPOLIS</text>
          <text x="617" y="241" className="city-label">CHICAGO</text>
          <text x="347" y="323" className="city-label">DENVER</text>
          {results.filter((route) => route.id !== active.id).map((route) => (
            <path key={route.id} d={route.path} className="map-route-alt" stroke={routeColor(route)} onClick={() => { onSelect(route.id); setSelectedPoint(null) }} />
          ))}
          <path d={active.path} className="map-route-active" stroke={activeColor} />
          {showWeather && active.checkpoints.map((point, index) => {
            const risk = point.risk
            return (
              <g key={`${active.id}-${point.mile}`} className="checkpoint-marker" onClick={() => setSelectedPoint(selectedPoint === index ? null : index)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedPoint(selectedPoint === index ? null : index) } }} tabIndex="0" role="button" aria-label={`${point.place}: ${risk} weather risk`}>
                <circle cx={point.x} cy={point.y} r="12" className={`heat-ring ${severityColors[risk]}`} />
                <circle cx={point.x} cy={point.y} r="4.3" className={`heat-core ${severityColors[risk]}`} />
              </g>
            )
          })}
          <g className="map-pin start"><circle cx={start.x} cy={start.y} r="10" /><circle cx={start.x} cy={start.y} r="3" /><text x={start.x + 14} y={start.y + 4}>{startLabel}</text></g>
          <g className="map-pin end"><circle cx={end.x} cy={end.y} r="10" /><circle cx={end.x} cy={end.y} r="3" /><text x={end.x + 14} y={end.y + 4}>{endLabel}</text></g>
        </svg>
        <div className="map-scale"><span /> 100 mi</div>
        {checkpoint && (
          <div className="map-tooltip">
            <button onClick={() => setSelectedPoint(null)} aria-label="Close checkpoint details">×</button>
            <div className="tooltip-place">{checkpoint.place}</div>
            <div className="tooltip-sub">Mile {checkpoint.mile} · ETA {checkpointEta.toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })} · +{forecastHour}h</div>
            <RiskBadge risk={checkpoint.risk} />
            <div className="tooltip-weather">{checkpoint.weather.wind} mph wind <span>·</span> {checkpoint.weather.rain.toFixed(2)} in/hr rain <span>·</span> {checkpoint.weather.snow.toFixed(2)} in/hr snow</div>
          </div>
        )}
      </div>
      <div className="map-footer">
        <div className="corridor-caption"><span className="live-dot" /> ROUTE CORRIDOR <span className="caption-divider">/</span> {active.name.toUpperCase()}</div>
        <div className="map-footer-note"><Icon name="pin" size={14} /> {active.checkpoints.length} weather checkpoints · sampled every {interval} mi</div>
      </div>
    </section>
  )
}

import Icon from './Icon.jsx'
import RiskBadge from './RiskBadge.jsx'

export default function ForecastBar({
  forecastStops,
  forecastHour,
  showWeather,
  onForecastHourChange,
  onToggleWeather,
}) {
  return (
    <section className="forecast-panel" id="forecast">
      <div className="forecast-heading">
        <div><div className="section-kicker">WEATHER CORRIDOR</div><h2>Forecast along your route</h2></div>
        <button className={`toggle ${showWeather ? 'on' : ''}`} onClick={onToggleWeather} type="button" aria-pressed={showWeather}><span /> <span>{showWeather ? 'Weather on' : 'Weather off'}</span></button>
      </div>
      <div className="forecast-control">
        <div className="forecast-now"><span className="now-dot" /> ETA</div>
        <input aria-label="Forecast hours ahead" type="range" min="0" max="48" step="1" value={forecastHour} onChange={(event) => onForecastHourChange(Number(event.target.value))} style={{ '--range-progress': `${forecastHour / 48 * 100}%` }} />
        <div className="forecast-time"><b>+{forecastHour}h</b><span>after ETA</span></div>
      </div>
      <div className="forecast-ticks"><span>ETA</span><span>+12 hours</span><span>+24 hours</span><span>+36 hours</span><span>+48 hours</span></div>
      <div className="forecast-weather-row">
        {forecastStops.map((point) => (
          <div className="weather-stop" key={point.mile}>
            <span className={`weather-status ${point.risk.toLowerCase().replace(' ', '-')}`} />
            <div className="weather-stop-place">{point.place}</div>
            <div className="weather-stop-data"><Icon name="wind" size={13} /> {point.weather.wind} <span>mph</span><span className="weather-data-divider">·</span><Icon name="cloud" size={13} /> {point.weather.rain.toFixed(2)}<span>in/hr</span><span className="weather-data-divider">·</span><span title="Snowfall">❄ {point.weather.snow.toFixed(2)}</span></div>
            <RiskBadge risk={point.risk} />
          </div>
        ))}
      </div>
    </section>
  )
}

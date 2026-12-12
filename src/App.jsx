import { useMemo, useRef, useState } from 'react'
import { requestRoutePlan } from './api/routePlanner.js'
import DashboardSidebar from './components/DashboardSidebar.jsx'
import ForecastBar from './components/ForecastBar.jsx'
import Icon from './components/Icon.jsx'
import MapCanvas from './components/MapCanvas.jsx'
import RiskGuide from './components/RiskGuide.jsx'
import RouteOptions from './components/RouteOptions.jsx'
import TripForm from './components/TripForm.jsx'
import { scoreApiRoutes, scoreDemoRoutes } from './utils/riskEngine.js'

function SummaryStrip({ best, hasLiveData }) {
  return (
    <div className="summary-strip">
      <div className="summary-item"><span className="summary-icon green"><Icon name="shield" size={17} /></span><span><small>SAFEST OPTION</small><b>{best.name}</b></span></div>
      <div className="summary-item"><span className="summary-icon blue"><Icon name="route" size={17} /></span><span><small>ROUTE DISTANCE</small><b>{best.miles.toLocaleString()} <i>miles</i></b></span></div>
      <div className="summary-item"><span className="summary-icon amber"><Icon name="clock" size={17} /></span><span><small>EST. DRIVE TIME</small><b>{best.duration.toFixed(1)} <i>hours</i></b></span></div>
      <div className="summary-item summary-alert"><span className="summary-icon violet"><Icon name="wind" size={17} /></span><span><small>SEVERE WEATHER</small><b>{best.severeMiles.toFixed(0)} <i>route miles</i></b></span></div>
      <div className="summary-update"><span className="live-dot" /> {hasLiveData ? 'LIVE CONDITIONS' : 'SAMPLE DATA'}</div>
    </div>
  )
}

export default function App() {
  const [origin, setOrigin] = useState('Chicago, IL')
  const [destination, setDestination] = useState('Denver, CO')
  const [departure, setDeparture] = useState(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
    tomorrow.setMinutes(tomorrow.getMinutes() - tomorrow.getTimezoneOffset())
    return tomorrow.toISOString().slice(0, 16)
  })
  const [weight, setWeight] = useState(28000)
  const [interval, setInterval] = useState(25)
  const [forecastHour, setForecastHour] = useState(0)
  const [activeId, setActiveId] = useState(null)
  const [selectedPoint, setSelectedPoint] = useState(null)
  const [showWeather, setShowWeather] = useState(true)
  const [notice, setNotice] = useState('')
  const [isPlanning, setIsPlanning] = useState(false)
  const [apiRoutes, setApiRoutes] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activeNav, setActiveNav] = useState('planner')
  const routeRequestRef = useRef(null)

  const results = useMemo(() => apiRoutes
    ? scoreApiRoutes(apiRoutes, Number(weight), forecastHour)
    : scoreDemoRoutes(Number(weight), forecastHour, Number(interval), departure),
  [apiRoutes, weight, forecastHour, interval, departure])
  const best = results[0]
  const activeRoute = results.find((route) => route.id === activeId) ?? best
  const forecastStops = [...new Set([
    0,
    Math.round((activeRoute.checkpoints.length - 1) / 3),
    Math.round((activeRoute.checkpoints.length - 1) * 2 / 3),
    activeRoute.checkpoints.length - 1,
  ])].map((index) => activeRoute.checkpoints[index])
  const departureDate = new Date(departure)
  const departureLabel = Number.isNaN(departureDate.getTime())
    ? 'Departure time'
    : departureDate.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

  async function planRoutes(event) {
    event.preventDefault()
    const requestController = new AbortController()
    routeRequestRef.current = requestController
    setIsPlanning(true)
    setNotice('')
    setApiRoutes(null)
    try {
      const payload = await requestRoutePlan({
        origin,
        destination,
        departure,
        loadWeight: weight,
        intervalMiles: interval,
        forecastHour,
        signal: requestController.signal,
      })
      if (requestController.signal.aborted) return
      setApiRoutes(payload.routes)
      setActiveId(null)
      setSelectedPoint(null)
      setNotice(`Live route and forecast data loaded for ${origin} → ${destination}.`)
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      setNotice(`Live route planning failed: ${error instanceof Error ? error.message : 'Unknown API error.'} The sample corridor remains visible.`)
    } finally {
      if (routeRequestRef.current === requestController) {
        routeRequestRef.current = null
        setIsPlanning(false)
      }
    }
  }

  function updateTrip(setter, value) {
    routeRequestRef.current?.abort()
    routeRequestRef.current = null
    setIsPlanning(false)
    setter(value)
    setApiRoutes(null)
    setActiveId(null)
    setNotice('')
  }

  function swapLocations() {
    updateTrip(setOrigin, destination)
    updateTrip(setDestination, origin)
  }

  function selectRoute(routeId) {
    setActiveId(routeId)
    setSelectedPoint(null)
  }

  function changeForecastHour(hour) {
    setForecastHour(hour)
    setSelectedPoint(null)
  }

  function toggleWeather() {
    setShowWeather((visible) => !visible)
  }

  function navigateTo(section) {
    setActiveNav(section)
    setSidebarOpen(false)
  }

  return (
    <div className={`app-shell ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <DashboardSidebar
        apiRoutes={apiRoutes}
        activeNav={activeNav}
        isOpen={sidebarOpen}
        onNavigate={navigateTo}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="main-shell">
        <header className="topbar">
          <button className="mobile-menu" type="button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation" aria-controls="app-navigation" aria-expanded={sidebarOpen}>
            <Icon name="menu" size={19} />
          </button>
          <div className="topbar-context"><span>HAULSAFE</span><i>/</i><strong>ROUTE PLANNER</strong></div>
          <div className="topbar-status"><span className="live-dot" />{apiRoutes ? 'LIVE CONDITIONS' : 'SAMPLE PREVIEW'}</div>
        </header>

        <main className="workspace" id="planner">
        <section className="page-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> YOUR NEXT HAUL, SAFER</div>
            <h1>Plan a smarter <em>route.</em></h1>
            <p>Weather-aware routing that puts your cargo and crew first.</p>
          </div>
          <div className="heading-date"><span className="date-icon"><Icon name="calendar" size={16} /></span><span><small>PLANNING FOR</small><b>{departureLabel}</b></span></div>
        </section>

        <TripForm
          origin={origin}
          destination={destination}
          departure={departure}
          weight={weight}
          isPlanning={isPlanning}
          onOriginChange={(value) => updateTrip(setOrigin, value)}
          onDestinationChange={(value) => updateTrip(setDestination, value)}
          onDepartureChange={(value) => updateTrip(setDeparture, value)}
          onWeightChange={(value) => updateTrip(setWeight, value)}
          onSwap={swapLocations}
          onSubmit={planRoutes}
        />

        {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss" type="button">×</button></div>}

        <SummaryStrip best={best} hasLiveData={Boolean(apiRoutes)} />

        <div className="content-grid">
          <RouteOptions
            results={results}
            best={best}
            activeRoute={activeRoute}
            interval={interval}
            onSelectRoute={selectRoute}
            onIntervalChange={(miles) => updateTrip(setInterval, miles)}
          />
          <div className="map-column">
            <MapCanvas
              results={results}
              activeId={activeRoute.id}
              onSelect={selectRoute}
              forecastHour={forecastHour}
              showWeather={showWeather}
              onToggleWeather={toggleWeather}
              selectedPoint={selectedPoint}
              setSelectedPoint={setSelectedPoint}
              origin={apiRoutes ? origin : 'Chicago, IL'}
              destination={apiRoutes ? destination : 'Denver, CO'}
              interval={interval}
              departure={departure}
            />
            <ForecastBar
              forecastStops={forecastStops}
              forecastHour={forecastHour}
              showWeather={showWeather}
              onForecastHourChange={changeForecastHour}
              onToggleWeather={toggleWeather}
            />
          </div>
        </div>

        <section className="detail-panel">
          <div className="detail-title"><div className="detail-icon"><Icon name="truck" size={18} /></div><div><div className="section-kicker">ACTIVE ROUTE</div><h2>{activeRoute.name} <span>{activeRoute.highway}</span></h2></div></div>
          <div className="detail-stat"><small>DEPARTURE</small><b>{departureLabel}</b></div>
          <div className="detail-stat"><small>ARRIVAL EST.</small><b>{activeRoute.eta}</b></div>
          <div className="detail-stat"><small>LOAD</small><b>{Number(weight).toLocaleString()} lb</b></div>
          <div className="detail-stat"><small>CHECKPOINTS</small><b>{activeRoute.checkpoints.length} <span>· {interval} mi sampling</span></b></div>
          <button className="details-button" onClick={() => document.getElementById('guide')?.scrollIntoView({ behavior: 'smooth' })} type="button">View risk guide <Icon name="arrow" size={14} /></button>
        </section>

        <RiskGuide />

        <footer className="page-footer">
          <span>HAULSAFE <span className="footer-dot">·</span> WEATHER-AWARE ROUTING</span>
          <span>{apiRoutes ? 'OSRM / OpenStreetMap routing · Open-Meteo forecasts. Check advisories and truck restrictions.' : 'Route and weather values shown are sample data for demonstration.'}</span>
          <a href="#planner">Back to top ↑</a>
        </footer>
        </main>
      </div>
    </div>
  )
}

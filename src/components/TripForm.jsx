import Icon from './Icon.jsx'

export default function TripForm({
  origin,
  destination,
  departure,
  weight,
  isPlanning,
  onOriginChange,
  onDestinationChange,
  onDepartureChange,
  onWeightChange,
  onSwap,
  onSubmit,
}) {
  return (
    <form className="trip-form" onSubmit={onSubmit}>
      <div className="field location-field">
        <label htmlFor="origin">ORIGIN</label>
        <div className="input-wrap"><span className="location-dot origin-dot" /><input id="origin" value={origin} onChange={(event) => onOriginChange(event.target.value)} required /><span className="input-hint">A</span></div>
      </div>
      <button type="button" className="swap-button" aria-label="Swap origin and destination" onClick={onSwap}><Icon name="refresh" size={15} /></button>
      <div className="field location-field">
        <label htmlFor="destination">DESTINATION</label>
        <div className="input-wrap"><span className="location-dot destination-dot" /><input id="destination" value={destination} onChange={(event) => onDestinationChange(event.target.value)} required /><span className="input-hint">B</span></div>
      </div>
      <div className="field departure-field">
        <label htmlFor="departure">DEPARTURE</label>
        <div className="input-wrap"><input id="departure" type="datetime-local" value={departure} onChange={(event) => onDepartureChange(event.target.value)} required /></div>
      </div>
      <div className="field weight-field">
        <label htmlFor="weight">LOAD WEIGHT</label>
        <div className="input-wrap"><input id="weight" type="number" min="0" max="200000" step="500" value={weight} onChange={(event) => onWeightChange(event.target.value)} required /><span className="input-suffix">lb</span></div>
      </div>
      <button className="plan-button" type="submit" disabled={isPlanning}><Icon name={isPlanning ? 'refresh' : 'route'} size={17} />{isPlanning ? 'Planning…' : 'Plan routes'}<Icon name="arrow" size={16} /></button>
    </form>
  )
}

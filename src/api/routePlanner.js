export async function requestRoutePlan({
  origin,
  destination,
  departure,
  loadWeight,
  intervalMiles,
  forecastHour,
  signal,
}) {
  let response
  try {
    response = await fetch('/api/route-plan/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin,
        destination,
        departure: new Date(departure).toISOString(),
        load_weight_lb: Number(loadWeight),
        interval_miles: Number(intervalMiles),
        forecast_hour: forecastHour,
      }),
      signal,
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error
    throw new Error('Could not reach the routing API. Check that the Django server is running.')
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    if (!response.ok && response.status >= 500) {
      throw new Error('Django is not responding at 127.0.0.1:8000. Start the backend with `python manage.py runserver 127.0.0.1:8000` from the backend folder.')
    }
    throw new Error('The routing API returned an invalid response.')
  }

  if (!response.ok) {
    throw new Error(payload.error || `Route planning failed (${response.status}).`)
  }
  if (!Array.isArray(payload.routes) || payload.routes.length === 0) {
    throw new Error('The routing service did not return any route options.')
  }
  return payload
}

import { demoRoutes, routeColors } from '../data/demoRoutes.js'

export const severityOrder = { Low: 0, Moderate: 1, High: 2, Severe: 3, 'No travel': 4 }
export const severityColors = {
  Low: 'low',
  Moderate: 'moderate',
  High: 'high',
  Severe: 'severe',
  'No travel': 'no-travel',
}

export function classifyWeather({ wind, rain, snow }, loadWeight) {
  const windRisk = wind >= 55 ? 4 : wind >= 45 ? 3 : wind >= 35 ? 2 : wind >= 25 ? 1 : 0
  const rainRisk = rain > 1 ? 4 : rain >= 0.5 ? 3 : rain >= 0.25 ? 2 : rain >= 0.1 ? 1 : 0
  const snowRisk = snow > 3 ? 4 : snow >= 2 ? 3 : snow >= 1 ? 2 : snow >= 0.5 ? 1 : 0
  let score = Math.max(windRisk, rainRisk, snowRisk)

  if (wind >= 55 || (wind >= 45 && loadWeight > 30000)) score = 4
  else if (wind >= 35 && wind < 45 && loadWeight > 40000) score = Math.max(score, 3)

  return Object.keys(severityOrder).find((level) => severityOrder[level] === score)
}

function getDemoForecast(point, hour) {
  const wave = Math.sin((hour / 48) * Math.PI * 2 + point.mile / 180)
  return {
    wind: Math.max(4, Math.round(point.wind + wave * 7)),
    rain: Math.max(0, Number((point.rain + Math.max(0, wave) * 0.12).toFixed(2))),
    snow: Math.max(0, Number((point.snow + Math.max(0, -wave) * 0.2).toFixed(1))),
  }
}

function sampleDemoRouteAtMile(route, mile, intervalMiles) {
  const first = route.points[0]
  const last = route.points[route.points.length - 1]
  const anchors = [
    { mile: 0, x: 620, y: 249, place: 'Chicago, IL', wind: first.wind, rain: first.rain, snow: first.snow },
    ...route.points,
    { mile: route.miles, x: 380, y: 294, place: 'Denver, CO', wind: last.wind, rain: last.rain, snow: last.snow },
  ]
  const rightIndex = anchors.findIndex((anchor) => anchor.mile >= mile)
  const right = anchors[Math.max(1, rightIndex)]
  const left = anchors[Math.max(0, rightIndex - 1)]
  const progress = (mile - left.mile) / (right.mile - left.mile)
  const nearest = anchors.reduce((closest, anchor) =>
    Math.abs(anchor.mile - mile) < Math.abs(closest.mile - mile) ? anchor : closest,
  )
  const place = Math.abs(nearest.mile - mile) <= intervalMiles * 0.35
    ? nearest.place
    : `Mile ${Math.round(mile)}`

  return {
    x: left.x + (right.x - left.x) * progress,
    y: left.y + (right.y - left.y) * progress,
    place,
    mile: Math.round(mile),
    wind: left.wind + (right.wind - left.wind) * progress,
    rain: left.rain + (right.rain - left.rain) * progress,
    snow: left.snow + (right.snow - left.snow) * progress,
  }
}

function formatEta(departure, duration) {
  const start = new Date(departure)
  if (Number.isNaN(start.getTime())) return 'ETA unavailable'
  start.setMinutes(start.getMinutes() + duration * 60)
  return start.toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })
}

export function scoreDemoRoutes(weight, forecastHour, intervalMiles, departure) {
  return demoRoutes.map((route) => {
    const checkpoints = []
    for (let segmentStart = 0; segmentStart < route.miles; segmentStart += intervalMiles) {
      const segmentDistance = Math.min(intervalMiles, route.miles - segmentStart)
      const point = sampleDemoRouteAtMile(route, segmentStart + segmentDistance / 2, intervalMiles)
      const weather = getDemoForecast(point, forecastHour)
      checkpoints.push({
        ...point,
        distance: segmentDistance,
        weather,
        risk: classifyWeather(weather, weight),
      })
    }
    const severeMiles = checkpoints.reduce(
      (total, point) => total + (severityOrder[point.risk] >= 3 ? point.distance : 0),
      0,
    )
    const highMiles = checkpoints.reduce(
      (total, point) => total + (severityOrder[point.risk] === 2 ? point.distance : 0),
      0,
    )
    const averageRisk =
      checkpoints.reduce((total, point) => total + severityOrder[point.risk] * point.distance, 0) /
      route.miles
    return { ...route, eta: formatEta(departure, route.duration), checkpoints, severeMiles, highMiles, averageRisk }
  }).sort(
    (a, b) =>
      a.severeMiles - b.severeMiles ||
      a.highMiles - b.highMiles ||
      a.averageRisk - b.averageRisk ||
      a.duration - b.duration,
  )
}

export function scoreApiRoutes(apiRoutes, weight, forecastHour) {
  return apiRoutes.map((route, index) => {
    const checkpoints = route.checkpoints.map((point) => {
      const weather = point.weatherForecast?.[forecastHour] ?? point.weather
      return { ...point, weather, risk: classifyWeather(weather, weight) }
    })
    const severeMiles = checkpoints.reduce(
      (total, point) => total + (severityOrder[point.risk] >= 3 ? point.distance_miles : 0),
      0,
    )
    const highMiles = checkpoints.reduce(
      (total, point) => total + (severityOrder[point.risk] === 2 ? point.distance_miles : 0),
      0,
    )
    const averageRisk = checkpoints.reduce(
      (total, point) => total + severityOrder[point.risk] * point.distance_miles,
      0,
    ) / route.miles
    return {
      ...route,
      eta: route.arrival_time
        ? new Date(route.arrival_time).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })
        : route.eta,
      checkpoints,
      color: routeColors[index % routeColors.length],
      severeMiles,
      highMiles,
      averageRisk,
    }
  }).sort(
    (a, b) =>
      a.severeMiles - b.severeMiles ||
      a.highMiles - b.highMiles ||
      a.averageRisk - b.averageRisk ||
      a.duration - b.duration,
  )
}

export function routeColor(route) {
  return route.color || routeColors[Math.max(0, demoRoutes.findIndex((item) => item.id === route.id))]
}

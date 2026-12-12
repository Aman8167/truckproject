from datetime import datetime, timedelta, timezone
from functools import lru_cache
import math
import os
import time

import requests

from .risk_engine import Weather, classify_weather, score_route


GEOCODING_URL = "https://nominatim.openstreetmap.org/search"
ROUTING_URL = "https://router.project-osrm.org/route/v1/driving"
WEATHER_URL = "https://api.open-meteo.com/v1/forecast"
MAX_WEATHER_LOCATIONS = 80
HTTP_TIMEOUT = 25


class RoutePlanError(Exception):
    pass


@lru_cache(maxsize=128)
def geocode(address: str) -> tuple[float, float]:
    headers = {
        "User-Agent": os.environ.get(
            "GEOCODING_USER_AGENT", "HaulSafeRoutePlanner/1.0 (contact: configure-me)"
        )
    }
    try:
        response = requests.get(
            GEOCODING_URL,
            params={"q": address, "format": "jsonv2", "limit": 1},
            headers=headers,
            timeout=HTTP_TIMEOUT,
        )
        response.raise_for_status()
        places = response.json()
    except (requests.RequestException, ValueError) as error:
        raise RoutePlanError(f"Geocoding failed for '{address}': {error}") from error

    if not places:
        raise RoutePlanError(f"Could not find a location for '{address}'.")
    try:
        return float(places[0]["lon"]), float(places[0]["lat"])
    except (KeyError, TypeError, ValueError) as error:
        raise RoutePlanError(f"Geocoding returned an invalid location for '{address}'.") from error


def _route_options(origin: tuple[float, float], destination: tuple[float, float]) -> list[dict]:
    coordinate_pair = (
        f"{origin[0]},{origin[1]};{destination[0]},{destination[1]}"
    )
    try:
        response = requests.get(
            f"{ROUTING_URL}/{coordinate_pair}",
            params={"alternatives": "3", "geometries": "geojson", "overview": "full", "steps": "true"},
            timeout=HTTP_TIMEOUT,
        )
        response.raise_for_status()
        payload = response.json()
    except (requests.RequestException, ValueError) as error:
        raise RoutePlanError(f"Routing service request failed: {error}") from error

    if not isinstance(payload, dict):
        raise RoutePlanError("Routing service returned an invalid response.")
    routes = payload.get("routes")
    if payload.get("code") != "Ok" or not isinstance(routes, list) or not routes:
        raise RoutePlanError(payload.get("message") or "The routing service found no drivable route.")
    if any(not isinstance(route, dict) for route in routes[:3]):
        raise RoutePlanError("Routing service returned an invalid route option.")
    return routes[:3]


def _haversine_miles(left: list[float], right: list[float]) -> float:
    lon1, lat1 = map(math.radians, left)
    lon2, lat2 = map(math.radians, right)
    delta_lat = lat2 - lat1
    delta_lon = lon2 - lon1
    value = (
        math.sin(delta_lat / 2) ** 2
        + math.cos(lat1) * math.cos(lat2) * math.sin(delta_lon / 2) ** 2
    )
    return 3958.7613 * 2 * math.atan2(math.sqrt(value), math.sqrt(1 - value))


def _route_samples(geometry: list[list[float]], interval_miles: int) -> tuple[list[dict], float]:
    if (
        interval_miles not in (10, 25, 50)
        or not isinstance(geometry, list)
        or len(geometry) < 2
        or any(not isinstance(point, (list, tuple)) or len(point) < 2 for point in geometry)
    ):
        raise RoutePlanError("The routing service returned incomplete route geometry.")

    cumulative = [0.0]
    for index in range(1, len(geometry)):
        cumulative.append(cumulative[-1] + _haversine_miles(geometry[index - 1], geometry[index]))
    route_distance = cumulative[-1]
    if route_distance <= 0:
        raise RoutePlanError("The routing service returned a zero-length route.")

    samples = []
    segment_start = 0.0
    while segment_start < route_distance:
        segment_distance = min(interval_miles, route_distance - segment_start)
        target = segment_start + segment_distance / 2
        right_index = next(
            (index for index, distance in enumerate(cumulative) if distance >= target),
            len(cumulative) - 1,
        )
        left_index = max(0, right_index - 1)
        span = cumulative[right_index] - cumulative[left_index]
        progress = (target - cumulative[left_index]) / span if span else 0
        left, right = geometry[left_index], geometry[right_index]
        coordinate = [
            left[0] + (right[0] - left[0]) * progress,
            left[1] + (right[1] - left[1]) * progress,
        ]
        samples.append({
            "mile": round(target, 1),
            "distance_miles": round(segment_distance, 2),
            "coordinate": coordinate,
        })
        segment_start += interval_miles

    return samples, route_distance


def _hour_key(value: datetime) -> str:
    return value.astimezone(timezone.utc).replace(minute=0, second=0, microsecond=0).strftime("%Y-%m-%dT%H:00")


def _fetch_weather(
    samples: list[dict],
    arrival_times: list[datetime],
    forecast_hour: int,
) -> list[list[Weather]]:
    if not samples:
        return []
    now = datetime.now(timezone.utc)
    first_date = min(arrival_times).date()
    last_arrival = max(arrival_times) + timedelta(hours=48)
    last_date = last_arrival.date()
    if min(arrival_times) < now - timedelta(hours=1) or last_arrival > now + timedelta(days=15):
        raise RoutePlanError(
            "Open-Meteo forecasts are available for up to 15 days; this trip and its 48-hour corridor exceed that window."
        )

    results = []
    for start in range(0, len(samples), MAX_WEATHER_LOCATIONS):
        sample_batch = samples[start:start + MAX_WEATHER_LOCATIONS]
        try:
            response = requests.get(
                WEATHER_URL,
                params={
                    "latitude": ",".join(str(sample["coordinate"][1]) for sample in sample_batch),
                    "longitude": ",".join(str(sample["coordinate"][0]) for sample in sample_batch),
                    "hourly": "wind_speed_10m,rain,snowfall",
                    "wind_speed_unit": "kmh",
                    "timezone": "UTC",
                    "start_date": first_date.isoformat(),
                    "end_date": last_date.isoformat(),
                },
                timeout=HTTP_TIMEOUT,
            )
            response.raise_for_status()
            payload = response.json()
        except (requests.RequestException, ValueError) as error:
            raise RoutePlanError(f"Weather forecast request failed: {error}") from error

        locations = payload if isinstance(payload, list) else [payload]
        if len(locations) != len(sample_batch):
            raise RoutePlanError("Weather service returned an incomplete set of checkpoint forecasts.")

        for location, arrival in zip(locations, arrival_times[start:start + len(sample_batch)]):
            if not isinstance(location, dict):
                raise RoutePlanError("Weather service returned an invalid checkpoint forecast.")
            hourly = location.get("hourly", {})
            if not isinstance(hourly, dict):
                raise RoutePlanError("Weather service returned an invalid checkpoint forecast.")
            times = hourly.get("time", [])
            forecasts = []
            for offset in range(49):
                key = _hour_key(arrival + timedelta(hours=offset))
                if key not in times:
                    raise RoutePlanError(
                        f"No hourly forecast is available for a checkpoint arriving at {arrival.isoformat()}."
                    )
                index = times.index(key)
                try:
                    wind = hourly["wind_speed_10m"][index]
                    rain = hourly["rain"][index]
                    snow = hourly["snowfall"][index]
                    if wind is None or rain is None or snow is None:
                        raise ValueError("forecast value is missing")
                    forecasts.append(Weather(
                        wind_mph=float(wind) * 0.621371,
                        rain_in_per_hour=float(rain) / 25.4,
                        snow_in_per_hour=float(snow) * 0.393701,
                    ))
                except (KeyError, IndexError, TypeError, ValueError) as error:
                    raise RoutePlanError("Weather service returned invalid checkpoint conditions.") from error
            results.append(forecasts)

    return results


def _simplify_geometry(geometry: list[list[float]], limit: int = 180) -> list[list[float]]:
    if len(geometry) <= limit:
        return geometry
    step = (len(geometry) - 1) / (limit - 1)
    return [geometry[round(index * step)] for index in range(limit)]


def _format_eta(value: datetime) -> str:
    hour = value.strftime("%I").lstrip("0") or "12"
    return f"{value.strftime('%a')}, {hour}:{value.strftime('%M %p')}"


def _route_summary(option: dict) -> str:
    references = []
    names = []
    for leg in option.get("legs", []):
        if not isinstance(leg, dict):
            continue
        for step in leg.get("steps", []):
            if not isinstance(step, dict):
                continue
            reference = step.get("ref")
            name = step.get("name")
            if isinstance(reference, str) and reference and reference not in references:
                references.append(reference)
            if isinstance(name, str) and name and name not in names:
                names.append(name)
    summary = references[:3] or names[:2]
    return " · ".join(summary) if summary else "OSRM driving route"


def _project_routes(routes: list[dict]) -> None:
    coordinates = [
        point
        for route in routes
        for point in route.pop("geometry")
    ]
    longitudes = [point[0] for point in coordinates]
    latitudes = [point[1] for point in coordinates]
    min_lon, max_lon = min(longitudes), max(longitudes)
    min_lat, max_lat = min(latitudes), max(latitudes)
    lon_span = max(max_lon - min_lon, 0.01)
    lat_span = max(max_lat - min_lat, 0.01)
    map_width, map_height, padding = 800, 440, 65
    width = map_width - padding * 2
    height = map_height - padding * 2
    scale = min(width / lon_span, height / lat_span)
    projected_width, projected_height = lon_span * scale, lat_span * scale
    offset_x = (map_width - projected_width) / 2
    offset_y = (map_height - projected_height) / 2

    def project(coordinate: list[float]) -> tuple[float, float]:
        return (
            round(offset_x + (coordinate[0] - min_lon) * scale, 1),
            round(map_height - offset_y - (coordinate[1] - min_lat) * scale, 1),
        )

    for route in routes:
        points = [project(coordinate) for coordinate in route.pop("map_geometry")]
        route["path"] = "M " + " L ".join(f"{x} {y}" for x, y in points)
        route["startPoint"] = {"x": points[0][0], "y": points[0][1]}
        route["endPoint"] = {"x": points[-1][0], "y": points[-1][1]}
        for checkpoint in route["checkpoints"]:
            checkpoint["x"], checkpoint["y"] = project(checkpoint.pop("coordinate"))


def build_route_plan(
    origin_address: str,
    destination_address: str,
    departure: datetime,
    load_weight_lb: int,
    interval_miles: int,
    forecast_hour: int = 0,
) -> dict:
    origin = geocode(origin_address)
    time.sleep(1)
    destination = geocode(destination_address)
    route_options = _route_options(origin, destination)
    planned_routes = []

    for index, option in enumerate(route_options):
        geometry = option.get("geometry", {}).get("coordinates", [])
        samples, distance_miles = _route_samples(geometry, interval_miles)
        try:
            duration_hours = float(option["duration"]) / 3600
        except (KeyError, TypeError, ValueError) as error:
            raise RoutePlanError("The routing service returned an invalid travel time.") from error
        arrival_times = [
            departure + timedelta(hours=duration_hours * (sample["mile"] / distance_miles))
            for sample in samples
        ]
        weather_forecasts = _fetch_weather(samples, arrival_times, forecast_hour)
        checkpoints = []
        for sample, forecasts, arrival in zip(samples, weather_forecasts, arrival_times):
            weather_payload = [
                {
                    "wind": round(weather.wind_mph, 1),
                    "rain": round(weather.rain_in_per_hour, 3),
                    "snow": round(weather.snow_in_per_hour, 3),
                }
                for weather in forecasts
            ]
            selected_weather = forecasts[forecast_hour]
            checkpoints.append({
                "mile": sample["mile"],
                "distance_miles": sample["distance_miles"],
                "coordinate": sample["coordinate"],
                "place": f"Mile {round(sample['mile'])}",
                "eta": arrival.isoformat(),
                "weather": {
                    "wind": round(selected_weather.wind_mph, 1),
                    "rain": round(selected_weather.rain_in_per_hour, 3),
                    "snow": round(selected_weather.snow_in_per_hour, 3),
                },
                "weatherForecast": weather_payload,
                "risk": classify_weather(selected_weather, load_weight_lb),
            })

        summary = score_route(checkpoints, distance_miles, duration_hours)
        destination_arrival = departure + timedelta(hours=duration_hours)
        planned_routes.append({
            "id": f"route-{index + 1}",
            "name": "Primary route" if index == 0 else f"Alternative {index}",
            "highway": _route_summary(option),
            "miles": round(distance_miles),
            "duration": round(duration_hours, 2),
            "eta": _format_eta(destination_arrival),
            "arrival_time": destination_arrival.isoformat(),
            "severeMiles": summary["severe_miles"],
            "highMiles": summary["high_miles"],
            "averageRisk": summary["average_risk"],
            "checkpoints": checkpoints,
            "geometry": _simplify_geometry(geometry),
            "map_geometry": _simplify_geometry(geometry),
        })

    _project_routes(planned_routes)
    planned_routes.sort(key=lambda route: (
        route["severeMiles"],
        route["highMiles"],
        route["averageRisk"],
        route["duration"],
    ))
    return {
        "routes": planned_routes,
        "recommended_route_id": planned_routes[0]["id"],
        "forecast_hour": forecast_hour,
        "sampling_interval_miles": interval_miles,
    }

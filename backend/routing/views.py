import json
from datetime import datetime, timezone

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from .services import RoutePlanError, build_route_plan


@require_GET
def health(request):
    return JsonResponse({"status": "ok"})


@csrf_exempt
@require_POST
def plan_route(request):
    try:
        payload = json.loads(request.body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        return JsonResponse({"error": "Request body must be valid JSON."}, status=400)
    if not isinstance(payload, dict):
        return JsonResponse({"error": "Request body must be a JSON object."}, status=400)

    origin = payload.get("origin")
    destination = payload.get("destination")
    if not isinstance(origin, str) or not origin.strip():
        return JsonResponse({"error": "Origin is required."}, status=400)
    if not isinstance(destination, str) or not destination.strip():
        return JsonResponse({"error": "Destination is required."}, status=400)
    if len(origin) > 200 or len(destination) > 200:
        return JsonResponse({"error": "Origin and destination must each be 200 characters or fewer."}, status=400)

    try:
        numeric_values = (
            payload.get("load_weight_lb"),
            payload.get("interval_miles"),
            payload.get("forecast_hour", 0),
        )
        if any(isinstance(value, bool) for value in numeric_values):
            raise ValueError("Boolean is not a numeric trip value.")
        load_weight, interval, forecast_hour = (int(value) for value in numeric_values)
        if any(float(value) != parsed for value, parsed in zip(numeric_values, (load_weight, interval, forecast_hour))):
            raise ValueError("Trip values must be whole numbers.")
    except (TypeError, ValueError):
        return JsonResponse({"error": "Load weight, sampling interval and forecast hour must be whole numbers."}, status=400)
    if load_weight < 0 or load_weight > 200000:
        return JsonResponse({"error": "Load weight must be between 0 and 200,000 lb."}, status=400)
    if interval not in (10, 25, 50):
        return JsonResponse({"error": "Sampling interval must be 10, 25 or 50 miles."}, status=400)
    if not 0 <= forecast_hour <= 48:
        return JsonResponse({"error": "Forecast hour must be between 0 and 48."}, status=400)

    try:
        departure = datetime.fromisoformat(str(payload.get("departure", "")).replace("Z", "+00:00"))
    except ValueError:
        return JsonResponse({"error": "Departure must be a valid ISO-8601 date and time."}, status=400)
    if departure.tzinfo is None:
        departure = departure.replace(tzinfo=timezone.utc)
    departure = departure.astimezone(timezone.utc)

    try:
        result = build_route_plan(
            origin.strip(),
            destination.strip(),
            departure,
            load_weight,
            interval,
            forecast_hour,
        )
    except RoutePlanError as error:
        return JsonResponse({"error": str(error)}, status=502)
    return JsonResponse(result)

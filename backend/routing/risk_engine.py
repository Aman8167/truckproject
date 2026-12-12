from dataclasses import dataclass


RISK_LEVELS = ("Low", "Moderate", "High", "Severe", "No travel")
RISK_SCORES = {level: score for score, level in enumerate(RISK_LEVELS)}


@dataclass(frozen=True)
class Weather:
    wind_mph: float
    rain_in_per_hour: float
    snow_in_per_hour: float


def classify_weather(weather: Weather, load_weight_lb: int) -> str:
    wind_risk = (
        4 if weather.wind_mph >= 55 else
        3 if weather.wind_mph >= 45 else
        2 if weather.wind_mph >= 35 else
        1 if weather.wind_mph >= 25 else 0
    )
    rain_risk = (
        4 if weather.rain_in_per_hour > 1 else
        3 if weather.rain_in_per_hour >= 0.5 else
        2 if weather.rain_in_per_hour >= 0.25 else
        1 if weather.rain_in_per_hour >= 0.1 else 0
    )
    snow_risk = (
        4 if weather.snow_in_per_hour > 3 else
        3 if weather.snow_in_per_hour >= 2 else
        2 if weather.snow_in_per_hour >= 1 else
        1 if weather.snow_in_per_hour >= 0.5 else 0
    )
    score = max(wind_risk, rain_risk, snow_risk)

    if weather.wind_mph >= 55 or (weather.wind_mph >= 45 and load_weight_lb > 30000):
        score = 4
    elif 35 <= weather.wind_mph < 45 and load_weight_lb > 40000:
        score = max(score, 3)

    return RISK_LEVELS[score]


def score_route(checkpoints: list[dict], distance_miles: float, duration_hours: float) -> dict:
    severe_miles = sum(
        checkpoint["distance_miles"]
        for checkpoint in checkpoints
        if RISK_SCORES[checkpoint["risk"]] >= RISK_SCORES["Severe"]
    )
    high_miles = sum(
        checkpoint["distance_miles"]
        for checkpoint in checkpoints
        if checkpoint["risk"] == "High"
    )
    weighted_risk = sum(
        RISK_SCORES[checkpoint["risk"]] * checkpoint["distance_miles"]
        for checkpoint in checkpoints
    )
    return {
        "severe_miles": round(severe_miles, 1),
        "high_miles": round(high_miles, 1),
        "average_risk": round(weighted_risk / distance_miles, 2) if distance_miles else 0,
        "duration_hours": duration_hours,
    }


def recommendation_key(route: dict) -> tuple[float, float, float, float]:
    return (
        route["severe_miles"],
        route["high_miles"],
        route["average_risk"],
        route["duration_hours"],
    )

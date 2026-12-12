from django.test import SimpleTestCase

from .risk_engine import Weather, classify_weather, recommendation_key, score_route


class RiskClassificationTests(SimpleTestCase):
    def test_wind_thresholds_and_load_overrides(self):
        self.assertEqual(classify_weather(Weather(24.9, 0, 0), 50000), "Low")
        self.assertEqual(classify_weather(Weather(25, 0, 0), 10000), "Moderate")
        self.assertEqual(classify_weather(Weather(35, 0, 0), 40000), "High")
        self.assertEqual(classify_weather(Weather(35, 0, 0), 40001), "Severe")
        self.assertEqual(classify_weather(Weather(45, 0, 0), 30000), "Severe")
        self.assertEqual(classify_weather(Weather(45, 0, 0), 30001), "No travel")
        self.assertEqual(classify_weather(Weather(55, 0, 0), 0), "No travel")

    def test_rain_and_snow_boundaries(self):
        self.assertEqual(classify_weather(Weather(0, 0.1, 0), 0), "Moderate")
        self.assertEqual(classify_weather(Weather(0, 0.25, 0), 0), "High")
        self.assertEqual(classify_weather(Weather(0, 0.5, 0), 0), "Severe")
        self.assertEqual(classify_weather(Weather(0, 1.01, 0), 0), "No travel")
        self.assertEqual(classify_weather(Weather(0, 0, 0.5), 0), "Moderate")
        self.assertEqual(classify_weather(Weather(0, 0, 1), 0), "High")
        self.assertEqual(classify_weather(Weather(0, 0, 2), 0), "Severe")
        self.assertEqual(classify_weather(Weather(0, 0, 3.01), 0), "No travel")

    def test_route_score_and_recommendation_order(self):
        route = score_route(
            [
                {"risk": "Severe", "distance_miles": 10},
                {"risk": "Moderate", "distance_miles": 90},
            ],
            100,
            2,
        )
        self.assertEqual(route["severe_miles"], 10)
        self.assertEqual(route["average_risk"], 0.4)
        safer = {"severe_miles": 0, "high_miles": 40, "average_risk": 1.2, "duration_hours": 3}
        quicker = {"severe_miles": 0, "high_miles": 50, "average_risk": 0.5, "duration_hours": 2}
        self.assertLess(recommendation_key(safer), recommendation_key(quicker))

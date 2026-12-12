from django.urls import path

from .views import health, plan_route


urlpatterns = [
    path("health/", health, name="health"),
    path("route-plan/", plan_route, name="route-plan"),
]

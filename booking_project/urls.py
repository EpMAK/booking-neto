"""Маршруты проекта и подключение REST API."""

from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from workshops.views import BookingViewSet, RegisterView, WorkshopViewSet, login

router = DefaultRouter()
router.register("workshops", WorkshopViewSet, basename="workshop")
router.register("bookings", BookingViewSet, basename="booking")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/register/", RegisterView.as_view(), name="register"),
    path("api/auth/login/", login, name="login"),
    path("api/", include(router.urls)),
]

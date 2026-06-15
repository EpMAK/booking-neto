"""Конфигурация Django-приложения workshops."""

from django.apps import AppConfig


class WorkshopsConfig(AppConfig):
    """Регистрация приложения мастер-классов."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "workshops"

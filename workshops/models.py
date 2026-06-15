"""Модели пользователей, мастер-классов и бронирований."""

from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Пользователь системы с прикладной ролью."""

    class Role(models.TextChoices):
        USER = "user", "Пользователь"
        ADMIN = "admin", "Администратор"

    role = models.CharField(max_length=16, choices=Role.choices, default=Role.USER)

    @property
    def is_admin_role(self):
        """Проверяет право пользователя управлять мастер-классами."""

        return self.role == self.Role.ADMIN or self.is_staff or self.is_superuser


class Workshop(models.Model):
    """Мастер-класс, доступный для бронирования."""

    title = models.CharField(max_length=200)
    description = models.TextField()
    starts_at = models.DateTimeField()
    capacity = models.PositiveIntegerField()
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="created_workshops",
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["starts_at", "id"]

    def __str__(self):
        return self.title


class Booking(models.Model):
    """Бронирование пользователя на конкретный мастер-класс."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    workshop = models.ForeignKey(
        Workshop,
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "workshop"],
                name="unique_user_workshop_booking",
            )
        ]

    def __str__(self):
        return f"{self.user} -> {self.workshop}"

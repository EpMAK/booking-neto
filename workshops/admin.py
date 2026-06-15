"""Настройки отображения моделей в административной панели Django."""

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import Booking, User, Workshop


@admin.register(User)
class AppUserAdmin(UserAdmin):
    """Админка пользователя с управлением прикладной ролью."""

    fieldsets = UserAdmin.fieldsets + (("Роль", {"fields": ("role",)}),)
    add_fieldsets = UserAdmin.add_fieldsets + (("Роль", {"fields": ("role",)}),)
    list_display = ("username", "email", "role", "is_staff", "is_superuser")
    list_filter = ("role", "is_staff", "is_superuser", "is_active")


@admin.register(Workshop)
class WorkshopAdmin(admin.ModelAdmin):
    """Админка мастер-классов."""

    list_display = ("title", "starts_at", "capacity", "created_by")
    list_filter = ("starts_at",)
    search_fields = ("title", "description")


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    """Админка бронирований."""

    list_display = ("user", "workshop", "created_at")
    list_filter = ("created_at",)
    search_fields = ("user__username", "workshop__title")
    autocomplete_fields = ("user", "workshop")

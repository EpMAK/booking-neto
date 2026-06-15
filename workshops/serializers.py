"""Сериализаторы API и бизнес-валидация входящих данных."""

from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.db.models import Count
from django.utils import timezone
from rest_framework import serializers

from .models import Booking, Workshop

User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):
    """Создает обычного пользователя через публичную регистрацию."""

    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ["id", "username", "email", "password"]
        read_only_fields = ["id"]

    def create(self, validated_data):
        """Создает пользователя с ролью по умолчанию без доступа админа."""

        return User.objects.create_user(
            username=validated_data["username"],
            email=validated_data.get("email", ""),
            password=validated_data["password"],
            role=User.Role.USER,
        )


class UserSerializer(serializers.ModelSerializer):
    """Безопасное представление пользователя без пароля и служебных полей."""

    class Meta:
        model = User
        fields = ["id", "username", "email", "role"]
        read_only_fields = fields


class WorkshopSerializer(serializers.ModelSerializer):
    """Представление мастер-класса со свободными местами."""

    available_seats = serializers.IntegerField(read_only=True)
    created_by = UserSerializer(read_only=True)

    class Meta:
        model = Workshop
        fields = [
            "id",
            "title",
            "description",
            "starts_at",
            "capacity",
            "available_seats",
            "created_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "available_seats",
            "created_by",
            "created_at",
            "updated_at",
        ]

    def validate_capacity(self, value):
        """Не дает создать мастер-класс без доступных мест."""

        if value < 1:
            raise serializers.ValidationError("Вместимость должна быть не меньше 1.")
        return value


class BookingWorkshopSerializer(serializers.ModelSerializer):
    """Краткие данные мастер-класса внутри ответа бронирования."""

    class Meta:
        model = Workshop
        fields = ["id", "title", "description", "starts_at", "capacity"]
        read_only_fields = fields


class BookingSerializer(serializers.ModelSerializer):
    """Создает бронь и возвращает ее с вложенным мастер-классом."""

    workshop = BookingWorkshopSerializer(read_only=True)
    workshop_id = serializers.PrimaryKeyRelatedField(
        queryset=Workshop.objects.all(),
        source="workshop",
        write_only=True,
    )

    class Meta:
        model = Booking
        fields = ["id", "workshop", "workshop_id", "created_at"]
        read_only_fields = ["id", "workshop", "created_at"]

    def validate_workshop(self, workshop):
        """Запрещает бронирование мастер-классов в прошлом."""

        if workshop.starts_at <= timezone.now():
            raise serializers.ValidationError(
                "Нельзя забронировать мастер-класс, который уже начался."
            )
        return workshop

    def validate(self, attrs):
        """Проверяет вместимость до попытки создания записи."""

        workshop = attrs["workshop"]
        booked_count = Booking.objects.filter(workshop=workshop).count()
        if booked_count >= workshop.capacity:
            raise serializers.ValidationError(
                {"workshop_id": "На мастер-класс нет свободных мест."}
            )
        return attrs

    def create(self, validated_data):
        """Создает бронь внутри транзакции и защищает от гонок по местам."""

        user = self.context["request"].user
        try:
            with transaction.atomic():
                workshop = (
                    Workshop.objects.select_for_update()
                    .annotate(booked_count=Count("bookings"))
                    .get(pk=validated_data["workshop"].pk)
                )
                if workshop.booked_count >= workshop.capacity:
                    raise serializers.ValidationError(
                        {"workshop_id": "На мастер-класс нет свободных мест."}
                    )
                validated_data["workshop"] = workshop
                return Booking.objects.create(user=user, **validated_data)
        except IntegrityError as exc:
            raise serializers.ValidationError(
                {"workshop_id": "Вы уже забронировали этот мастер-класс."}
            ) from exc

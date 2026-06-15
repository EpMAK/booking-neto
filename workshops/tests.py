from datetime import timedelta

from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Booking, Workshop

User = get_user_model()


class WorkshopBookingApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="user", password="password123")
        self.admin = User.objects.create_user(
            username="admin",
            password="password123",
            role=User.Role.ADMIN,
        )
        self.workshop = Workshop.objects.create(
            title="Django REST",
            description="Создание API",
            starts_at=timezone.now() + timedelta(days=1),
            capacity=1,
            created_by=self.admin,
        )

    def test_public_can_list_workshops(self):
        response = self.client.get(reverse("workshop-list"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data[0]["title"], "Django REST")
        self.assertNotIn("password", response.data[0]["created_by"])

    def test_regular_user_cannot_create_workshop(self):
        self.client.force_authenticate(self.user)

        response = self.client.post(
            reverse("workshop-list"),
            {
                "title": "Forbidden",
                "description": "Недоступно",
                "starts_at": (timezone.now() + timedelta(days=2)).isoformat(),
                "capacity": 10,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_create_workshop(self):
        self.client.force_authenticate(self.admin)

        response = self.client.post(
            reverse("workshop-list"),
            {
                "title": "Architecture",
                "description": "Проектирование сервисов",
                "starts_at": (timezone.now() + timedelta(days=2)).isoformat(),
                "capacity": 10,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["created_by"]["username"], "admin")

    def test_user_can_create_booking_once(self):
        self.client.force_authenticate(self.user)

        response = self.client.post(
            reverse("booking-list"),
            {"workshop_id": self.workshop.id},
            format="json",
        )
        duplicate_response = self.client.post(
            reverse("booking-list"),
            {"workshop_id": self.workshop.id},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(duplicate_response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Booking.objects.count(), 1)

    def test_capacity_is_enforced(self):
        Booking.objects.create(user=self.admin, workshop=self.workshop)
        self.client.force_authenticate(self.user)

        response = self.client.post(
            reverse("booking-list"),
            {"workshop_id": self.workshop.id},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_user_only_sees_own_bookings(self):
        Booking.objects.create(user=self.admin, workshop=self.workshop)
        self.client.force_authenticate(self.user)

        response = self.client.get(reverse("booking-list"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [])

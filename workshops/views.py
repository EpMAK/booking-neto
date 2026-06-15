"""ViewSet-классы REST API для регистрации, входа и CRUD-операций."""

from django.db.models import Count, F
from rest_framework import generics, status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.authtoken.views import ObtainAuthToken
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import Booking, Workshop
from .permissions import IsAdminRoleOrReadOnly, IsOwner
from .serializers import (
    BookingSerializer,
    RegisterSerializer,
    UserSerializer,
    WorkshopSerializer,
)


class RegisterView(generics.CreateAPIView):
    """Публичная регистрация с немедленной выдачей токена."""

    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {"token": token.key, "user": UserSerializer(user).data},
            status=status.HTTP_201_CREATED,
        )


class LoginView(ObtainAuthToken):
    """Вход по логину и паролю с возвратом token auth."""

    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = self.serializer_class(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"token": token.key, "user": UserSerializer(user).data})


login = LoginView.as_view()


class WorkshopViewSet(viewsets.ModelViewSet):
    """CRUD мастер-классов с публичным чтением и записью для админа."""

    serializer_class = WorkshopSerializer
    permission_classes = [IsAdminRoleOrReadOnly]

    def get_queryset(self):
        """Возвращает мастер-классы без N+1 и с количеством свободных мест."""

        return (
            Workshop.objects.select_related("created_by")
            .annotate(booked_count=Count("bookings"))
            .annotate(available_seats=F("capacity") - F("booked_count"))
        )

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class BookingViewSet(viewsets.ModelViewSet):
    """API собственных бронирований текущего пользователя."""

    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated, IsOwner]
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        """Ограничивает выборку бронированиями текущего пользователя."""

        return (
            Booking.objects.filter(user=self.request.user)
            .select_related("workshop", "user")
            .order_by("-created_at", "id")
        )

    def perform_create(self, serializer):
        serializer.save()

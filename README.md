# Система бронирования мастер-классов

Backend API для управления бронированием мастер-классов. Проект реализован на Django и Django REST Framework, использует token-аутентификацию, SQLite и доступ по ролям.

## Возможности

- Регистрация пользователя и вход с выдачей токена.
- Публичный просмотр списка и деталей мастер-классов.
- CRUD мастер-классов только для пользователя с ролью администратора.
- Создание, просмотр и отмена собственных бронирований для авторизованного пользователя.
- Запрет повторной брони одного мастер-класса одним пользователем.
- Проверка вместимости мастер-класса.
- Запрет бронирования мастер-классов, которые уже начались.
- Оптимизация запросов через `select_related` и аннотацию количества свободных мест.

## Быстрый запуск

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

API будет доступно по адресу `http://127.0.0.1:8000/api/`.

## Запуск через Docker

Проект можно развернуть без локальной установки Python-зависимостей:

```bash
docker compose up --build
```

При запуске контейнер автоматически применяет миграции. API будет доступно по адресу `http://127.0.0.1:8000/api/`.

Чтобы создать суперпользователя внутри контейнера:

```bash
docker compose run --rm web python manage.py createsuperuser
```

## Роль администратора

Публичная регистрация всегда создает пользователя с ролью `user`. Чтобы пользователь мог управлять мастер-классами, задайте ему роль `admin` через Django admin или shell.

```bash
python manage.py shell
```

```python
from workshops.models import User
u = User.objects.get(username="admin")
u.role = User.Role.ADMIN
u.is_staff = True
u.save()
```

## API

| Метод | Путь | Доступ | Назначение |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register/` | Публичный | Регистрация пользователя и получение токена |
| `POST` | `/api/auth/login/` | Публичный | Вход и получение токена |
| `GET` | `/api/workshops/` | Публичный | Список мастер-классов |
| `GET` | `/api/workshops/{id}/` | Публичный | Детали мастер-класса |
| `POST` | `/api/workshops/` | Роль администратора | Создание мастер-класса |
| `PUT/PATCH` | `/api/workshops/{id}/` | Роль администратора | Обновление мастер-класса |
| `DELETE` | `/api/workshops/{id}/` | Роль администратора | Удаление мастер-класса |
| `GET` | `/api/bookings/` | Авторизованный пользователь | Список своих бронирований |
| `POST` | `/api/bookings/` | Авторизованный пользователь | Бронирование мастер-класса |
| `DELETE` | `/api/bookings/{id}/` | Владелец бронирования | Отмена своего бронирования |

Для авторизованных запросов передавайте токен:

```http
Authorization: Token <token>
```

## Примеры запросов

Регистрация:

```json
{
  "username": "student",
  "email": "student@example.com",
  "password": "password123"
}
```

Создание мастер-класса:

```json
{
  "title": "Django REST Framework",
  "description": "Создание REST API на Django.",
  "starts_at": "2026-07-01T10:00:00+05:00",
  "capacity": 20
}
```

Создание бронирования:

```json
{
  "workshop_id": 1
}
```

## Тесты

```bash
python manage.py test
```

## Postman

Импортируйте коллекцию `postman/Workshop Booking System.postman_collection.json`. Установите переменную коллекции `base_url` в адрес вашего сервера. Запросы регистрации и входа автоматически сохраняют полученный токен в переменную `token`.

#!/bin/sh
set -e

# Перед запуском контейнера применяем миграции, чтобы база была готова к API.
mkdir -p /app/data
python manage.py migrate --noinput

exec "$@"

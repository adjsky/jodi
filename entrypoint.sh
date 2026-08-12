#!/bin/sh

set -e

php api/artisan config:cache --quiet
php api/artisan jodi:setup --no-keygen --no-seed
php api/artisan migrate --force --quiet

exec "$@"

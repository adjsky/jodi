ARG PHP_VERSION=8.4.26
ARG NODE_VERSION=26.10.0

###################################################################
# Stage 1: Base                                                   #
###################################################################

FROM dunglas/frankenphp:php${PHP_VERSION}-alpine AS base

RUN install-php-extensions \
    pcntl \
    bcmath \
    intl \
    zip \
    gd \
    pdo_pgsql

RUN apk add --no-cache multirun

WORKDIR /var/www/jodi

ENV APP_ENV=production
ENV APP_DEBUG=false

###################################################################
# Stage 2: Install dependencies                                   #
###################################################################

FROM node:${NODE_VERSION}-alpine AS node
FROM base AS builder

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/npm

RUN ln -s /usr/local/lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm && \
    ln -s /usr/local/lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx

COPY api/composer.json api/composer.lock ./api/

RUN composer install \
    --working-dir=api \
    --optimize-autoloader \
    --no-dev \
    --no-scripts

COPY package.json package-lock.json ./
COPY client/package.json ./client/
COPY capacitor/local-notifications/package.json ./capacitor/local-notifications/
COPY capacitor/virtual-keyboard/package.json ./capacitor/virtual-keyboard/
COPY patches/ ./patches/

RUN npm ci

COPY . .

RUN BUILD_PLATFORM=web npm run build --workspace=client

###################################################################
# Stage 3: Runtime                                                #
###################################################################

FROM base AS runtime

ARG USER=jodi

RUN adduser -D ${USER}

RUN chown -R ${USER}:${USER} /config/caddy /data/caddy
RUN chown ${USER}:${USER} /var/www/jodi

COPY --chown=${USER}:${USER} --from=builder /var/www/jodi/api/vendor ./api/vendor
COPY --chown=${USER}:${USER} --from=builder /var/www/jodi/client/build ./client
COPY --chown=${USER}:${USER} api/ ./api

USER ${USER}

RUN php api/artisan event:cache && \
    php api/artisan route:cache && \
    php api/artisan view:cache && \
    php api/artisan data:cache-structures

COPY Caddyfile ./Caddyfile
COPY entrypoint.sh ./entrypoint.sh

ENTRYPOINT ["./entrypoint.sh"]

CMD [ \
    "multirun", \
    "frankenphp run", \
    "php api/artisan queue:work --tries=3 --timeout=60 --backoff=30", \
    "php api/artisan schedule:work --quiet" \
]

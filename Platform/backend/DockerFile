
FROM dunglas/frankenphp:1-php8.4-bookworm

WORKDIR /app

# Install PHP extensions required by Laravel and PostgreSQL
RUN install-php-extensions \
    pdo_pgsql \
    intl \
    zip \
    bcmath \
    pcntl \
    opcache

# Install Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Copy Composer dependency definitions first for better build caching
COPY composer.json composer.lock ./

# Install production dependencies
RUN composer install \
    --no-dev \
    --no-interaction \
    --prefer-dist \
    --no-autoloader \
    --no-scripts

# Copy application source
COPY . .

# Generate optimized autoloader and discover Laravel packages
RUN composer dump-autoload --no-dev --optimize \
    && mkdir -p storage/framework/cache \
                storage/framework/sessions \
                storage/framework/views \
                storage/logs \
                bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache

# FrankenPHP server configuration
COPY docker/Caddyfile /etc/frankenphp/Caddyfile

EXPOSE 80

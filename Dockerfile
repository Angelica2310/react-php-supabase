FROM php:8.3-apache

# Install PostgreSQL PDO driver
RUN apt-get update && apt-get install -y libpq-dev \
  && docker-php-ext-install pdo pdo_pgsql \
  && rm -rf /var/lib/apt/lists/*

# Apache should listen on Cloud Run's PORT
ENV PORT=8080
RUN sed -i "s/Listen 80/Listen \${PORT}/" /etc/apache2/ports.conf \
  && sed -i "s/:80/:\\${PORT}/" /etc/apache2/sites-available/000-default.conf

# Copy API code
COPY . /var/www/html/

# 1. Start from the official image that already has Apache + PHP 8.3
FROM php:8.3-apache

# 2. Install the PHP extension that lets PHP talk to MySQL
RUN docker-php-ext-install pdo_mysql

# 3. Copy our application into Apache's web folder
COPY src/ /var/www/html/

# 4. Apache listens on port 80 inside the container
EXPOSE 80
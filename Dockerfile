FROM node:22-bookworm-slim

# Установка OpenSSL для Prisma
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Установка зависимостей
COPY package*.json ./
RUN npm ci

# Копирование проекта
COPY . .

# Генерация Prisma Client
RUN npx prisma generate --schema=./schema.prisma

# Сборка NestJS
RUN npm run build

# Запуск от непривилегированного пользователя
USER node

EXPOSE 3000

CMD ["sh", "-c", "npx prisma db push --schema=./schema.prisma && node dist/main"]
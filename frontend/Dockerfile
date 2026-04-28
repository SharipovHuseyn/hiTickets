# Этап 1: Сборка приложения
FROM node:22-alpine AS builder

# Устанавливаем рабочую директорию
WORKDIR /app

# Копируем файлы package.json и package-lock.json
# Это делается в первую очередь для оптимизации кэширования слоев Docker
COPY package*.json pnpm-lock.yaml ./

# Активируем corepack для управления версией pnpm
RUN corepack enable

# Устанавливаем зависимости с помощью npm ci для воспроизводимости сборок
RUN pnpm install --frozen-lockfile

# Копируем остальные файлы исходного кода
COPY . .

# Переменные окружения, необходимые при сборке ($env/static/public)
ARG PUBLIC_YANDEX_MAP_KEY
ARG PUBLIC_WORKSPACE_ROOT_PATH
ENV PUBLIC_YANDEX_MAP_KEY=$PUBLIC_YANDEX_MAP_KEY
ENV PUBLIC_WORKSPACE_ROOT_PATH=$PUBLIC_WORKSPACE_ROOT_PATH

# Выполняем сборку SvelteKit-приложения
RUN pnpm run build

# Удаляем devDependencies, чтобы уменьшить размер node_modules
RUN pnpm prune --prod

# Этап 2: Финальный образ для запуска
FROM node:22-alpine

# Устанавливаем рабочую директорию
WORKDIR /app

# Устанавливаем переменную окружения для Node.js
ENV NODE_ENV=production

# Создаем системную группу и пользователя с фиксированными ID
# Использование --system создает пользователя без домашней директории и пароля
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 sveltejs

# Переключаемся на созданного пользователя для всех последующих команд
USER sveltejs

# Копируем файлы, устанавливая правильного владельца
# Это критически важно, чтобы у пользователя sveltejs были права на чтение/выполнение
COPY --from=builder --chown=sveltejs:nodejs /app/build ./build
COPY --from=builder --chown=sveltejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=sveltejs:nodejs /app/package.json ./

# Указываем порт, на котором будет работать приложение
EXPOSE 5000

# Команда для запуска сервера при старте контейнера
CMD [ "node", "build" ]
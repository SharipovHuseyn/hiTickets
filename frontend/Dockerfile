# Этап 1: Сборка приложения
FROM node:22-alpine AS builder

# Устанавливаем рабочую директорию
WORKDIR /app

# Копируем файлы package.json и package-lock.json
# Это делается в первую очередь для оптимизации кэширования слоев Docker
COPY package*.json ./

# Устанавливаем зависимости с помощью npm ci для воспроизводимости сборок
RUN npm ci

# Копируем остальные файлы исходного кода
COPY . .

# Выполняем сборку SvelteKit-приложения
RUN npm run build

# Удаляем devDependencies, чтобы уменьшить размер node_modules
RUN npm prune --production

# Этап 2: Финальный образ для запуска
FROM node:22-alpine

# В финальном этапе, перед командами COPY

# Создаем системную группу и пользователя с фиксированными ID
# Использование --system создает пользователя без домашней директории и пароля
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 sveltejs

# Переключаемся на созданного пользователя для всех последующих команд
USER sveltejs

# Устанавливаем рабочую директорию
WORKDIR /app

# Копируем файлы, устанавливая правильного владельца
# Это критически важно, чтобы у пользователя sveltejs были права на чтение/выполнение
COPY --from=builder --chown=sveltejs:nodejs /app/build ./build
COPY --from=builder --chown=sveltejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=sveltejs:nodejs /app/package.json ./

# Указываем порт, на котором будет работать приложение
EXPOSE 5000

# Устанавливаем переменную окружения для Node.js
ENV NODE_ENV=production

# Команда для запуска сервера при старте контейнера
CMD [ "node", "build" ]
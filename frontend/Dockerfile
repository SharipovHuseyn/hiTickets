FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY cms/package.json ./cms/package.json
COPY frontend/package.json ./frontend/package.json
COPY packages/payload-types/package.json ./packages/payload-types/package.json
RUN pnpm install --frozen-lockfile --filter ./frontend...

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm --filter ./frontend build

FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 sveltejs

COPY --from=builder --chown=sveltejs:nodejs /app/frontend/build ./build
COPY --from=builder --chown=sveltejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=sveltejs:nodejs /app/frontend/package.json ./package.json

USER sveltejs

EXPOSE 5000

CMD ["node", "build"]
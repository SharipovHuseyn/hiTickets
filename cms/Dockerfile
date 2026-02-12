FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY cms/package.json ./cms/package.json
COPY frontend/package.json ./frontend/package.json
COPY packages/payload-types/package.json ./packages/payload-types/package.json
RUN pnpm install --frozen-lockfile --filter ./cms...

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN NODE_OPTIONS="--no-deprecation --max-old-space-size=8000" pnpm --filter ./cms exec next build

FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/cms/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/cms/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/cms/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]

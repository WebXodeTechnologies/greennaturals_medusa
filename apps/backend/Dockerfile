FROM node:22-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat python3 make g++

FROM base AS deps
COPY package.json package-lock.json .npmrc turbo.json ./
COPY apps/backend/package.json ./apps/backend/package.json
COPY apps/storefront/package.json ./apps/storefront/package.json
RUN npm ci

FROM base AS builder
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
WORKDIR /app/apps/backend
RUN npx medusa build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache libc6-compat

COPY --from=builder /app/apps/backend/.medusa/server ./
# Install production dependencies for the built server output if .medusa/server does not bundle them
RUN if [ -f package.json ]; then npm ci --omit=dev --no-audit --no-fund; fi

EXPOSE 9000
CMD ["sh", "-c", "npx medusa db:migrate && node .medusa/server/index.js || npm run start"]
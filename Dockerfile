# HISAARA — production image. Three stages share one base image/arch so the
# better-sqlite3 native binding built in `deps` is guaranteed to match the
# `runner` stage, regardless of which architecture `docker build` itself runs
# on (Next's standalone output tracer can otherwise ship the wrong-arch
# prebuild when cross-building, so we overwrite it explicitly below).
FROM node:22-bookworm-slim AS deps
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS builder
WORKDIR /app
COPY . .
RUN npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV HISAARA_DATA_DIR=/app/data

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
# Overwrite with the native binding actually built for this image's platform.
COPY --from=deps /app/node_modules/better-sqlite3 ./node_modules/better-sqlite3

RUN mkdir -p /app/data

EXPOSE 3000
CMD ["node", "server.js"]

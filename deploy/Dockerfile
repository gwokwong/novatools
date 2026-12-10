# syntax=docker/dockerfile:1
FROM golang:1.26-bookworm AS api
WORKDIR /app/server
ARG GOPROXY=https://goproxy.cn,direct
ENV GOPROXY=$GOPROXY
COPY server/go.mod server/go.sum ./
RUN go mod download
COPY server/ ./
RUN CGO_ENABLED=0 go build -trimpath -o /app/novatools-api ./cmd/api

FROM node:22-bookworm-slim AS web
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.17.1 --activate
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY src ./src
COPY public ./public
COPY next.config.ts tsconfig.json ./
# These public values are embedded in the browser bundle; credentials are
# supplied only at runtime through Compose's env_file.
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_SUPPORT_EMAIL
ARG GOOGLE_SITE_VERIFICATION=""
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_SUPPORT_EMAIL=$NEXT_PUBLIC_SUPPORT_EMAIL \
    GOOGLE_SITE_VERIFICATION=$GOOGLE_SITE_VERIFICATION \
    GO_API_URL=http://127.0.0.1:8080 \
    NEXT_TELEMETRY_DISABLED=1
RUN pnpm exec next build

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /app/data && chown node:node /app/data
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=web --chown=node:node /app/.next ./.next
COPY --from=web --chown=node:node /app/node_modules ./node_modules
COPY --from=web --chown=node:node /app/public ./public
COPY --from=web --chown=node:node /app/package.json /app/next.config.ts ./
COPY --chown=node:node scripts ./scripts
COPY --from=api --chown=node:node /app/novatools-api ./build/novatools-api
USER node
EXPOSE 3000
CMD ["node", "scripts/run.mjs", "--production"]

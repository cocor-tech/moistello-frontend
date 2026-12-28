FROM node:22-bookworm-slim AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps --no-audit --no-fund

COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_APP_URL=https://moistello.com
ENV NEXT_PUBLIC_PASSKEY_RP_ID=moistello.com
ENV NEXT_PUBLIC_PASSKEY_EXPECTED_ORIGIN=https://moistello.com
ENV NEXT_PUBLIC_STELLAR_NETWORK=testnet

RUN npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV MOISTELLO_SUBSCRIBERS_FILE=/var/lib/moistello/subscribers.jsonl

RUN groupadd --system --gid 1001 nodejs \
    && useradd --system --uid 1001 --gid nodejs nextjs \
    && mkdir -p /var/lib/moistello \
    && chown nextjs:nodejs /var/lib/moistello

COPY --from=builder --chown=nextjs:nodejs /app ./

USER nextjs
EXPOSE 3000

CMD ["./node_modules/.bin/next", "start", "-H", "0.0.0.0", "-p", "3000"]

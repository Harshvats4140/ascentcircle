FROM node:24-alpine AS base
WORKDIR /app

ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY server.js cluster.js worker.js cache.js compression.js ./
COPY lib ./lib
COPY public ./public

# Run as non-root user for defense in depth
USER node

EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1

CMD ["node", "cluster.js"]

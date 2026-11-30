# Build context is the REPOSITORY ROOT (see docker-compose.yml), because the
# gateway uses ../backend, ../libs and ../frontend.
FROM node:20-alpine

WORKDIR /app

# 1) install dependencies (cached unless package files change)
COPY backend/package*.json ./backend/
RUN cd backend && npm ci --omit=dev

COPY gateway/package*.json ./gateway/
RUN cd gateway && npm ci --omit=dev

# 2) copy source
COPY backend ./backend
COPY libs ./libs
COPY frontend ./frontend
COPY gateway ./gateway

# 3) uploads folder (mounted as a volume by docker-compose)
RUN mkdir -p /app/uploads && chown -R node:node /app/uploads

ENV NODE_ENV=production
ENV PORT=7000

WORKDIR /app/gateway
USER node
EXPOSE 7000

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://localhost:7000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]

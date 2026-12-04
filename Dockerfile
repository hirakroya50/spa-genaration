# SPA builder: Safi Chat + backend API on :3000, SAFI root template Vite preview on :5173
FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends curl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY backend/package.json backend/package-lock.json ./backend/
COPY safi-chat/package.json safi-chat/package-lock.json ./safi-chat/
COPY safi-root-template/template/package.json safi-root-template/template/package-lock.json ./safi-root-template/template/

RUN npm ci --prefix backend \
  && npm ci --prefix safi-chat \
  && npm ci --prefix safi-root-template/template

COPY backend ./backend
COPY safi-chat ./safi-chat
COPY safi-root-template ./safi-root-template
COPY workspace ./workspace
COPY scripts/docker-entrypoint.sh ./scripts/docker-entrypoint.sh

RUN npm run build --prefix safi-chat \
  && chmod +x ./scripts/docker-entrypoint.sh

EXPOSE 3000 5173

ENTRYPOINT ["./scripts/docker-entrypoint.sh"]
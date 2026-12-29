FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1 TZ=America/Lima
WORKDIR /srv/app
RUN chown node:node /srv/app && mkdir /data && chown node:node /data
USER node
COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node prisma ./prisma
RUN export DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build DIRECT_URL=postgresql://build:build@127.0.0.1:5432/build && npm ci && npm run db:generate
COPY --chown=node:node . .
RUN DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build DIRECT_URL=postgresql://build:build@127.0.0.1:5432/build npm run build
ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm","start"]

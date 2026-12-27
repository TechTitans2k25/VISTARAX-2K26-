FROM node:24-bookworm-slim
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/* && mkdir /data && chown node:node /data /app
COPY --chown=node:node package*.json ./
COPY --chown=node:node prisma ./prisma
USER node
RUN npm ci --legacy-peer-deps
COPY --chown=node:node . .
RUN npm run build
EXPOSE 3000
ENV NODE_ENV=production PORT=3000
CMD ["npm","start"]

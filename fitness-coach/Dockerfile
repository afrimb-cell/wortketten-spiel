# Fitness Coach – Container für beliebige Hoster (Render, Fly.io, Railway, eigener Server)
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server ./server
COPY public ./public
COPY config ./config
# Datenbank in einem Volume ablegen, damit sie Neustarts übersteht
ENV DB_FILE=/data/fitness.db PORT=3000
RUN mkdir -p /data && chown node:node /data
VOLUME /data
EXPOSE 3000
USER node
CMD ["node", "--disable-warning=ExperimentalWarning", "server/index.js"]

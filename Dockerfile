# Один образ и для локального запуска (docker compose), и для прода на Railway.
FROM node:22-alpine

ENV NODE_ENV=production \
    PORT=5173 \
    DATA_DIR=/data

WORKDIR /app

# зависимости отдельным слоем — пересобираются, только если поменялся package*.json
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY server ./server
COPY public ./public

# каталог и фото (если не задан S3_BUCKET). Папка принадлежит пользователю node,
# поэтому новый docker volume на /data тоже будет доступен ему на запись.
# Инструкции VOLUME здесь нет намеренно: Railway её не принимает (у него свои Volume),
# а локально том pf-data подключает docker-compose.yml.
RUN mkdir -p /data && chown node:node /data

USER node
EXPOSE 5173

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server/index.js"]

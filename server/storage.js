'use strict';
// Хранилище каталога и фото.
//  • S3 (Railway Bucket или любой S3-совместимый): если задан S3_BUCKET — и products.json, и фото лежат в бакете.
//  • Диск: иначе всё пишется в DATA_DIR (на Railway — подключённый Volume, например /data).
const fs = require('node:fs/promises');
const fss = require('node:fs');
const path = require('node:path');

const CATALOG_KEY = 'catalog/products.json';
const IMG_PREFIX = 'uploads/';
const TYPES = { jpg: 'image/jpeg', webp: 'image/webp', png: 'image/png' };
const KEY_RE = /^[a-z0-9-]+\.(jpg|webp|png)$/;

function s3Storage() {
  const { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
  const Bucket = process.env.S3_BUCKET;
  const client = new S3Client({
    region: process.env.S3_REGION || 'auto',
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === '1',
    credentials: process.env.S3_ACCESS_KEY_ID
      ? { accessKeyId: process.env.S3_ACCESS_KEY_ID, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY }
      : undefined,
  });
  const notFound = (e) => e.name === 'NoSuchKey' || (e.$metadata && e.$metadata.httpStatusCode === 404);
  return {
    kind: `s3 (${Bucket})`,
    async readCatalog() {
      try {
        const r = await client.send(new GetObjectCommand({ Bucket, Key: CATALOG_KEY }));
        return JSON.parse(await r.Body.transformToString('utf8'));
      } catch (e) { if (notFound(e)) return null; throw e; }
    },
    async writeCatalog(data) {
      await client.send(new PutObjectCommand({ Bucket, Key: CATALOG_KEY, Body: JSON.stringify(data), ContentType: 'application/json' }));
    },
    async putImage(key, buf) {
      await client.send(new PutObjectCommand({ Bucket, Key: IMG_PREFIX + key, Body: buf, ContentType: TYPES[key.split('.').pop()] }));
    },
    async deleteImage(key) {
      await client.send(new DeleteObjectCommand({ Bucket, Key: IMG_PREFIX + key }));
    },
    // бакет приватный — фото отдаём через сервер, с долгим кешем (имена файлов уникальные)
    async sendImage(key, res) {
      try {
        const r = await client.send(new GetObjectCommand({ Bucket, Key: IMG_PREFIX + key }));
        res.set({ 'Content-Type': TYPES[key.split('.').pop()], 'Cache-Control': 'public, max-age=31536000, immutable' });
        if (r.ContentLength) res.set('Content-Length', String(r.ContentLength));
        r.Body.pipe(res);
      } catch (e) { if (notFound(e)) res.sendStatus(404); else throw e; }
    },
  };
}

function diskStorage() {
  const dir = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
  const file = path.join(dir, 'products.json');
  const imgDir = path.join(dir, 'uploads');
  try {
    fss.mkdirSync(imgDir, { recursive: true });
    fss.accessSync(dir, fss.constants.W_OK);
  } catch (e) {
    console.error(`Нет доступа на запись в ${dir}: ${e.message}`);
    console.error('На Railway с подключённым Volume задайте переменную RAILWAY_RUN_UID=0 (Volume монтируется от root).');
    process.exit(1);
  }
  return {
    kind: `disk (${dir})`,
    async readCatalog() {
      try { return JSON.parse(await fs.readFile(file, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
    },
    async writeCatalog(data) {
      const tmp = file + '.tmp';
      await fs.writeFile(tmp, JSON.stringify(data));
      await fs.rename(tmp, file);                                     // атомарно: файл не бывает «наполовину записан»
    },
    async putImage(key, buf) { await fs.writeFile(path.join(imgDir, key), buf); },
    async deleteImage(key) { await fs.rm(path.join(imgDir, key), { force: true }); },
    async sendImage(key, res) {
      const p = path.join(imgDir, key);
      if (!fss.existsSync(p)) return res.sendStatus(404);
      res.set('Cache-Control', 'public, max-age=31536000, immutable');
      res.sendFile(p);
    },
  };
}

const storage = process.env.S3_BUCKET ? s3Storage() : diskStorage();
storage.KEY_RE = KEY_RE;
storage.TYPES = TYPES;
module.exports = storage;

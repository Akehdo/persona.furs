'use strict';
const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const storage = require('./storage');
const catalog = require('./catalog');
const auth = require('./auth');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);                                   // Railway стоит перед нами прокси: нужен для req.ip и req.secure

app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' });
  next();
});

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const json = express.json({ limit: '2mb' });

/* ---------- публичное ---------- */
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.get('/api/products', (req, res) => {
  res.set('Cache-Control', 'no-cache');                      // браузер каждый раз сверяет ETag — правки из админки видны сразу
  res.json({ products: catalog.visible() });
});
app.get('/uploads/:key', wrap(async (req, res) => {
  if (!storage.KEY_RE.test(req.params.key)) return res.sendStatus(404);
  await storage.sendImage(req.params.key, res);
}));

/* ---------- вход ---------- */
app.post('/api/login', json, auth.login);
app.post('/api/logout', auth.logout);
app.get('/api/session', auth.session);

/* ---------- админка (только после входа) ---------- */
const admin = express.Router();
admin.use(auth.require);
admin.get('/products', (req, res) => res.json({ products: catalog.all() }));
admin.post('/products', json, wrap(async (req, res) => res.status(201).json(await catalog.create(req.body))));
admin.put('/products/:id', json, wrap(async (req, res) => {
  const p = await catalog.update(req.params.id, req.body);
  p ? res.json(p) : res.status(404).json({ error: 'Товар не найден' });
}));
admin.delete('/products/:id', wrap(async (req, res) => res.json({ deleted: await catalog.remove([req.params.id]) })));
admin.post('/products/delete', json, wrap(async (req, res) => res.json({ deleted: await catalog.remove(req.body.ids || []) })));
admin.post('/products/bulk', express.json({ limit: '10mb' }), wrap(async (req, res) => {
  if (!Array.isArray(req.body.rows)) return res.status(400).json({ error: 'Нет строк для импорта' });
  res.json(await catalog.bulk(req.body.rows.slice(0, 5000)));
}));
// фото приходит «как есть» (админка заранее уменьшает его до 1600 px)
const SIGS = { jpg: [0xff, 0xd8, 0xff], png: [0x89, 0x50, 0x4e, 0x47], webp: [0x52, 0x49, 0x46, 0x46] };
admin.post('/upload', express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '12mb' }), wrap(async (req, res) => {
  const buf = req.body;
  const ext = Buffer.isBuffer(buf) && Object.keys(SIGS).find((k) => SIGS[k].every((b, i) => buf[i] === b));
  if (!ext || (ext === 'webp' && buf.toString('latin1', 8, 12) !== 'WEBP')) return res.status(400).json({ error: 'Нужна картинка JPG, PNG или WebP' });
  const key = `${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  await storage.putImage(key, buf);
  res.status(201).json({ url: '/uploads/' + key });
}));
// фото, загруженные в форму, но не попавшие в товар (отмена, перекадрирование): удаляются, только если на них никто не ссылается
admin.post('/uploads/discard', json, wrap(async (req, res) => {
  const urls = (Array.isArray(req.body.urls) ? req.body.urls : [])
    .filter((u) => typeof u === 'string' && u.startsWith('/uploads/') && storage.KEY_RE.test(u.slice('/uploads/'.length)));
  await catalog.dropUnused(urls.slice(0, 100));
  res.json({ ok: true });
}));
app.use('/api/admin', admin);

/* ---------- статика: сайт и админка ---------- */
const pub = path.join(__dirname, '..', 'public');
app.use('/admin', (req, res, next) => { res.set({ 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-cache' }); next(); });
app.use(express.static(pub, { index: 'index.html', maxAge: '1h', setHeaders: (res, p) => { if (/\.(html|js|css)$/.test(p)) res.set('Cache-Control', 'no-cache'); } }));

app.use('/api', (req, res) => res.status(404).json({ error: 'Не найдено' }));
app.use((err, req, res, next) => {                           // eslint-disable-line no-unused-vars
  if (err instanceof catalog.BadInput) return res.status(400).json({ error: err.message });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Файл слишком большой' });
  console.error(err);
  res.status(500).json({ error: 'Ошибка сервера' });
});

const PORT = process.env.PORT || 5173;
catalog.load().then((state) => {
  const server = app.listen(PORT, () => {
    console.log(`PERSONA FURS: http://localhost:${PORT}  (админка: /admin)`);
    console.log(`Хранилище: ${storage.kind}; каталог: ${state}, товаров: ${catalog.all().length}`);
    if (!auth.enabled) console.warn('ADMIN_PASSWORD не задан — вход в админку выключен');
    if (!process.env.SESSION_SECRET) console.warn('SESSION_SECRET не задан — после перезапуска придётся войти заново');
  });
  // docker stop / деплой на Railway шлют SIGTERM: перестаём принимать запросы и дописываем каталог
  let stopping = false;
  const stop = async (sig) => {
    if (stopping) return;
    stopping = true;
    console.log(`${sig}: останавливаюсь…`);
    server.close();
    setTimeout(() => process.exit(0), 8000).unref();
    try { await catalog.flush(); } catch (e) { console.error('Не удалось дописать каталог:', e); }
    process.exit(0);
  };
  process.on('SIGTERM', () => stop('SIGTERM'));
  process.on('SIGINT', () => stop('SIGINT'));
}).catch((e) => {
  console.error('Не удалось загрузить каталог:', e);
  process.exit(1);
});

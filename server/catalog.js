'use strict';
// Каталог: проверка полей товара, хранение в памяти + запись в хранилище.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const storage = require('./storage');

// цвета берём из public/config.js, чтобы список был один на сайт и сервер
const BRAND = (() => {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'public', 'config.js'), 'utf8'), ctx);
  return ctx.window.BRAND;
})();
const COLORS = BRAND.colors || {};

class BadInput extends Error { constructor(m) { super(m); this.status = 400; } }

const str = (v, max = 200) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
// описание: в отличие от str сохраняет переносы строк (абзацы), но не больше одной пустой строки подряд
const DESC_MAX = 2000;
const text = (v, max = DESC_MAX) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ')
  .replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
// «1 150 000 ₸», «1150000», «1150000,00» → 1150000; пусто → null
function num(v, field) {
  if (v === null || v === undefined || String(v).trim() === '') return null;
  const n = Number(String(v).replace(/[\s ₸]/g, '').replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) throw new BadInput(`${field}: «${v}» — не число`);
  return Math.round(n);
}
const bool = (v) => v === true || /^(1|да|yes|true|\+)$/i.test(String(v ?? '').trim());
const IMG_RE = /^(\/uploads\/[a-z0-9-]+\.(jpg|webp|png)|img\/products\/[\w.-]+\.(jpg|jpeg|webp|png))$/;

// Приводит товар к единому виду. Зачёркнутая цена остаётся, только если старая цена БОЛЬШЕ новой.
function normalize(input, prev = {}) {
  const p = { ...prev, ...input };
  const out = {
    id: prev.id,
    sku: str(p.sku, 40),
    name: str(p.name),
    nameKz: str(p.nameKz),
    nameEn: str(p.nameEn),
    desc: text(p.desc),
    descKz: text(p.descKz),
    descEn: text(p.descEn),
    type: str(p.type, 60),
    fur: str(p.fur, 60),
    trim: str(p.trim, 60),
    collar: str(p.collar, 60),
    color: str(p.color, 60),
    colorHex: null,
    length: num(p.length, 'Длина'),
    price: num(p.price, 'Цена'),
    oldPrice: num(p.oldPrice, 'Старая цена'),
    discount: 0,
    isNew: bool(p.isNew),
    hidden: bool(p.hidden),
    popularity: Math.max(0, Math.min(100, num(p.popularity, 'Приоритет') ?? 50)),
    images: (Array.isArray(p.images) ? p.images : []).map(String).filter((u) => IMG_RE.test(u)).slice(0, 12),
    updatedAt: new Date().toISOString(),
  };
  if (!out.sku) throw new BadInput('Не указан артикул');
  if (!out.name) throw new BadInput(`Артикул ${out.sku}: не указано название`);
  if (!out.price) throw new BadInput(`Артикул ${out.sku}: не указана цена`);
  if (out.oldPrice && out.oldPrice > out.price) out.discount = Math.round((1 - out.price / out.oldPrice) * 100);
  else out.oldPrice = null;
  out.colorHex = COLORS[out.color] || (/^#[0-9a-f]{6}$/i.test(p.colorHex || '') ? p.colorHex : null);
  return out;
}

let products = [];
let queue = Promise.resolve();
// записи идут строго по очереди, чтобы два сохранения не затёрли друг друга
const save = () => (queue = queue.then(() => storage.writeCatalog({ version: 1, products })));

async function load() {
  const data = await storage.readCatalog();
  if (data) { products = data.products || []; return 'loaded'; }
  if (process.env.SEED_DEMO === '0') { products = []; return 'empty'; }
  products = require('./demo-seed')(COLORS).map((p) => ({ ...normalize(p), id: p.id }));
  await save();
  return 'seeded';
}

const nextId = () => products.reduce((m, p) => Math.max(m, p.id), 0) + 1;
const bySku = (sku) => products.find((p) => p.sku.toLowerCase() === String(sku).trim().toLowerCase());
const byId = (id) => products.find((p) => p.id === Number(id));

// фото, на которые больше не ссылается ни один товар, удаляем из хранилища
async function dropUnused(urls) {
  const used = new Set(products.flatMap((p) => p.images));
  for (const u of urls) {
    if (used.has(u) || !u.startsWith('/uploads/')) continue;
    try { await storage.deleteImage(u.slice('/uploads/'.length)); } catch (e) { console.warn('Не удалось удалить фото', u, e.message); }
  }
}

module.exports = {
  BadInput,
  load,
  flush: () => queue,                       // дождаться незаконченных записей (при остановке сервера)
  dropUnused,
  all: () => products,
  visible: () => products.filter((p) => !p.hidden),
  async create(input) {
    const p = normalize(input);
    if (bySku(p.sku)) throw new BadInput(`Артикул ${p.sku} уже есть в каталоге`);
    p.id = nextId();
    products.push(p);
    await save();
    return p;
  },
  async update(id, input) {
    const prev = byId(id);
    if (!prev) return null;
    const p = normalize(input, prev);
    const clash = bySku(p.sku);
    if (clash && clash.id !== prev.id) throw new BadInput(`Артикул ${p.sku} уже есть в каталоге`);
    products[products.indexOf(prev)] = p;
    await save();
    await dropUnused(prev.images.filter((u) => !p.images.includes(u)));
    return p;
  },
  async remove(ids) {
    const set = new Set(ids.map(Number));
    const gone = products.filter((p) => set.has(p.id));
    products = products.filter((p) => !set.has(p.id));
    await save();
    await dropUnused(gone.flatMap((p) => p.images));
    return gone.length;
  },
  // импорт таблицы: строки сопоставляются по артикулу — есть такой → обновить, нет → добавить
  async bulk(rows) {
    const res = { created: 0, updated: 0, errors: [] };
    rows.forEach((row, i) => {
      try {
        const prev = row.sku && bySku(row.sku);
        if (prev) {
          // пустые ячейки не затирают то, что уже заполнено (кроме старой цены — её можно убрать)
          const patch = Object.fromEntries(Object.entries(row).filter(([k, v]) => k === 'oldPrice' || (v !== '' && v != null)));
          products[products.indexOf(prev)] = normalize(patch, prev);
          res.updated++;
        } else {
          const p = normalize(row);
          p.id = nextId();
          products.push(p);
          res.created++;
        }
      } catch (e) {
        if (!(e instanceof BadInput)) throw e;
        res.errors.push(`Строка ${i + 2}: ${e.message}`);
      }
    });
    if (res.created || res.updated) await save();
    return res;
  },
};

'use strict';
// Статическая сборка для Netlify (демо без сервера): кладёт каталог в public/catalog.json,
// netlify.toml отдаёт его по адресу /api/products. Админка на Netlify не работает — она живёт на Railway.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'public', 'config.js'), 'utf8'), ctx);
const COLORS = ctx.window.BRAND.colors || {};

const products = require(path.join(root, 'server', 'demo-seed.js'))(COLORS).map((p) => {
  const oldPrice = p.oldPrice > p.price ? p.oldPrice : null;   // то же правило, что на сервере
  return { ...p, oldPrice, discount: oldPrice ? Math.round((1 - p.price / oldPrice) * 100) : 0 };
});
fs.writeFileSync(path.join(root, 'public', 'catalog.json'), JSON.stringify({ products }));
console.log(`public/catalog.json: ${products.length} товаров`);

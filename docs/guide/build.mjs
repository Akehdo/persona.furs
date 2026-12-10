// Сборка PDF-инструкции для салона.
//   node docs/guide/build.mjs shots   — снять скриншоты админки и сайта (нужен запущенный сайт: docker compose up)
//   node docs/guide/build.mjs pdf     — собрать docs/PERSONA-FURS-instrukciya-adminka.pdf из guide.html
//   node docs/guide/build.mjs         — и то, и другое
// Работает через установленный Google Chrome (DevTools Protocol), без дополнительных пакетов.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const IMG = path.join(HERE, 'img');
const OUT = path.join(ROOT, 'docs', 'PERSONA-FURS-instrukciya-adminka.pdf');
const SITE = process.env.SITE_URL || 'http://localhost:5173';
const CHROME = process.env.CHROME || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((p) => fs.existsSync(p));
const mode = process.argv[2] || 'all';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- Chrome + DevTools Protocol ---------- */
async function startChrome() {
  if (!CHROME) throw new Error('Не найден Chrome/Edge — укажите путь в переменной CHROME');
  const port = 9300 + Math.floor(Math.random() * 500);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-guide-'));
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  let page;
  for (let i = 0; i < 50 && !page; i++) {
    await sleep(200);
    try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); } catch { /* ещё стартует */ }
  }
  if (!page) throw new Error('Chrome не запустился');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const stop = () => { ws.close(); proc.kill(); setTimeout(() => fs.rmSync(profile, { recursive: true, force: true }), 1500); };
  return { send, stop };
}

function cdpHelpers(send) {
  const js = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false });
  const go = async (url) => {
    await send('Page.navigate', { url });
    for (let i = 0; i < 100; i++) { await sleep(100); if (await js('return document.readyState') === 'complete') break; }
    await js('await document.fonts.ready; await new Promise(r => setTimeout(r, 400));');
  };
  // снимок области элемента (с полями pad) в img/<name>.jpg
  const shot = async (name, selector, pad = 0) => {
    const r = await js(`const el = document.querySelector(${JSON.stringify(selector)}); if (!el) throw new Error('нет элемента ${selector}');
      const b = el.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height };`);
    const clip = { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: r.w + pad * 2, height: r.h + pad * 2, scale: 1 };
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90, clip, captureBeyondViewport: true });
    fs.writeFileSync(path.join(IMG, name + '.jpg'), Buffer.from(data, 'base64'));
    console.log('  img/' + name + '.jpg');
  };
  // снимок видимой части окна
  const screen = async (name) => {
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    fs.writeFileSync(path.join(IMG, name + '.jpg'), Buffer.from(data, 'base64'));
    console.log('  img/' + name + '.jpg');
  };
  return { js, size, go, shot, screen };
}

/* ---------- скриншоты ---------- */
async function shots() {
  fs.mkdirSync(IMG, { recursive: true });
  const env = Object.fromEntries(fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
  const { send, stop } = await startChrome();
  const { js, size, go, shot, screen } = cdpHelpers(send);
  try {
    await send('Page.enable'); await send('Network.enable');
    // 1. вход — до авторизации
    await size(1100, 700);
    await go(SITE + '/admin/');
    await shot('01-login', '.login__box', 24);

    // авторизация: cookie из ответа сервера (пароль — из локального .env)
    const r = await fetch(SITE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ login: env.ADMIN_LOGIN || 'admin', password: env.ADMIN_PASSWORD }) });
    if (!r.ok) throw new Error('Не удалось войти: проверьте ADMIN_PASSWORD в .env');
    const [name, value] = r.headers.get('set-cookie').split(';')[0].split('=');
    await send('Network.setCookie', { name, value, url: SITE });

    // 2. список товаров
    await size(1100, 760);
    await go(SITE + '/admin/');
    await screen('02-list');

    // 3. массовые действия
    await js(`[...document.querySelectorAll('[data-sel]')].slice(0, 2).forEach((c) => c.click()); await new Promise(r => setTimeout(r, 200));`);
    await screen('03-bulk');
    await js(`document.querySelector('#bulkClear').click()`);

    // 4. форма товара со скидкой
    await size(1100, 1500);
    await go(SITE + '/admin/');
    await js(`const row = [...document.querySelectorAll('.row[data-id]')].find((r) => r.querySelector('.old')); row.querySelector('.r-name').click(); await new Promise(r => setTimeout(r, 400));`);
    await shot('04-form', '#editDlg');
    await shot('05-price-sale', '.prices', 6);
    // 5. цена без зачёркивания: старая меньше новой
    await js(`const f = document.querySelector('#editForm'); f.elements.namedItem('oldPrice').value = '150 000'; f.elements.namedItem('oldPrice').dispatchEvent(new Event('input', { bubbles: true }));`);
    await shot('06-price-nosale', '.prices', 6);
    // 6. список со «своим» значением
    await js(`const s = document.querySelector('[data-pick="color"]'); s.value = '__custom'; s.dispatchEvent(new Event('change', { bubbles: true }));
      document.querySelector('#editForm').elements.namedItem('color').value = 'Изумрудный';`);
    await shot('07-custom', '.grid3', 6);
    await js(`document.querySelector('#editDlg').close()`);                    // без сохранения

    // 7. новый товар: фото и окно кадра
    await size(1100, 1100);
    await go(SITE + '/admin/');
    await js(`
      const sleep = (ms) => new Promise(r => setTimeout(r, ms));
      const load = async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; };
      const file = async (w, h, draw, name) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); await draw(x); const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); return new File([b], name, { type: 'image/jpeg' }); };
      const drop = (f) => { const dt = new DataTransfer(); dt.items.add(f); document.querySelector('#dropZone').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); };
      document.querySelector('#addBtn').click(); await sleep(200);
      for (const n of ['mink-hood', 'mink-black', 'mink-brown']) {   // уже 3:4 — загрузятся без окна
        const im = await load('/img/products/' + n + '.jpg');
        drop(await file(900, 1200, (x) => x.drawImage(im, 0, 0, 900, 1200), n + '.jpg')); await sleep(900);
      }
      await sleep(800);`);
    await shot('08-photos', '.photos', 6);
    await js(`
      const sleep = (ms) => new Promise(r => setTimeout(r, ms));
      const i = new Image(); i.src = '/img/products/fox-jacket.jpg'; await i.decode();
      const c = document.createElement('canvas'); c.width = 1800; c.height = 1200; const x = c.getContext('2d');
      x.fillStyle = '#ddd6cc'; x.fillRect(0, 0, 1800, 1200); x.drawImage(i, 600, 0, 900, 1200);    // «горизонтальное» фото
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .92));
      const dt = new DataTransfer(); dt.items.add(new File([b], 'wide.jpg', { type: 'image/jpeg' }));
      document.querySelector('#dropZone').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
      await sleep(700);`);
    await shot('09-crop', '#cropDlg');
    await js(`document.querySelector('#cropFit').click(); await new Promise(r => setTimeout(r, 200));`);
    await shot('10-crop-fit', '.crop__stage', 4);
    await js(`document.querySelector('#cropSkip').click(); await new Promise(r => setTimeout(r, 200));
      while (document.querySelector('#photos .ph--loading')) await new Promise(r => setTimeout(r, 200));
      document.querySelector('#editDlg').close(); await new Promise(r => setTimeout(r, 1500));`);   // закрытие формы удаляет загруженные фото

    // 8. сайт: карточки со скидкой и без
    await size(1200, 1000);
    await send('Network.deleteCookies', { name, url: SITE });
    await go(SITE + '/');
    await js(`try { localStorage.setItem('cookieOk', 'true'); } catch {} document.querySelector('#cookie').hidden = true;
      document.querySelector('#sortSelect').value = 'disc-asc'; document.querySelector('#sortSelect').dispatchEvent(new Event('change'));
      await new Promise(r => setTimeout(r, 300));
      const cards = [...document.querySelectorAll('#grid .card')];
      const a = cards.find((c) => !c.querySelector('.card__old')), b = cards.find((c) => c.querySelector('.card__old'));
      const box = document.createElement('div'); box.id = 'pair'; box.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:24px;width:560px;padding:16px;background:#fff';
      box.append(a.cloneNode(true), b.cloneNode(true)); document.body.prepend(box); window.scrollTo(0, 0);
      await Promise.all([...box.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));`);
    await shot('11-site-cards', '#pair');
  } finally { stop(); }
}

/* ---------- PDF ---------- */
async function pdf() {
  const { send, stop } = await startChrome();
  const { go } = cdpHelpers(send);
  try {
    await send('Page.enable');
    await go(pathToFileURL(path.join(HERE, 'guide.html')).href);
    const { data } = await send('Page.printToPDF', {
      printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate: '<div style="width:100%;font:8px Arial,sans-serif;color:#8a847c;padding:0 16mm;display:flex;justify-content:space-between"><span>PERSONA FURS · инструкция по админке</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
    });
    fs.writeFileSync(OUT, Buffer.from(data, 'base64'));
    console.log('PDF:', path.relative(ROOT, OUT));
  } finally { stop(); }
}

if (mode === 'shots' || mode === 'all') { console.log('Скриншоты…'); await shots(); }
if (mode === 'pdf' || mode === 'all') await pdf();

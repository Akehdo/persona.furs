(function () {
  'use strict';
  const B = window.BRAND || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => Math.round(n).toLocaleString('ru-RU') + ' ' + (B.currency || '₸');
  const digits = (v) => { const d = String(v ?? '').replace(/\D/g, ''); return d ? Number(d) : null; };
  const src = (u) => (u.startsWith('/') ? u : '/' + u);

  /* ---------- запросы ---------- */
  async function api(url, { json, body, method, headers } = {}) {
    const r = await fetch(url, {
      method: method || (json !== undefined || body ? 'POST' : 'GET'),
      credentials: 'same-origin',
      headers: { 'X-Admin': '1', ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : body,
    });
    let data = null;
    try { data = await r.json(); } catch { /* пустой ответ */ }
    if (r.status === 401 && url !== '/api/login') { showLogin(); throw new Error('Сессия закончилась — войдите снова'); }
    if (!r.ok) throw new Error((data && data.error) || `Ошибка ${r.status}`);
    return data;
  }
  let toastTimer;
  function toast(msg, err) {
    const el = $('#toast');
    el.textContent = msg; el.className = 'toast' + (err ? ' toast--err' : ''); el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => (el.hidden = true), err ? 5000 : 2500);
  }
  const fail = (e) => toast(e.message || String(e), true);

  /* ---------- вход ---------- */
  function showLogin(note) {
    $('#appView').hidden = true; $('#loginView').hidden = false;
    if (note) $('#loginNote').textContent = note;
    setTimeout(() => $('#loginForm [name=login]').focus(), 30);
  }
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), btn = $('button', e.target);
    $('#loginErr').hidden = true; btn.disabled = true;
    try {
      await api('/api/login', { json: { login: f.get('login'), password: f.get('password') } });
      e.target.reset(); await start();
    } catch (err) { $('#loginErr').textContent = err.message; $('#loginErr').hidden = false; }
    btn.disabled = false;
  });
  $('#logoutBtn').addEventListener('click', async () => { await api('/api/logout', { json: {} }).catch(() => {}); showLogin('Вы вышли из админки'); });

  /* ---------- список ---------- */
  let products = [], filter = 'all', q = '';
  const selected = new Set();
  const FILTERS = { all: () => true, sale: (p) => p.oldPrice > p.price, new: (p) => p.isNew, hidden: (p) => p.hidden };

  async function start() {
    const data = await api('/api/admin/products');
    products = data.products;
    $('#loginView').hidden = true; $('#appView').hidden = false;
    fillLists(); render();
  }
  function visibleList() {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter(FILTERS[filter]).filter((p) => {
      const hay = `${p.sku} ${p.name} ${p.nameKz} ${p.nameEn} ${p.type} ${p.fur} ${p.color}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    }).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '') || b.id - a.id);
  }
  function priceCell(p) {
    return p.oldPrice > p.price
      ? `<b>${money(p.price)}<span class="disc">−${p.discount}%</span></b><span class="old">${money(p.oldPrice)}</span>`
      : `<b>${money(p.price)}</b>`;
  }
  function render() {
    const list = visibleList();
    $('#countPill').textContent = products.length;
    $('#rows').innerHTML = list.map((p) => `
      <div class="row${p.hidden ? ' is-hidden' : ''}" data-id="${p.id}">
        <label class="cb" data-stop><input type="checkbox" data-sel="${p.id}"${selected.has(p.id) ? ' checked' : ''} aria-label="Выбрать"></label>
        ${p.images[0] ? `<img class="thumb" src="${esc(src(p.images[0]))}" alt="" loading="lazy">` : '<span class="thumb"></span>'}
        <div class="r-name"><b>${esc(p.name)} ${p.isNew ? '<span class="tag">NEW</span>' : ''}</b><small>Арт. ${esc(p.sku)}</small></div>
        <div class="r-cat">${esc(p.type || '—')}<br><small>${esc([p.fur, p.color].filter(Boolean).join(' · '))}</small></div>
        <div class="r-price">${priceCell(p)}</div>
        <div class="r-sw" data-stop><button class="switch" role="switch" data-toggle="${p.id}" aria-checked="${!p.hidden}" aria-label="Показывать на сайте" title="${p.hidden ? 'Скрыт' : 'На сайте'}"></button></div>
        <button class="r-del" data-del="${p.id}" aria-label="Удалить" title="Удалить" data-stop>✕</button>
      </div>`).join('');
    $('#empty').hidden = list.length > 0;
    $('#empty').textContent = products.length ? 'Ничего не найдено' : 'Каталог пуст — добавьте товар или загрузите CSV';
    const ids = list.map((p) => p.id);
    $('#checkAll').checked = ids.length > 0 && ids.every((id) => selected.has(id));
    $('#bulkBar').hidden = !selected.size;
    $('#bulkCount').textContent = `Выбрано: ${selected.size}`;
  }
  $('#q').addEventListener('input', (e) => { q = e.target.value; render(); });
  $('#seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    filter = b.dataset.f; $$('#seg button').forEach((x) => x.classList.toggle('on', x === b)); render();
  });
  $('#checkAll').addEventListener('change', (e) => { visibleList().forEach((p) => (e.target.checked ? selected.add(p.id) : selected.delete(p.id))); render(); });
  $('#bulkClear').addEventListener('click', () => { selected.clear(); render(); });

  $('#rows').addEventListener('click', async (e) => {
    const sel = e.target.closest('[data-sel]');
    if (sel) { const id = +sel.dataset.sel; sel.checked ? selected.add(id) : selected.delete(id); render(); return; }
    const tg = e.target.closest('[data-toggle]');
    if (tg) {
      const p = products.find((x) => x.id === +tg.dataset.toggle);
      try { replace(await api(`/api/admin/products/${p.id}`, { method: 'PUT', json: { hidden: !p.hidden } })); toast(p.hidden ? 'Товар снова на сайте' : 'Товар скрыт с сайта'); } catch (err) { fail(err); }
      return;
    }
    const del = e.target.closest('[data-del]');
    if (del) { removeIds([+del.dataset.del]); return; }
    if (e.target.closest('[data-stop]')) return;
    const row = e.target.closest('.row[data-id]');
    if (row) openEdit(products.find((x) => x.id === +row.dataset.id));
  });
  const replace = (p) => { products = products.map((x) => (x.id === p.id ? p : x)); fillLists(); render(); };

  async function removeIds(ids) {
    const names = ids.map((id) => products.find((p) => p.id === id)).filter(Boolean);
    const what = names.length === 1 ? `«${names[0].name}» (арт. ${names[0].sku})` : `${names.length} товаров`;
    if (!confirm(`Удалить ${what}? Фото тоже удалятся. Отменить нельзя.`)) return false;
    try {
      const r = await api('/api/admin/products/delete', { json: { ids } });
      products = products.filter((p) => !ids.includes(p.id)); ids.forEach((id) => selected.delete(id));
      render(); toast(`Удалено: ${r.deleted}`); return true;
    } catch (err) { fail(err); return false; }
  }
  $('#bulkDel').addEventListener('click', () => removeIds([...selected]));
  async function bulkHidden(hidden) {
    const rows = products.filter((p) => selected.has(p.id)).map((p) => ({ sku: p.sku, hidden }));
    try { await api('/api/admin/products/bulk', { json: { rows } }); await reload(); toast(hidden ? `Скрыто: ${rows.length}` : `Показано: ${rows.length}`); } catch (err) { fail(err); }
  }
  $('#bulkHide').addEventListener('click', () => bulkHidden(true));
  $('#bulkShow').addEventListener('click', () => bulkHidden(false));
  async function reload() { products = (await api('/api/admin/products')).products; fillLists(); render(); }

  // подсказки для полей: стандартные значения + то, что уже есть в каталоге
  const DEFAULTS = {
    type: ['Шуба', 'Эко-шуба', 'Пуховик', 'Дублёнка', 'Куртка', 'Жакет', 'Ветровка', 'Пальто', 'Тренч', 'Жилет', 'Накидка', 'Шапка'],
    fur: ['Норка', 'Соболь', 'Лиса', 'Чернобурая лиса', 'Песец', 'Бобёр', 'Овчина', 'Каракуль', 'Куница', 'Рысь', 'Енот', 'Без меха'],
    trim: ['Без отделки', 'Лиса', 'Чернобурая лиса', 'Песец', 'Норка', 'Енот'],
    collar: ['Капюшон', 'Стойка', 'Английский', 'Шалька', 'Без воротника'],
    color: Object.keys(B.colors || {}),
  };
  function fillLists() {
    Object.keys(DEFAULTS).forEach((k) => {
      const vals = [...new Set([...DEFAULTS[k], ...products.map((p) => p[k]).filter(Boolean)])];
      $('#dl-' + k).innerHTML = vals.map((v) => `<option value="${esc(v)}">`).join('');
    });
  }

  /* ---------- форма товара ---------- */
  const dlg = $('#editDlg'), form = $('#editForm');
  let editing = null, photos = [];
  const FIELDS = ['sku', 'name', 'nameKz', 'nameEn', 'type', 'fur', 'trim', 'collar', 'color', 'length', 'price', 'oldPrice', 'popularity'];
  const F = (k) => form.elements.namedItem(k);
  const fmt = (n) => (n == null || n === '' ? '' : Number(n).toLocaleString('ru-RU'));

  function openEdit(p) {
    editing = p || null;
    form.reset(); $$('.touched', form).forEach((x) => x.classList.remove('touched'));
    $('#editTitle').textContent = p ? `Товар · арт. ${p.sku}` : 'Новый товар';
    $('#delOne').hidden = !p; $('#editErr').hidden = true;
    FIELDS.forEach((k) => { F(k).value = p ? (['price', 'oldPrice'].includes(k) ? fmt(p[k]) : p[k] ?? '') : ''; });
    F('isNew').checked = !!(p && p.isNew);
    F('hidden').checked = !!(p && p.hidden);
    form.querySelector('details.more').open = !!(p && (p.nameKz || p.nameEn));
    photos = p ? p.images.map((url) => ({ url })) : [];
    renderPhotos(); renderPreview();
    dlg.showModal();
    if (!p) setTimeout(() => F('sku').focus(), 30);
  }
  $('#addBtn').addEventListener('click', () => openEdit(null));
  $$('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
  $('#delOne').addEventListener('click', async () => { if (editing && (await removeIds([editing.id]))) dlg.close(); });

  // превью цены: зачёркивание появляется, только если старая цена больше новой
  function renderPreview() {
    const price = digits(F('price').value), old = digits(F('oldPrice').value);
    const el = $('#pricePreview');
    if (!price) { el.innerHTML = '<span class="note">Укажите цену — здесь будет видно, как она выглядит на сайте</span>'; return; }
    if (old && old > price) {
      el.innerHTML = `<span class="now">${money(price)}</span><span class="old">${money(old)}</span><span class="disc">−${Math.round((1 - price / old) * 100)}%</span><span class="note">На сайте старая цена будет зачёркнута</span>`;
    } else {
      el.innerHTML = `<span class="now">${money(price)}</span><span class="note">${old ? 'Старая цена не больше новой — зачёркивания не будет' : 'Без скидки: показывается одна цена'}</span>`;
    }
  }
  ['price', 'oldPrice'].forEach((k) => {
    F(k).addEventListener('input', renderPreview);
    F(k).addEventListener('blur', (e) => { const n = digits(e.target.value); e.target.value = fmt(n); });
  });

  // фото: уменьшаем в браузере до 1600 px (JPEG) — так быстрее грузится и сайт, и загрузка
  async function shrink(file) {
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { return file; }
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    if (k === 1 && file.type === 'image/jpeg' && file.size < 1.2e6) return file;
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise((res) => c.toBlob((b) => res(b || file), 'image/jpeg', 0.86));
  }
  async function addFiles(files) {
    const list = [...files].filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
    if (!list.length) { toast('Нужны картинки JPG, PNG или WebP', true); return; }
    const items = list.map(() => ({ loading: true }));
    photos.push(...items); renderPhotos();
    await Promise.all(list.map(async (f, i) => {
      try {
        const blob = await shrink(f);
        const r = await api('/api/admin/upload', { body: blob, headers: { 'Content-Type': blob.type || f.type } });
        items[i].url = r.url;
      } catch (err) { items[i].failed = true; fail(err); }
      items[i].loading = false;
      photos = photos.filter((x) => !x.failed); renderPhotos();
    }));
  }
  function renderPhotos() {
    $('#photos').innerHTML = photos.map((ph, i) => ph.loading
      ? '<div class="ph ph--loading"></div>'
      : `<div class="ph${i === 0 ? ' ph--main' : ''}"><img src="${esc(src(ph.url))}" alt="">${i === 0 ? '<span class="ph__badge">Главное</span>' : ''}
          <div class="ph__tools"><button type="button" data-mv="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Левее">←</button>
          <button type="button" data-rm="${i}" aria-label="Убрать фото">✕</button>
          <button type="button" data-mv="${i}" data-d="1" ${i === photos.length - 1 ? 'disabled' : ''} aria-label="Правее">→</button></div></div>`).join('');
  }
  $('#photos').addEventListener('click', (e) => {
    const mv = e.target.closest('[data-mv]'), rm = e.target.closest('[data-rm]');
    if (mv) { const i = +mv.dataset.mv, j = i + +mv.dataset.d; [photos[i], photos[j]] = [photos[j], photos[i]]; renderPhotos(); }
    if (rm) { photos.splice(+rm.dataset.rm, 1); renderPhotos(); }
  });
  $('#fileInput').addEventListener('change', (e) => { addFiles(e.target.files); e.target.value = ''; });
  const dz = $('#dropZone');
  dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('over'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('over'));
  dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('over'); addFiles(e.dataTransfer.files); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#editErr'); err.hidden = true;
    const bad = ['sku', 'name', 'price'].filter((k) => !F(k).value.trim());
    if (bad.length) { bad.forEach((k) => F(k).classList.add('touched')); err.textContent = 'Заполните артикул, название и цену'; err.hidden = false; return; }
    if (photos.some((p) => p.loading)) { err.textContent = 'Подождите, фото ещё загружаются'; err.hidden = false; return; }
    const body = Object.fromEntries(FIELDS.map((k) => [k, F(k).value.trim()]));
    ['price', 'oldPrice', 'length', 'popularity'].forEach((k) => (body[k] = body[k] === '' ? null : digits(body[k])));
    body.isNew = F('isNew').checked;
    body.hidden = F('hidden').checked;
    body.images = photos.map((p) => p.url);
    const btn = $('#saveBtn'); btn.disabled = true;
    try {
      const p = editing
        ? await api(`/api/admin/products/${editing.id}`, { method: 'PUT', json: body })
        : await api('/api/admin/products', { json: body });
      if (editing) replace(p); else { products.push(p); fillLists(); render(); }
      dlg.close(); toast(editing ? 'Сохранено' : 'Товар добавлен');
    } catch (ex) { err.textContent = ex.message; err.hidden = false; }
    btn.disabled = false;
  });

  /* ---------- CSV: экспорт и импорт ---------- */
  const COLS = [['sku', 'Артикул'], ['name', 'Название'], ['nameKz', 'Название (каз)'], ['nameEn', 'Название (англ)'], ['type', 'Категория'],
    ['fur', 'Мех'], ['trim', 'Отделка'], ['collar', 'Воротник'], ['color', 'Цвет'], ['length', 'Длина, см'], ['price', 'Цена'],
    ['oldPrice', 'Старая цена'], ['isNew', 'Новинка'], ['hidden', 'Скрыт'], ['popularity', 'Приоритет'], ['images', 'Фото']];
  const cell = (v) => { const s = String(v ?? ''); return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  function download(name, rows) {
    const text = '﻿' + rows.map((r) => r.map(cell).join(';')).join('\r\n');   // BOM — чтобы Excel открыл кириллицу
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const outVal = (p, k) => (k === 'images' ? p.images.join(' ') : k === 'isNew' || k === 'hidden' ? (p[k] ? 'да' : '') : p[k] ?? '');
  $('#exportBtn').addEventListener('click', () => {
    download(`persona-furs-katalog-${new Date().toISOString().slice(0, 10)}.csv`, [COLS.map((c) => c[1]), ...products.map((p) => COLS.map(([k]) => outVal(p, k)))]);
  });
  $('#tplBtn').addEventListener('click', () => download('persona-furs-shablon.csv', [COLS.map((c) => c[1]),
    ['196818', 'Шуба из норки «Милана»', 'Норка тон «Милана»', 'Mink coat “Milana”', 'Шуба', 'Норка', 'Без отделки', 'Капюшон', 'Чёрный', '110', '1150000', '1440000', 'да', '', '80', '']]));

  function parseCSV(text) {
    text = text.replace(/^﻿/, '');
    const first = text.split(/\r?\n/, 1)[0];
    const d = (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length ? ';' : ',';
    const rows = []; let row = [], c = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) { if (ch === '"') { if (text[i + 1] === '"') { c += '"'; i++; } else quoted = false; } else c += ch; }
      else if (ch === '"') quoted = true;
      else if (ch === d) { row.push(c); c = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(c); rows.push(row); row = []; c = ''; }
      else c += ch;
    }
    if (c || row.length) { row.push(c); rows.push(row); }
    return rows.filter((r) => r.some((v) => v.trim()));
  }
  const norm = (s) => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');
  const HEAD = Object.fromEntries(COLS.flatMap(([k, label]) => [[norm(k), k], [norm(label), k]]));
  Object.assign(HEAD, { [norm('Наименование')]: 'name', [norm('Длина')]: 'length', [norm('Цена со скидкой')]: 'price', [norm('Тип')]: 'type', [norm('Скрыть')]: 'hidden' });

  let importRows = null;
  $('#importBtn').addEventListener('click', () => { importRows = null; $('#importResult').innerHTML = ''; $('#importGo').hidden = true; $('#importDlg').showModal(); });
  $('#csvInput').addEventListener('change', async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    const buf = await file.arrayBuffer();
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { text = new TextDecoder('windows-1251').decode(buf); }   // Excel часто сохраняет CSV в 1251
    const rows = parseCSV(text);
    const keys = (rows[0] || []).map((h) => HEAD[norm(h)] || null);
    const box = $('#importResult');
    if (!keys.includes('sku')) { box.innerHTML = '<p class="err">В первой строке не нашлась колонка «Артикул». Начните с шаблона.</p>'; $('#importGo').hidden = true; return; }
    importRows = rows.slice(1).map((r) => {
      const o = {};
      keys.forEach((k, i) => {
        if (!k) return;
        const v = (r[i] || '').trim();
        if (k === 'images') { if (v) o.images = v.split(/\s+/); }
        else o[k] = v;
      });
      return o;
    }).filter((o) => o.sku);
    const known = new Set(products.map((p) => p.sku.toLowerCase()));
    const upd = importRows.filter((o) => known.has(o.sku.toLowerCase())).length;
    const unknownCols = (rows[0] || []).filter((h, i) => h.trim() && !keys[i]);
    box.innerHTML = `<div class="result">Файл «${esc(file.name)}»: ${importRows.length} строк — <b>${upd}</b> обновится, <b>${importRows.length - upd}</b> новых.
      ${unknownCols.length ? `<br><span class="muted">Колонки не распознаны и будут пропущены: ${unknownCols.map(esc).join(', ')}</span>` : ''}</div>`;
    $('#importGo').hidden = !importRows.length;
  });
  $('#importGo').addEventListener('click', async () => {
    const btn = $('#importGo'); btn.disabled = true;
    try {
      const r = await api('/api/admin/products/bulk', { json: { rows: importRows } });
      await reload();
      $('#importResult').innerHTML = `<div class="result">Готово: добавлено <b>${r.created}</b>, обновлено <b>${r.updated}</b>${r.errors.length ? `, с ошибками: <b>${r.errors.length}</b><ul>${r.errors.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '.'}</div>`;
      btn.hidden = true;
    } catch (err) { fail(err); }
    btn.disabled = false;
  });

  /* ---------- старт ---------- */
  api('/api/session').then((s) => {
    if (s.auth) return start();
    showLogin(s.enabled ? null : 'Вход выключен: на сервере не задан ADMIN_PASSWORD');
  }).catch(fail);
})();

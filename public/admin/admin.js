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
    $('#empty').textContent = products.length ? 'Ничего не найдено' : 'Каталог пуст — добавьте первый товар';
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

  /* ---------- форма товара ---------- */
  const dlg = $('#editDlg'), form = $('#editForm');
  let editing = null, photos = [];
  let fresh = new Set();                    // фото, загруженные в этой форме: что не попадёт в товар, сервер удалит при закрытии
  const FIELDS = ['sku', 'name', 'nameKz', 'nameEn', 'desc', 'descKz', 'descEn', 'type', 'fur', 'trim', 'collar', 'color', 'length', 'price', 'oldPrice', 'popularity'];
  const F = (k) => form.elements.namedItem(k);
  // выпадающие списки: стандартные значения + то, что уже есть в каталоге; «Другое…» открывает поле для своего значения.
  // Само значение хранится в скрытом поле с тем же name — его и отправляет форма.
  const PICKS = Object.keys(DEFAULTS), CUSTOM = '__custom';
  const pick = (k) => $(`[data-pick="${k}"]`);
  function fillLists() {
    PICKS.forEach((k) => {
      const vals = [...new Set([...DEFAULTS[k], ...products.map((p) => p[k]).filter(Boolean)])];
      pick(k).innerHTML = '<option value="">— не указано —</option>' +
        vals.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join('') +
        `<option value="${CUSTOM}">Другое…</option>`;
      syncPick(k);
    });
  }
  function syncPick(k) {
    const sel = pick(k), inp = F(k), v = inp.value.trim();
    const known = !!v && [...sel.options].some((o) => o.value === v && o.value !== CUSTOM);
    sel.value = !v ? '' : known ? v : CUSTOM;
    inp.hidden = !v || known;
  }
  const fmt = (n) => (n == null || n === '' ? '' : Number(n).toLocaleString('ru-RU'));

  function openEdit(p) {
    editing = p || null;
    form.reset(); $$('.touched', form).forEach((x) => x.classList.remove('touched'));
    $('#editTitle').textContent = p ? `Товар · арт. ${p.sku}` : 'Новый товар';
    $('#delOne').hidden = !p; $('#editErr').hidden = true;
    FIELDS.forEach((k) => { F(k).value = p ? (['price', 'oldPrice'].includes(k) ? fmt(p[k]) : p[k] ?? '') : ''; });
    PICKS.forEach(syncPick);
    F('isNew').checked = !!(p && p.isNew);
    F('hidden').checked = !!(p && p.hidden);
    form.querySelector('details.more').open = !!(p && (p.nameKz || p.nameEn || p.descKz || p.descEn));
    $$('.count', form).forEach(updateCount);
    photos = p ? p.images.map((url) => ({ url })) : [];
    fresh = new Set();
    renderPhotos(); renderPreview();
    dlg.showModal();
    if (!p) setTimeout(() => F('sku').focus(), 30);
  }
  // счётчик символов у названия и описаний: «120 / 2000», ближе к лимиту — красным
  function updateCount(el) {
    const inp = el.closest('.field').querySelector('input, textarea'), n = inp.value.length, max = inp.maxLength;
    el.textContent = `${n.toLocaleString('ru-RU')} / ${max.toLocaleString('ru-RU')}`;
    el.classList.toggle('count--full', n >= max * 0.95);
  }
  form.addEventListener('input', (e) => { const c = e.target.closest('.field')?.querySelector('.count'); if (c) updateCount(c); });
  $('#addBtn').addEventListener('click', () => openEdit(null));
  dlg.addEventListener('close', () => {
    const urls = [...fresh]; fresh = new Set();
    if (urls.length) api('/api/admin/uploads/discard', { json: { urls } }).catch(() => {});
  });
  form.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-pick]'); if (!sel) return;
    const inp = F(sel.dataset.pick);
    if (sel.value === CUSTOM) { inp.value = ''; inp.hidden = false; inp.focus(); }
    else { inp.value = sel.value; inp.hidden = true; }
  });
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

  /* ---------- фото: кадр 3:4 под карточки сайта ---------- */
  // Кадр считаем в условных единицах 300×400; на выходе — JPEG 1200×1600.
  // st.s — масштаб (пиксель фото → единица кадра), st.x / st.y — где в кадре левый верхний угол фото.
  const FW = 300, FH = 400, OUT_W = 1200, OUT_H = 1600, BG = '#ece9e4';   // BG — фон карточек на сайте
  const fullCover = (bmp) => { const s = Math.max(FW / bmp.width, FH / bmp.height); return { s, x: (FW - bmp.width * s) / 2, y: (FH - bmp.height * s) / 2 }; };
  async function loadBitmap(source) {
    if (typeof source !== 'string') return createImageBitmap(source, { imageOrientation: 'from-image' });
    const img = new Image(); img.src = source; await img.decode();
    return createImageBitmap(img);
  }
  function paint(ctx, bmp, st) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, FW, FH);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, st.x, st.y, bmp.width * st.s, bmp.height * st.s);
  }
  function exportCrop(bmp, st) {
    const c = document.createElement('canvas'); c.width = OUT_W; c.height = OUT_H;
    const ctx = c.getContext('2d'); ctx.scale(OUT_W / FW, OUT_H / FH);
    paint(ctx, bmp, st);
    return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Не удалось обработать фото'))), 'image/jpeg', 0.88));
  }

  const cropDlg = $('#cropDlg'), cv = $('#cropCanvas'), zoom = $('#cropZoom');
  let crop = null, drag = null;
  function clampCrop() {
    const { bmp, st } = crop, w = bmp.width * st.s, h = bmp.height * st.s;
    st.x = w >= FW ? Math.min(0, Math.max(FW - w, st.x)) : (FW - w) / 2;    // фото больше кадра — без пустых полос, меньше — по центру
    st.y = h >= FH ? Math.min(0, Math.max(FH - h, st.y)) : (FH - h) / 2;
  }
  function drawCrop() {
    if (!crop) return;
    const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const pw = Math.max(1, Math.round(r.width * dpr)), ph = Math.max(1, Math.round(r.height * dpr));
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const ctx = cv.getContext('2d');
    ctx.setTransform(pw / FW, 0, 0, ph / FH, 0, 0);
    paint(ctx, crop.bmp, crop.st);
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = FW / pw;    // сетка третей — 1 физический пиксель
    ctx.beginPath();
    [1, 2].forEach((i) => { ctx.moveTo(FW * i / 3, 0); ctx.lineTo(FW * i / 3, FH); ctx.moveTo(0, FH * i / 3); ctx.lineTo(FW, FH * i / 3); });
    ctx.stroke();
  }
  function setZoom(z, cx = FW / 2, cy = FH / 2) {
    const st = crop.st, s = crop.cover * Math.max(crop.min, Math.min(4, z));
    st.x = cx - ((cx - st.x) / st.s) * s;                                 // точка под курсором остаётся на месте
    st.y = cy - ((cy - st.y) / st.s) * s;
    st.s = s; zoom.value = String(s / crop.cover);
    clampCrop(); drawCrop();
  }
  function cropImage(bmp, label) {
    return new Promise((resolve) => {
      const cover = Math.max(FW / bmp.width, FH / bmp.height), contain = Math.min(FW / bmp.width, FH / bmp.height);
      crop = { bmp, cover, min: contain / cover, st: fullCover(bmp), resolve };
      zoom.min = String(crop.min); zoom.value = '1';
      $('#cropLabel').textContent = label || '';
      cropDlg.showModal();
      requestAnimationFrame(drawCrop);
    });
  }
  async function finishCrop(ok) {
    if (!crop) return;
    const c = crop; crop = null; drag = null;
    let blob = null;
    if (ok) { try { blob = await exportCrop(c.bmp, c.st); } catch (err) { fail(err); } }
    if (cropDlg.open) cropDlg.close();
    c.resolve(blob);
  }
  cv.addEventListener('pointerdown', (e) => { if (!crop) return; cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointermove', (e) => {
    if (!drag || !crop) return;
    const k = FW / cv.getBoundingClientRect().width;
    crop.st.x += (e.clientX - drag.x) * k; crop.st.y += (e.clientY - drag.y) * k;
    drag = { x: e.clientX, y: e.clientY };
    clampCrop(); drawCrop();
  });
  ['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, () => (drag = null)));
  cv.addEventListener('wheel', (e) => {
    if (!crop) return;
    e.preventDefault();
    const r = cv.getBoundingClientRect();
    setZoom((crop.st.s / crop.cover) * Math.exp(-e.deltaY * 0.0015), (e.clientX - r.left) * FW / r.width, (e.clientY - r.top) * FH / r.height);
  }, { passive: false });
  zoom.addEventListener('input', () => crop && setZoom(+zoom.value));
  $('#cropFill').addEventListener('click', () => crop && setZoom(1));
  $('#cropFit').addEventListener('click', () => crop && setZoom(crop.min));
  $('#cropOk').addEventListener('click', () => finishCrop(true));
  $('#cropSkip').addEventListener('click', () => finishCrop(false));
  $('#cropX').addEventListener('click', () => finishCrop(false));
  cropDlg.addEventListener('close', () => finishCrop(false));              // Esc
  window.addEventListener('resize', drawCrop);

  // загрузка: фото ровно 3:4 проходят без окна, остальные — через кадрирование
  async function upload(blob, slot) {
    const item = slot || {};
    if (!slot) photos.push(item);
    item.loading = true; renderPhotos();
    try {
      const r = await api('/api/admin/upload', { body: blob, headers: { 'Content-Type': 'image/jpeg' } });
      item.url = r.url; fresh.add(r.url);
    } catch (err) { if (!slot) item.failed = true; fail(err); }
    item.loading = false;
    photos = photos.filter((x) => !x.failed); renderPhotos();
  }
  async function addFiles(files) {
    const list = [...files].filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
    if (!list.length) { toast('Нужны картинки JPG, PNG или WebP', true); return; }
    for (let i = 0; i < list.length; i++) {
      let bmp;
      try { bmp = await loadBitmap(list[i]); } catch { toast(`Не удалось открыть «${list[i].name}»`, true); continue; }
      const exact = Math.abs(bmp.width / bmp.height - 0.75) < 0.01;
      const blob = exact
        ? await exportCrop(bmp, fullCover(bmp)).catch((err) => { fail(err); return null; })
        : await cropImage(bmp, list.length > 1 ? `· фото ${i + 1} из ${list.length}` : '');
      if (blob) upload(blob);                                              // не ждём: следующее фото можно кадрировать, пока это грузится
    }
  }
  async function recrop(i) {
    const ph = photos[i]; if (!ph || !ph.url) return;
    try {
      const blob = await cropImage(await loadBitmap(src(ph.url)), '· перекадрировать');
      if (blob) upload(blob, ph);
    } catch (err) { fail(err); }
  }
  function renderPhotos() {
    $('#photos').innerHTML = photos.map((ph, i) => ph.loading
      ? '<div class="ph ph--loading"></div>'
      : `<div class="ph${i === 0 ? ' ph--main' : ''}"><img src="${esc(src(ph.url))}" alt="">${i === 0 ? '<span class="ph__badge">Главное</span>' : ''}
          <div class="ph__tools"><button type="button" data-mv="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Левее">←</button>
          <button type="button" data-crop="${i}" aria-label="Изменить кадр" title="Изменить кадр">✂</button>
          <button type="button" data-rm="${i}" aria-label="Убрать фото" title="Убрать фото">✕</button>
          <button type="button" data-mv="${i}" data-d="1" ${i === photos.length - 1 ? 'disabled' : ''} aria-label="Правее">→</button></div></div>`).join('');
  }
  $('#photos').addEventListener('click', (e) => {
    const mv = e.target.closest('[data-mv]'), rm = e.target.closest('[data-rm]'), cr = e.target.closest('[data-crop]');
    if (cr) { recrop(+cr.dataset.crop); return; }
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

  /* ---------- старт ---------- */
  api('/api/session').then((s) => {
    if (s.auth) return start();
    showLogin(s.enabled ? null : 'Вход выключен: на сервере не задан ADMIN_PASSWORD');
  }).catch(fail);
})();

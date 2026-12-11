(async function () {
  'use strict';
  const B = window.BRAND;
  const COLORS = B.colors || {};
  // каталог отдаёт сервер (его правят в админке /admin)
  const prep = (p) => {
    const oldPrice = p.oldPrice > p.price ? p.oldPrice : null;          // зачёркиваем, только если старая цена больше новой
    const images = Array.isArray(p.images) ? p.images : p.image ? [p.image] : [];
    return { ...p, oldPrice, discount: oldPrice ? Math.round((1 - p.price / oldPrice) * 100) : 0,
      images, image: images[0] || null, colorHex: p.colorHex || COLORS[p.color] || '#b9b4ad', nameKz: p.nameKz || '', length: p.length ?? null };
  };
  let ALL = [];
  try {
    const r = await fetch('/api/products', { cache: 'no-cache' });
    if (r.ok) ALL = (await r.json()).products.map(prep);
  } catch (e) { console.warn('Каталог не загрузился', e); }
  const PER_PAGE = 18;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* приватный режим */ } },
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ================= язык ================= */
  // ?lang=kz / ?lang=en / ?lang=ru или #kz / #en / #ru в ссылке имеет приоритет (для рекламы и hreflang)
  const LANGS = ['ru', 'kz', 'en'];
  const hashLang = location.hash.replace('#', '');
  const urlLang = new URLSearchParams(location.search).get('lang') || (LANGS.includes(hashLang) ? hashLang : null);
  let lang = urlLang || store.get('lang', B.defaultLang);
  if (!window.I18N[lang]) lang = 'ru';
  const t = (k, ...a) => { const v = window.I18N[lang][k] ?? window.I18N.ru[k] ?? k; return typeof v === 'function' ? v(...a) : v; };
  const tv = (v) => (window.I18N[lang].values && window.I18N[lang].values[v]) || v;     // значение фильтра
  const pname = (p) => (lang === 'kz' && p.nameKz) || (lang === 'en' && p.nameEn) || p.name;
  const pdesc = (p) => (lang === 'kz' && p.descKz) || (lang === 'en' && p.descEn) || p.desc || '';
  const money = (n) => Math.round(n).toLocaleString('ru-RU') + ' ' + B.currency;
  const L = (v) => (v && typeof v === 'object' ? v[lang] ?? v.ru : v);   // { ru, kz, en } → текст на текущем языке
  const brandText = (k) => L(B[k]);

  function applyTexts() {
    document.documentElement.lang = { kz: 'kk', en: 'en' }[lang] || 'ru';
    $$('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
    $$('[data-i18n-html]').forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
    $$('[data-i18n-ph]').forEach((el) => (el.placeholder = t(el.dataset.i18nPh)));
    $$('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
    $$('[data-brand]').forEach((el) => { const v = brandText(el.dataset.brand); if (v != null) el.textContent = v; });
    $$('[data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
    document.title = `${t('catalog')} — ${B.name}, ${brandText('tagline')}`;
    buildNavLinks();
    buildSort();
    renderStores(currentCity);
    renderReviews();
  }

  /* ================= рейтинг 2ГИС ================= */
  function renderReviews() {
    const R = B.reviews, el = $('#reviewsBadge');
    if (!R || !B.reviewsUrl) return;
    const num = (n, d = 0) => n.toLocaleString(lang === 'en' ? 'en-US' : 'ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d });
    el.hidden = false;
    el.innerHTML = `<span class="rev__score"><span class="rev__stars" aria-hidden="true">★★★★★</span><b>${num(R.rating, 1)}</b></span>
      <span class="rev__text"><b>${t('revTitle')}</b> · ${t('revCount', num(R.ratings), num(R.count), R.ratings, R.count)}<br><span class="muted">${t('revTags')}</span></span>
      <span class="rev__go">${t('revRead')} →</span>`;
    renderReviewCards(num);
  }
  function renderReviewCards(num) {
    const R = B.reviews, items = (R.items || []).filter((r) => r && r.text);
    $('#reviews').hidden = !items.length;
    if (!items.length) return;
    const locale = { kz: 'kk-KZ', en: 'en-GB' }[lang] || 'ru-RU';
    const date = (d) => { const x = new Date(d); return Number.isNaN(+x) ? esc(d || '') : x.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }); };
    $('#reviewsSum').innerHTML = `<b>★ ${num(R.rating, 1)}</b> · ${t('revCount', num(R.ratings), num(R.count), R.ratings, R.count)}`;
    $('#reviewsGrid').innerHTML = items.slice(0, 6).map((r) => {
      const src = t('revSrc')[r.source] || '';
      const st = Math.max(0, Math.min(5, Math.round(+r.rating || 0)));
      const stars = st ? `<span class="review__stars" aria-label="${st}/5">${'★'.repeat(st)}${'☆'.repeat(5 - st)}</span>` : '';
      const srcHtml = src ? (r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${src}</a>` : src) : '';
      return `<article class="review">
        <div class="review__top"><span class="review__ava" aria-hidden="true">${esc((r.name || '?').trim()[0].toUpperCase())}</span>
          <div><b>${esc(r.name || '')}</b><div class="muted">${date(r.date)}${srcHtml ? ` · ${srcHtml}` : ''}</div></div>${stars}</div>
        <p class="review__text">${esc(r.text)}</p>
        <button type="button" class="more-btn review__more" hidden>${t('revMore')}</button>
      </article>`;
    }).join('');
    // кнопка «Читать полностью» — только если текст обрезан
    requestAnimationFrame(() => $$('#reviewsGrid .review').forEach((c) => { const p = $('.review__text', c); $('.review__more', c).hidden = p.scrollHeight <= p.clientHeight + 2; }));
  }
  $('#reviewsGrid').addEventListener('click', (e) => {
    const b = e.target.closest('.review__more'); if (!b) return;
    const c = b.closest('.review'); c.classList.toggle('open');
    b.textContent = c.classList.contains('open') ? t('less') : t('revMore');
  });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lang]'); if (!b) return;
    lang = b.dataset.lang; store.set('lang', lang); applyTexts(); render();
    if (curProduct) renderProduct(curProduct);
  });

  /* ================= WhatsApp ================= */
  const waUrl = (text, num = B.whatsapp) => `https://wa.me/${num}` + (text ? `?text=${encodeURIComponent(text)}` : '');

  /* ================= бренд, контакты, города ================= */
  const tel = (n) => 'tel:' + n.replace(/[^\d+]/g, '');
  const telHref = tel(B.phone);
  // номера салона: у каждого звонок и, если подключён, свой WhatsApp
  const CONTACTS = [{ phone: B.phone, wa: B.whatsapp }, { phone: B.phone2, wa: B.whatsapp2 }].filter((c) => c.phone);
  const WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.3-1.8-.9-.8.8c-1-.4-2-1.4-2.4-2.4l.8-.8-.9-1.8z"/></svg>';
  // строка на номер: кнопка звонка и рядом квадратная кнопка WhatsApp этого номера; text — готовое сообщение (например, заказ товара)
  const phoneRows = (cls, label, text) => CONTACTS.map((c) => `<div class="phone-row"><a class="btn ${cls}" href="${tel(c.phone)}">${label ? esc(label) + ' ' : ''}${esc(c.phone)}</a>` +
    (c.wa ? `<a class="btn phone-row__wa" href="${waUrl(text, c.wa)}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(c.phone)}" title="WhatsApp ${esc(c.phone)}">${WA_SVG}</a>` : '') + '</div>').join('');
  let currentCity = B.defaultCity;
  function applyBrand() {
    $$('[data-brand-href]').forEach((el) => {
      const v = B[el.dataset.brand];
      if (!v) { el.hidden = true; return; }
      el.href = el.dataset.brandHref === 'tel' ? tel(v) : 'mailto:' + v;
    });
    if (!B.legal) $$('[data-brand="legal"]').forEach((el) => (el.hidden = true));
    if (B.reviewsUrl) $$('.js-reviews').forEach((el) => { el.href = B.reviewsUrl; el.target = '_blank'; el.rel = 'noopener'; });
    // data-brand убираем, иначе applyTexts() перезапишет картинку монограммой
    if (B.logoUrl) $$('.logo__mark').forEach((el) => { el.removeAttribute('data-brand'); el.innerHTML = `<img src="${B.logoUrl}" alt="${esc(B.name)}">`; el.style.background = 'none'; });
    // иконки — Simple Icons (CC0), монохромные: цвет берётся из currentColor
    const ICON = {
      wa: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z',
      ig: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077',
      tg: 'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z',
    };
    const socIcon = (k, href, label) => `<a href="${href}" target="_blank" rel="noopener" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg></a>`;
    const soc = [];
    if (B.whatsapp) soc.push(socIcon('wa', `https://wa.me/${B.whatsapp}`, 'WhatsApp'));
    if (B.instagram) soc.push(socIcon('ig', `https://instagram.com/${B.instagram}`, 'Instagram'));
    if (B.telegram) soc.push(socIcon('tg', `https://t.me/${B.telegram}`, 'Telegram'));
    $$('.js-socials').forEach((el) => (el.innerHTML = soc.join('')));
    const wa = $('#waTab');
    if (B.whatsapp) wa.href = waUrl(); else { wa.href = telHref; wa.lastElementChild.dataset.i18n = 'call'; wa.removeAttribute('target'); }
    $$('.js-wa').forEach((a) => { if (B.whatsapp) a.href = waUrl(); else a.hidden = true; });

    let city = store.get('city', B.defaultCity);
    if (!B.cities.includes(city)) city = B.defaultCity;
    const renderCity = () => { currentCity = city; $$('.js-city').forEach((el) => (el.textContent = city)); $$('#cityList button').forEach((b) => b.classList.toggle('on', b.textContent === city)); renderStores(city); };
    $('#cityList').innerHTML = B.cities.map((c) => `<button type="button">${esc(c)}</button>`).join('');
    $('#cityList').addEventListener('click', (e) => { if (e.target.tagName !== 'BUTTON') return; city = e.target.textContent; store.set('city', city); renderCity(); closeAll(); });
    renderCity();
  }
  function renderStores(city) {
    const list = [...B.stores].sort((a, b) => (b.city === city) - (a.city === city));
    const main = B.stores[0];
    if (main) $$('.js-addr').forEach((el) => (el.textContent = `${L(main.cityLabel) || main.city}, ${L(main.address)} · ${L(main.hours)}`));
    $('#storesList').innerHTML = list.map((s) => `<div class="store"><b>${esc(L(s.cityLabel) || s.city)}</b>${esc(L(s.address))}<div class="muted">${esc(L(s.hours))}</div></div>`).join('') +
      `<div class="store-actions">${phoneRows('btn--dark')}</div>`;
  }

  /* ================= картинка-заглушка (пока нет фото) ================= */
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const ch = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, '0')).join('');
  }
  function coatSVG(p) {
    const b = Math.round(170 + ((p.length - 45) / 80) * 200);
    const f = Math.round((b - 140) * 0.12);
    const c = p.colorHex, dark = shade(c, -0.35), trim = p.trimHex || shade(c, 0.12);
    let body;
    if (p.type === 'Жилет') body = `M125,58 Q150,74 175,58 L210,78 Q218,104 212,140 L${212 + f},${b} Q150,${b + 8} ${88 - f},${b} L88,140 Q82,104 90,78 Z`;
    else if (p.type === 'Накидка') body = `M125,58 Q150,74 175,58 L206,72 Q252,120 262,${b} Q150,${b + 14} 38,${b} Q48,120 94,72 Z`;
    else body = `M125,58 Q150,74 175,58 L214,78 Q232,86 238,110 L256,250 L234,254 L218,140 L${212 + f},${b} Q150,${b + 8} ${88 - f},${b} L82,140 L66,254 L44,250 L62,110 Q68,86 86,78 Z`;
    const stripes = [];
    for (let y = 60; y < b + 20; y += 16) stripes.push(`<rect x="0" y="${y}" width="300" height="8" fill="#fff" opacity=".05"/>`);
    const fl = 'filter="url(#fluff)"';
    let collar;
    switch (p.collar) {
      case 'Капюшон': collar = `<path d="M108,70 Q96,8 150,6 Q204,8 192,70 Q176,46 150,46 Q124,46 108,70 Z" fill="${c}"/><ellipse cx="150" cy="50" rx="30" ry="34" fill="none" stroke="${trim}" stroke-width="15" ${fl}/>`; break;
      case 'Стойка': collar = `<path d="M120,38 L180,38 L182,64 Q150,78 118,64 Z" fill="${trim}" ${fl}/>`; break;
      case 'Английский': collar = `<path d="M125,58 L108,76 L148,138 Z M175,58 L192,76 L152,138 Z" fill="${trim}" ${fl}/>`; break;
      case 'Шалька': collar = `<path d="M116,54 Q150,84 184,54 Q200,94 154,170 L146,170 Q100,94 116,54 Z" fill="${trim}" ${fl}/>`; break;
      default: collar = `<path d="M150,58 L150,38 Q150,26 160,26 Q170,26 170,36" fill="none" stroke="#9a948c" stroke-width="3"/>`;
    }
    const cuffs = p.trimHex && p.type !== 'Жилет' && p.type !== 'Накидка' ? `<path d="M44,240 L68,244 L66,262 L42,258 Z M232,244 L256,240 L258,258 L234,262 Z" fill="${trim}" ${fl}/>` : '';
    const hem = p.trimHex ? `<path d="M${88 - f},${b - 4} Q150,${b + 4} ${212 + f},${b - 4}" stroke="${trim}" stroke-width="10" fill="none" ${fl}/>` : '';
    const cid = 'clip' + p.id;
    return `<svg viewBox="0 0 300 400" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs><clipPath id="${cid}"><path d="${body}"/></clipPath></defs>
      <rect width="300" height="400" fill="#ece9e4"/>
      <ellipse cx="150" cy="${b + 14}" rx="${70 + f}" ry="6" fill="#000" opacity=".07"/>
      <path d="${body}" fill="${c}" ${fl}/>
      <g clip-path="url(#${cid})">${stripes.join('')}<rect width="300" height="400" fill="url(#shadeGrad)"/></g>
      <path d="M150,72 L150,${b + 4}" stroke="${dark}" stroke-width="2" opacity=".6"/>
      ${hem}${cuffs}${collar}</svg>`;
  }
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <filter id="fluff" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter>
    <linearGradient id="shadeGrad" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
  </defs></svg>`);

  /* ================= состояние ================= */
  const PRICES = ALL.map((p) => p.price), LENS = ALL.map((p) => p.length).filter((v) => v != null);
  const PRICE_MIN = PRICES.length ? Math.floor(Math.min(...PRICES) / 10000) * 10000 : 0;
  const PRICE_MAX = PRICES.length ? Math.ceil(Math.max(...PRICES) / 10000) * 10000 : 0;
  const LEN_MIN = LENS.length ? Math.min(...LENS) : 0;
  const LEN_MAX = LENS.length ? Math.max(...LENS) : 0;
  const FACETS = [
    { key: 'fur', title: 'furKind', limit: 5 },
    { key: 'type', title: 'type' },
    { key: 'color', title: 'color', swatch: true },
    { key: 'trim', title: 'trim', limit: 5 },
    { key: 'collar', title: 'collar' },
  ];
  const fresh = () => ({ price: [PRICE_MIN, PRICE_MAX], length: [LEN_MIN, LEN_MAX], fur: new Set(), type: new Set(), color: new Set(), trim: new Set(), collar: new Set(), q: '' });
  let S = fresh();
  let sort = 'pop', pageFrom = 1, page = 1, onlyFavs = false;
  let favs = new Set(store.get('favs', []));
  const resetPage = () => { pageFrom = page = 1; };

  function match(p, skip) {
    if (p.price < S.price[0] || p.price > S.price[1]) return false;
    if (p.length != null && (p.length < S.length[0] || p.length > S.length[1])) return false;
    for (const f of FACETS) if (f.key !== skip && S[f.key].size && !S[f.key].has(p[f.key])) return false;
    if (onlyFavs && !favs.has(p.id)) return false;
    if (S.q) {
      const hay = `${p.name} ${p.nameKz} ${p.nameEn || ''} ${p.sku} ${p.fur} ${p.color} ${p.type}`.toLowerCase();
      const stem = (w) => (/^\d+$/.test(w) ? w : w.slice(0, Math.max(3, Math.min(4, w.length - 2))));
      if (!S.q.toLowerCase().split(/\s+/).every((w) => hay.includes(stem(w)))) return false;
    }
    return true;
  }
  const activeCount = () => FACETS.reduce((n, f) => n + S[f.key].size, 0) + (S.price[0] !== PRICE_MIN || S.price[1] !== PRICE_MAX) + (S.length[0] !== LEN_MIN || S.length[1] !== LEN_MAX);

  /* ================= меню, категории, коллекции ================= */
  // ассортимент PERSONA FURS: шубы, пуховики, дублёнки, куртки, ветровки, пальто, жилеты, эко-шубы, тренчи
  // порядок — как на прежнем сайте компании, затем остальное из описания салона
  const CATS = ['c_coats', 'c_down', 'c_sheepskin', 'c_jackets', 'c_ecofur', 'c_coat', 'c_hats', 'c_wind', 'c_vests', 'c_trench'];
  const COLLECTIONS = {
    col_budget: (s) => (s.price = [PRICE_MIN, 500000]),
    col_color: (s) => ['Рыжий', 'Бежевый', 'Серый'].forEach((c) => s.color.add(c)),
    col_hood: (s) => s.collar.add('Капюшон'),
    col_classic: (s) => { s.fur.add('Норка'); s.trim.add('Без отделки'); },
    col_eco: () => {}, col_young: (s) => s.type.add('Жакет'),
  };
  // «Без меха» всегда последним, остальные по алфавиту
  const FURS = [...new Set(ALL.map((p) => p.fur))].sort((a, b) => (a === 'Без меха') - (b === 'Без меха') || a.localeCompare(b, 'ru'));
  // в меню каталога в одной колонке не больше MEGA_ROWS пунктов; длинный список делится на равные подколонки
  const MEGA_ROWS = 7;
  function balanceMega() {
    $$('.mega__list').forEach((el) => { const n = el.children.length; el.style.setProperty('--rows', Math.ceil(n / Math.ceil(n / MEGA_ROWS)) || 1); });
  }
  function buildNavLinks() {
    $$('.js-cats-links').forEach((el) => (el.innerHTML = CATS.map((k) => `<a href="#" data-cat="${k}">${t(k)}</a>`).join('')));
    $$('.js-fur-links').forEach((el) => (el.innerHTML = FURS.map((f) => `<a href="#" data-fur="${esc(f)}">${tv(f)}</a>`).join('')));
    $$('.js-col-links').forEach((el) => (el.innerHTML = Object.keys(COLLECTIONS).map((k) => `<a href="#" data-col="${k}">${t(k)}</a>`).join('')));
    balanceMega();
    $('.js-cats-chips').innerHTML = CATS.map((k, i) => `<a href="#" data-cat="${k}" class="${i === 0 ? 'active' : ''}">${t(k)}</a>`).join('');
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-cat],[data-fur],[data-col]'); if (!a) return;
    e.preventDefault();
    if (a.dataset.cat) { $$('.js-cats-chips a').forEach((x) => x.classList.toggle('active', x.dataset.cat === a.dataset.cat)); }
    if (a.dataset.fur) { S = fresh(); S.fur.add(a.dataset.fur); }
    if (a.dataset.col) { S = fresh(); COLLECTIONS[a.dataset.col](S); }
    onlyFavs = false; resetPage(); $('#mega').hidden = true; closeAll(); render(); scrollToList();
  });
  // «О салоне» — прокрутка к блоку о салоне (закрывает меню на телефоне)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('.js-to-about'); if (!a) return;
    e.preventDefault(); closeAll(); $('#mega').hidden = true;
    $('#about').scrollIntoView({ block: 'start' });   // плавность — из CSS (html { scroll-behavior: smooth })
  });
  $('#catalogToggle').addEventListener('click', (e) => { e.preventDefault(); $('#mega').hidden = !$('#mega').hidden; });
  document.addEventListener('click', (e) => { if (!e.target.closest('.header')) $('#mega').hidden = true; });

  /* ================= сортировка ================= */
  const SORTS = {
    pop: (a, b) => b.popularity - a.popularity,
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    'disc-desc': (a, b) => b.discount - a.discount,
    'disc-asc': (a, b) => a.discount - b.discount,
  };
  function buildSort() {
    $('#sortSelect').innerHTML = Object.keys(SORTS).map((k) => `<option value="${k}"${k === sort ? ' selected' : ''}>${t('sort_' + k)}</option>`).join('');
    $('#sortList').innerHTML = Object.keys(SORTS).map((k) => `<label class="radio"><input type="radio" name="sort" value="${k}"${k === sort ? ' checked' : ''}><span>${t('sort_' + k)}</span></label>`).join('');
    $('#sortLabel').textContent = t('sort_' + sort);
  }
  const setSort = (v) => { sort = v; resetPage(); buildSort(); render(); };
  $('#sortSelect').addEventListener('change', (e) => setSort(e.target.value));
  $('#sortList').addEventListener('change', (e) => { setSort(e.target.value); setTimeout(closeAll, 150); });

  /* ================= фильтр ================= */
  function rangeGroup(key, min, max, step) {
    return `<div class="f-group" data-range="${key}">
      <button type="button" class="f-group__title" data-t="${key === 'price' ? 'price' : 'length'}"></button>
      <div class="f-group__content">
        <div class="range-inputs"><label><span data-t="from"></span><input type="number" inputmode="numeric" data-i="0"></label><label><span data-t="to"></span><input type="number" inputmode="numeric" data-i="1"></label></div>
        <div class="dual"><div class="dual__track"></div><div class="dual__fill"></div>
          <input type="range" min="${min}" max="${max}" step="${step}" data-i="0" aria-label="min">
          <input type="range" min="${min}" max="${max}" step="${step}" data-i="1" aria-label="max"></div>
      </div></div>`;
  }
  function buildFilters() {
    let html = rangeGroup('price', PRICE_MIN, PRICE_MAX, 10000);
    for (const f of FACETS) {
      html += `<div class="f-group" data-facet="${f.key}"><button type="button" class="f-group__title" data-t="${f.title}"></button><div class="f-group__content"></div></div>`;
      if (f.key === 'type' && LEN_MAX > LEN_MIN) html += rangeGroup('length', LEN_MIN, LEN_MAX, 1);
    }
    $('#filtersBody').innerHTML = html;
    $$('.f-group__title').forEach((b) => b.addEventListener('click', () => b.parentElement.classList.toggle('collapsed')));
    $$('[data-range]').forEach((g) => {
      const key = g.dataset.range;
      const sliders = $$('input[type=range]', g), nums = $$('input[type=number]', g);
      const set = (i, v) => {
        v = Number(v); if (Number.isNaN(v)) return;
        const lo = +sliders[0].min, hi = +sliders[0].max;
        v = Math.max(lo, Math.min(hi, v));
        const r = [...S[key]]; r[i] = v;
        if (r[0] > r[1]) r[i === 0 ? 1 : 0] = v;
        S[key] = r; resetPage(); render();
      };
      sliders.forEach((s) => s.addEventListener('input', () => set(+s.dataset.i, s.value)));
      nums.forEach((n) => n.addEventListener('change', () => set(+n.dataset.i, n.value === '' ? (n.dataset.i === '0' ? -Infinity : Infinity) : n.value)));
    });
  }
  function syncFilters(total) {
    $$('#filtersBody [data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));
    $$('[data-range]').forEach((g) => {
      const key = g.dataset.range, r = S[key];
      const sliders = $$('input[type=range]', g), nums = $$('input[type=number]', g);
      const lo = +sliders[0].min, hi = Math.max(+sliders[0].max, lo + 1);
      sliders.forEach((s, i) => (s.value = r[i]));
      nums.forEach((n, i) => { if (document.activeElement !== n) n.value = r[i]; });
      const fill = $('.dual__fill', g);
      fill.style.left = ((r[0] - lo) / (hi - lo)) * 100 + '%';
      fill.style.right = (1 - (r[1] - lo) / (hi - lo)) * 100 + '%';
    });
    for (const f of FACETS) {
      const box = $(`[data-facet="${f.key}"] .f-group__content`);
      const counts = {};
      ALL.forEach((p) => { if (match(p, f.key)) counts[p[f.key]] = (counts[p[f.key]] || 0) + 1; });
      const opts = [...new Set(ALL.map((p) => p[f.key]).filter(Boolean))].sort((a, b) => (counts[b] || 0) - (counts[a] || 0));
      if (f.swatch) {
        box.innerHTML = `<div class="swatches">${opts.map((o) => `<button type="button" class="swatch${S[f.key].has(o) ? ' on' : ''}" data-v="${esc(o)}" title="${tv(o)} (${counts[o] || 0})" aria-label="${tv(o)}" aria-pressed="${S[f.key].has(o)}" style="background:${COLORS[o] || '#b9b4ad'}"></button>`).join('')}</div>`;
      } else {
        const expanded = box.dataset.expanded === '1';
        const lim = f.limit && !expanded ? f.limit : opts.length;
        box.innerHTML = opts.slice(0, lim).map((o) => `<label class="check"><input type="checkbox" data-v="${esc(o)}"${S[f.key].has(o) ? ' checked' : ''}${!counts[o] && !S[f.key].has(o) ? ' disabled' : ''}> <span>${tv(o)}</span><span class="cnt">${counts[o] || 0}</span></label>`).join('') +
          (f.limit && opts.length > f.limit ? `<button type="button" class="more-btn">${expanded ? t('less') : t('more', opts.length - f.limit)}</button>` : '');
      }
    }
    const n = activeCount();
    $('#filterBadge').hidden = !n; $('#filterBadge').textContent = n;
    $('#applyFilters').textContent = t('showN', total);
  }
  $('#filtersBody').addEventListener('change', (e) => {
    const inp = e.target.closest('[data-facet] input[type=checkbox]'); if (!inp) return;
    const key = inp.closest('[data-facet]').dataset.facet;
    inp.checked ? S[key].add(inp.dataset.v) : S[key].delete(inp.dataset.v);
    resetPage(); render();
  });
  $('#filtersBody').addEventListener('click', (e) => {
    const sw = e.target.closest('.swatch');
    if (sw) { const set = S.color; set.has(sw.dataset.v) ? set.delete(sw.dataset.v) : set.add(sw.dataset.v); resetPage(); render(); return; }
    const more = e.target.closest('.more-btn');
    if (more) { const box = more.parentElement; box.dataset.expanded = box.dataset.expanded === '1' ? '0' : '1'; render(); }
  });

  /* ================= активные фильтры (плашки) ================= */
  function renderChips() {
    const ch = [];
    if (onlyFavs) ch.push(['favs', '', t('favs')]);
    if (S.q) ch.push(['q', '', `${t('searchFor')}: ${S.q}`]);
    if (S.price[0] !== PRICE_MIN || S.price[1] !== PRICE_MAX) ch.push(['price', '', `${t('price')}: ${money(S.price[0])} – ${money(S.price[1])}`]);
    if (S.length[0] !== LEN_MIN || S.length[1] !== LEN_MAX) ch.push(['length', '', `${t('length')}: ${S.length[0]}–${S.length[1]}`]);
    FACETS.forEach((f) => S[f.key].forEach((v) => ch.push([f.key, v, tv(v)])));
    $('#chips').innerHTML = ch.map(([k, v, label]) => `<button class="chip" data-k="${k}" data-v="${esc(v)}">${esc(label)} <span aria-hidden="true">✕</span></button>`).join('') +
      (ch.length > 1 ? `<button class="chip chip--reset js-reset">${t('resetAll')}</button>` : '');
  }
  $('#chips').addEventListener('click', (e) => {
    const c = e.target.closest('.chip[data-k]'); if (!c) return;
    const { k, v } = c.dataset;
    if (k === 'favs') onlyFavs = false;
    else if (k === 'q') { S.q = ''; $('#searchInput').value = ''; }
    else if (k === 'price') S.price = [PRICE_MIN, PRICE_MAX];
    else if (k === 'length') S.length = [LEN_MIN, LEN_MAX];
    else S[k].delete(v);
    resetPage(); render();
  });

  /* ================= товары ================= */
  function card(p) {
    const name = esc(pname(p));
    const labels = (p.isNew ? '<span class="label label--new">NEW</span>' : '') + (p.discount ? `<span class="label label--sale"><small>${t('benefit')}</small>−${p.discount}%</span>` : '');
    const img = p.image ? `<img src="${esc(p.image)}" alt="${name}" loading="lazy">` : coatSVG(p);
    const months = B.installment && B.installment.months;
    return `<article class="card" data-id="${p.id}">
      <a href="#" class="card__img" aria-label="${name}">${img}<span class="labels">${labels}</span></a>
      <button class="icon-btn card__fav${favs.has(p.id) ? ' on' : ''}" data-fav="${p.id}" aria-label="${t('toFav')}" aria-pressed="${favs.has(p.id)}">
        <svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9.2-8.6C1.2 8.2 3 4.8 6.4 4.5c2-.2 3.4 1 4.1 2 .5.7 2.5.7 3 0 .7-1 2.1-2.2 4.1-2 3.4.3 5.2 3.7 3.6 6.9C19 15.6 12 20 12 20z"/></svg></button>
      <a href="#" class="card__name">${name}</a>
      <div class="card__prices"><span class="card__price">${money(p.price)}</span>${p.oldPrice ? `<span class="card__old">${money(p.oldPrice)}</span>` : ''}</div>
      ${months ? `<div class="card__inst">${t('perMonth', money(Math.ceil(p.price / months / 100) * 100))}</div>` : ''}
      <div class="card__sku">${t('sku')} ${p.sku}</div>
    </article>`;
  }
  function pager(total) {
    const pages = Math.ceil(total / PER_PAGE);
    if (pages <= 1) return '';
    const nums = [...new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages))].sort((a, b) => a - b);
    let html = `<button data-page="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="${t('back')}">‹</button>`;
    nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) html += '<span>…</span>'; html += `<button data-page="${n}" class="${n >= pageFrom && n <= page ? 'on' : ''}">${n}</button>`; });
    return html + `<button data-page="${page + 1}" ${page === pages ? 'disabled' : ''} aria-label="${t('next')}">›</button>`;
  }
  function render() {
    const items = ALL.filter((p) => match(p)).sort(SORTS[sort]);
    const pages = Math.max(1, Math.ceil(items.length / PER_PAGE));
    if (page > pages) page = pages;
    if (pageFrom > page) pageFrom = page;
    $('#grid').innerHTML = items.slice((pageFrom - 1) * PER_PAGE, page * PER_PAGE).map(card).join('');
    $('#empty').hidden = items.length > 0;
    $('#showMore').hidden = page >= pages;
    $('#pager').innerHTML = pager(items.length);
    $('#countLabel').textContent = t('models', items.length);
    $('#title').textContent = onlyFavs ? t('favs') : S.q ? `${t('searchFor')}: «${S.q}»` : t('allCoats');
    $$('.js-fav-count').forEach((el) => { el.textContent = favs.size; el.hidden = !favs.size; });
    $$('.js-fav-toggle').forEach((el) => el.classList.toggle('on', onlyFavs));
    renderChips();
    syncFilters(items.length);
  }
  const scrollToList = () => { const y = $('.catalog-head').getBoundingClientRect().top + scrollY - 70; if (scrollY > y) window.scrollTo({ top: y, behavior: 'smooth' }); };
  $('#pager').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-page]'); if (!b || b.disabled) return;
    pageFrom = page = +b.dataset.page; render(); scrollToList();
  });
  $('#showMore').addEventListener('click', () => { page++; render(); });
  $('#grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-fav]');
    if (b) { const id = +b.dataset.fav; favs.has(id) ? favs.delete(id) : favs.add(id); store.set('favs', [...favs]); render(); return; }
    const a = e.target.closest('a');
    if (a) { e.preventDefault(); const p = ALL.find((x) => x.id === +a.closest('.card').dataset.id); if (p) openProduct(p); }
  });

  /* ================= карточка товара (окно) ================= */
  let curProduct = null;
  function renderProduct(p) {
    const name = esc(pname(p));
    const months = B.installment && B.installment.months;
    const labels = (p.isNew ? '<span class="label label--new">NEW</span>' : '') + (p.discount ? `<span class="label label--sale"><small>${t('benefit')}</small>−${p.discount}%</span>` : '');
    const specs = [['furKind', p.fur && tv(p.fur)], ['type', p.type && tv(p.type)], ['color', p.color && tv(p.color)], ['length', p.length], ['trim', p.trim && tv(p.trim)], ['collar', p.collar && tv(p.collar)]].filter(([, v]) => v != null && v !== '');
    const thumbs = p.images.length > 1 ? `<div class="product__thumbs">${p.images.map((u, i) => `<button type="button" class="${i ? '' : 'on'}" data-img="${esc(u)}" aria-label="${t('photo')} ${i + 1}"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join('')}</div>` : '';
    $('#productView').innerHTML = `
      <div class="product__media"><div class="product__img">${p.image ? `<img src="${esc(p.image)}" alt="${name}">` : coatSVG(p)}<span class="labels">${labels}</span></div>${thumbs}</div>
      <div class="product__info">
        <h3 class="product__name">${name}</h3>
        <div class="card__sku">${t('sku')} ${p.sku}</div>
        <div class="product__prices"><span class="product__price">${money(p.price)}</span>${p.oldPrice ? `<span class="card__old">${money(p.oldPrice)}</span>` : ''}</div>
        ${months ? `<div class="card__inst">${t('perMonth', money(Math.ceil(p.price / months / 100) * 100))} · ${esc(L(B.installment.label))}</div>` : ''}
        ${pdesc(p) ? `<p class="product__desc">${esc(pdesc(p))}</p>` : ''}
        <h4 class="product__h">${t('specs')}</h4>
        <dl class="product__specs">${specs.map(([k, v]) => `<dt>${t(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        <div class="product__actions">
          ${B.whatsapp ? `<a class="btn btn--wa btn--block" href="${waUrl(t('waOrder', pname(p), p.sku, money(p.price)))}" target="_blank" rel="noopener">${t('orderWa')}</a>` : ''}
          ${phoneRows('btn--outline', t('call'), t('waOrder', pname(p), p.sku, money(p.price)))}
        </div>
        <p class="stock-note">${t('stockNote')}</p>
      </div>`;
  }
  $('#productView').addEventListener('click', (e) => {
    const b = e.target.closest('[data-img]'); if (!b) return;
    $('.product__img img', $('#productView')).src = b.dataset.img;
    $$('.product__thumbs button', $('#productView')).forEach((x) => x.classList.toggle('on', x === b));
  });
  function openProduct(p) { curProduct = p; renderProduct(p); open($('#productModal')); $('#productModal .modal__box').scrollTop = 0; }
  $$('.js-fav-toggle').forEach((b) => b.addEventListener('click', () => { onlyFavs = !onlyFavs; resetPage(); closeAll(); render(); scrollToList(); }));
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.js-reset')) return;
    S = fresh(); onlyFavs = false; resetPage(); $('#searchInput').value = ''; render();
  });

  /* ================= модалки и шторки ================= */
  const overlay = $('#overlay');
  let lastFocus = null;
  function open(el) {
    closeAll(); lastFocus = document.activeElement;
    el.classList.add('on'); el.setAttribute('aria-hidden', 'false'); overlay.classList.add('on'); document.body.classList.add('locked');
    const f = el.classList.contains('modal') && $('input:not([type=checkbox]):not([type=radio])', el);
    if (f && matchMedia('(hover: hover)').matches) setTimeout(() => f.focus(), 60);
  }
  function closeAll() {
    $$('.modal.on, .drawer.on, .filters.on').forEach((m) => { m.classList.remove('on'); m.setAttribute('aria-hidden', 'true'); });
    if ($('#filters').getAttribute('aria-hidden') === 'true' && !isPhone()) $('#filters').setAttribute('aria-hidden', 'false');
    overlay.classList.remove('on'); document.body.classList.remove('locked');
    if (lastFocus && lastFocus.focus) { lastFocus.focus({ preventScroll: true }); lastFocus = null; }
  }
  const isPhone = () => matchMedia('(max-width: 960px)').matches;
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); open($('#' + o.dataset.open)); return; }
    if (e.target.closest('[data-close]') || e.target === overlay || e.target.classList.contains('modal')) closeAll();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeAll(); $('#mega').hidden = true; } });
  $('#openFilters').addEventListener('click', () => open($('#filters')));
  $('#applyFilters').addEventListener('click', () => { closeAll(); scrollToList(); });
  matchMedia('(max-width: 960px)').addEventListener('change', () => { closeAll(); $('#filters').setAttribute('aria-hidden', String(isPhone())); });
  $('#filters').setAttribute('aria-hidden', String(isPhone()));

  // свайп вниз закрывает нижние шторки на телефоне
  $$('.modal__box').forEach((box) => {
    let y0 = null;
    box.addEventListener('touchstart', (e) => { y0 = box.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
    box.addEventListener('touchend', (e) => { if (y0 != null && e.changedTouches[0].clientY - y0 > 80 && isPhone()) closeAll(); y0 = null; });
  });

  // прилипающая панель «Фильтр / Сортировка» получает тень при прокрутке
  const tb = $('#toolbar');
  new IntersectionObserver(([en]) => tb.classList.toggle('stuck', en.intersectionRatio < 1), { rootMargin: '-57px 0px 0px 0px', threshold: 1 }).observe(tb);

  $('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); S.q = $('#searchInput').value.trim(); onlyFavs = false; resetPage(); render(); closeAll(); $('#searchInput').blur(); scrollToList(); });

  $('#askForm').addEventListener('submit', (e) => {
    e.preventDefault();
    // заявка уходит в WhatsApp салона (как на прежнем сайте); позже можно подключить CRM / Telegram-бот
    const d = Object.fromEntries(new FormData(e.target));
    if (B.whatsapp) window.open(waUrl(t('waAsk', d.name.trim(), d.phone, (d.msg || '').trim())), '_blank', 'noopener');
    $('#askFormWrap').hidden = true; $('#askDone').hidden = false;
    setTimeout(() => { closeAll(); e.target.reset(); $('#askFormWrap').hidden = false; $('#askDone').hidden = true; }, 2500);
  });

  // маска телефона +7 (7XX) XXX-XX-XX
  $('#askForm [name=phone]').addEventListener('input', (e) => {
    let d = e.target.value.replace(/\D/g, '').replace(/^8/, '7');
    if (d && d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    const p = [d.slice(1, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)];
    e.target.value = !d ? '' : '+7' + (p[0] ? ` (${p[0]}` : '') + (p[0].length === 3 ? ')' : '') + (p[1] ? ` ${p[1]}` : '') + (p[2] ? `-${p[2]}` : '') + (p[3] ? `-${p[3]}` : '');
  });

  // футер: на телефоне колонки — аккордеон
  const syncFooter = () => $$('.footer__col').forEach((d) => (d.open = !isPhone()));
  matchMedia('(max-width: 960px)').addEventListener('change', syncFooter);
  syncFooter();

  if (!store.get('cookieOk', false)) $('#cookie').hidden = false;
  $('#cookieOk').addEventListener('click', () => { store.set('cookieOk', true); $('#cookie').hidden = true; });

  applyBrand();
  buildFilters();
  applyTexts();
  render();
})();

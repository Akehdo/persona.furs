'use strict';
// Вход в админку: один логин/пароль из переменных окружения, подписанная cookie-сессия.
const crypto = require('node:crypto');

const LOGIN = process.env.ADMIN_LOGIN || 'admin';
const PASSWORD = process.env.ADMIN_PASSWORD || '';
const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const COOKIE = 'pf_admin';
const TTL = 7 * 24 * 3600 * 1000;                                        // сессия живёт 7 дней
// «версия» пароля в сессии: сменили ADMIN_PASSWORD — все старые входы перестают работать
const PV = crypto.createHash('sha256').update(SECRET + PASSWORD).digest('base64url').slice(0, 12);

const hmac = (s) => crypto.createHmac('sha256', SECRET).update(s).digest('base64url');
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));

function issue(res, req) {
  const body = Buffer.from(JSON.stringify({ u: LOGIN, pv: PV, exp: Date.now() + TTL })).toString('base64url');
  res.cookie(COOKIE, `${body}.${hmac(body)}`, {
    httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/', maxAge: TTL,
  });
}
function read(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='));
  if (!raw) return null;
  const [body, mac] = raw.slice(COOKIE.length + 1).split('.');
  if (!body || !mac || !same(mac, hmac(body))) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    return p.exp > Date.now() && p.pv === PV ? p : null;
  } catch { return null; }
}

// не больше 8 неудачных попыток за 15 минут с одного IP
const fails = new Map();
function limited(ip) {
  const f = fails.get(ip);
  if (f && f.until < Date.now()) fails.delete(ip);
  return (fails.get(ip)?.n || 0) >= 8;
}
function fail(ip) {
  const f = fails.get(ip) || { n: 0, until: Date.now() + 15 * 60 * 1000 };
  f.n++; fails.set(ip, f);
}

module.exports = {
  enabled: !!PASSWORD,
  login(req, res) {
    if (!PASSWORD) return res.status(503).json({ error: 'Админка выключена: не задан ADMIN_PASSWORD' });
    if (limited(req.ip)) return res.status(429).json({ error: 'Слишком много попыток. Попробуйте через 15 минут.' });
    const { login = '', password = '' } = req.body || {};
    // оба сравнения выполняются всегда — время ответа не подсказывает, что именно неверно
    const ok = same(login.trim(), LOGIN) & same(password, PASSWORD);
    if (!ok) { fail(req.ip); return res.status(401).json({ error: 'Неверный логин или пароль' }); }
    fails.delete(req.ip);
    issue(res, req);
    res.json({ ok: true, login: LOGIN });
  },
  logout(req, res) { res.clearCookie(COOKIE, { path: '/' }); res.json({ ok: true }); },
  session(req, res) { const s = read(req); res.json({ auth: !!s, login: s ? s.u : null, enabled: !!PASSWORD }); },
  // защита API: валидная сессия + заголовок X-Admin (обычная форма с чужого сайта его не пришлёт)
  require(req, res, next) {
    if (!read(req)) return res.status(401).json({ error: 'Нужно войти' });
    if (req.method !== 'GET' && req.get('X-Admin') !== '1') return res.status(403).json({ error: 'Запрос отклонён' });
    next();
  },
};

// Kho dữ liệu: Upstash Redis qua REST (gắn từ Vercel Marketplace). Chưa gắn thì dùng bộ nhớ tạm và báo rõ trên trang.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const PREFIX = 'nhip:';
const mem = global.__nhipMem || (global.__nhipMem = new Map());
const kind = URL_ && TOKEN ? 'redis' : 'memory';

async function cmd(args) {
  if (kind === 'memory') return memCmd(args);
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: JSON.stringify(args), signal: AbortSignal.timeout(10000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error('Redis: ' + (j.error || 'HTTP ' + r.status));
  return j.result;
}
function memCmd([c, k, ...rest]) {
  const now = Date.now();
  const live = (key) => { const e = mem.get(key); if (e && e.exp && e.exp < now) { mem.delete(key); return null; } return e || null; };
  c = String(c).toUpperCase();
  if (c === 'GET') { const e = live(k); return e ? e.v : null; }
  if (c === 'SET') {
    let nx = false, px = 0;
    for (let i = 1; i < rest.length; i++) { const o = String(rest[i]).toUpperCase(); if (o === 'NX') nx = true; if (o === 'PX') px = +rest[++i]; if (o === 'EX') px = +rest[++i] * 1000; }
    if (nx && live(k)) return null;
    mem.set(k, { v: String(rest[0]), exp: px ? now + px : 0 }); return 'OK';
  }
  if (c === 'DEL') return mem.delete(k) ? 1 : 0;
  if (c === 'MGET') return [k, ...rest].map((x) => { const e = live(x); return e ? e.v : null; });
  if (c === 'EVAL') { const key = rest[1], val = rest[2]; const e = live(key); if (e && e.v === val) { mem.delete(key); return 1; } return 0; }
  throw new Error('memory store: lệnh chưa hỗ trợ ' + c);
}
const parse = (s) => { if (s == null) return null; try { return JSON.parse(s); } catch (e) { return null; } };
const store = {
  kind,
  async get(k) { return parse(await cmd(['GET', PREFIX + k])); },
  async mget(keys) { const r = await cmd(['MGET', ...keys.map((k) => PREFIX + k)]); return r.map(parse); },
  async set(k, v) { await cmd(['SET', PREFIX + k, JSON.stringify(v)]); },
  async setEx(k, v, sec) { await cmd(['SET', PREFIX + k, JSON.stringify(v), 'EX', String(sec)]); },
  async del(k) { await cmd(['DEL', PREFIX + k]); },
  // Khoá để hai yêu cầu cùng lúc không ghi đè dữ liệu của nhau
  async withLock(fn, waitMs = 25000) {
    const id = Math.random().toString(36).slice(2), key = PREFIX + 'lock', end = Date.now() + waitMs;
    while (!(await cmd(['SET', key, id, 'NX', 'PX', '30000']))) {
      if (Date.now() > end) { const e = new Error('Nhịp đang xử lý việc khác, thử lại sau vài giây'); e.busy = true; throw e; }
      await new Promise((r) => setTimeout(r, 150 + Math.random() * 200));
    }
    try { return await fn(); } finally { await cmd(['EVAL', "if redis.call('get',KEYS[1])==ARGV[1] then return redis.call('del',KEYS[1]) else return 0 end", 1, key, id]).catch(() => {}); }
  }
};
module.exports = store;

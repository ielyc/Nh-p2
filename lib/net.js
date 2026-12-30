// Mọi lời gọi mạng nằm ở đây. Hàm nào cũng trả về { ok, ... } và KHÔNG BAO GIỜ throw,
// nên Gemini, Zalo hay email chết thì chỉ phần đó báo lỗi, phần khác vẫn chạy.
self.N = self.N || {};
(() => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const net = (N.net = {});
  net.fetch = (...a) => fetch(...a); // test thay hàm này để giả lập lỗi
  const timeoutSignal = (ms) => (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);

  // ---------- Gemini ----------
  const GEM = 'https://generativelanguage.googleapis.com/v1beta/';
  let modelCache = null; // { key, list }
  net.resetModels = () => { modelCache = null; };
  // Chọn model nhanh nhất còn dùng được cho key này. Ưu tiên model người dùng đặt trong cấu hình.
  async function models(key, preferred) {
    if (preferred) return [preferred.replace(/^models\//, '')];
    if (modelCache && modelCache.key === key) return modelCache.list;
    try {
      const r = await net.fetch(GEM + 'models?pageSize=200', { headers: { 'x-goog-api-key': key }, signal: timeoutSignal(15000) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return { error: { code: r.status, message: (j.error && j.error.message) || 'HTTP ' + r.status } };
      const score = (n) => { const v = (n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1]; let s = v ? +v * 10 : 0; if (/flash-lite/.test(n)) s += 1000; else if (/flash/.test(n)) s += 500; if (/pro/.test(n)) s -= 30; if (/(exp|thinking|preview|image|tts|audio|live|embedding|learnlm|gemma|robotics|computer|native)/.test(n)) s -= 50; return s; };
      const list = (j.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent') && /gemini/.test(m.name)).map((m) => m.name.replace(/^models\//, '')).sort((a, b) => score(b) - score(a)).slice(0, 2);
      if (!list.length) return { error: { code: 'NO_MODEL', message: 'Key này không có model Gemini nào dùng được' } };
      modelCache = { key, list };
      return list;
    } catch (e) { return { error: { code: 'NETWORK', message: e.message } }; }
  }

  // Theo bảng xử lý lỗi: 400/402/403/404 không thử lại; 408, 429 theo phút, 5xx thì chờ rồi thử; 429 theo ngày thì dừng.
  net.gemini = async ({ key, model, prompt, image, json = true, tries = 3, timeoutMs = 20000, baseMs = 800 }) => {
    if (!key) return { ok: false, error: { code: 'NO_KEY', message: 'Chưa có Gemini key' } };
    const list = await models(key, model);
    if (list.error) return { ok: false, error: list.error };
    let last = { code: 'UNKNOWN', message: 'Lỗi không rõ' };
    for (const m of list) {
      for (let i = 0; i < tries; i++) {
        let delay = baseMs * 2 ** i * (1 + Math.random() * 0.3);
        try {
          const res = await net.fetch(GEM + 'models/' + encodeURIComponent(m) + ':generateContent', {
            method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
            body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }].concat(image ? [{ inline_data: { mime_type: image.mime, data: image.data } }] : []) }], generationConfig: Object.assign({ temperature: 0.2 }, json ? { responseMimeType: 'application/json' } : {}) }),
            signal: timeoutSignal(timeoutMs)
          });
          const body = await res.json().catch(() => null);
          if (!res.ok) {
            const details = (body && body.error && body.error.details) || [];
            last = { code: res.status, message: (body && body.error && body.error.message) || 'HTTP ' + res.status };
            if (res.status === 429 && /PerDay/i.test(JSON.stringify(details))) return { ok: false, error: { code: 'DAILY_QUOTA', message: 'Hết hạn mức Gemini trong ngày' } };
            if (res.status === 404) { modelCache = null; break; } // model bị gỡ: thử model kế
            if (![408, 429].includes(res.status) && res.status < 500) return { ok: false, error: last };
            const hint = parseFloat((details.find((d) => d.retryDelay) || {}).retryDelay);
            if (hint > 30) break;
            if (hint > 0) delay = Math.max(delay, hint * 1000);
          } else {
            const parts = (body && body.candidates && body.candidates[0] && body.candidates[0].content && body.candidates[0].content.parts) || [];
            const text = parts.filter((p) => !p.thought).map((p) => p.text || '').join('');
            if (!text) return { ok: false, error: { code: 'EMPTY', message: (body && body.promptFeedback && body.promptFeedback.blockReason) || 'Gemini trả về rỗng' } };
            if (!json) return { ok: true, data: text, model: m };
            try { return { ok: true, data: JSON.parse(text.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, '')), model: m }; }
            catch (e) { last = { code: 'BAD_JSON', message: 'Gemini trả JSON hỏng' }; }
          }
        } catch (e) {
          last = { code: e.name === 'TimeoutError' || e.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK', message: e.message };
        }
        if (i < tries - 1) await wait(delay);
      }
      if (last.code === 'NETWORK' || last.code === 'TIMEOUT') break; // mất mạng thì đổi model cũng vô ích
    }
    return { ok: false, error: last };
  };
  net.checkGemini = async (key, model) => {
    if (!key) return { ok: false, error: { code: 'NO_KEY', message: 'Chưa có Gemini key' } };
    modelCache = null;
    const l = await models(key, model);
    return l.error ? { ok: false, error: l.error } : { ok: true, model: l[0] };
  };

  // ---------- Zalo Bot ----------
  const ZALO = 'https://bot-api.zaloplatforms.com/bot';
  async function zalo(token, method, body, timeoutMs = 15000) {
    if (!token) return { ok: false, error: { code: 'NO_TOKEN', message: 'Chưa có Bot Token' } };
    try {
      const r = await net.fetch(ZALO + token + '/' + method, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}), signal: timeoutSignal(timeoutMs) });
      const j = await r.json().catch(() => null);
      if (!j) return { ok: false, error: { code: r.status, message: 'Zalo trả về không đọc được (HTTP ' + r.status + ')' } };
      if (!j.ok) return { ok: false, error: { code: j.error_code || r.status, message: j.description || 'Zalo báo lỗi' } };
      return { ok: true, result: j.result };
    } catch (e) { return { ok: false, error: { code: e.name === 'TimeoutError' || e.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK', message: e.message } }; }
  }
  net.zaloMe = (token) => zalo(token, 'getMe');
  net.zaloUpdates = async (token, waitSec) => {
    const r = await zalo(token, 'getUpdates', { timeout: waitSec }, (waitSec + 10) * 1000);
    if (!r.ok && (r.error.code === 408 || r.error.code === 'TIMEOUT')) return { ok: true, updates: [] };
    if (!r.ok) return r;
    return { ok: true, updates: Array.isArray(r.result) ? r.result : r.result ? [r.result] : [] };
  };
  net.zaloSend = async (token, chatId, text) => {
    const r = await zalo(token, 'sendMessage', { chat_id: chatId, text: String(text).slice(0, 1900) });
    if (!r.ok) return r;
    return r.result && r.result.message_id ? { ok: true, id: r.result.message_id } : { ok: false, error: { code: 'NO_ID', message: 'Zalo không trả mã tin' } };
  };

  // ---------- Email qua Google Apps Script ----------
  net.email = async ({ url, secret, to, subject, html, text, attachments }) => {
    if (!url) return { ok: false, error: { code: 'NO_EMAIL', message: 'Chưa cài email' } };
    try {
      const r = await net.fetch(url, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ app: 'nhip', secret: secret || '', to, subject, html, text }, attachments && attachments.length ? { attachments } : {})), redirect: 'follow', signal: timeoutSignal(25000) });
      const raw = await r.text();
      let j = null; try { j = JSON.parse(raw); } catch (e) { /* trang HTML */ }
      if (!j) return { ok: false, error: { code: 'NOT_JSON', message: 'Apps Script không trả JSON: kiểm tra đã triển khai Web app quyền "Anyone" và URL kết thúc bằng /exec' } };
      return j.ok ? { ok: true, remaining: j.remaining, attached: j.attachments } : { ok: false, error: { code: 'SCRIPT', message: j.error || 'Apps Script báo lỗi' } };
    } catch (e) { return { ok: false, error: { code: 'NETWORK', message: e.message } }; }
  };
})();

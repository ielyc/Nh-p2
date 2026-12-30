// Lõi Nhịp trên Vercel: nạp bộ quy tắc dùng chung với trang web, giữ trạng thái trong Redis,
// gửi Zalo và email, chạy nhắc hạn, và gọi agent cho các tin nhắn tự do.
process.env.TZ = process.env.NHIP_TZ || 'Asia/Ho_Chi_Minh'; // máy chủ Vercel chạy giờ UTC; Nhịp tính hạn theo giờ Việt Nam
global.self = global;
require('../lib/util.js'); require('../lib/sop.js'); require('../lib/parse.js'); require('../lib/net.js');
require('../lib/engine.js'); require('../lib/knowledge.js'); require('../lib/ops.js'); require('../lib/ooxml.js'); require('../lib/report.js'); require('../lib/flow.js'); require('../lib/chat.js'); require('../lib/pro.js');
const crypto = require('crypto');
const store = require('./store');
const TEAM = require('./team');
const { U, E, net } = global.N;
E.__netCheck = (key) => net.checkGemini(key);
const agent = require('./agent');
const files = require('./files');
let HOST = '';
async function hostNow() { if (!HOST) { const h = await store.get('host'); if (h) HOST = 'https://' + h; } return HOST; }
// Zalo: đặt và gỡ webhook (net.js của extension chưa có hai lệnh này)
async function zaloCall(token, method, body) {
  if (!token) return { ok: false, error: { code: 'NO_TOKEN', message: 'Chưa có Bot Token' } };
  try {
    const r = await fetch('https://bot-api.zaloplatforms.com/bot' + token + '/' + method, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(15000) });
    const j = await r.json().catch(() => null);
    if (!j) return { ok: false, error: { code: r.status, message: 'Zalo trả về không đọc được (HTTP ' + r.status + ')' } };
    return j.ok ? { ok: true, result: j.result } : { ok: false, error: { code: j.error_code || r.status, message: j.description || 'Zalo báo lỗi' } };
  } catch (e) { return { ok: false, error: { code: 'NETWORK', message: e.message } }; }
}
net.zaloSetWebhook = (token, url, secret) => zaloCall(token, 'setWebhook', { url, secret_token: secret });
net.zaloDeleteWebhook = (token) => zaloCall(token, 'deleteWebhook', {});

// ---------- trạng thái ----------
function fresh() {
  const S = E.fresh(Date.now());
  S.people = TEAM.map((p) => ({ id: U.uid(), name: p.name, role: p.role, email: p.email || '', chatId: null, aliases: [] }));
  S.settings.readGroup = false;
  return S;
}
function migrate(S) {
  S.incidents = S.incidents || []; S.regCode = S.regCode || E.regCode(); S.seen = S.seen || []; S.costs = S.costs || [];
  S.settings = Object.assign({}, E.fresh(0).settings, S.settings, { readGroup: false });
  return S;
}
async function loadState() { const S = await store.get('state'); if (S && S.v === 2) return migrate(S); const f = migrate(fresh()); f.__new = true; return f; }
const snap = (S) => { const r = S.rev; delete S.rev; const s = JSON.stringify(S); S.rev = r; return s; };
// Mọi thay đổi đi qua đây: khoá, đọc, sửa, ghi lại nếu có đổi
async function txn(fn) {
  return store.withLock(async () => {
    const S = await loadState(); const before = snap(S);
    const out = await fn(S);
    if (S.log.length > 1500) S.log.splice(0, S.log.length - 1500);
    const isNew = S.__new; delete S.__new;
    if (isNew || snap(S) !== before) { S.rev = (S.rev || 0) + 1; await store.set('state', S); }
    return out;
  });
}

// ---------- khoá và trạng thái kết nối ----------
async function keys() {
  const k = (await store.get('keys')) || {};
  return {
    token: process.env.BOT_TOKEN || k.botToken || '', gemini: process.env.GEMINI_KEY || k.geminiKey || '', model: process.env.GEMINI_MODEL || k.geminiModel || '',
    emailUrl: process.env.EMAIL_SCRIPT_URL || k.emailScriptUrl || '', emailSecret: process.env.EMAIL_SECRET || k.emailSecret || '',
    src: { botToken: process.env.BOT_TOKEN ? 'env' : k.botToken ? 'web' : '', geminiKey: process.env.GEMINI_KEY ? 'env' : k.geminiKey ? 'web' : '', emailScriptUrl: process.env.EMAIL_SCRIPT_URL ? 'env' : k.emailScriptUrl ? 'web' : '', emailSecret: process.env.EMAIL_SECRET ? 'env' : k.emailSecret ? 'web' : '' }
  };
}
async function setStatus(part, val) { const s = (await store.get('status')) || {}; s[part] = Object.assign({ at: Date.now() }, val); await store.set('status', s); }
async function checkConnections() {
  const k = await keys();
  const pause = await store.get('geminiPause');
  if (pause && pause > Date.now()) await setStatus('gemini', { ok: false, code: 'DAILY_QUOTA', msg: 'Hết hạn mức Gemini trong ngày. Nhịp tạm nghỉ Gemini đến khoảng ' + U.hm(pause) + ', mọi việc khác vẫn chạy bằng quy tắc' });
  else { const g = await net.checkGemini(k.gemini, k.model); await setStatus('gemini', g.ok ? { ok: true, model: g.model } : { ok: false, code: g.error.code, msg: g.error.message }); }
  if (k.token) { const z = await net.zaloMe(k.token); await setStatus('zalo', z.ok ? { ok: true, name: (z.result && (z.result.display_name || z.result.account_name)) || 'Bot' } : { ok: false, code: z.error.code, msg: z.error.message }); }
  else await setStatus('zalo', { ok: false, code: 'NO_TOKEN', msg: 'Chưa có Bot Token' });
  await setStatus('email', k.emailUrl ? { ok: true, pending: true } : { ok: false, code: 'NO_EMAIL', msg: 'Chưa cài (không bắt buộc)' });
  await setStatus('config', { found: true, report: [store.kind === 'redis' ? 'Dữ liệu lưu trong Upstash Redis' : 'CHƯA GẮN Upstash Redis: dữ liệu sẽ mất khi Vercel khởi động lại'] });
}
const geminiAllowed = async () => { const p = await store.get('geminiPause'); return !(p && p > Date.now()); };
async function geminiFailed(err) {
  const pause = err.code === 'DAILY_QUOTA' ? 6 * 3600e3 : err.code === 429 ? 60e3 : 0;
  if (pause) await store.set('geminiPause', Date.now() + pause);
  await setStatus('gemini', { ok: false, code: err.code, msg: err.message + (pause > 60e3 ? '. Nhịp tạm nghỉ Gemini vài giờ, mọi việc khác vẫn chạy bằng quy tắc' : '') });
}

// ---------- gửi hàng đợi Zalo và email; lỗi thì thử lại sau ----------
async function flush() {
  const k = await keys();
  for (let round = 0; round < 3; round++) {
    const n = await txn(async (S) => {
      const now = Date.now();
      const due = S.outbox.filter((o) => o.status === 'queued' && o.nextAt <= now).slice(0, 10);
      for (const o of due) {
        if (o.kind === 'email' && !k.emailUrl) { S.outbox = S.outbox.filter((x) => x.id !== o.id); continue; } // chưa cài email: bỏ qua, Zalo vẫn gửi
        const r = o.kind === 'zalo' ? await net.zaloSend(k.token, o.chatId, o.text) : await net.email({ url: k.emailUrl, secret: k.emailSecret, to: o.to, subject: o.subject, html: o.html, text: o.text, attachments: o.attachments });
        if (o.kind === 'zalo') await setStatus('zalo', r.ok ? { ok: true, name: (((await store.get('status')) || {}).zalo || {}).name } : { ok: false, code: r.error.code, msg: r.error.message });
        else await setStatus('email', r.ok ? { ok: true, remaining: r.remaining } : { ok: false, code: r.error.code, msg: r.error.message });
        if (r.ok) {
          S.sent[o.opKey] = { at: Date.now(), id: r.id || null };
          S.outbox = S.outbox.filter((x) => x.id !== o.id);
          E.log(S, 'send', o.label + ': ' + (o.kind === 'email' ? o.subject : o.text.split('\n')[0].slice(0, 140)), { ref: r.id || null });
        } else {
          o.tries++; o.err = r.error.message;
          const permanent = ['NO_TOKEN', 'NO_EMAIL', 'NOT_JSON', 'SCRIPT', 400, 401, 403, 404].includes(r.error.code) || o.tries >= 6;
          if (permanent) { o.status = 'failed'; E.log(S, 'error', 'Không gửi được (' + o.label + '): ' + r.error.message + '. Bấm "Gửi lại" ở trang Nhịp sau khi sửa.'); }
          else o.nextAt = Date.now() + Math.min(60e3 * 2 ** o.tries, 15 * 60e3);
        }
      }
      const ks = Object.keys(S.sent); if (ks.length > 3000) ks.slice(0, ks.length - 3000).forEach((x) => delete S.sent[x]);
      return due.length;
    });
    if (!n) break;
  }
}

// ---------- Gemini cho việc đọc booking tự do ----------
async function analyze(text, name) {
  const S0 = await loadState();
  let plan = E.buildPlan(S0, { text, name });
  const weak = plan.kind === 'shipment' ? plan.shipment.missing.filter((m) => ['si', 'vgm', 'cy', 'code', 'booking'].includes(m)).length >= 2 : plan.kind === 'free';
  if (!weak) return plan;
  const k = await keys();
  if (!k.gemini) { plan.notes.push('Chưa có Gemini key nên Nhịp chỉ đọc bằng quy tắc'); return plan; }
  if (!(await geminiAllowed())) { plan.notes.push('Gemini đang tạm nghỉ (hết hạn mức), Nhịp đọc bằng quy tắc'); return plan; }
  const r = await net.gemini({ key: k.gemini, model: k.model, prompt: E.planPrompt(S0, text), tries: 2, timeoutMs: 20000 });
  if (!r.ok) { await geminiFailed(r.error); plan.notes.push('Gemini lỗi (' + r.error.message + '), dùng kết quả đọc bằng quy tắc'); return plan; }
  await setStatus('gemini', { ok: true, model: r.model });
  const better = E.buildPlan(S0, { text, name }, r.data);
  return better.tasks.length ? better : plan;
}

// ---------- agent: tin tự do, câu hỏi, tình huống phát sinh ----------
async function runAgent({ text, actorId, chatId, channel, history, mode, lang }) {
  const k = await keys();
  const ok = k.gemini && (await geminiAllowed());
  const res = await agent.run({ text, actorId, chatId, channel, history, mode, lang, key: ok ? k.gemini : '', model: k.model, read: loadState, txn, onError: geminiFailed, onOk: (m) => setStatus('gemini', { ok: true, model: m }) });
  return res;
}

// ---------- trợ lý chat góc phải (trang quản lý và trang việc riêng) ----------
async function chat({ q, history, actorId, scope, lang }) {
  q = String(q || '').trim().slice(0, 600);
  if (!q) return { answer: 'Bạn muốn hỏi gì? Ví dụ: lô HCM-0412 đến đâu rồi, VGM là gì, hôm nay tôi làm gì trước.', by: 'rules', suggest: [] };
  const hist = (Array.isArray(history) ? history : []).slice(-8).map((m) => ({ role: m.role === 'bot' ? 'model' : 'user', text: String(m.text || '').slice(0, 800) })).filter((m) => m.text);
  const S = await loadState();
  const actor = S.people.find((p) => p.id === actorId) || null;
  const L = lang || (actor && actor.lang) || 'vi';
  const direct = E.chatDirect(S, q, actor, scope);
  if (direct && L === 'vi') return Object.assign({ by: 'data' }, direct);
  const r = await runAgent({ text: q, actorId, chatId: null, channel: 'chat', history: hist, mode: scope, lang: L });
  if (direct && r.by !== 'gemini') return Object.assign({ by: 'data' }, direct);
  await flush();
  const S2 = await loadState();
  return { answer: r.text, by: r.by, tools: r.tools, suggest: E.chatSuggest(S2, q, actor, scope) };
}

// ---------- nhận tin Zalo ----------
function actorFor(S, u) {
  const msg = u.message || {}, chat = msg.chat || {}, from = msg.from || {};
  if (chat.chat_type === 'GROUP') return S.people.find((p) => from.id && p.groupUid === from.id) || E.findPerson(S, from.display_name || from.name) || null;
  return S.people.find((p) => p.chatId === chat.id) || null;
}
async function incoming(u) {
  await hostNow();
  if (u && u.result && !u.message) u = u.result;
  const msg = u && (u.message || u.edited_message);
  if (!msg || !msg.chat) return { skip: true };
  const mid = msg.message_id || (msg.chat.id + ':' + msg.date + ':' + String(msg.text || '').slice(0, 30));
  const out = await txn(async (S) => {
    if (S.seen.includes(mid)) return { dup: true };
    S.seen.push(mid); if (S.seen.length > 300) S.seen.splice(0, S.seen.length - 300);
    const a0 = actorFor(S, u);
    if (a0 && /^(link|trang|trang cua toi|trang viec|link trang)$/.test(U.norm(msg.text || '').replace(/@\S+(\s+(ai|agent|nhip|bot))*/g, '').trim())) {
      const l = await meLink(S, a0);
      E.toChat(S, msg.chat.id, l ? 'Trang việc của ' + a0.name + ' (chỉ bạn mở, đừng gửi cho người khác):\n' + l + '\nTrên trang này bạn nhận việc, nộp bản kèm link file, báo vướng.' : 'Trưởng nhóm cần mở trang quản lý Nhịp một lần để Nhịp biết địa chỉ web.');
      return { linked: true };
    }
    const o = E.handleUpdate(S, u);
    if (o.reply && o.chatId) {
      let reply = o.reply;
      if (/^Đã đăng ký|Nhịp đã nhận ra bạn là/.test(reply)) { const a1 = actorFor(S, u); const l = a1 ? await meLink(S, a1) : ''; if (l) reply += '\n\nTrang việc riêng của bạn: ' + l; }
      E.toChat(S, o.chatId, reply);
    }
    const a = actorFor(S, u);
    return Object.assign(o, { actorId: a ? a.id : null, group: msg.chat.chat_type === 'GROUP' });
  });
  if (out.followup && out.followup.type === 'plan') {
    const plan = await analyze(out.followup.text, out.followup.name);
    await txn(async (S) => {
      const res = E.addDraft(S, plan);
      const who = [...new Set(plan.tasks.map((t) => S.people.find((p) => p.id === t.personId)).filter(Boolean).map((p) => p.name))];
      const txt = res.created ? 'Đã giao ' + res.created + ' việc cho ' + who.join(', ') + '.' : 'Nhịp lập kế hoạch ' + plan.tasks.length + ' việc' + (plan.shipment ? ' cho lô ' + (plan.shipment.code || plan.shipment.booking) : '') + ', chia cho ' + who.join(', ') + ':\n' + plan.tasks.slice(0, 10).map((t, i) => (i + 1) + '. ' + t.title + ' · ' + (S.people.find((p) => p.id === t.personId) || {}).name + ' · ' + U.when(t.due)).join('\n') + '\n\nNhắn "duyệt" để giao, hoặc sửa trên trang Nhịp.';
      if (out.followup.chatId) E.toChat(S, out.followup.chatId, txt);
    });
  } else if (out.followup && out.followup.type === 'ask') {
    const S9 = await loadState(); const a9 = S9.people.find((p) => p.id === out.actorId); const r = await runAgent({ text: out.followup.text, actorId: out.actorId, chatId: out.followup.chatId, channel: out.group ? 'group' : 'private', mode: a9 && a9.role === 'manager' ? 'manager' : 'staff', lang: a9 && a9.lang });
    await txn(async (S) => { if (out.followup.chatId && r.text) E.toChat(S, out.followup.chatId, r.text); E.log(S, 'ask', 'Agent: "' + out.followup.text.slice(0, 80) + '" → ' + (r.by === 'gemini' ? 'Gemini, ' + r.tools.length + ' thao tác' + (r.tools.length ? ' (' + r.tools.join(', ') + ')' : '') : 'quy tắc')); });
  }
  return out;
}
async function poll() {
  const info = (await store.get('webhook')) || {};
  if (info.on) return 0;
  const k = await keys(); if (!k.token) return 0;
  let n = 0;
  for (let i = 0; i < 10; i++) {
    const r = await net.zaloUpdates(k.token, 0);
    if (!r.ok) {
      // Zalo không cho hỏi tin khi bot đang đặt webhook: nghĩa là webhook đang bật, không phải lỗi
      if (/webhook/i.test(r.error.message) || r.error.code === 409) { if (!info.secret) await setStatus('zalo', { ok: false, code: 'WEBHOOK_LOST', msg: 'Bot đang bật webhook nhưng Nhịp chưa có mã bí mật (có thể do chưa gắn Upstash). Bấm "Nối webhook Zalo" ở trang Cài đặt.' }); break; }
      await setStatus('zalo', { ok: false, code: r.error.code, msg: r.error.message }); break;
    }
    if (!r.updates.length) break;
    for (const u of r.updates) { await incoming(u); n++; }
  }
  return n;
}
async function cycle(force) {
  const last = (await store.get('lastTick')) || 0;
  if (!force && Date.now() - last < 20000) return false;
  await store.set('lastTick', Date.now());
  await txn(async (S) => { E.tick(S); });
  await flush();
  if (await poll()) { await txn(async (S) => { E.tick(S); }); await flush(); }
  return true;
}

// ---------- trang việc của từng nhân viên ----------
const personToken = (S, p) => crypto.createHash('sha256').update('nhip-me|' + S.regCode + '|' + p.id).digest('hex').slice(0, 16);
async function hostUrl() { const h = await store.get('host'); return h ? 'https://' + h : ''; }
async function meLink(S, p) { const h = await hostUrl(); return h ? h + '/me.html?t=' + personToken(S, p) : ''; }
E.__meLink = (S, p) => (HOST ? HOST + '/me.html?t=' + personToken(S, p) : '');
const byToken = (S, t) => S.people.find((p) => t && personToken(S, p) === t) || null;
const OPEN_ = ['waiting', 'todo', 'accepted', 'blocked'];
function meView(S, p) {
  const now = E.clock(S);
  const mine = S.tasks.filter((t) => t.personId === p.id && t.status !== 'cancelled');
  const open = E.bySlack(S, mine.filter((t) => OPEN_.includes(t.status)));
  const done = mine.filter((t) => t.status === 'done').sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).slice(0, 5);
  const card = (t) => { const sh = S.shipments.find((x) => x.id === t.shipmentId); const k = N.SOP.knowFor ? N.SOP.knowFor(t) : null; return { id: t.id, code: t.code, title: t.title, ship: sh ? sh.code : '', status: t.status, due: t.due, dueText: U.when(t.due), slack: OPEN_.includes(t.status) ? E.slackMs(S, t) : null, needsReview: E.needsReview(t), output: E.outputName(t), versions: (t.versions || []).map((v) => ({ v: v.v, at: U.stamp(v.at), by: v.by, note: v.note, link: v.link, links: v.links || (v.link ? [v.link] : []), files: v.files || [], status: v.status, reason: v.reason || '', reviewedBy: v.reviewedBy || '' })), blockReason: t.status === 'blocked' ? t.blockReason || '' : '', deps: t.deps || [], steps: (k && k.steps) || t.steps || [], docs: t.docs || [] }; };
  return { name: p.name, role: (N.SOP.ROLES[p.role] || {}).label || p.role, now: U.when(now), open: open.map(card), done: done.map(card), plan: E.planText(S, p) };
}
async function me(token, body) {
  if (!token) return { status: 400, body: { ok: false, error: 'Thiếu mã trang' } };
  if (NEED_STORE()) return { status: 503, body: { ok: false, error: 'Nhịp chưa gắn Upstash' } };
  await hostNow();
  if (body && (body.action === 'upload' || body.action === 'chat')) {
    const S = await loadState(); const p = byToken(S, token);
    if (!p) return { status: 200, body: { ok: false, error: 'Link không còn hiệu lực. Nhắn "link" cho bot để lấy link mới.' } };
    if (body.action === 'upload') { const r = await files.put({ name: body.name, data: body.data }, HOST); return { status: 200, body: Object.assign({ ok: !r.error }, r) }; }
    const r = await chat({ q: body.q, history: body.history, actorId: p.id, scope: 'staff', lang: body.lang });
    return { status: 200, body: Object.assign({ ok: true }, r) };
  }
  if (body && body.action) {
    const out = await txn(async (S) => {
      const p = byToken(S, token); if (!p) return { error: 'Link không còn hiệu lực. Nhắn "link" cho bot để lấy link mới.' };
      const t = S.tasks.find((x) => x.id === body.taskId && x.personId === p.id); if (!t) return { error: 'Việc này không còn giao cho bạn' };
      const note = String(body.note || '').slice(0, 300), link = String(body.link || '').trim();
      const att = E.normAtt({ links: [].concat(body.links || [], link ? [link] : []), files: body.files || [] });
      if (body.action === 'accept') return { reply: E.handleText(S, { chatId: null, fromName: p.name, text: 'nhận ' + t.code, channel: 'trang cá nhân' }).reply };
      if (body.action === 'blocked') { if (!note) return { error: 'Ghi lý do vướng để Nhịp báo đúng người' }; return { reply: E.handleText(S, { chatId: null, fromName: p.name, text: 'vướng ' + t.code + ' ' + note, channel: 'trang cá nhân' }).reply }; }
      if (body.action === 'submit') {
        if (!OPEN_.includes(t.status) || t.status === 'waiting') return { error: 'Việc này chưa tới lượt hoặc đã xong' };
        if (E.needsReview(t)) { if (!E.hasAtt(att)) return { error: 'Đính kèm ít nhất một tệp hoặc một link để trưởng nhóm mở ra kiểm tra' }; const v = E.submitOutput(S, t, p.name, note, att); delete S.__subm; return { reply: 'Đã nộp ' + E.outputName(t) + ' bản ' + v.v + ' (' + (att.files.length ? att.files.length + ' tệp' : '') + (att.files.length && att.links.length ? ', ' : '') + (att.links.length ? att.links.length + ' link' : '') + '). Trưởng nhóm sẽ duyệt hoặc trả lại kèm lý do.' }; }
        const r = E.handleText(S, { chatId: null, fromName: p.name, text: 'xong ' + t.code + (note ? ' ' + note : ''), channel: 'trang cá nhân' });
        if (E.hasAtt(att) || note) { t.evidence = (t.evidence || []).concat(att.files, att.links.map((l) => ({ name: l, url: l }))).slice(-10); t.history.push({ at: E.clock(S), text: 'Kết quả: ' + [note, att.files.map((f) => f.name).join(', '), att.links.join(' ')].filter(Boolean).join(' · ') }); }
        return { reply: r.reply };
      }
      return { error: 'Thao tác không hợp lệ' };
    });
    await flush();
    const S2 = await loadState(); const p2 = byToken(S2, token);
    return { status: 200, body: Object.assign({ ok: !out.error }, out, p2 ? { view: meView(S2, p2) } : {}) };
  }
  const S = await loadState(); const p = byToken(S, token);
  if (!p) return { status: 404, body: { ok: false, error: 'Link không còn hiệu lực. Nhắn "link" cho bot Nhịp để lấy link mới.' } };
  return { status: 200, body: { ok: true, view: meView(S, p) } };
}

// ---------- mật khẩu trang quản lý ----------
const hash = (salt, pw) => crypto.createHash('sha256').update(salt + '|' + pw).digest('base64');
async function authOk(pw) { const a = await store.get('auth'); return !!(a && pw && hash(a.salt, pw) === a.hash); }

// ---------- lệnh từ trang web ----------
const mgrName = (S) => (E.manager(S) || {}).name;
const CMD = {
  async pump() { await cycle(); return {}; },
  async state() { return {}; },
  async analyze({ text, name }) {
    const S0 = await loadState();
    if (S0.shipments.length) {
      const cc = N.P.parseCutoffChange(text, E.clock(S0));
      if (cc) {
        const sh = S0.shipments.find((x) => (cc.code && x.code === cc.code) || (cc.booking && x.booking === cc.booking)) || (S0.shipments.length === 1 ? S0.shipments[0] : null);
        if (sh) return { notice: { shipId: sh.id, code: sh.code, anchor: cc.anchor, when: cc.when, old: sh.cutoffs[cc.anchor] || null, affected: S0.tasks.filter((t) => t.shipmentId === sh.id && t.anchor === cc.anchor && ['waiting', 'todo', 'accepted', 'blocked'].includes(t.status)).map((t) => ({ code: t.code, title: t.title, person: (S0.people.find((p) => p.id === t.personId) || {}).name })), name } };
      }
    }
    const incType = N.SOP.detectIncident(text);
    const shCheck = N.P.extractShipment(text, E.clock(S0));
    if (incType && !shCheck.isShipment) return { incident: { type: incType, label: N.SOP.INCIDENTS[incType].label, sev: N.SOP.INCIDENTS[incType].sev, text: text.slice(0, 1500), name, steps: N.SOP.INCIDENTS[incType].steps.map((x) => ({ role: x.role, title: x.title, offH: x.offH })) } };
    return { plan: await analyze(text, name) };
  },
  async reportIncident({ type, text, shipmentId, container }) { const r = await txn(async (S) => { const inc = E.reportIncident(S, { type, text, shipmentId, container, by: mgrName(S), via: 'trang Nhịp' }); return inc ? { code: inc.code, tasks: inc.taskIds.length } : { error: 'Loại sự cố không hợp lệ' }; }); await flush(); return r; },
  async weeklyPreview() { const S = await loadState(); const r = E.weeklyReport(S); return { subject: r.subject, html: r.html, to: (E.manager(S) || {}).email || '', name: mgrName(S) || '', data: r.data }; },
  async toggleCheck({ shipmentId, key }) { return txn(async (S) => ({ done: E.toggleCheck(S, shipmentId, key, mgrName(S)) })); },
  async nudgeShip({ shipmentId }) { const r = await txn(async (S) => E.nudgeShipment(S, shipmentId, mgrName(S))); await flush(); return r; },
  async nudgeIncident({ id }) {
    const r = await txn(async (S) => {
      const i = (S.incidents || []).find((x) => x.id === id); if (!i) return { error: 'Không thấy sự cố' };
      const now = E.clock(S);
      const ts = i.taskIds.map((tid) => S.tasks.find((t) => t.id === tid)).filter((t) => t && t.status !== 'done' && t.status !== 'cancelled');
      const pids = [...new Set(ts.map((t) => t.personId))];
      pids.forEach((pid) => E.dm(S, pid, 'Nhắc sự cố ' + i.code + ' (' + i.label + (i.container ? ', cont ' + i.container : '') + '):\n' + ts.filter((t) => t.personId === pid).map((t) => '- ' + t.code + ' ' + t.title + ', ' + U.dur(t.due - now)).join('\n') + '\nXong nhắn "xong NH-...".', 'inc-nudge:' + i.id + ':' + pid + ':' + Math.floor(now / 600000)));
      i.timeline.push({ at: now, text: 'Trưởng nhóm nhắc ' + pids.length + ' người qua Zalo' });
      E.log(S, 'remind', 'Nhắc ' + pids.length + ' người xử lý sự cố ' + i.code);
      return { sent: pids.length };
    });
    await flush(); return r;
  },
  async hrSave({ personId, hr }) { return txn(async (S) => { const p = S.people.find((x) => x.id === personId); if (!p) return { error: 'Không thấy người này' }; p.hr = Object.assign(E.profile(p), hr); return {}; }); },
  async leaveAdd({ personId, from, days, type, reason }) { return txn(async (S) => { const l = E.addLeave(S, personId, { from, days: +days || 1, type, reason }); l.status = 'approved'; l.by = mgrName(S); E.log(S, 'people', 'Ghi nghỉ ' + l.days + ' ngày cho ' + (S.people.find((p) => p.id === personId) || {}).name); return { id: l.id }; }); },
  async leaveDecide({ id, ok }) { const r = await txn(async (S) => { const l = (S.leaves || []).find((x) => x.id === id); if (!l) return { error: 'Không thấy đơn' }; const a = S.approvals.find((x) => x.leaveId === id && x.status === 'pending'); if (a) return E.resolveApproval(S, a.id, ok, mgrName(S)); l.status = ok ? 'approved' : 'rejected'; return {}; }); await flush(); return r; },
  async simulateFinish({ shipmentId }) {
    const r = await txn(async (S) => {
      const sh = S.shipments.find((x) => x.id === shipmentId); if (!sh) return { error: 'Không thấy lô' };
      let n = 0;
      for (let k = 0; k < 40; k++) {
        const t = S.tasks.filter((x) => x.shipmentId === sh.id && ['todo', 'accepted', 'blocked'].includes(x.status)).sort((a, b) => a.due - b.due)[0];
        if (!t) break;
        if (!t.acceptedAt) t.acceptedAt = (t.readyAt || t.createdAt) + (8 + (n * 7) % 30) * 60000;
        E.setDone(S, t, (S.people.find((p) => p.id === t.personId) || {}).name, 'mô phỏng'); n++;
      }
      return { done: n, review: (S.reviews || []).find((x) => x.shipmentId === sh.id) || null };
    });
    await flush(); return r;
  },
  async weeklyFiles() { const S = await loadState(); return { files: E.weeklyFiles(S) }; },
  async weeklySend() { const r = await txn(async (S) => E.sendWeekly(S, 'manual')); await flush(); return r; },
  async away({ personId, on }) { const r = await txn(async (S) => E.setAway(S, personId, !!on, mgrName(S))); await flush(); return r; },
  async docToggle({ shipmentId, name }) { return txn(async (S) => { const d = E.toggleDoc(S, shipmentId, name); return d ? { done: d.done } : { error: 'Không thấy chứng từ' }; }); },
  async ackIncident({ id }) { return txn(async (S) => { const i = (S.incidents || []).find((x) => x.id === id); if (i) i.ack = true; return {}; }); },
  async previewMail({ taskId }) { const S = await loadState(); const t = S.tasks.find((x) => x.id === taskId); if (!t) return { error: 'Không thấy việc' }; const p = S.people.find((x) => x.id === t.personId) || { name: '' }; const m = E.mailFor(S, p, [t], 'Bạn được giao việc'); return { subject: m.subject, html: m.html, to: p.email || '' }; },
  async cardToPerson({ dataUrl }) {
    const k = await keys();
    if (!k.gemini) return { error: 'Chưa có Gemini key nên chưa đọc được ảnh. Dùng file danh bạ .vcf hoặc danh sách .csv nhé.' };
    if (!(await geminiAllowed())) return { error: 'Gemini đang tạm nghỉ (hết hạn mức). Dùng file danh bạ .vcf hoặc .csv nhé.' };
    const m = String(dataUrl).match(/^data:(image\/[\w+.-]+);base64,(.+)$/); if (!m) return { error: 'File ảnh không hợp lệ' };
    const r = await net.gemini({ key: k.gemini, model: k.model, prompt: 'Đọc thẻ nhân viên hoặc danh thiếp trong ảnh. Trả về JSON: {"people":[{"name":"họ tên","title":"chức danh","email":"","phone":""}]}. Không bịa; không thấy thì để rỗng.', image: { mime: m[1], data: m[2] }, tries: 2, timeoutMs: 25000 });
    if (!r.ok) { await geminiFailed(r.error); return { error: 'Gemini chưa đọc được ảnh: ' + r.error.message }; }
    return { people: (r.data && r.data.people) || [] };
  },
  async saveDraft({ plan }) { const r = await txn(async (S) => E.addDraft(S, plan)); await flush(); return r; },
  async approve({ id, ok, edits, text }) { const r = await txn(async (S) => E.resolveApproval(S, id, ok !== false, mgrName(S) || 'Trưởng nhóm', { edits, text })); await flush(); return r; },
  async simulate({ person, text }) {
    const out = await txn(async (S) => { const p = S.people.find((x) => x.id === person); const o = E.handleText(S, { chatId: null, fromName: p ? p.name : '', text, channel: 'mô phỏng' }); E.log(S, 'sim', '[Mô phỏng] ' + (p ? p.name : '?') + ': ' + text + (o.reply ? ' → ' + o.reply.split('\n')[0] : '')); return Object.assign(o, { pid: p ? p.id : null }); });
    let reply = out.reply || '';
    if (out.followup && out.followup.type === 'ask') reply = (await runAgent({ text, actorId: out.pid, chatId: null, channel: 'web' })).text;
    await flush();
    return { reply };
  },
  async ask({ q }) {
    const S = await loadState();
    const quick = E.kbLookup && /\b(la gi|nghia la|giai thich)\b/.test(U.norm(q)) ? E.kbLookup(q) : null;
    if (quick) return { answer: quick, by: 'data' };
    const r = await runAgent({ text: q, actorId: (E.manager(S) || {}).id, chatId: null, channel: 'web' });
    await flush();
    return { answer: r.text, by: r.by, tools: r.tools };
  },
  async taskAction({ id, action, value }) {
    const r = await txn(async (S) => {
      const t = S.tasks.find((x) => x.id === id); if (!t) return { error: 'Không thấy việc' };
      const by = mgrName(S);
      if (action === 'done') E.setDone(S, t, by, 'trang Nhịp', true);
      if (action === 'cancel') return E.cancelTask(S, t, by, value || '');
      if (action === 'waive') return E.waiveDep(S, t, value, by, '');
      if (action === 'reopen') return E.reopenTask(S, t, by, value || '');
      if (action === 'remind') { E.dm(S, t.personId, 'Nhắc việc: ' + t.code + ' · ' + t.title + ' (hạn ' + U.when(t.due) + ').', 'manual:' + t.code + ':' + Date.now()); E.log(S, 'remind', by + ' nhắc ' + t.code); }
      if (action === 'reassign' && value) { const p = S.people.find((x) => x.id === value); t.personId = value; t.rem = {}; t.history.push({ at: E.clock(S), text: 'Giao lại cho ' + p.name }); E.dm(S, value, 'Bạn được giao thêm: ' + t.code + ' · ' + t.title + ' (hạn ' + U.when(t.due) + ').', 'reassign:' + t.code + ':' + value); E.log(S, 'assign', by + ' giao lại ' + t.code + ' cho ' + p.name); }
      if (action === 'due' && value) E.setDue(S, t, value, by, 'sửa trên trang Nhịp');
      if (action === 'review') return E.reviewOutput(S, t, value !== 'reject', by, value && value !== 'approve' && value !== 'reject' ? value : '');
      if (action === 'return') return E.reviewOutput(S, t, false, by, value || '');
      return {};
    });
    await flush(); return r;
  },
  async moveCutoff({ shipId, anchor, when }) { const r = await txn(async (S) => { const sh = S.shipments.find((x) => x.id === shipId); return sh ? { moved: E.moveCutoff(S, sh, anchor, when, mgrName(S)) } : { error: 'Không thấy lô' }; }); await flush(); return r; },
  async people({ list }) {
    const r = await txn(async (S) => {
      const keep = {}; S.people.forEach((p) => (keep[p.id] = p));
      S.people = list.filter((p) => p.name).map((p) => Object.assign(keep[p.id] || { id: U.uid(), chatId: null, aliases: [] }, { name: p.name.trim(), role: N.SOP.ROLES[p.role] ? p.role : 'ops', email: (p.email || '').trim() }));
      const gone = Object.values(keep).filter((p) => !S.people.some((x) => x.id === p.id));
      let moved = 0;
      for (const g of gone) {
        // Người đã xoá: huỷ tin và email còn trong hàng đợi, chuyển việc đang mở cho người cùng vai trò ít việc nhất
        S.outbox = S.outbox.filter((o) => !(o.status === 'queued' && ((g.chatId && o.chatId === g.chatId) || (g.email && o.to === g.email))));
        S.tasks.filter((t) => t.personId === g.id && ['waiting', 'todo', 'accepted', 'blocked'].includes(t.status)).forEach((t) => {
          const n = E.pickForRole(S, t.role, null, g.id) || E.manager(S);
          if (!n) return;
          t.personId = n.id; t.rem = {}; t.history.push({ at: E.clock(S), text: 'Chuyển từ ' + g.name + ' (đã rời đội) sang ' + n.name });
          if (t.status !== 'waiting') E.dm(S, n.id, 'Bạn nhận thêm ' + t.code + ' · ' + t.title + ' (hạn ' + U.when(t.due) + ') vì ' + g.name + ' không còn trong đội.', 'handover-gone:' + t.id + ':' + n.id);
          moved++;
        });
        E.log(S, 'people', 'Xoá ' + g.name + ' khỏi đội: huỷ tin chờ gửi' + (moved ? ', chuyển ' + moved + ' việc đang mở cho người cùng vai trò' : ''));
      }
      E.log(S, 'people', 'Cập nhật danh sách nhân sự (' + S.people.length + ' người)');
      return { moved };
    });
    await flush(); return r;
  },
  async unregister({ id }) { return txn(async (S) => { const p = S.people.find((x) => x.id === id); if (p) { p.chatId = null; p.groupUid = null; E.log(S, 'people', 'Huỷ đăng ký Zalo của ' + p.name); } return {}; }); },
  async settings({ values }) { return txn(async (S) => { Object.assign(S.settings, values, { readGroup: false }); E.log(S, 'settings', 'Cập nhật cài đặt'); return {}; }); },
  async saveKeys({ values }) {
    const k = (await store.get('keys')) || {};
    const clean = (v) => String(v || '').trim().replace(/\s+/g, '');
    const v0 = values || {};
    if (clean(v0.botToken) && !/^\d{5,}:[A-Za-z0-9_-]{20,}$/.test(clean(v0.botToken))) return { error: 'Bot Token không đúng dạng (phải là một dãy số, dấu hai chấm, rồi một chuỗi dài). Có thể trình duyệt đã tự điền mật khẩu vào ô này: xoá ô rồi dán lại token từ Zalo Bot Creator.' };
    if (clean(v0.geminiKey) && clean(v0.geminiKey).length < 25) return { error: 'Gemini key quá ngắn, kiểm tra lại (key mới thường bắt đầu bằng AQ. hoặc AIza).' };
    if (clean(v0.emailScriptUrl) && !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(clean(v0.emailScriptUrl))) return { error: 'Link email phải có dạng https://script.google.com/macros/s/.../exec' };
    for (const [name, v] of Object.entries(values || {})) { if (!['botToken', 'geminiKey', 'emailScriptUrl', 'emailSecret', 'geminiModel'].includes(name)) continue; const c = String(v || '').trim().replace(/\s+/g, ''); if (c) k[name] = c; }
    await store.set('keys', k);
    net.resetModels();
    if (values && values.geminiKey) await store.del('geminiPause');
    await checkConnections();
    return {};
  },
  async recheck() { await checkConnections(); return {}; },
  async clock({ addMs, reset, setNow }) { await txn(async (S) => { if (setNow) { S.offsetMs = setNow - Date.now(); E.log(S, 'clock', 'Đặt giờ demo về ' + U.when(setNow) + ' (lúc vừa nhận booking)'); } else { S.offsetMs = reset ? 0 : (S.offsetMs || 0) + addMs; E.log(S, 'clock', reset ? 'Đồng hồ demo về giờ thật' : 'Tua đồng hồ demo thêm ' + U.dur(addMs).replace('còn ', '')); } }); await cycle(true); return {}; },
  async retryFailed() { await txn(async (S) => { S.outbox.forEach((o) => { if (o.status === 'failed') { o.status = 'queued'; o.tries = 0; o.nextAt = 0; } }); }); await flush(); return {}; },
  async testEmail({ to }) { const k = await keys(); const r = await net.email({ url: k.emailUrl, secret: k.emailSecret, to, subject: '[Nhịp · thử] Email nhắc việc', html: '<p>Email thử từ Nhịp. Nếu bạn đọc được dòng này, email nhắc việc đã sẵn sàng.</p>', text: 'Email thử từ Nhịp.' }); await setStatus('email', r.ok ? { ok: true, remaining: r.remaining } : { ok: false, code: r.error.code, msg: r.error.message }); return r.ok ? { sent: true, remaining: r.remaining } : { error: r.error.message }; },
  async demoFile({ kind }) { const S = await loadState(); const now = E.clock(S); const f = { table: E.demoTable, notice: E.demoNotice, request: E.demoRequest }[kind] || E.demoBooking; return { text: f(now, S) }; },
  async reset({ keepPeople }) { return txn(async (S) => { const f = fresh(); if (keepPeople) f.people = S.people; f.bot = S.bot; f.settings = S.settings; f.regCode = S.regCode; f.rev = S.rev; Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, f); E.log(S, 'settings', 'Xoá dữ liệu demo, bắt đầu lại'); return {}; }); },
  async importData({ data }) { if (!data || data.v !== 2) return { error: 'File sao lưu không đúng định dạng Nhịp' }; await txn(async (S) => { const rev = S.rev; Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, migrate(data), { rev }); }); return {}; },
  // ---- riêng bản Vercel ----
  async submitOutput({ taskId, note, link, links, files: fl }) {
    const r = await txn(async (S) => {
      const t = S.tasks.find((x) => x.id === taskId); if (!t) return { error: 'Không thấy việc' };
      if (!E.needsReview(t)) return { error: 'Việc này không cần duyệt bản, bấm Đánh dấu xong' };
      if (['done', 'waiting', 'cancelled'].includes(t.status)) return { error: t.code + ' chưa tới lượt hoặc đã xong' };
      const att = E.normAtt({ links: [].concat(links || [], link ? [link] : []), files: fl || [] });
      if (!E.hasAtt(att)) return { error: 'Đính kèm ít nhất một tệp hoặc một link' };
      const owner = (S.people.find((p) => p.id === t.personId) || {}).name;
      const v = E.submitOutput(S, t, owner, note, att); v.via = 'trang quản lý'; delete S.__subm; return { v: v.v };
    });
    await flush(); return r;
  },
  async uploadFile({ name, data }, ctx) { return files.put({ name, data }, ctx && ctx.host && !/localhost|127\.0\.0\.1/.test(ctx.host) ? 'https://' + ctx.host : ''); },
  async chat({ q, history, lang }) { const S = await loadState(); return chat({ q, history, lang, actorId: (E.manager(S) || {}).id, scope: 'manager' }); },
  async setLoad({ shipmentId, vals }) { const r = await txn(async (S) => E.setLoad(S, shipmentId, vals || {})); await flush(); return r; },
  async setGeo({ shipmentId, vals }) { const r = await txn(async (S) => E.setGeo(S, shipmentId, vals || {})); await flush(); return r; },
  async monteCarlo({ shipmentId, kind, amount, runs }) { const S = await loadState(); return { mc: E.monteCarlo(S, shipmentId, { kind, amount, runs }) }; },
  async logDraft({ shipmentId, party, subject }) { const r = await txn(async (S) => { const sh = S.shipments.find((x) => x.id === shipmentId); if (!sh) return { error: 'Không thấy lô' }; sh.timeline.push({ at: E.clock(S), text: 'Soạn tin gửi ' + ((E.COMPOSE[party] || {}).label || 'đối tác') + ': ' + String(subject || '').slice(0, 120) + ' (người dùng tự gửi)' }); return {}; }); await flush(); return r; },
  async draftAI({ shipmentId, party, purpose, tone, lang, channel, text, instruction }) {
    const S = await loadState(); const sh = S.shipments.find((x) => x.id === shipmentId); if (!sh) return { error: 'Không thấy lô' };
    const k = await keys(); if (!k.gemini) return { error: 'Chưa có Gemini key nên chưa viết lại bằng AI được. Bạn vẫn sửa tay trong ô soạn.' };
    if (!(await geminiAllowed())) return { error: 'Gemini đang tạm dừng vì hết hạn mức. Bạn sửa tay trong ô soạn.' };
    const base = E.compose(S, sh, { party, purpose, tone, lang: lang === 'en' ? 'en' : 'vi', channel });
    const LN = { vi: 'tiếng Việt', en: 'tiếng Anh', zh: 'tiếng Trung giản thể', ko: 'tiếng Hàn' }[lang] || 'tiếng Việt';
    const prompt = 'Bạn là nhân viên điều phối của một công ty forwarder Việt Nam. Viết lại tin nhắn dưới đây cho ' + ((E.COMPOSE[party] || {}).label || 'đối tác') + ', mục đích: ' + (((E.COMPOSE[party] || {}).purposes || {})[purpose] || '') + '.\n' +
      'Quy tắc bắt buộc: viết bằng ' + LN + '; giọng ' + (tone === 'friendly' ? 'thân thiện, gần gũi' : 'lịch sự, trang trọng') + '; ' + (channel === 'zalo' ? 'ngắn gọn kiểu tin Zalo, tối đa 6 dòng, không tiêu đề; ' : 'dạng email, giữ lời chào và ký tên; ') +
      'giữ nguyên mọi mã lô, số booking, số container, tên tàu, ngày giờ; không thêm dữ kiện không có trong DỮ KIỆN; ' + (party === 'customer' ? 'tuyệt đối không ghi giá cước, phí hay số tiền; ' : '') + 'giữ nguyên các chỗ trong ngoặc vuông nếu chưa có dữ kiện để điền; chỉ trả về nội dung tin, không giải thích.\n' +
      (instruction ? 'Yêu cầu thêm của người gửi: ' + String(instruction).slice(0, 300) + '\n' : '') +
      'DỮ KIỆN: mã lô ' + sh.code + (sh.booking ? ', booking ' + sh.booking : '') + (sh.customer ? ', khách ' + sh.customer : '') + '.\nBẢN NHÁP:\n' + String(text || base.body).slice(0, 4000);
    try {
      const m = await agent.pickModel(k.gemini, k.model);
      const j = await agent.gem(k.gemini, m, { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.4, maxOutputTokens: 900 } }, 15000);
      const c = ((j.candidates || [])[0] || {}).content; const out = (c && c.parts ? c.parts.filter((x) => !x.thought).map((x) => x.text || '').join('') : '').trim();
      if (!out) return { error: 'Gemini không trả nội dung, giữ bản cũ' };
      if (!out.includes(sh.code) && !(sh.booking && out.includes(sh.booking))) return { error: 'Bản AI làm mất mã lô và số booking nên Nhịp giữ bản cũ. Thử lại hoặc sửa tay.' };
      return { text: out, model: m, warnings: E.lintDraft(out, party, sh) };
    } catch (e) { return { error: 'Gemini lỗi (' + String(e.message || e).slice(0, 80) + '), giữ bản cũ' }; }
  },
  async simulateWhatIf({ shipmentId, kind, amount }) { const S = await loadState(); return { sim: E.simulate(S, shipmentId, kind, amount) }; },
  async ddExtract({ shipmentId, text }) {
    const S = await loadState(); let x = E.ddExtract(S, text);
    const k = await keys();
    if (x.found < 4 && k.gemini && (await geminiAllowed())) {
      try {
        const m = await agent.pickModel(k.gemini, k.model);
        const j = await agent.gem(k.gemini, m, { contents: [{ role: 'user', parts: [{ text: 'Trích từ văn bản hợp đồng / booking / L/C dưới đây các trường (bỏ trống nếu văn bản không ghi, không đoán): freeDet (số ngày miễn phí DET/detention), freeDem (số ngày miễn phí DEM/demurrage), rateDet và rateDem (đơn giá mỗi ngày, đổi ra VND với 1 USD = 25000), lcShipBy (latest shipment date, dạng YYYY-MM-DD), lcExpiry (ngày hết hạn L/C, YYYY-MM-DD). Với mỗi trường có giá trị, trả thêm câu gốc trong văn bản ở src.<tên trường>. Chỉ trả JSON.\n\n' + String(text).slice(0, 12000) }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0 } }, 20000);
        const t = ((j.candidates || [])[0] || {}).content; const raw = t && t.parts ? t.parts.map((p) => p.text || '').join('') : '';
        const g = JSON.parse(raw.replace(/^```(json)?|```$/g, ''));
        ['freeDet', 'freeDem', 'rateDet', 'rateDem'].forEach((f) => { if (x.vals[f] == null && g[f] != null && !isNaN(+g[f])) { x.vals[f] = Math.round(+g[f]); x.src[f] = String((g.src || {})[f] || 'Gemini đọc từ văn bản').slice(0, 160); } });
        ['lcShipBy', 'lcExpiry'].forEach((f) => { if (x.vals[f] == null && g[f]) { const ms = Date.parse(g[f]); if (ms) { x.vals[f] = ms; x.src[f] = String((g.src || {})[f] || 'Gemini đọc từ văn bản').slice(0, 160); } } });
        x.found = Object.keys(x.vals).length; x.by = 'gemini';
      } catch (e) { x.err = 'Gemini chưa đọc được, dùng kết quả quy tắc'; }
    }
    if (!x.found) return { error: 'Không tìm thấy free time, phí lưu cont hay hạn L/C trong văn bản này' };
    const r = await txn(async (S2) => { const sh = S2.shipments.find((y) => y.id === shipmentId); if (!sh) return { error: 'Không thấy lô' }; sh.dd = Object.assign({}, sh.dd || {}, x.vals, { auto: true, src: Object.assign({}, (sh.dd || {}).src || {}, x.src) }); sh.ddNag = {}; sh.timeline.push({ at: E.clock(S2), text: 'Nhịp đọc văn bản, tự điền ' + x.found + ' thông tin free time và L/C' + (x.by === 'gemini' ? ' (có Gemini)' : '') }); return {}; });
    if (r.error) return r; await flush();
    return { found: x.found, by: x.by || 'rules', src: x.src };
  },
  async ackIncident({ id, note }) { const r = await txn(async (S) => E.ackIncident(S, id, mgrName(S), note)); await flush(); return r; },
  async setDD({ shipmentId, vals }) { const r = await txn(async (S) => E.setDD(S, shipmentId, vals || {})); await flush(); return r; },
  async staffLinks() { const S = await loadState(); const out = []; for (const p of S.people) out.push({ id: p.id, name: p.name, url: await meLink(S, p) }); return { links: out }; },
  async addCost({ shipmentId, amount, desc, customerOk }) { const r = await txn(async (S) => E.addCost(S, { shipmentId, amount: +amount || U.parseMoney(String(amount)), desc, by: mgrName(S), customerOk: !!customerOk })); await flush(); return r.error ? r : { ok: true }; },
  async closeShipment({ shipmentId, level }) { return txn(async (S) => E.closeShipment(S, shipmentId, level, mgrName(S))); },
  async webInfo(_, ctx) { return { info: await info(ctx) }; },
  async zaloConnect(_, ctx) {
    const k = await keys(); if (!k.token) return { error: 'Nhập Bot Token trước' };
    if (!ctx.host || /localhost|127\.0\.0\.1/.test(ctx.host)) return { error: 'Chỉ đặt webhook được khi chạy trên Vercel (link https)' };
    let w = (await store.get('webhook')) || {};
    const secret = w.secret || 'nhip' + crypto.randomBytes(18).toString('hex');
    const url = 'https://' + ctx.host + '/api/zalo';
    const r = await net.zaloSetWebhook(k.token, url, secret);
    if (!r.ok) return { error: 'Zalo chưa nhận webhook: ' + r.error.message };
    await store.set('webhook', { on: true, secret, url, at: Date.now() });
    await txn(async (S) => E.log(S, 'settings', 'Bật webhook Zalo: bot đẩy tin thẳng vào ' + url));
    return { info: await info(ctx) };
  },
  async zaloDisconnect(_, ctx) {
    const k = await keys(); if (k.token) await net.zaloDeleteWebhook(k.token);
    const w = (await store.get('webhook')) || {}; await store.set('webhook', Object.assign(w, { on: false }));
    await txn(async (S) => E.log(S, 'settings', 'Tắt webhook Zalo: Nhịp tự hỏi tin mỗi phút'));
    return { info: await info(ctx) };
  }
};
async function info(ctx) {
  const w = (await store.get('webhook')) || {};
  let cron = await store.get('cronKey'); if (!cron) { cron = crypto.randomBytes(12).toString('hex'); await store.set('cronKey', cron); }
  const host = ctx && ctx.host ? 'https://' + ctx.host : '';
  return { store: store.kind, webhook: !!w.on, webhookUrl: w.url || '', cronUrl: host ? host + '/api/tick?key=' + cron : '', lastTick: (await store.get('lastTick')) || 0, host };
}

// ---------- điểm vào ----------
const NEED_STORE = () => !!process.env.VERCEL && store.kind === 'memory' && !process.env.NHIP_ALLOW_MEMORY;
async function rpc(body, ctx) {
  const { pw, msg = {}, rev } = body || {};
  if (NEED_STORE()) return { auth: false, needStore: true };
  if (ctx && ctx.host && !/localhost|127\.0\.0\.1/.test(ctx.host) && (await store.get('host')) !== ctx.host) await store.set('host', ctx.host);
  await hostNow();
  const a = await store.get('auth');
  if (!a) {
    if (msg.cmd !== 'setPassword') return { auth: false, setup: true };
    if (String(msg.pw || '').length < 6) return { auth: false, setup: true, res: { ok: false, error: 'Mật khẩu cần ít nhất 6 ký tự' } };
    const salt = crypto.randomBytes(12).toString('hex');
    await store.set('auth', { salt, hash: hash(salt, msg.pw) });
    return { auth: true, res: { ok: true } };
  }
  if (!(await authOk(pw))) { await new Promise((r) => setTimeout(r, 600)); return { auth: false, res: { ok: false, error: 'Sai mật khẩu' } }; }
  const cmd = msg.cmd === 'login' || msg.cmd === 'setPassword' ? 'state' : msg.cmd;
  const f = CMD[cmd];
  if (!f) return { auth: true, res: { ok: false, error: 'Lệnh không có: ' + cmd } };
  let res;
  try { res = (await f(msg, ctx)) || {}; } catch (e) { console.error('Nhịp lỗi lệnh', cmd, e); res = { error: e.busy ? e.message : String(e && e.message || e) }; }
  if (cmd === 'state' && !(await store.get('status'))) await checkConnections().catch(() => {});
  const [S0, status, kk] = await store.mget(['state', 'status', 'keys']);
  let S = S0 && S0.v === 2 ? migrate(S0) : null;
  if (!S) { await txn(async () => {}); S = await loadState(); }
  const k = await keys();
  return { auth: true, res: Object.assign({ ok: !res.error }, res), rev: S.rev || 0, state: S.rev === rev ? null : S, status: status || {}, manual: { botToken: !!k.token, geminiKey: !!k.gemini, emailScriptUrl: !!k.emailUrl, emailSecret: !!k.emailSecret, src: k.src } };
}
async function webhook(headers, body) {
  if (NEED_STORE()) return { status: 503, body: { ok: false, error: 'Chưa gắn Upstash' } };
  const w = (await store.get('webhook')) || {};
  const got = headers['x-bot-api-secret-token'] || '';
  if (!w.secret || got !== w.secret) return { status: 401, body: { ok: false } };
  const out = await incoming(body || {});
  await flush();
  return { status: 200, body: { ok: true, dup: !!out.dup } };
}
async function tick(key, auth) {
  await hostNow();
  if (NEED_STORE()) return { status: 503, body: { ok: false, error: 'Chưa gắn Upstash' } };
  const cron = await store.get('cronKey');
  const okKey = (cron && key === cron) || (process.env.CRON_SECRET && auth === 'Bearer ' + process.env.CRON_SECRET);
  if (!okKey) return { status: 401, body: { ok: false } };
  await cycle(true);
  return { status: 200, body: { ok: true, at: Date.now() } };
}
module.exports = { chat, files, rpc, webhook, tick, me, personToken, CMD, loadState, txn, store, incoming, cycle, flush };

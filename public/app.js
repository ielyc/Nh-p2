// Trang Nhịp: chỉ hiển thị và gửi lệnh. Mọi xử lý nằm ở máy chủ Vercel (/api), nên đóng trang này Nhịp vẫn chạy.
const { U, SOP } = N;
const h = U.esc;
let S = null, ST = {}, CFG = {}, MAN = {};
let page = (location.hash || '#overview').slice(1);
let personFilter = null;
let draft = null, draftMs = 0, result = null, taskTab = 'open', logTab = 'all', chat = [], openTaskId = null, pendingRender = false;

// ---------- giao tiếp với Nhịp nền ----------
const send = (msg) => new Promise((resolve) => {
  try {
    chrome.runtime.sendMessage(msg, (res) => resolve(chrome.runtime.lastError ? { ok: false, error: 'Nhịp nền chưa sẵn sàng, thử lại sau vài giây' } : res || { ok: false, error: 'Không có phản hồi' }));
  } catch (e) { resolve({ ok: false, error: 'Extension vừa được tải lại, hãy tải lại trang này' }); }
});
const $ = (id) => document.getElementById(id);
const now = () => Date.now() + ((S && S.offsetMs) || 0);
function banner(text, kind) { const b = $('banner'); b.hidden = !text; b.textContent = text || ''; b.className = 'banner' + (kind ? ' ' + kind : ''); if (text && kind === 'ok') setTimeout(() => { if (b.textContent === text) b.hidden = true; }, 6000); }
async function run(msg, okText) {
  const r = await send(msg);
  if (!r.ok) banner('Chưa làm được: ' + (r.error || 'lỗi không rõ'), 'err'); else if (okText) banner(typeof okText === 'function' ? okText(r) : okText, 'ok');
  return r;
}

// ---------- dữ liệu dẫn xuất ----------
const OPEN = ['waiting', 'todo', 'accepted', 'blocked'];
const person = (id) => (S.people.find((p) => p.id === id) || { name: 'chưa có người', role: '' });
const roleLabel = (r) => (SOP.ROLES[r] ? SOP.ROLES[r].label : r || '');
const manager = () => S.people.find((p) => p.role === 'manager') || S.people[0] || { name: 'bạn' };
const isLate = (t) => OPEN.includes(t.status) && t.due < now();
const isSoon = (t) => OPEN.includes(t.status) && t.due >= now() && t.due < now() + 24 * 3600e3;
const STATUS = { waiting: 'Chờ việc trước', todo: 'Chưa nhận', accepted: 'Đang làm', blocked: 'Vướng', done: 'Xong', cancelled: 'Đã huỷ' };
const pill = (t) => (t.versions || []).some((v) => v.status === 'pending') && t.status !== 'done' ? '<span class="pill sub">Đã nộp bản ' + t.versions.filter((v) => v.status !== 'superseded').length + ', chờ duyệt</span>' : isLate(t) ? '<span class="pill late">Quá hạn</span>' : '<span class="pill ' + t.status + '">' + STATUS[t.status] + '</span>';
const dueHtml = (t) => t.status === 'done' ? '<span class="due">xong ' + U.stamp(t.doneAt) + '</span>' : '<span class="due ' + (isLate(t) ? 'late' : isSoon(t) ? 'soon' : '') + '">' + U.when(t.due) + ' · ' + U.dur(t.due - now()) + '</span>';
const shipOf = (t) => S.shipments.find((s) => s.id === t.shipmentId);

// ---------- khung chung ----------
const PAGES = [
  ['overview', 'Tổng quan'], ['outputs', 'Bản nộp'], ['agent', 'AI Agent'], ['assign', 'Giao việc'], ['tasks', 'Công việc'], ['shipments', 'Lô hàng'], ['people', 'Nhân sự và vai trò'],
  ['incidents', 'Sự cố'], ['materials', 'Tài liệu demo'], ['knowledge', 'Kiến thức'], ['report', 'Báo cáo tuần'], ['ask', 'Hỏi Nhịp'], ['log', 'Nhật ký'], ['demo', 'Kịch bản demo'], ['settings', 'Cài đặt và kết nối']
];
function navHtml() {
  const late = S.tasks.filter(isLate).length;
  const pend = S.approvals.filter((a) => a.status === 'pending').length;
  const unreg = S.people.filter((p) => !p.chatId && !p.groupUid).length;
  const incOpen = (S.incidents || []).filter((i) => i.status !== 'closed').length;
  const nSub = S.approvals.filter((a) => a.kind === 'review' && a.status === 'pending').length;
  const badge = { outputs: nSub ? '<span class="badge amb">' + nSub + '</span>' : '', incidents: incOpen ? '<span class="badge">' + incOpen + '</span>' : '', overview: pend ? '<span class="badge amb">' + pend + '</span>' : '', tasks: late ? '<span class="badge">' + late + '</span>' : '', people: unreg ? '<span class="badge amb" title="Chưa đăng ký Zalo">' + unreg + '</span>' : '' };
  return PAGES.map(([k, l]) => '<a href="#' + k + '" class="' + (page === k ? 'on' : '') + '">' + l + (badge[k] || '') + '</a>').join('');
}
function connHtml() {
  const g = ST.gemini || {}, z = ST.zalo || {}, e = ST.email || {}, c = ST.config || {};
  const fail = (S.outbox || []).filter((o) => o.status === 'failed').length;
  const queued = (S.outbox || []).filter((o) => o.status === 'queued').length;
  const rows = [
    ['Zalo Bot', z.ok ? 'ok' : 'bad', z.ok ? 'ổn' : z.code === 'NO_TOKEN' ? 'chưa có token' : 'lỗi'],
    ['Nhóm Zalo', S.bot && S.bot.groupId ? 'ok' : '', S.bot && S.bot.groupId ? 'ổn' : 'tuỳ chọn'],
    ['Gemini', g.ok ? 'ok' : 'warn', g.ok ? 'ổn' : g.code === 'NO_KEY' ? 'chưa có key' : g.code === 'DAILY_QUOTA' || g.code === 429 ? 'tạm nghỉ' : 'lỗi key'],
    ['Email', e.ok ? 'ok' : 'warn', e.ok ? 'ổn' : 'chưa cài']
  ];
  return '<a class="cnhead" href="#settings">Kết nối</a>' + rows.map(([n, cls, t]) => '<a class="cn" href="#settings"><span>' + n + '</span><b class="' + cls + '">' + t + '</b></a>').join('') +
    (queued ? '<div class="cn"><span>Chờ gửi</span><b class="warn">' + queued + ' tin</b></div>' : '') +
    (fail ? '<button class="sm" data-act="retry">Gửi lại ' + fail + ' tin lỗi</button>' : '') +
    (c.found === false ? '<a class="cn" href="#settings"><span>File cấu hình</span><b class="warn">chưa có</b></a>' : '');
}
function render() {
  if (!S) return;
  const active = document.activeElement;
  if (active && $('view').contains(active) && /INPUT|TEXTAREA|SELECT/.test(active.tagName) && !['button', 'checkbox', 'radio'].includes(active.type)) { pendingRender = true; $('clock').textContent = U.when(now()); return; }
  pendingRender = false;
  $('nav').innerHTML = navHtml();
  $('conn').innerHTML = connHtml();
  $('clock').textContent = U.when(now()) + (S.offsetMs ? ' (đã tua)' : '');
  const fn = VIEWS[page] || VIEWS.overview;
  $('view').innerHTML = fn();
  let ab = $('alarmBox'); if (!ab) { ab = document.createElement('div'); ab.id = 'alarmBox'; document.body.appendChild(ab); }
  ab.innerHTML = page === 'incidents' ? '' : alarmHtml();
  const TONES = ['navy', 'wine', 'green', 'amber', 'violet', 'blue', 'orange', 'teal'];
  document.querySelectorAll('#view .card:not([data-tone])').forEach((c, i) => c.setAttribute('data-tone', TONES[i % TONES.length]));
  if (page === 'report') loadReport();
  if (openTaskId) drawTask(); else $('drawer').hidden = true;
}
document.addEventListener('focusout', () => setTimeout(() => { if (pendingRender && !($('view').contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) render(); }, 50));

// ---------- Tổng quan ----------
function approvalsHtml() {
  const list = S.approvals.filter((a) => a.status === 'pending').slice().reverse();
  if (!list.length) return '<div class="empty">Không có gì cần duyệt. Nhịp đang tự nhắc và bàn giao theo kế hoạch.</div>';
  return list.map((a) => {
    const t = a.taskId ? S.tasks.find((x) => x.id === a.taskId) : null;
    const btn = a.kind === 'plan' ? '<button class="pri sm" data-go="assign">Xem và duyệt</button>'
      : a.kind === 'extend' ? '<button class="pri sm" data-act="appr" data-id="' + a.id + '" data-ok="1">Duyệt gia hạn</button><button class="sm" data-act="appr" data-id="' + a.id + '" data-ok="0">Không duyệt</button>'
      : a.kind === 'away' ? '<button class="pri sm" data-act="appr" data-id="' + a.id + '" data-ok="1">Duyệt bàn giao</button><button class="sm" data-act="appr" data-id="' + a.id + '" data-ok="0">Không duyệt</button>'
      : a.kind === 'cancelShip' ? '<button class="pri sm" data-act="appr" data-id="' + a.id + '" data-ok="1">Xác nhận huỷ lô</button><button class="sm" data-act="appr" data-id="' + a.id + '" data-ok="0">Giữ lô</button>'
      : a.kind === 'review' ? reviewBox(a)
      : a.kind === 'cost' ? '<button class="pri sm" data-act="appr" data-id="' + a.id + '" data-ok="1">Khách đã đồng ý</button><button class="sm" data-act="appr" data-id="' + a.id + '" data-ok="0">Không chi</button>'
      : a.kind === 'note' ? '<button class="pri sm" data-act="appr" data-id="' + a.id + '" data-ok="1">Đã xử lý</button><button class="sm" data-act="copyText" data-text="' + h(a.detail || '') + '">Chép nội dung</button><button class="sm" data-act="appr" data-id="' + a.id + '" data-ok="0">Bỏ</button>'
      : a.kind === 'customer' ? '<button class="pri sm" data-act="apprCopy" data-id="' + a.id + '">Duyệt và chép tin</button><button class="sm" data-act="appr" data-id="' + a.id + '" data-ok="0">Bỏ</button>'
      : '<button class="sm" data-act="appr" data-id="' + a.id + '" data-ok="1">Đã xử lý</button>' + (t ? '<button class="sm" data-task="' + t.id + '">Mở việc</button>' : '');
    return '<div class="appr"><div class="t">' + h(a.title) + '</div>' + (a.detail ? '<div class="' + (a.kind === 'customer' ? 'say' : 'meta') + '">' + h(a.detail) + '</div>' : '') + (a.kind === 'customer' ? '<div class="meta">Nhịp không tự nhắn khách. Duyệt xong, ' + h(a.owner || 'Sales') + ' dán tin này gửi khách.</div>' : '') + '<div class="row">' + btn + '</div></div>';
  }).join('');
}
const EVL = { send: 'G', done: '✓', handoff: '→', remind: '!', escalate: '!!', blocked: '×', error: '×', alert: '!', plan: 'K', assign: 'K', approve: '✓', cutoff: '⇄', people: 'N', ask: '?', sim: 'M', accept: '✓', progress: '%', digest: 'T', settings: '⚙', clock: '⏱' };
const evHtml = (l) => '<div class="ev"><span class="dot ' + h(l.kind) + '">' + (EVL[l.kind] || '·') + '</span><div><time>' + U.stamp(l.at) + '</time>' + h(l.text) + '</div></div>';
const CUTC = { si: 'violet', vgm: 'orange', cy: 'teal', etd: 'blue' };
function shipCard(sh, compact) {
  const tasks = S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled');
  const done = tasks.filter((t) => t.status === 'done').length;
  const cut = (k, l) => {
    const v = sh.cutoffs[k]; if (!v) return '';
    const left = v - now(); const feed = tasks.filter((t) => t.anchor === k); const fd = feed.filter((t) => t.status === 'done').length;
    const state = left < 0 ? 'late' : left < 6 * 3600e3 && fd < feed.length ? 'soon' : fd === feed.length && feed.length ? 'ok' : '';
    return '<div class="cut ' + state + '" data-tone="' + CUTC[k] + '"><small>' + l + '</small><b>' + U.when(v) + '</b><div class="meta">' + U.dur(left) + '</div>' +
      (feed.length ? '<div class="feedbar" title="Các việc phải xong trước mốc này"><i style="width:' + Math.round(fd / feed.length * 100) + '%"></i></div><div class="meta">' + fd + '/' + feed.length + ' việc trước mốc này xong</div>' : '') +
      (compact ? '' : '<div class="row tight" style="margin-top:6px"><input type="datetime-local" data-cutin="' + sh.id + ':' + k + '" value="' + toLocal(v) + '" style="padding:4px 6px;font-size:12px"><button class="sm" data-act="cutoff" data-ship="' + sh.id + '" data-k="' + k + '">Dời</button></div>') + '</div>';
  };
  const docOwner = (dn) => tasks.find((t) => (t.docs || []).includes(dn));
  const docs = '<div class="doclist"><b class="dl">Chứng từ</b>' + sh.docs.map((d) => { const o = docOwner(d.name); return '<button class="doc ' + (d.done ? 'ok' : '') + '" data-act="docToggle" data-ship="' + sh.id + '" data-name="' + h(d.name) + '" title="' + (d.done ? 'Đã có. Bấm nếu cần đánh dấu lại là còn thiếu' : 'Còn thiếu. Bấm khi đã nhận') + '">' + (d.done ? 'Đã có ' : 'Thiếu ') + h(d.name) + (o ? ' <span>' + o.code + '</span>' : '') + '</button>'; }).join('') + '</div>';
  const det = sh.emptyOut ? (() => { const end = sh.emptyOut + (S.settings.detFreeDays || 5) * 86400e3; if (sh.gateIn) return '<div class="detline ok">Cont đã hạ bãi ' + U.when(sh.gateIn) + ', dùng ' + U.dur(sh.gateIn - sh.emptyOut).replace(/^(còn|quá) /, '') + ' trong ' + S.settings.detFreeDays + ' ngày miễn phí lưu cont.</div>'; const left = end - now(); return '<div class="detline ' + (left < 0 ? 'late' : left < 86400e3 ? 'soon' : '') + '">Miễn phí lưu cont rỗng (DET): ' + U.dur(left) + ', hết ' + U.when(end) + '</div>'; })() : '';
  return '<div class="ship" data-tone="navy"><div class="hd"><div><b>' + h(sh.code) + '</b>' + (sh.status === 'cancelled' ? ' <span class="pill late">Đã huỷ</span>' : '') + ' <span class="meta">' + h([sh.customer, sh.booking && 'Booking ' + sh.booking, sh.container].filter(Boolean).join(', ')) + '</span><div class="meta">' + h([sh.pol, sh.pod].filter(Boolean).join(' đến ')) + (sh.vessel ? ', tàu ' + h(sh.vessel) : '') + '</div></div><div style="min-width:150px;text-align:right"><div class="meta">' + done + '/' + tasks.length + ' việc xong</div><div class="bar" style="margin-top:4px"><i style="width:' + (tasks.length ? Math.round(done / tasks.length * 100) : 0) + '%"></i></div>' + (compact ? '' : '<button class="sm" style="margin-top:8px" data-act="custUpdate" data-ship="' + sh.id + '">Soạn cập nhật cho khách</button>') + '</div></div>' +
    '<div class="bd"><div class="cuts">' + cut('si', 'Cut-off SI') + cut('vgm', 'Cut-off VGM') + cut('cy', 'Hàng vào cảng (CY)') + cut('etd', 'ETD') + '</div>' + docs + det + (compact || sh.status === 'cancelled' ? '' : riskPanel(sh)) +
    (compact ? '' : '<table><thead><tr><th>Mã</th><th>Việc</th><th>Người làm</th><th>Hạn</th><th>Trạng thái</th></tr></thead><tbody>' + tasks.map((t) => '<tr class="click rrow" style="--rc:' + (RC[t.role] || '#999') + '" data-task="' + t.id + '"><td class="code">' + t.code + '</td><td>' + h(t.title) + '</td><td>' + h(person(t.personId).name) + '<div>' + roleChip(t.role) + '</div></td><td>' + dueHtml(t) + '</td><td>' + pill(t) + '</td></tr>').join('') + '</tbody></table>' +
      '<details><summary class="meta">Dòng thời gian của lô (' + sh.timeline.length + ')</summary><div class="tl">' + sh.timeline.slice().reverse().map((e) => '<div><time>' + U.stamp(e.at) + '</time>' + h(e.text) + '</div>').join('') + '</div></details>') + '</div></div>';
}
function custUpdateText(sh) {
  const ts = S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled');
  const doneG = (g) => ts.some((t) => t.guide === g && t.status === 'done');
  const next = ts.filter((t) => t.status !== 'done').sort((a, b) => a.due - b.due)[0];
  const lines = ['Chào ' + (sh.contact || 'anh/chị') + ', bên em cập nhật lô ' + sh.code + (sh.booking ? ' (booking ' + sh.booking + ')' : '') + ':'];
  lines.push('- Booking: ' + (doneG('confirm') ? 'đã xác nhận' : 'đang xác nhận'));
  lines.push('- Chứng từ: ' + sh.docs.map((d) => d.name + (d.done ? ' đã có' : ' đang chờ')).join(', '));
  lines.push('- Container ' + (sh.container || '') + ': ' + (sh.gateIn ? 'đã hạ bãi ' + U.when(sh.gateIn) : sh.emptyOut ? 'đã lấy rỗng, đang đóng hàng' : 'chưa lấy rỗng'));
  if (sh.cutoffs.etd) lines.push('- Tàu ' + (sh.vessel || '') + ' dự kiến chạy ' + U.when(sh.cutoffs.etd));
  if (next) { const need = /khach|invoice|packing|consignee|xac nhan/.test(U.norm(next.title)); lines.push('- Bước tiếp theo: ' + next.title.toLowerCase() + ', trước ' + U.when(next.due) + (need ? '. Anh/chị hỗ trợ giúp em phần này nhé.' : '.')); }
  lines.push('Có thay đổi gì bên em sẽ báo ngay ạ.');
  return lines.join('\n');
}
VIEWS = {};
// ---------- biểu đồ (SVG tự vẽ, không cần thư viện) ----------
const COL = { done: '#1f9d68', accepted: '#4b3fa8', todo: '#2c5aa0', waiting: '#a7b0c0', blocked: '#c2410c', late: '#9b2738' };
const LBL = { done: 'Xong', accepted: 'Đang làm', todo: 'Chưa nhận', waiting: 'Chờ việc trước', blocked: 'Vướng', late: 'Quá hạn' };
const bucket = (t) => (t.status === 'done' ? 'done' : isLate(t) ? 'late' : t.status === 'cancelled' ? null : t.status);
function donut(tasks) {
  const counts = {}; tasks.forEach((t) => { const b = bucket(t); if (b) counts[b] = (counts[b] || 0) + 1; });
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  if (!total) return '<div class="empty">Chưa có việc nào.</div>';
  const R = 70, C = 2 * Math.PI * R; let off = 0;
  const segs = Object.keys(LBL).filter((k) => counts[k]).map((k) => { const len = counts[k] / total * C; const s = '<circle class="seg" data-tab="' + (k === 'late' ? 'late' : k === 'done' ? 'done' : k === 'blocked' ? 'blocked' : 'open') + '" data-tip="' + h(LBL[k] + ': ' + counts[k] + ' việc') + '" r="' + R + '" cx="90" cy="90" fill="none" stroke="' + COL[k] + '" stroke-width="26" stroke-dasharray="' + len + ' ' + (C - len) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 90 90)"/>'; off += len; return s; }).join('');
  const done = counts.done || 0;
  return '<div class="donutwrap"><svg class="chart" viewBox="0 0 180 180" style="max-width:180px"><circle r="70" cx="90" cy="90" fill="none" stroke="#eef0f4" stroke-width="26"/>' + segs + '<text x="90" y="86" text-anchor="middle" style="font-size:26px;font-weight:700;fill:var(--ink)">' + Math.round(done / total * 100) + '%</text><text x="90" y="106" text-anchor="middle">đã xong</text></svg><div class="legend" style="display:grid;gap:8px">' + Object.keys(LBL).filter((k) => counts[k]).map((k) => '<span data-tab="' + (k === 'late' ? 'late' : k === 'done' ? 'done' : k === 'blocked' ? 'blocked' : 'open') + '"><i style="background:' + COL[k] + '"></i>' + LBL[k] + ' <b>' + counts[k] + '</b></span>').join('') + '</div></div>';
}
function workload(tasks) {
  const rows = S.people.map((p) => { const c = {}; tasks.filter((t) => t.personId === p.id).forEach((t) => { const b = bucket(t); if (b) c[b] = (c[b] || 0) + 1; }); return [p, c, Object.values(c).reduce((a, b) => a + b, 0)]; });
  const max = Math.max(1, ...rows.map((r) => r[2]));
  const W = 360, rowH = 30, left = 84;
  const body = rows.map(([p, c, n], i) => { let x = left; const y = 10 + i * rowH; const bars = ['done', 'accepted', 'todo', 'waiting', 'blocked', 'late'].filter((k) => c[k]).map((k) => { const w = c[k] / max * (W - left - 30); const s = '<rect class="seg" data-person="' + p.id + '" data-tip="' + h(p.name + ' · ' + LBL[k] + ': ' + c[k]) + '" x="' + x + '" y="' + y + '" width="' + Math.max(w - 2, 2) + '" height="20" rx="5" fill="' + COL[k] + '"/>'; x += w; return s; }).join('');
    return '<text x="0" y="' + (y + 14) + '" style="font-weight:600;fill:var(--ink)">' + h(p.name) + '</text>' + (n ? bars + '<text x="' + (x + 6) + '" y="' + (y + 14) + '">' + n + '</text>' : '<text x="' + left + '" y="' + (y + 14) + '" style="fill:var(--mute)">chưa có việc</text>'); }).join('');
  return '<svg class="chart" viewBox="0 0 ' + W + ' ' + (rows.length * rowH + 14) + '">' + body + '</svg>';
}
// Dòng thời gian của một lô: mỗi việc một thanh, các mốc cut-off là vạch dọc, vạch đỏ đô là bây giờ.
function timeline(sh) {
  const tasks = S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled');
  if (!tasks.length) return '';
  const marks = [['si', 'SI'], ['vgm', 'VGM'], ['cy', 'CY'], ['etd', 'ETD']].filter(([k]) => sh.cutoffs[k]);
  const t0 = Math.min(sh.createdAt, ...tasks.map((t) => t.createdAt)) - 2 * 3600e3;
  const t1 = Math.max(...marks.map(([k]) => sh.cutoffs[k]), ...tasks.map((t) => t.due), now()) + 3 * 3600e3;
  const W = 760, left = 230, rowH = 26, top = 34, H = top + tasks.length * rowH + 10;
  const X = (ms) => left + (ms - t0) / (t1 - t0) * (W - left - 10);
  const days = []; const d0 = new Date(t0); d0.setHours(0, 0, 0, 0); for (let d = d0.getTime() + 864e5; d < t1; d += 864e5) days.push(d);
  const grid = days.map((d) => '<line x1="' + X(d) + '" x2="' + X(d) + '" y1="20" y2="' + H + '" stroke="#e3e6ec"/><text x="' + (X(d) + 4) + '" y="16">' + U.dm(d) + '</text>').join('');
  const mk = marks.map(([k, l]) => '<line x1="' + X(sh.cutoffs[k]) + '" x2="' + X(sh.cutoffs[k]) + '" y1="22" y2="' + H + '" stroke="#16294f" stroke-dasharray="4 3"/><text x="' + (X(sh.cutoffs[k]) + 3) + '" y="30" style="font-weight:700;fill:var(--ink2)">' + l + '</text>').join('');
  const nowX = X(now());
  const rows = tasks.sort((a, b) => a.due - b.due).map((t, i) => { const y = top + i * rowH; const st = t.readyAt || t.createdAt; const end = t.status === 'done' ? t.doneAt : t.due; const b = bucket(t);
    return '<circle cx="4" cy="' + (y + 9) + '" r="4" fill="' + (RC[t.role] || '#999') + '"/><text x="12" y="' + (y + 13) + '" style="fill:var(--ink)"><tspan style="font-weight:700">' + t.code + '</tspan> ' + h(t.title.length > 28 ? t.title.slice(0, 28).replace(/\s+\S*$/, '') : t.title) + '</text><rect class="seg" data-task="' + t.id + '" data-tip="' + h(t.code + ' · ' + t.title + '\n' + person(t.personId).name + ' · ' + LBL[b] + '\nHạn ' + U.when(t.due)) + '" x="' + X(st) + '" y="' + (y + 2) + '" width="' + Math.max(X(Math.max(end, st + 1800e3)) - X(st), 6) + '" height="16" rx="5" fill="' + COL[b] + '" opacity="' + (t.status === 'waiting' ? .55 : 1) + '"/><circle cx="' + X(t.due) + '" cy="' + (y + 10) + '" r="3.5" fill="#fff" stroke="' + COL[b] + '" stroke-width="2"/>'; }).join('');
  return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '">' + grid + mk + rows + '<line x1="' + nowX + '" x2="' + nowX + '" y1="20" y2="' + H + '" stroke="#9b2738" stroke-width="2"/><text x="' + (nowX + 4) + '" y="' + (H - 4) + '" style="fill:#9b2738;font-weight:700">bây giờ</text></svg>';
}
function heroHtml(open, late) {
  const sh = focusedShip();
  const tasks = sh ? S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled') : [];
  const pct = tasks.length ? Math.round(tasks.filter((t) => t.status === 'done').length / tasks.length * 100) : 0;
  const hrs = (S.stats.savedMin / 60).toFixed(1).replace('.', ',');
  return '<section class="hero"><div><h1>Chào ' + h(manager().name) + '</h1><p class="sub">Nhịp nhận booking, chia việc theo vai trò, nhắn riêng từng người, nhận báo xong, bàn giao bước tiếp theo và nhắc người trễ. Bạn chỉ duyệt những chỗ cần quyết định.</p>' +
    '<div class="hk"><div><b data-count="' + open.length + '">' + open.length + '</b><span>việc đang chạy</span></div><div class="w"><b>' + late.length + '</b><span>quá hạn</span></div><div><b>' + S.stats.autoMsgs + '</b><span>tin Nhịp tự gửi</span></div><div title="Ước tính: lập kế hoạch 20 phút, mỗi tin giao việc 2 phút, mỗi lần nhắc 3 phút, báo trưởng nhóm 5 phút, bàn giao 3 phút, tóm tắt 10 phút, dời cut-off 10 phút"><b>' + hrs + ' giờ</b><span>công điều phối làm thay (ước tính)</span></div></div>' +
    (!S.tasks.length ? '<div class="row" style="margin-top:16px"><button class="pri" data-go="materials">Bắt đầu với booking mẫu</button><button class="navy" data-go="demo" style="background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.2)">Xem kịch bản demo</button></div>' : '') + '</div>' +
    '<div class="stage" id="stage"><div class="shadow3d"></div><div class="cont" id="cont"><div class="f front"><div class="lbl">' + h(sh ? sh.container || sh.code : 'NHỊP') + '<small>' + h(sh ? sh.code + ' · ' + pct + '% việc xong' : 'chưa có lô') + '</small></div><div class="fill" style="width:' + Math.max(4, pct * 2.3) + 'px"></div></div><div class="f back"></div><div class="f left"></div><div class="f right"></div><div class="f top"></div><div class="f bottom"></div></div></div></section>';
}
VIEWS.overview = () => {
  const all = S.tasks.filter((t) => t.status !== 'cancelled');
  const open = all.filter((t) => OPEN.includes(t.status));
  const late = open.filter(isLate), soon = open.filter(isSoon);
  const doneToday = all.filter((t) => t.status === 'done' && U.dm(t.doneAt) === U.dm(now()));
  const blocked = open.filter((t) => t.status === 'blocked');
  const kpis = '<div class="kpis"><div class="kpi amb tilt" data-tone="amber" data-gotab="open"><b>' + soon.length + '</b><span>Đến hạn trong 24 giờ</span></div><div class="kpi red tilt" data-tone="wine" data-gotab="late"><b>' + late.length + '</b><span>Quá hạn</span></div><div class="kpi red tilt" data-tone="orange" data-gotab="blocked"><b>' + blocked.length + '</b><span>Đang vướng</span></div><div class="kpi grn tilt" data-tone="green" data-gotab="done"><b>' + doneToday.length + '</b><span>Xong hôm nay</span></div></div>';
  const sh = focusedShip();
  return heroHtml(open, late) + kpis + shipBoard(true) + reportBox() +
    '<div class="grid2"><div style="display:grid;gap:18px">' +
    (sh ? '<section class="card"><h2><span>Dòng thời gian lô ' + h(sh.code) + '</span><button class="link" data-act="shipView" data-id="' + sh.id + '">Chi tiết lô</button></h2>' + (S.shipments.length > 1 ? '<div class="chips" style="margin:-4px 0 8px">' + S.shipments.filter((x) => x.status !== 'cancelled').map((x) => '<button class="chip2 ' + (x.id === sh.id ? 'on' : '') + '" data-act="focusShip" data-id="' + x.id + '">' + h(x.code) + '</button>').join('') + '</div>' : '') + timeline(sh) + '<div class="legend" style="margin-top:8px"><b class="meta">Thanh theo trạng thái:</b>' + Object.keys(LBL).map((k) => '<span><i style="background:' + COL[k] + '"></i>' + LBL[k] + '</span>').join('') + '</div><div class="legend roles" style="margin-top:4px"><b class="meta">Chấm theo vai trò:</b>' + Object.entries(SOP.ROLES).map(([k, r]) => '<span><i style="background:' + RC[k] + ';border-radius:50%"></i>' + h(r.short) + '</span>').join('') + '</div></section>' : '') +
    '<div class="grid21"><section class="card tilt"><h2>Tình trạng việc</h2>' + donut(all) + '</section><section class="card tilt"><h2><span>Khối lượng theo giờ công</span></h2>' + loadChart(metricsUI()) + '</section></div>' + commitCard(metricsUI()) +
    '</div><div style="display:grid;gap:18px"><section class="card"><h2>Cần bạn quyết định</h2>' + approvalsHtml() + '</section>' +
    '<section class="card"><h2>Nhịp vừa làm gì <button class="link" data-go="log">Toàn bộ nhật ký</button></h2><div class="feed">' + (S.log.filter((l) => !['settings', 'clock', 'sim'].includes(l.kind)).slice(-10).reverse().map(evHtml).join('') || '<div class="empty">Chưa có hoạt động.</div>') + '</div></section></div></div>';
};

// ---------- Tài liệu demo ----------
const MATS = [
  { kind: 'booking', ty: 'Hãng tàu gửi trưởng nhóm', title: 'Booking confirmation lô HCM-0412', file: 'booking-HCM-0412.txt', use: 'Bước 2: trưởng nhóm thả vào Giao việc, Nhịp lập 9 việc theo vai trò.' },
  { kind: 'notice', ty: 'Hãng tàu gửi trưởng nhóm', title: 'Email báo dời cut-off SI', file: 'thong-bao-doi-cutoff.txt', use: 'Bước 6: thả vào Giao việc, Nhịp đề xuất dời mốc và tính lại hạn.' },
  { kind: 'request', ty: 'Khách gửi Sales', title: 'Email khách yêu cầu lô mới đi Busan', file: 'email-khach-yeu-cau.txt', use: 'Cho thầy thử: email viết tự do, Nhịp tách thành từng việc và chia người.' },
  { kind: 'table', ty: 'File nội bộ', title: 'Danh sách việc tuần (CSV)', file: 'danh-sach-viec.csv', use: 'Nhóm đã có bảng việc sẵn: Nhịp giao đúng người ghi trong bảng.' }
];
let matCache = {};
async function matText(kind) { if (!matCache[kind]) { const r = await send({ cmd: 'demoFile', kind }); matCache[kind] = r.ok ? r.text : ''; } return matCache[kind]; }
function sheetHtml(kind, text) {
  const m = MATS.find((x) => x.kind === kind) || MATS[0];
  const head = kind === 'booking' || kind === 'notice' ? '<div class="lh"><div><b>OCEANLINK DEMO LINE</b><div class="meta">Hãng tàu hư cấu dùng cho demo</div></div><span class="stamp">MẪU DEMO</span></div>' : '<div class="lh"><div><b>' + h(m.title.toUpperCase()) + '</b></div><span class="stamp">MẪU DEMO</span></div>';
  return '<div class="sheet">' + head + h(text) + '</div>';
}
function openModal(inner) { closeModal(); const m = document.createElement('div'); m.className = 'modal'; m.id = 'modal'; m.innerHTML = '<div class="box">' + inner + '</div>'; document.body.appendChild(m); m.addEventListener('click', (e) => { if (e.target === m) closeModal(); }); }
function closeModal() { const m = $('modal'); if (m) m.remove(); }

// ---------- Giao việc ----------
let assignTab = 'file', notice = null;
const toLocal = (ms) => { if (!ms) return ''; const d = new Date(ms); return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate()) + 'T' + U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); };
const fromLocal = (v) => (v ? new Date(v).getTime() : null);
// ---------- màu vai trò, đọc file ----------
const RC = SOP.COLORS;
const roleChip = (r) => '<span class="rchip" style="background:' + (RC[r] || '#6f7b90') + '1a;color:' + (RC[r] || '#46536b') + '"><i style="background:' + (RC[r] || '#6f7b90') + '"></i>' + h((SOP.ROLES[r] || {}).short || r) + '</span>';
const roleLegend = () => '<div class="legend roles">' + Object.entries(SOP.ROLES).map(([k, r]) => '<span><i style="background:' + RC[k] + '"></i>' + h(r.label) + '</span>').join('') + '</div>';
let pdfLib = null;
async function readPdf(buf) {
  if (!pdfLib) { pdfLib = await import(chrome.runtime.getURL('lib/pdfjs/pdf.min.mjs')); pdfLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('lib/pdfjs/pdf.worker.min.mjs'); }
  const doc = await pdfLib.getDocument({ data: buf }).promise;
  const out = [];
  for (let i = 1; i <= Math.min(doc.numPages, 6); i++) {
    const items = (await (await doc.getPage(i)).getTextContent()).items.filter((x) => x.str && x.str.trim());
    const rows = [];
    items.forEach((it) => { const y = it.transform[5], x = it.transform[4]; let r = rows.find((q) => Math.abs(q.y - y) < 3); if (!r) rows.push((r = { y, cells: [] })); r.cells.push({ x, w: it.width || 0, s: it.str }); });
    rows.sort((a, b) => b.y - a.y).forEach((r) => { r.cells.sort((a, b) => a.x - b.x); let line = '', end = null; r.cells.forEach((c) => { if (end != null) line += c.x - end > 12 ? '    ' : c.x - end > 1.5 ? ' ' : ''; line += c.s; end = c.x + c.w; }); out.push(line); });
  }
  return out.join('\n');
}
// Đọc mọi loại file đầu vào thành chữ: PDF, email .eml, .txt, .csv
async function fileToText(file) {
  if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') return readPdf(new Uint8Array(await file.arrayBuffer()));
  return file.text();
}
const SAMPLES = [
  { f: 'booking-OLK245810-oceanlink.pdf', ty: 'pdf', g: 'Booking', title: 'Booking confirmation dạng PDF', from: 'Hãng tàu gửi trưởng nhóm', use: 'Cảnh 2: thả vào Giao việc, Nhịp đọc PDF và lập 9 việc cho lô HCM-0412.' },
  { f: 'email-booking-SPL7730912.eml', ty: 'eml', g: 'Booking', title: 'Email xác nhận booking của hãng tàu khác', from: 'Hệ thống e-booking gửi tự động', use: 'Cho thầy thử định dạng khác: lô HCM-0415 đi Busan.' },
  { f: 'phieu-giao-viec-HPH-2211.txt', ty: 'txt', g: 'Booking', title: 'Phiếu giao việc nội bộ (tiếng Việt)', from: 'Sales lập, chuyển cho điều phối', use: 'Lô HPH-2211 Hải Phòng đi Los Angeles, 2 cont 40HC.' },
  { f: 'thong-bao-doi-cutoff-OLK245810.eml', ty: 'eml', g: 'Thông báo', title: 'Email hãng tàu dời cut-off SI', from: 'Hãng tàu gửi', use: 'Cảnh 6: Nhịp đề xuất dời mốc, tính lại hạn, báo đúng người.' },
  { f: 'bao-su-co-cont-mop.eml', ty: 'eml', g: 'Sự cố', title: 'Email kho báo cont móp, hàng vỡ', from: 'Kho gửi', use: 'Nhịp ghi sự cố, phân công xử lý theo vai trò.' },
  { f: 'nhan-su.csv', ty: 'csv', g: 'Nhân sự', title: 'Danh sách nhân sự từ phòng nhân sự', from: 'File Excel lưu dạng CSV', use: 'Trang Nhân sự: nhập cả đội một lần.' },
  { f: 'danh-ba-nhan-vien.vcf', ty: 'vcf', g: 'Nhân sự', title: 'Danh bạ nhân viên mới (.vcf)', from: 'Xuất từ danh bạ điện thoại hoặc Google Contacts', use: 'Thêm người mới, Nhịp tự đoán vai trò từ chức danh.' },
  { f: 'the-nhan-vien-ngoc-tram.png', ty: 'png', g: 'Nhân sự', title: 'Ảnh thẻ nhân viên', from: 'Chụp thẻ', use: 'Nhịp đọc thẻ bằng Gemini (cần còn hạn mức).' }
];
const sampleUrl = (f) => chrome.runtime.getURL('samples/' + f);
async function sampleText(f) { const r = await fetch(sampleUrl(f)); if (/\.pdf$/.test(f)) return readPdf(new Uint8Array(await r.arrayBuffer())); return r.text(); }

// ---------- Tài liệu demo ----------
VIEWS.materials = () => {
  const card = (m) => '<div class="mat tilt"><div class="row" style="justify-content:space-between"><span class="ftype ' + m.ty + '">' + m.ty.toUpperCase() + '</span><span class="meta">' + h(m.from) + '</span></div><b>' + h(m.title) + '</b><div class="meta">' + h(m.use) + '</div><div class="row">' + (m.g === 'Nhân sự' ? '<button class="pri sm" data-go="people">Nhập ở trang Nhân sự</button>' : '<button class="pri sm" data-act="useSample" data-f="' + m.f + '" title="Mở trang Giao việc để Nhịp đọc file và lập kế hoạch">Đọc và lập kế hoạch</button>') + '<button class="sm" data-act="previewSample" data-f="' + m.f + '">Xem nội dung</button><a class="btn sm" href="' + sampleUrl(m.f) + '" download="' + m.f + '">Tải file</a></div></div>';
  const groups = ['Booking', 'Thông báo', 'Sự cố', 'Nhân sự'];
  return '<div><h1>Tài liệu demo</h1><p class="sub">File đầu vào giống thực tế ở nhiều định dạng: PDF hãng tàu, email e-booking, phiếu nội bộ, thông báo dời giờ, báo sự cố, danh sách nhân sự. Công ty và số hiệu đều hư cấu. Các file có ngày cố định (tháng 1/2027); khi đưa vào, Nhịp đề nghị đặt giờ demo về lúc vừa nhận booking để mọi mốc khớp.</p></div>' +
    groups.map((g) => '<section class="card"><h2>' + g + '</h2><div class="mats">' + SAMPLES.filter((m) => m.g === g).map(card).join('') + '</div></section>').join('') +
    '<section class="card"><h2>Tài liệu tự tạo theo ngày hôm nay</h2><p class="meta" style="margin-top:-6px">Ngày giờ tính theo đồng hồ Nhịp nên không cần đặt lại giờ demo.</p><div class="mats">' + MATS.map((m) => '<div class="mat"><div class="row" style="justify-content:space-between"><span class="ftype gen">TỰ TẠO</span><span class="meta">' + h(m.ty) + '</span></div><b>' + h(m.title) + '</b><div class="row"><button class="pri sm" data-act="useDemo" data-kind="' + m.kind + '" title="Mở trang Giao việc để Nhịp đọc file">Đọc và lập kế hoạch</button><button class="sm" data-act="viewMat" data-kind="' + m.kind + '">Xem và in</button></div></div>').join('') + '</div></section>';
};

// ---------- Giao việc ----------
VIEWS.assign = () => {
  const saved = S.plans.find((p) => p.status === 'draft');
  const plan = draft || saved;
  const intro = '<div><h1>Giao việc</h1><p class="sub">Thả file booking (PDF, email, phiếu nội bộ, CSV) hoặc dán nội dung. Nhịp tự đọc các trường, bạn chỉ sửa chỗ sai rồi duyệt. Quy tắc đọc trong chưa tới 1 giây; Gemini chỉ dùng khi định dạng lạ.</p></div>';
  const res = result ? '<div class="card" style="border-color:#bfe3cf;background:var(--grn-bg)"><b>' + (result.duplicate ? 'Lô này đã đủ việc, Nhịp không tạo trùng.' : 'Đã giao ' + result.created + ' việc.') + '</b> ' + (result.delivery || []).map((d) => h(d.name) + ': ' + d.count + ' việc · ' + (d.via.startsWith('dm') ? 'đã nhắn riêng Zalo' : d.via.startsWith('group') ? 'đã nhắn trong nhóm' : 'chưa gửi được (chưa đăng ký Zalo)') + (d.via.includes('mail') ? ' + email kèm kiến thức' : '')).join(' · ') + ' <button class="link" data-go="tasks">Xem công việc</button> <button class="link" data-go="overview">Xem tổng quan</button></div>' : '';
  if (incidentDraft) {
    const d = incidentDraft;
    return intro + '<section class="card" style="border-left:4px solid var(--wine2)"><h2><span>Phát hiện sự cố trong ' + h(d.name) + '</span><span class="sev' + (d.sev === 'cao' ? '' : ' tb') + '">mức ' + h(d.sev) + '</span></h2><div class="say">' + h((() => { const m = U.cleanMail(d.text); return (m.subject ? m.subject + '\n' : '') + m.body; })().slice(0, 600)) + '</div><div class="form" style="margin-top:10px"><label>Loại sự cố<select id="incType">' + Object.entries(SOP.INCIDENTS).map(([k, v]) => '<option value="' + k + '"' + (k === d.type ? ' selected' : '') + '>' + h(v.label) + '</option>').join('') + '</select></label></div><p class="meta">Nhịp sẽ phân công ngay:</p><table><tbody>' + d.steps.map((x) => '<tr><td>' + roleChip(x.role) + '</td><td>' + h(x.title) + '</td><td class="meta">trong ' + x.offH + ' giờ</td></tr>').join('') + '</tbody></table><div class="row" style="margin-top:12px"><button class="pri" data-act="confirmIncident">Ghi sự cố và phân công</button><button data-act="dropIncident">Bỏ qua</button></div></section>';
  }
  if (notice) {
    return intro + '<section class="card" style="border-left:4px solid var(--wine)"><h2>Thông báo dời mốc từ ' + h(notice.name) + '</h2><p>Lô <b>' + h(notice.code) + '</b>: cut-off ' + notice.anchor.toUpperCase() + ' từ <b>' + (notice.old ? U.when(notice.old) : 'chưa có') + '</b> sang <b>' + U.when(notice.when) + '</b>.</p>' + (notice.affected.length ? '<p class="meta">Nhịp sẽ tính lại hạn và báo từng người:</p><table><tbody>' + notice.affected.map((a) => '<tr><td class="code">' + a.code + '</td><td>' + h(a.title) + '</td><td>' + h(a.person || '') + '</td></tr>').join('') + '</tbody></table>' : '<p class="meta">Không có việc đang mở gắn với mốc này.</p>') + '<div class="row" style="margin-top:12px"><button class="pri" data-act="applyNotice">Áp dụng và báo mọi người</button><button data-act="dropNotice">Bỏ qua</button></div></section>';
  }
  if (!plan) {
    return intro + res + '<section class="card"><div class="drop" id="drop"><b>Kéo file vào đây</b><span class="meta"><span class="ftype pdf">PDF</span> <span class="ftype eml">EML</span> <span class="ftype txt">TXT</span> <span class="ftype csv">CSV</span> booking hãng tàu, email, phiếu giao việc, danh sách việc, báo sự cố</span><input type="file" id="file" accept=".pdf,.txt,.csv,.md,.eml,.json,.tsv" style="width:auto"></div><div style="margin-top:12px"><textarea id="paste" rows="5" placeholder="Hoặc dán nội dung booking, email khách, thông báo hãng tàu, báo sự cố hay yêu cầu công việc vào đây"></textarea></div><div class="row" style="margin-top:10px"><button class="pri" data-act="analyze">Phân tích</button><button data-go="materials">Chọn file mẫu</button></div></section>' +
      '<section class="card"><h2>Nhịp chia việc theo vai trò ' + '</h2>' + roleLegend() + '<table style="margin-top:8px"><thead><tr><th>Vai trò</th><th>Phụ trách</th><th>Người</th></tr></thead><tbody>' + Object.entries(SOP.ROLES).map(([k, r]) => '<tr class="rrow" style="--rc:' + RC[k] + '"><td>' + roleChip(k) + '</td><td class="meta">' + h(r.does) + '</td><td>' + h(S.people.filter((p) => p.role === k).map((p) => p.name).join(', ') || 'chưa có ai') + '</td></tr>').join('') + '</tbody></table></section>';
  }
  const sh = plan.shipment;
  const fi = (k, l, v, type) => '<label>' + l + '<input data-sf="' + k + '" ' + (type ? 'type="' + type + '" ' : '') + 'value="' + h(v || '') + '"></label>';
  const fields = sh ? '<div class="form f4 editf">' + fi('code', 'Mã lô', sh.code) + fi('booking', 'Booking', sh.booking) + fi('container', 'Container', sh.container) + fi('customer', 'Khách hàng', sh.customer) + fi('si', 'Cut-off SI', toLocal(sh.cutoffs.si), 'datetime-local') + fi('vgm', 'Cut-off VGM', toLocal(sh.cutoffs.vgm), 'datetime-local') + fi('cy', 'CY cut-off', toLocal(sh.cutoffs.cy), 'datetime-local') + fi('etd', 'ETD', toLocal(sh.cutoffs.etd), 'datetime-local') + fi('vessel', 'Tàu / chuyến', sh.vessel) + fi('pol', 'Cảng xếp', sh.pol) + fi('pod', 'Cảng dỡ', sh.pod) + fi('contact', 'Liên hệ khách', sh.contact) + '</div><div class="row" style="margin-top:8px"><button class="sm" data-act="replan">Cập nhật kế hoạch theo thông tin đã sửa</button><span class="meta">Nhịp đọc tự động; ô nào sai thì sửa rồi bấm cập nhật.</span></div>' : '';
  const align = plan.align ? '<div class="banner" style="margin-top:10px">Các mốc trong file ' + (plan.align < now() ? 'đã qua' : 'còn xa') + ' so với giờ hiện tại. Đặt giờ demo về ' + U.when(plan.align) + ' (lúc vừa nhận booking) để hạn và lời nhắc khớp như thật? <button class="pri sm" data-act="align" data-t="' + plan.align + '">Đặt giờ demo</button></div>' : '';
  const ppl = (sel) => S.people.map((p) => '<option value="' + p.id + '"' + (p.id === sel ? ' selected' : '') + '>' + h(p.name) + ' · ' + h(roleLabel(p.role)) + '</option>').join('');
  const rows = plan.tasks.map((t, i) => '<tr class="rrow" style="--rc:' + (RC[t.role] || '#999') + '"><td class="num">' + (i + 1) + '</td><td>' + h(t.title) + (t.urgent ? ' <span class="pill late">Gấp</span>' : '') + (t.deps && t.deps.length ? '<div class="meta">Làm sau: ' + t.deps.map((d) => { const j = plan.tasks.findIndex((x) => x.tmp === d); return 'bước ' + (j + 1); }).join(', ') + '</div>' : '') + '</td><td>' + roleChip(t.role) + '<div class="meta">' + (t.effort || 30) + ' phút</div></td><td><select data-pp="' + t.tmp + '">' + ppl(t.personId) + '</select></td><td><input type="datetime-local" data-pd="' + t.tmp + '" value="' + toLocal(t.due) + '"></td></tr>').join('');
  const nPeople = new Set(plan.tasks.map((t) => t.personId)).size;
  return intro + res + '<section class="card"><h2><span>Kế hoạch từ ' + h(plan.name) + '</span><span class="meta">' + (plan.by === 'rules' ? 'Đọc bằng quy tắc' : plan.by === 'gemini' ? 'Gemini chia việc' : 'Quy tắc + Gemini bổ sung') + (draftMs ? ' · ' + draftMs + ' ms' : '') + '</span></h2>' + fields + align +
    (plan.notes.length ? '<ul class="notes" style="margin-top:10px">' + plan.notes.map((n) => '<li>' + h(n) + '</li>').join('') + '</ul>' : '') +
    '<div style="overflow:auto;margin-top:12px"><table><thead><tr><th>#</th><th>Việc</th><th>Vai trò</th><th>Người làm</th><th>Hạn</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<div class="row" style="margin-top:14px"><button class="pri" data-act="approvePlan">Duyệt và giao cho ' + nPeople + ' người</button>' + (saved && !draft ? '' : '<button data-act="holdPlan">Lưu chờ duyệt (duyệt qua Zalo)</button>') + '<button class="danger" data-act="dropPlan">Bỏ kế hoạch</button></div>' +
    '<p class="hint">Mỗi người nhận một tin Zalo riêng và một email (nếu có địa chỉ) gồm việc của mình, hạn, các bước làm, vì sao quan trọng và lỗi hay gặp.</p></section>';
};
let incidentDraft = null, lastText = '', lastName = '';
function shipToText(f) {
  const d = (ms) => (ms ? U.hm(ms) + ' ' + U.dm(ms) + '/' + new Date(ms).getFullYear() : '');
  return ['Booking No.: ' + (f.booking || ''), 'Mã lô nội bộ: ' + (f.code || ''), 'Shipper: ' + (f.customer || ''), 'Người liên hệ: ' + (f.contact || ''), 'Vessel/Voyage: ' + (f.vessel || ''), 'POL: ' + (f.pol || ''), 'POD: ' + (f.pod || ''), 'Container: ' + (f.container || ''), f.si && 'Cut-off SI: ' + d(f.si), f.vgm && 'Cut-off VGM: ' + d(f.vgm), f.cy && 'CY cut-off: ' + d(f.cy), f.etd && 'ETD: ' + d(f.etd)].filter(Boolean).join('\n');
}

// ---------- tổng quan: khối lượng theo giờ công và chỉ số cam kết ----------
function metricsUI() {
  const now0 = now();
  const per = S.people.map((p) => {
    const mine = S.tasks.filter((t) => t.personId === p.id && t.status !== 'cancelled');
    const open = mine.filter((t) => OPEN.includes(t.status)), done = mine.filter((t) => t.status === 'done');
    const fair = (t) => !((t.readyAt || t.createdAt) + (t.effort || 30) * 60000 > t.due);
    const rated = done.filter(fair), onTime = rated.filter((t) => t.doneAt <= t.due).length, early = rated.filter((t) => t.due - t.doneAt >= 3600e3).length;
    const acc = mine.filter((t) => t.acceptedAt).map((t) => (t.acceptedAt - (t.readyAt || t.createdAt)) / 60000).filter((x) => x >= 0);
    const avgAcc = acc.length ? acc.reduce((a, b) => a + b, 0) / acc.length : null;
    const lateOpen = open.filter((t) => t.due < now0).length;
    const parts = rated.length < 3 ? [] : [[onTime / rated.length, .6], [early / rated.length, .2], [avgAcc == null ? null : Math.max(0, Math.min(1, 1 - avgAcc / 240)), .2]].filter((x) => x[0] != null);
    const w = parts.reduce((a, x) => a + x[1], 0);
    let score = w ? parts.reduce((a, x) => a + x[0] * x[1], 0) / w : null;
    if (score != null && lateOpen) score = Math.max(0, score - .1 * lateOpen);
    return { p, open, done, rated, onTime, early, avgAcc, lateOpen, loadMin: open.reduce((a, t) => a + (t.effort || 30), 0), doneMin: done.reduce((a, t) => a + (t.effort || 30), 0), score };
  });
  const sc = per.filter((x) => x.score != null);
  return { per, team: sc.length ? sc.reduce((a, x) => a + x.score, 0) / sc.length : null };
}
function loadChart(m) {
  const max = Math.max(60, ...m.per.map((x) => x.loadMin + x.doneMin));
  const W = 360, rowH = 30, left = 84;
  return '<svg class="chart" viewBox="0 0 ' + W + ' ' + (m.per.length * rowH + 14) + '">' + m.per.map((x, i) => { const y = 10 + i * rowH; const wd = x.doneMin / max * (W - left - 46), wo = x.loadMin / max * (W - left - 46); const col = RC[x.p.role] || '#6f7b90';
    return '<text x="0" y="' + (y + 14) + '" style="font-weight:600;fill:var(--ink)">' + h(x.p.name) + '</text>' + (x.doneMin ? '<rect class="seg" data-person="' + x.p.id + '" data-tip="' + h(x.p.name + ' · đã xong ' + (x.doneMin / 60).toFixed(1) + ' giờ công') + '" x="' + left + '" y="' + y + '" width="' + Math.max(wd - 2, 2) + '" height="20" rx="5" fill="' + col + '" opacity=".35"/>' : '') + (x.loadMin ? '<rect class="seg" data-person="' + x.p.id + '" data-tip="' + h(x.p.name + ' · còn ' + (x.loadMin / 60).toFixed(1) + ' giờ công, ' + x.open.length + ' việc' + (x.lateOpen ? ', ' + x.lateOpen + ' quá hạn' : '')) + '" x="' + (left + wd) + '" y="' + y + '" width="' + Math.max(wo - 2, 2) + '" height="20" rx="5" fill="' + col + '"/>' : '') + '<text x="' + (left + wd + wo + 6) + '" y="' + (y + 14) + '">' + (x.loadMin / 60).toFixed(1).replace('.', ',') + 'g</text>'; }).join('') + '</svg><div class="legend" style="margin-top:6px"><span><i style="background:#9aa3b2;opacity:.45"></i>đã xong</span><span><i style="background:#46536b"></i>còn lại (giờ công ước tính theo quy trình)</span></div>';
}
function gauge(v) {
  const pct = v == null ? 0 : Math.round(v * 100); const a = Math.PI * (1 - pct / 100); const x = 70 + 56 * Math.cos(a), y = 70 - 56 * Math.sin(a);
  const col = pct >= 80 ? '#1f9d68' : pct >= 60 ? '#e0a100' : '#9b2738';
  return '<svg class="chart gauge" viewBox="0 0 140 84" style="max-width:190px"><path d="M14 70 A56 56 0 0 1 126 70" fill="none" stroke="#eef0f4" stroke-width="14" stroke-linecap="round"/>' + (v == null ? '' : '<path d="M14 70 A56 56 0 0 1 ' + x.toFixed(1) + ' ' + y.toFixed(1) + '" fill="none" stroke="' + col + '" stroke-width="14" stroke-linecap="round"/>') + '<text x="70" y="66" text-anchor="middle">' + (v == null ? '—' : pct + '%') + '</text></svg>';
}
function commitCard(m) {
  const rows = m.per.map((x) => { const pct = x.score == null ? null : Math.round(x.score * 100); const col = pct == null ? '#cfd5df' : pct >= 80 ? '#1f9d68' : pct >= 60 ? '#e0a100' : '#9b2738';
    return '<div class="crow"><div><b>' + h(x.p.name) + '</b><div class="meta">' + (x.rated.length >= 3 ? x.onTime + '/' + x.rated.length + ' đúng hạn, ' + x.early + ' sớm' : x.done.length + ' việc xong, cần đủ 3 việc mới chấm') + (x.avgAcc != null ? ' · nhận sau ' + Math.round(x.avgAcc) + ' phút' : '') + '</div></div><div class="meter" data-tip="' + h(x.p.name + ': đúng hạn 60%, trả sớm trước 1 giờ 20%, tốc độ nhận việc 20%; trừ điểm khi đang có việc quá hạn') + '"><i style="width:' + (pct || 0) + '%;background:' + col + '"></i></div><b style="text-align:right">' + (pct == null ? '—' : pct + '%') + '</b></div>'; }).join('');
  return '<section class="card tilt"><h2><span>Cam kết của đội</span><span class="meta">dựa trên giờ nhận và giờ báo xong</span></h2><div class="row" style="align-items:center;gap:18px">' + gauge(m.team) + '<div class="meta" style="max-width:260px">Đúng hạn chiếm 60%, trả trước hạn từ 1 giờ chiếm 20%, nhận việc nhanh chiếm 20%. Điểm quy đổi thang 10 xem ở trang Báo cáo tuần.</div></div><div class="commit" style="margin-top:10px">' + rows + '</div></section>';
}
function alarmHtml() {
  const inc = (S.incidents || []).filter((i) => !i.ack && i.status !== 'closed').slice(-1)[0];
  if (!inc) return '';
  const sh = S.shipments.find((x) => x.id === inc.shipmentId);
  return '<div class="alarm" role="alert"><b class="t"><span class="dot"></span>Sự cố ' + h(inc.code) + ': ' + h(inc.label) + '</b><div class="meta" style="margin:4px 0 8px">' + (sh ? 'Lô ' + h(sh.code) + ' · ' : '') + 'mức ' + h(inc.sev) + ' · ' + U.stamp(inc.at) + (inc.by ? ' · ' + h(inc.by) + ' báo' : '') + '</div><div>' + h(inc.text.slice(0, 160)) + '</div><div class="meta" style="margin-top:6px">Đã phân công ' + inc.taskIds.length + ' việc: ' + inc.taskIds.map((id) => { const t = S.tasks.find((x) => x.id === id); return t ? h(person(t.personId).name) : ''; }).join(', ') + '</div><div class="row" style="margin-top:10px"><button class="pri sm" data-act="openIncidents">Xem sự cố</button><button class="sm" data-act="ackInc" data-id="' + inc.id + '">Đã biết</button></div></div>';
}

// ---------- Báo cáo tuần ----------
function reportBox() {
  const mgr = S.people.find((p) => p.role === 'manager') || {};
  const mailOk = ST.email && ST.email.ok;
  return '<section class="card" data-tone="navy"><h2><span>Báo cáo chính thức cho trưởng nhóm</span><button class="link" data-go="report">Xem trước</button></h2><div class="row"><button class="pri" data-act="weeklySend">Gửi email kèm Excel và Word</button><button data-act="dlReport" data-k="xlsx">Tải Excel</button><button data-act="dlReport" data-k="docx">Tải Word</button></div><p class="meta" style="margin-top:8px">Gửi tới ' + h(mgr.name || 'trưởng nhóm') + (mgr.email ? ' (' + h(mgr.email) + ')' : ', chưa có email ở trang Nhân sự') + (mailOk ? '' : '. Email chưa cài ở trang Cài đặt nên chỉ tải được file') + '. Trên Zalo trưởng nhóm nhận bản tóm tắt; Zalo Bot chưa gửi được file đính kèm.</p></section>';
}
let repCache = null, repBusy = false;
async function loadReport() {
  if (repBusy) return; repBusy = true;
  try { const r = await send({ cmd: 'weeklyPreview' }); if (r.ok && (!repCache || repCache.html !== r.html)) { repCache = r; if (page === 'report') render(); } } finally { repBusy = false; }
}
const DAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
// ---------- Nhân sự: nhập từ file ----------
let importList = null;
function importHtml() {
  if (!importList) return '<section class="card"><h2>Nhập nhân sự từ file</h2><div class="drop" style="padding:16px"><b>Thả file danh sách hoặc thẻ nhân viên</b><span class="meta"><span class="ftype csv">CSV</span> danh sách từ phòng nhân sự · <span class="ftype vcf">VCF</span> danh bạ · <span class="ftype png">ẢNH</span> thẻ nhân viên, danh thiếp (đọc bằng Gemini)</span><input type="file" id="peopleFile" accept=".csv,.vcf,.png,.jpg,.jpeg,.webp" style="width:auto"></div><div class="row" style="margin-top:8px"><button class="sm" data-act="peopleSample" data-f="nhan-su.csv">Thử danh sách mẫu (CSV)</button><button class="sm" data-act="peopleSample" data-f="danh-ba-nhan-vien.vcf">Thử danh bạ mẫu (VCF)</button><button class="sm" data-act="peopleSample" data-f="the-nhan-vien-ngoc-tram.png">Thử ảnh thẻ mẫu</button></div></section>';
  return '<section class="card"><h2>Kiểm tra trước khi thêm (' + importList.length + ' người)</h2><table><thead><tr><th></th><th>Tên gọi trong nhóm</th><th>Chức danh trong file</th><th>Vai trò Nhịp đoán</th><th>Email</th></tr></thead><tbody>' + importList.map((p, i) => '<tr><td><input type="checkbox" data-imp="' + i + '" ' + (S.people.some((x) => U.norm(x.name) === U.norm(p.name)) ? '' : 'checked') + ' style="width:auto"></td><td><input data-impn="' + i + '" value="' + h(p.name) + '"></td><td class="meta">' + h(p.title || '') + (S.people.some((x) => U.norm(x.name) === U.norm(p.name)) ? '<div>đã có trong đội</div>' : '') + '</td><td><select data-impr="' + i + '">' + Object.entries(SOP.ROLES).map(([k, r]) => '<option value="' + k + '"' + (k === p.role ? ' selected' : '') + '>' + h(r.label) + '</option>').join('') + '</select></td><td><input data-impe="' + i + '" value="' + h(p.email || '') + '"></td></tr>').join('') + '</tbody></table><div class="row" style="margin-top:10px"><button class="pri" data-act="applyImport">Thêm vào đội</button><button data-act="cancelImport">Huỷ</button></div></section>';
}
async function importFile(name, getText, getDataUrl) {
  banner('Nhịp đang đọc ' + name);
  if (/\.vcf$/i.test(name)) importList = N.PEOPLE.fromVcf(await getText());
  else if (/\.csv$/i.test(name)) importList = N.PEOPLE.fromCsv(await getText());
  else {
    const r = await send({ cmd: 'cardToPerson', dataUrl: await getDataUrl() });
    if (!r.ok) { banner(r.error || 'Chưa đọc được ảnh', 'err'); return; }
    importList = (r.people || []).map((p) => ({ name: N.PEOPLE.shortName(p.name), full: p.name, title: p.title, email: p.email, role: N.PEOPLE.roleOf(p.title) }));
  }
  if (!importList.length) { importList = null; banner('Không tìm thấy ai trong file này', 'err'); return; }
  banner('Đã đọc ' + importList.length + ' người. Kiểm tra vai trò rồi bấm Thêm vào đội.', 'ok'); render();
}

function readEdits() {
  return [...document.querySelectorAll('[data-pp]')].map((s) => ({ tmp: s.dataset.pp, personId: s.value, due: fromLocal((document.querySelector('[data-pd="' + s.dataset.pp + '"]') || {}).value) }));
}

function drawTask() {
  const t = S.tasks.find((x) => x.id === openTaskId);
  if (!t) { $('drawer').hidden = true; openTaskId = null; return; }
  const p = person(t.personId);
  $('drawer').hidden = false;
  $('drawer').innerHTML = '<div class="row" style="justify-content:space-between"><span class="code">' + t.code + '</span><button data-act="closeTask">Đóng</button></div><h3>' + h(t.title) + '</h3><div class="row">' + pill(t) + dueHtml(t) + '</div>' +
    (t.blockReason && t.status === 'blocked' ? '<div class="banner err" style="margin-top:10px">Vướng: ' + h(t.blockReason) + '</div>' : '') +
    '<div class="form" style="margin-top:14px"><label>Người làm<select id="dPerson">' + S.people.map((x) => '<option value="' + x.id + '"' + (x.id === t.personId ? ' selected' : '') + '>' + h(x.name) + ' · ' + h(roleLabel(x.role)) + '</option>').join('') + '</select></label><label>Hạn<input type="datetime-local" id="dDue" value="' + toLocal(t.due) + '"></label></div>' +
    '<div class="row" style="margin-top:10px"><button data-act="tReassign">Giao lại</button><button data-act="tDue">Đổi hạn</button><button data-act="tRemind">Nhắc ngay</button>' + (t.status !== 'done' ? '<button class="pri" data-act="tDone">Đánh dấu xong</button>' : '') + '<button class="danger" data-act="tCancel">Huỷ việc</button></div>' +
    outputBox(t) + (t.deps.length ? '<div class="depbox"><p class="meta">Làm sau khi xong: ' + t.deps.map((d) => { const x = S.tasks.find((y) => y.code === d); const ok = (t.waived || []).includes(d) || !x || x.status === 'done' || x.status === 'cancelled'; return '<b class="' + (ok ? 'ok-t' : 'warn-t') + '">' + d + (x && x.status === 'cancelled' ? ' (đã huỷ)' : (t.waived || []).includes(d) ? ' (đã bỏ điều kiện)' : ok ? ' (xong)' : '') + '</b>'; }).join(', ') + '</p>' + (t.status === 'waiting' ? '<div class="row">' + t.deps.filter((d) => { const x = S.tasks.find((y) => y.code === d); return x && x.status !== 'done' && x.status !== 'cancelled' && !(t.waived || []).includes(d); }).map((d) => '<button class="sm" data-act="tWaive" data-dep="' + d + '">Làm luôn, không chờ ' + d + '</button>').join('') + '</div>' : '') + '</div>' : '') +
    (t.status === 'done' ? '<div class="row" style="margin-top:8px"><button class="sm" data-act="tReopen">Mở lại để làm lại</button><span class="meta">Báo vấn đề không tự đổi trạng thái việc đã xong</span></div>' : '') +
    '<div class="row" style="margin-top:10px">' + roleChip(t.role) + '<span class="meta">' + (t.effort || 30) + ' phút công · gửi qua: ' + h(t.deliveredVia === 'none' || !t.deliveredVia ? 'chưa có kênh (chưa đăng ký Zalo)' : t.deliveredVia.replace('dm', 'Zalo riêng').replace('group', 'nhóm Zalo').replace('+mail', ' + email')) + '</span><button class="sm" data-act="previewMail">Xem email gửi kèm</button></div>' +
    (() => { const k = SOP.knowFor(t); return '<div class="kcard" style="--rc:' + (RC[t.role] || '#999') + ';margin-top:12px;box-shadow:none"><h4>Cách làm và kiến thức gửi kèm cho ' + h(p.name) + '</h4><div class="lb">Các bước</div><ol>' + SOP.guideFor(t).map((g) => '<li>' + h(g) + '</li>').join('') + '</ol>' + (k.why ? '<div class="lb">Vì sao quan trọng</div><div>' + h(k.why) + '</div>' : '') + (k.terms.length ? '<div class="lb">Thuật ngữ</div><ul>' + k.terms.map((x) => '<li>' + h(x) + '</li>').join('') + '</ul>' : '') + (k.mistakes.length ? '<div class="lb bad">Lỗi hay gặp</div><ul class="bad">' + k.mistakes.map((x) => '<li>' + h(x) + '</li>').join('') + '</ul>' : '') + '</div>'; })() +
    '<h2 style="margin-top:16px">Mô phỏng tin Zalo của ' + h(p.name) + '</h2><p class="hint" style="margin-top:-6px">Dùng khi demo không có điện thoại. Đi qua đúng đường xử lý như tin thật, nhật ký ghi là mô phỏng.</p><div class="row"><button class="sm" data-act="sim" data-p="' + p.id + '" data-text="nhận">"nhận"</button><button class="sm" data-act="sim" data-p="' + p.id + '" data-text="xong ' + t.code + '">"xong ' + t.code + '"</button><button class="sm" data-act="sim" data-p="' + p.id + '" data-text="vướng ' + t.code + ' khách chưa gửi thông tin">"vướng…"</button><button class="sm" data-act="sim" data-p="' + p.id + '" data-text="gia hạn ' + t.code + ' 17h mai">"gia hạn…"</button></div>' +
    '<h2 style="margin-top:16px">Lịch sử</h2><div class="tl">' + t.history.slice().reverse().map((e) => '<div><time>' + U.stamp(e.at) + '</time>' + h(e.text) + '</div>').join('') + '</div>';
}

// ---------- Nhân sự ----------
function soloRisk() {
  const solo = Object.keys(SOP.ROLES).filter((r) => r !== 'manager' && S.people.filter((p) => p.role === r && !p.away).length === 1);
  if (!solo.length) return '';
  return '<section class="card" data-tone="amber"><h2>Vai trò chỉ có một người</h2><p>' + solo.map((r) => '<b>' + h(SOP.ROLES[r].label) + '</b>: ' + h(S.people.find((p) => p.role === r && !p.away).name)).join(', ') + '. Người này vắng thì việc dồn về trưởng nhóm, và bước kiểm chéo chứng từ phải nhờ trưởng nhóm. Công ty lớn luôn có người dự phòng cho từng vai trò; thêm người dự phòng ở đây để Nhịp tự bàn giao khi có người nghỉ.</p></section>';
}
// ---------- Nhiều lô cùng lúc ----------
let focusShip = null, taskShip = 'all', shipView = 'all', hrTab = 'team', kbTab = 'all';
const E2 = N.E;
const activeShips = () => S.shipments.filter((s) => s.status !== 'cancelled' && S.tasks.some((t) => t.shipmentId === s.id && OPEN.includes(t.status)));
const riskOf = (sh) => { try { return E2.shipRisk(S, sh); } catch (e) { return { score: 0, level: 'Thấp', items: [] }; } };
const riskChip = (r) => '<span class="risk ' + (r.level === 'Cao' ? 'hi' : r.level === 'Trung bình' ? 'mid' : 'lo') + '">Rủi ro ' + h(r.level.toLowerCase()) + ' ' + r.score + '</span>';
function focusedShip() {
  const act = activeShips().sort((a, b) => riskOf(b).score - riskOf(a).score);
  return S.shipments.find((s) => s.id === focusShip) || act[0] || S.shipments.slice(-1)[0];
}
const nextCut = (sh) => { const n = now(); const l = [['si', 'SI'], ['vgm', 'VGM'], ['cy', 'CY'], ['etd', 'ETD']].map(([k, l]) => [l, sh.cutoffs[k]]).filter(([, v]) => v && v > n).sort((a, b) => a[1] - b[1])[0]; return l ? l[0] + ' ' + U.when(l[1]) + ', ' + U.dur(l[1] - n) : 'đã qua các mốc'; };
function shipBoard(withActions) {
  const list = S.shipments.slice().sort((a, b) => (a.status === 'cancelled') - (b.status === 'cancelled') || riskOf(b).score - riskOf(a).score);
  if (!list.length) return '';
  return '<section class="card" data-tone="navy"><h2><span>Các lô đang chạy (' + activeShips().length + '/' + S.shipments.length + ')</span></h2><div style="overflow:auto"><table class="board"><thead><tr><th>Lô</th><th>Khách hàng</th><th>Tiến độ</th><th>Mốc gần nhất</th><th>Rủi ro</th><th></th></tr></thead><tbody>' +
    list.map((sh) => { const ts = S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled'); const dn = ts.filter((t) => t.status === 'done').length; const late = ts.filter(isLate).length; const r = riskOf(sh);
      return '<tr class="' + (focusedShip() && focusedShip().id === sh.id ? 'sel' : '') + '"><td><b>' + h(sh.code) + '</b>' + (sh.status === 'cancelled' ? ' <span class="pill late">Đã huỷ</span>' : '') + '<div class="meta">' + h((sh.containers || [sh.container]).filter(Boolean).join(', ')) + '</div></td><td>' + h(sh.customer || '') + '</td><td style="min-width:130px"><div class="bar"><i style="width:' + (ts.length ? Math.round(dn / ts.length * 100) : 0) + '%"></i></div><div class="meta">' + dn + '/' + ts.length + ' việc' + (late ? ', <b class="bad">' + late + ' trễ</b>' : '') + '</div></td><td class="meta">' + h(nextCut(sh)) + '</td><td>' + riskChip(r) + '</td><td class="nowrap"><button class="sm" data-act="openLot" data-id="' + sh.id + '">Xem</button>' + (withActions && sh.status !== 'cancelled' ? '<button class="sm" data-act="nudgeShip" data-id="' + sh.id + '">Nhắc cả lô</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
}
function riskPanel(sh) {
  const r = riskOf(sh);
  return '<div class="riskbox ' + (r.level === 'Cao' ? 'hi' : r.level === 'Trung bình' ? 'mid' : 'lo') + '"><div class="row" style="justify-content:space-between"><b>Dự báo rủi ro: ' + h(r.level.toLowerCase()) + ' (' + r.score + '/100)</b><button class="sm" data-act="nudgeShip" data-id="' + sh.id + '">Nhắc từng người của lô qua Zalo</button></div>' +
    (r.items.length ? '<ul class="checks">' + r.items.map((x) => '<li class="' + (x.done ? 'ok' : '') + '"><label><input type="checkbox" data-act="toggleCheck" data-ship="' + sh.id + '" data-key="' + h(x.key) + '"' + (x.done ? ' checked' : '') + '><span><b>' + h(x.why) + '</b><span class="meta">Việc phòng ngừa: ' + h(x.todo) + '. Phụ trách: ' + h(person(x.owner).name) + '</span></span></label></li>').join('') + '</ul>' : '<div class="meta">Chưa thấy rủi ro đáng kể. Nhịp tính lại mỗi khi có việc xong, mốc đổi hoặc có sự cố.</div>') + '</div>';
}

// ---------- Công việc theo lô ----------
VIEWS.tasks = () => {
  const tabs = { open: 'Đang mở', late: 'Quá hạn', blocked: 'Vướng', done: 'Đã xong', all: 'Tất cả' };
  const f = { open: (t) => OPEN.includes(t.status), late: isLate, blocked: (t) => t.status === 'blocked', done: (t) => t.status === 'done', all: () => true }[taskTab];
  const base = S.tasks.filter((t) => t.status !== 'cancelled' || taskTab === 'all').filter(f).filter((t) => !personFilter || t.personId === personFilter);
  const inShip = (t) => taskShip === 'all' || (taskShip === 'none' ? !t.shipmentId : t.shipmentId === taskShip);
  const list = base.filter(inShip).sort((a, b) => (a.status === 'done') - (b.status === 'done') || a.due - b.due);
  const row = (t) => '<tr class="click rrow" style="--rc:' + (RC[t.role] || '#999') + '" data-task="' + t.id + '"><td class="code">' + t.code + '</td><td>' + h(t.title) + '<div class="meta">' + (t.incidentId ? '<b class="bad">sự cố</b>, ' : '') + (t.effort || 30) + ' phút công</div></td><td>' + h(person(t.personId).name) + '<div>' + roleChip(t.role) + '</div></td><td>' + dueHtml(t) + '</td><td>' + pill(t) + '</td></tr>';
  const table = (rows) => '<div style="overflow:auto"><table><thead><tr><th>Mã</th><th>Việc</th><th>Người làm</th><th>Hạn</th><th>Trạng thái</th></tr></thead><tbody>' + rows.map(row).join('') + '</tbody></table></div>';
  const ships = S.shipments.filter((s) => base.some((t) => t.shipmentId === s.id));
  const chips = '<div class="chips"><button class="chip2 ' + (taskShip === 'all' ? 'on' : '') + '" data-act="taskShip" data-id="all">Tất cả lô (' + base.length + ')</button>' + ships.map((s) => '<button class="chip2 ' + (taskShip === s.id ? 'on' : '') + '" data-act="taskShip" data-id="' + s.id + '">' + h(s.code) + ' (' + base.filter((t) => t.shipmentId === s.id).length + ')</button>').join('') + (base.some((t) => !t.shipmentId) ? '<button class="chip2 ' + (taskShip === 'none' ? 'on' : '') + '" data-act="taskShip" data-id="none">Việc lẻ (' + base.filter((t) => !t.shipmentId).length + ')</button>' : '') + '</div>';
  let body;
  if (!list.length) body = '<div class="empty">Không có việc nào ở mục này.</div>';
  else if (taskShip === 'all') {
    const groups = S.shipments.filter((s) => list.some((t) => t.shipmentId === s.id)).map((s) => { const all = S.tasks.filter((t) => t.shipmentId === s.id && t.status !== 'cancelled'); const dn = all.filter((t) => t.status === 'done').length; return '<div class="tgroup"><div class="tgh"><b>Lô ' + h(s.code) + '</b><span class="meta">' + h(s.customer || '') + ', ' + dn + '/' + all.length + ' việc xong, ' + h(nextCut(s)) + '</span>' + riskChip(riskOf(s)) + '</div>' + table(list.filter((t) => t.shipmentId === s.id)) + '</div>'; }).join('');
    const loose = list.filter((t) => !t.shipmentId);
    body = groups + (loose.length ? '<div class="tgroup"><div class="tgh"><b>Việc lẻ</b><span class="meta">không thuộc lô nào</span></div>' + table(loose) + '</div>' : '');
  } else body = table(list);
  return '<div><h1>Công việc' + (personFilter ? ' của ' + h(person(personFilter).name) + ' <button class="link" data-act="clearPerson">xem tất cả</button>' : '') + '</h1><p class="sub">Việc được gom theo từng lô. Bấm vào một việc để xem cách làm, kiến thức gửi kèm, email đã gửi, lịch sử, giao lại hoặc đổi hạn.</p></div><section class="card">' + roleLegend() +
    '<div class="tabs" style="margin-top:10px">' + Object.entries(tabs).map(([k, l]) => '<button class="' + (taskTab === k ? 'on' : '') + '" data-act="ttab" data-k="' + k + '">' + l + ' (' + S.tasks.filter({ open: (t) => OPEN.includes(t.status), late: isLate, blocked: (t) => t.status === 'blocked', done: (t) => t.status === 'done', all: () => true }[k]).filter((t) => !personFilter || t.personId === personFilter).length + ')</button>').join('') + '</div>' + chips + body + '</section>';
};

// ---------- Lô hàng ----------
VIEWS.shipments = () => {
  if (!S.shipments.length) return '<div><h1>Lô hàng</h1></div><section class="card"><div class="empty">Chưa có lô nào. Vào Giao việc để thả file booking.</div></section>';
  const shown = shipView === 'all' ? S.shipments.slice().sort((a, b) => (a.status === 'cancelled') - (b.status === 'cancelled') || riskOf(b).score - riskOf(a).score) : S.shipments.filter((s) => s.id === shipView);
  return '<div><h1>Lô hàng</h1><p class="sub">Mỗi lô có dòng thời gian, chứng từ, dự báo rủi ro và việc của từng người. Hãng tàu dời mốc thì sửa ở ô cut-off (hoặc trưởng nhóm nhắn bot), Nhịp tính lại hạn và báo đúng người.</p></div>' + shipBoard(true) +
    '<div class="chips"><button class="chip2 ' + (shipView === 'all' ? 'on' : '') + '" data-act="shipView" data-id="all">Hiện tất cả</button>' + S.shipments.map((s) => '<button class="chip2 ' + (shipView === s.id ? 'on' : '') + '" data-act="shipView" data-id="' + s.id + '">' + h(s.code) + '</button>').join('') + '</div>' +
    shown.map((s) => shipCard(s, false) + closeCard(s)).join('');
};

let incShipSel = null;

// ---------- Kiến thức ----------
VIEWS.knowledge = () => {
  const K = N.KB, q = kbQuery.trim();
  const qn = U.norm(q);
  const match = (txt) => !qn || U.norm(txt).includes(qn);
  const who = kbWho ? E2.findPerson(S, kbWho) : null;
  const roleOnly = who && kbTab === 'all' && !qn;
  const secs = K.sections.filter((s) => (kbTab === 'all' || kbTab === s.id) && match(JSON.stringify(s)) && (!roleOnly || (ROLE_KB[who.role] || []).includes(s.id)));
  const secHtml = (s) => '<section class="card" data-tone="' + s.tone + '" id="kb-' + s.id + '"><h2>' + h(s.title) + '</h2>' + (s.intro ? '<p>' + h(s.intro) + '</p>' : '') +
    (s.table ? '<div style="overflow:auto"><table class="kbt"><thead><tr>' + s.table.head.map((x) => '<th>' + h(x) + '</th>').join('') + '</tr></thead><tbody>' + s.table.rows.filter((r) => !qn || match(r.join(' ')) || match(s.title)).map((r) => '<tr>' + r.map((c, i) => '<td>' + (i === 0 ? '<b>' + h(c) + '</b>' : h(c)) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : '') +
    (s.bullets ? '<ul class="kbl">' + s.bullets.map((b) => '<li>' + h(b) + '</li>').join('') + '</ul>' : '') + '</section>';
  const steps = !roleOnly && (kbTab === 'all' || kbTab === 'fcl') && match(JSON.stringify(SOP.KNOW) + 'quy trinh fcl') ? '<section class="card" data-tone="navy" id="kb-fcl"><h2>Quy trình lô FCL xuất, từng bước</h2>' + roleLegend() + '<div class="kgrid" style="margin-top:10px">' + SOP.FCL_EXPORT.map((st, i) => { const k = SOP.KNOW[st.guide] || SOP.KNOW.generic; return '<div class="kcard" style="--rc:' + RC[st.role] + '"><h4>' + (i + 1) + '. ' + h(st.title) + '</h4>' + roleChip(st.role) + ' <span class="meta">' + st.effort + ' phút, hạn ' + (st.anchor === 'now' ? 'sau khi giao ' + st.offH + ' giờ' : (st.offH < 0 ? 'trước ' : 'sau ') + st.anchor.toUpperCase() + ' ' + Math.abs(st.offH) + ' giờ') + '</span><div class="lb">Các bước</div><ol>' + SOP.GUIDES[st.guide].map((g) => '<li>' + h(g) + '</li>').join('') + '</ol><div class="lb">Vì sao quan trọng</div><div>' + h(k.why) + '</div>' + (k.terms.length ? '<div class="lb">Thuật ngữ</div><ul>' + k.terms.map((x) => '<li>' + h(x) + '</li>').join('') + '</ul>' : '') + '<div class="lb bad">Lỗi hay gặp</div><ul class="bad">' + k.mistakes.map((x) => '<li>' + h(x) + '</li>').join('') + '</ul></div>'; }).join('') + '</div></section>' : '';
  const gl = K.glossary.filter(([a, b]) => match(a + ' ' + b));
  const glossary = !roleOnly && (kbTab === 'all' || kbTab === 'glossary') && gl.length ? '<section class="card" data-tone="teal" id="kb-glossary"><h2>Thuật ngữ (' + gl.length + ')</h2><div class="gloss">' + gl.map(([a, b]) => '<div><b>' + h(a) + '</b><span>' + h(b) + '</span></div>').join('') + '</div></section>' : '';
  const tabs = [['all', 'Tất cả'], ['fcl', 'Quy trình FCL'], ...K.sections.map((s) => [s.id, s.title.split(':')[0]]), ['glossary', 'Thuật ngữ']];
  return '<div><h1>Kiến thức logistics</h1><p class="sub">Nhịp gửi phần phù hợp kèm mỗi tin giao việc. Nhân viên cũng hỏi bot trên Zalo, ví dụ "VGM là gì", "telex release là gì". Số liệu là mức tham khảo, có thể khác theo hãng tàu, hợp đồng và thời điểm.</p></div>' +
    '<section class="card" data-tone="navy"><div class="row"><input id="kbwho" list="kbppl" placeholder="Nhập tên của bạn, ví dụ ' + h((S.people[2] || S.people[0] || {}).name || '') + '" value="' + h(kbWho) + '" style="max-width:280px"><datalist id="kbppl">' + S.people.map((p) => '<option value="' + h(p.name) + '">').join('') + '</datalist><button class="sm pri" data-act="kbWho">Xem việc và kiến thức của tôi</button>' + (kbWho ? '<button class="sm" data-act="kbWhoClear">Bỏ chọn</button>' : '') + '<span class="meta">hoặc tìm theo chủ đề</span><input id="kbq" placeholder="Tìm: VGM, luồng đỏ, FOB, DET, 40HC" value="' + h(q) + '" style="max-width:300px"><button class="sm" data-act="kbSearch">Tìm</button>' + (q ? '<button class="sm" data-act="kbClear">Xoá tìm</button>' : '') + '</div><div class="chips" style="margin-top:10px">' + tabs.map(([k, l]) => '<button class="chip2 ' + (kbTab === k ? 'on' : '') + '" data-act="kbTab" data-id="' + k + '">' + h(l) + '</button>').join('') + '</div></section>' +
    kbMine() + steps + secs.map(secHtml).join('') + glossary +
    (!steps && !secs.length && !glossary ? '<section class="card"><div class="empty">Không thấy nội dung khớp "' + h(q) + '".</div></section>' : '') +
    '<section class="card" data-tone="navy"><h2>Nguồn tham khảo</h2><ul class="kbl">' + K.sources.map(([t, u]) => '<li><a href="' + h(u) + '" target="_blank" rel="noopener">' + h(t) + '</a></li>').join('') + '</ul></section>';
};
let kbQuery = '';

// ---------- Nhân sự ----------
const money = (v) => (Math.round(v / 1000) * 1000).toLocaleString('vi-VN') + ' đ';
const LEAVE_T = { phep: 'Phép năm', om: 'Nghỉ ốm', khongluong: 'Không lương' };
let showPay = false;
function hrTeam() {
  return '<section class="card"><div class="people">' + S.people.map((p) => { const hr = E2.profile(p); const st = E2.strengths(S, p); const used = E2.leaveUsed(S, p.id, new Date(now()).getFullYear()); const load = E2.loadMin(S, p.id);
    return '<div class="person' + (p.away ? ' away' : '') + '" data-pid="' + p.id + '" style="--rc:' + (RC[p.role] || '#999') + '"><div class="nm"><input data-f="name" value="' + h(p.name) + '" style="font-weight:700"></div><select data-f="role">' + Object.entries(SOP.ROLES).map(([k, r]) => '<option value="' + k + '"' + (k === p.role ? ' selected' : '') + '>' + h(r.label) + '</option>').join('') + '</select><input data-f="email" value="' + h(p.email || '') + '" placeholder="email">' +
      (p.chatId ? '<div class="zl ok">Zalo: đã đăng ký' + (p.zaloName ? ' (' + h(p.zaloName) + ')' : '') + ' <button class="link" data-act="unreg" data-id="' + p.id + '">huỷ</button></div>' : p.groupUid ? '<div class="zl ok">Zalo: nhận việc trong nhóm' + (p.zaloName ? ' (' + h(p.zaloName) + ')' : '') + ' <button class="link" data-act="unreg" data-id="' + p.id + '">huỷ</button></div>' : '<div class="zl no">Zalo: chưa đăng ký</div>') +
      '<div class="kv"><span>Đang giữ</span><b>' + (load / 60).toFixed(1).replace('.', ',') + ' giờ công</b><span>Đã làm</span><b>' + (hr.reviews || []).length + ' lô, ' + (hr.reviews || []).reduce((a, r) => a + r.ot, 0) + '/' + (hr.reviews || []).reduce((a, r) => a + r.n, 0) + ' việc đúng hạn</b><span>Phép còn</span><b>' + Math.max(0, hr.leaveDays - used) + '/' + hr.leaveDays + ' ngày</b></div>' +
      '<div class="lb">Điểm mạnh</div>' + (() => { const badges = (hr.badges || []).slice(-5).reverse(); const auto = st.auto.filter((x) => !badges.some((b) => b.text === x)); const role = E2.ROLE_STRENGTHS[p.role] || []; return '<ul class="tags">' + badges.map((b) => '<li class="auto" title="Nhịp ghi nhận sau lô ' + h(b.code) + '">' + h(b.text) + '</li>').join('') + auto.map((x) => '<li class="auto" title="Nhịp rút ra từ dữ liệu làm việc">' + h(x) + '</li>').join('') + (badges.length || auto.length ? '' : role.map((x) => '<li title="Thế mạnh của vai trò, sẽ được thay bằng điểm mạnh thật sau lô đầu tiên">' + h(x) + '</li>').join('')) + '</ul>' + (badges.length || auto.length ? '' : '<div class="meta">Thế mạnh theo vai trò. Sau mỗi lô hoàn tất, Nhịp tự ghi điểm mạnh thật của ' + h(p.name) + '.</div>'); })() +
      (st.need.length ? '<div class="lb bad">Cần hỗ trợ</div><ul class="tags need">' + st.need.map((x) => '<li>' + h(x) + '</li>').join('') + '</ul>' : '') +

      (p.away ? '<div class="zl no">Đang vắng, việc đã chuyển cho ' + h((S.people.find((x) => x.id === p.away.backupId) || {}).name || 'người khác') + '</div><button class="sm" data-act="away" data-id="' + p.id + '" data-on="0">Đã quay lại</button>' : '<button class="sm" data-act="away" data-id="' + p.id + '" data-on="1">Báo vắng và bàn giao việc</button>') +
      '<button class="sm danger" data-act="rmPerson" data-id="' + p.id + '">Xoá</button></div>'; }).join('') + '</div><div class="row" style="margin-top:14px"><button data-act="addPerson">Thêm người</button><button class="pri" data-act="savePeople">Lưu nhân sự</button></div></section>';
}
function hrAttendance() {
  const n = now(), from = n - 14 * 86400e3;
  const days = []; for (let k = 13; k >= 0; k--) { const d = new Date(n - k * 86400e3); days.push(E2.ymd(d.getTime())); }
  const cell = (p, day) => { const a = (S.attendance || []).find((x) => x.pid === p.id && x.date === day); const wd = new Date(day).getDay(); if (!a || !a.in) return '<td class="att ' + (wd === 0 ? 'off' : 'none') + '" title="' + day + '">' + (wd === 0 ? '' : '·') + '</td>'; const raw = ((a.out || a.in) - a.in) / 3600e3, hrs = raw - (raw > 6 ? 1 : 0); const late = new Date(a.in).getHours() * 60 + new Date(a.in).getMinutes() > 8 * 60 + 15; return '<td class="att ' + (wd === 0 || hrs > 8.5 ? 'ot' : late ? 'late' : 'ok') + '" title="' + h(day + ': ' + U.hm(a.in) + (a.out ? ' đến ' + U.hm(a.out) : '') + (a.src === 'mau' ? ' (dữ liệu mẫu)' : a.src === 'zalo' ? ' (Zalo)' : '')) + '">' + hrs.toFixed(1).replace('.', ',') + '</td>'; };
  const month = new Date(n), mFrom = new Date(month.getFullYear(), month.getMonth(), 1).getTime();
  const rows = S.people.map((p) => { const st = E2.attStats(S, p.id, from, n), mo = E2.attStats(S, p.id, mFrom, n); const otMonth = mo.ot + mo.otWeekend; return '<tr><td><b>' + h(p.name) + '</b></td>' + days.map((d) => cell(p, d)).join('') + '<td>' + st.days + '</td><td>' + st.hours.toFixed(0) + 'g</td><td class="' + (otMonth >= 32 ? 'bad' : '') + '">' + otMonth.toFixed(1).replace('.', ',') + '/40g</td><td>' + st.late + '</td></tr>'; }).join('');
  const warn = S.people.map((p) => { const mo = E2.attStats(S, p.id, mFrom, n); const ot = mo.ot + mo.otWeekend; return ot >= 32 ? p.name + ' đã làm thêm ' + ot.toFixed(1).replace('.', ',') + ' giờ trong tháng, sát giới hạn 40 giờ theo luật' : null; }).filter(Boolean);
  const hasDemo = (S.attendance || []).some((a) => a.src === 'mau');
  return (warn.length ? '<section class="card" data-tone="wine"><h2>Cảnh báo quá tải</h2><ul class="kbl">' + warn.map((w) => '<li>' + h(w) + '</li>').join('') + '</ul><p class="meta">Nên chia bớt việc hoặc cho nghỉ bù. Làm thêm quá nhiều là lý do phổ biến khiến nhân viên vận hành kiệt sức và nghỉ việc.</p></section>' : '') +
    '<section class="card"><h2><span>Chấm công 14 ngày</span><span class="meta">' + (hasDemo ? 'Có dữ liệu mẫu để demo' : 'Nhân viên nhắn bot "vào ca" và "tan ca"') + '</span></h2><div style="overflow:auto"><table class="attt"><thead><tr><th>Người</th>' + days.map((d) => { const x = new Date(d); return '<th>' + x.getDate() + '/' + (x.getMonth() + 1) + '<br><span class="meta">' + ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getDay()] + '</span></th>'; }).join('') + '<th>Ngày công</th><th>Giờ</th><th>Làm thêm tháng</th><th>Đi muộn</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<div class="legend" style="margin-top:8px"><span><i style="background:#bfe3cf"></i>đủ giờ</span><span><i style="background:#f0d6a4"></i>vào sau 8:15</span><span><i style="background:#efb7bf"></i>làm thêm (trên 8,5 giờ hoặc Chủ nhật)</span><span><i style="background:#eef0f4"></i>chưa chấm</span></div>' +
    '<div class="row" style="margin-top:10px"><button class="sm" data-act="attDemo">' + (hasDemo ? 'Tạo lại dữ liệu mẫu' : 'Tạo dữ liệu chấm công mẫu để demo') + '</button><span class="meta">Số trong ô là giờ làm (đã trừ 1 giờ nghỉ trưa nếu làm trên 6 giờ). Rê chuột để xem giờ vào, giờ ra.</span></div></section>';
}
function hrLeave() {
  const y = new Date(now()).getFullYear();
  const pend = (S.leaves || []).filter((l) => l.status === 'pending');
  const rows = (S.leaves || []).slice().reverse().slice(0, 30).map((l) => '<tr><td>' + h(person(l.pid).name) + '</td><td>' + h(LEAVE_T[l.type] || l.type) + '</td><td>' + h(l.from) + '</td><td>' + l.days + '</td><td class="meta">' + h(l.reason || '') + '</td><td>' + (l.status === 'pending' ? '<button class="pri sm" data-act="leaveOk" data-id="' + l.id + '">Duyệt</button><button class="sm" data-act="leaveNo" data-id="' + l.id + '">Từ chối</button>' : l.status === 'approved' ? '<span class="pill ok">Đã duyệt</span>' : '<span class="pill late">Từ chối</span>') + '</td></tr>').join('');
  return '<section class="card" data-tone="green"><h2>Quỹ phép năm ' + y + '</h2><div class="leaveg">' + S.people.map((p) => { const hr = E2.profile(p), used = E2.leaveUsed(S, p.id, y), left = Math.max(0, hr.leaveDays - used); return '<div style="--rc:' + (RC[p.role] || '#999') + '"><b>' + h(p.name) + '</b><div class="meter"><i style="width:' + Math.round(left / hr.leaveDays * 100) + '%;background:var(--rc)"></i></div><span class="meta">còn ' + left + '/' + hr.leaveDays + ' ngày</span></div>'; }).join('') + '</div><p class="meta">Theo Bộ luật Lao động 2019: 12 ngày phép năm khi làm đủ 12 tháng trong điều kiện bình thường. Nhân viên hỏi bot "phép còn bao nhiêu".</p></section>' +
    '<section class="card"><h2>Ghi nghỉ cho nhân viên</h2><div class="form f4"><label>Người<select id="lvP">' + S.people.map((p) => '<option value="' + p.id + '">' + h(p.name) + '</option>').join('') + '</select></label><label>Từ ngày<input type="date" id="lvF" value="' + E2.ymd(now() + 86400e3) + '"></label><label>Số ngày<input type="number" id="lvD" min="0.5" step="0.5" value="1"></label><label>Loại<select id="lvT">' + Object.entries(LEAVE_T).map(([k, v]) => '<option value="' + k + '">' + v + '</option>').join('') + '</select></label></div><div class="row" style="margin-top:10px"><button class="pri sm" data-act="leaveAdd">Ghi nghỉ</button><span class="meta">Nhân viên xin nghỉ qua Zalo ("mai em nghỉ ốm") sẽ hiện ở đây chờ duyệt; duyệt xong Nhịp tự bàn giao việc.</span></div></section>' +
    '<section class="card"><h2>Đơn nghỉ' + (pend.length ? ' (' + pend.length + ' chờ duyệt)' : '') + '</h2>' + (rows ? '<table><thead><tr><th>Người</th><th>Loại</th><th>Từ ngày</th><th>Số ngày</th><th>Lý do</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' : '<div class="empty">Chưa có đơn nghỉ.</div>') + '</section>';
}
function hrPay() {
  const n = now(), m = new Date(n);
  const rows = S.people.map((p) => { const hr = E2.profile(p), pay = E2.payroll(S, p, n); const blur = showPay ? '' : ' class="blur"';
    return '<tr data-hp="' + p.id + '"><td><b>' + h(p.name) + '</b><div class="meta">' + h(roleLabel(p.role)) + '</div></td><td><input type="number" step="100000" min="0" data-pay="base" value="' + (hr.base || '') + '" placeholder="Lương thoả thuận"></td><td><input type="number" step="100000" min="0" data-pay="allowance" value="' + (hr.allowance || '') + '" placeholder="Phụ cấp"></td><td>' + pay.otHours.toFixed(1).replace('.', ',') + ' giờ<div' + blur + '>' + money(pay.otPay) + '</div></td>' + (hr.base ? '<td' + blur + '>' + (pay.unpaid ? '-' + money(pay.deduct) : '0') + '</td><td' + blur + '>-' + money(pay.ins) + '</td><td' + blur + '><b>' + money(pay.net) + '</b></td>' : '<td colspan="3" class="meta">Nhập lương thoả thuận để tính</td>') + '</tr>'; }).join('');
  return '<section class="card" data-tone="violet"><h2><span>Lương ước tính tháng ' + (m.getMonth() + 1) + '/' + m.getFullYear() + '</span><button class="sm" data-act="togglePay">' + (showPay ? 'Ẩn số tiền' : 'Hiện số tiền') + '</button></h2><div style="overflow:auto"><table><thead><tr><th>Người</th><th>Lương thoả thuận</th><th>Phụ cấp</th><th>Làm thêm</th><th>Nghỉ không lương</th><th>BH người lao động 10,5%</th><th>Thực nhận trước thuế</th></tr></thead><tbody>' + rows + '</tbody></table></div><div class="row" style="margin-top:10px"><button class="pri sm" data-act="savePay">Lưu lương</button><label class="inl">Ngày công chuẩn<select id="stdDays">' + [22, 24, 26].map((d) => '<option' + ((S.settings.stdDays || 26) === d ? ' selected' : '') + '>' + d + '</option>').join('') + '</select></label></div>' +
    '<p class="meta">Cách tính: lương giờ = lương thoả thuận chia (ngày công chuẩn x 8 giờ); làm thêm ngày thường 150%, Chủ nhật 200% (Bộ luật Lao động 2019); trừ nghỉ không lương; trừ 10,5% bảo hiểm bắt buộc của người lao động (8% hưu trí, 1,5% y tế, 1% thất nghiệp). Chưa trừ thuế thu nhập cá nhân. Đây là số ước tính để trưởng nhóm nắm chi phí, kế toán vẫn là bên chốt lương.</p></section>';
}
function hrSkills() {
  const roles = Object.entries(SOP.ROLES).filter(([k]) => k !== 'manager');
  const LV = ['Chưa biết', 'Đang học', 'Làm được', 'Hướng dẫn được'];
  const gaps = roles.filter(([k]) => S.people.filter((p) => p.role === k || (E2.profile(p).skills[k] || 0) >= 2).length < 2).map(([, r]) => r.label);
  const newbies = S.people.filter((p) => { const j = Date.parse(E2.profile(p).joined || ''); return j && now() - j < 45 * 86400e3; });
  return '<section class="card" data-tone="teal"><h2>Ma trận năng lực</h2><p class="meta" style="margin-top:-6px">Ai làm được việc của vai trò nào. Khi có người vắng, Nhịp ưu tiên bàn giao cho người cùng vai trò, rồi tới người có mức "Làm được" trở lên ở vai trò đó.</p><div style="overflow:auto"><table><thead><tr><th>Người</th>' + roles.map(([, r]) => '<th>' + h(r.short || r.label) + '</th>').join('') + '<th>Ngày vào làm</th><th>Chứng chỉ</th></tr></thead><tbody>' +
    S.people.map((p) => { const hr = E2.profile(p); return '<tr data-hs="' + p.id + '"><td><b>' + h(p.name) + '</b><div>' + roleChip(p.role) + '</div></td>' + roles.map(([k]) => { const v = p.role === k ? 3 : hr.skills[k] || 0; return '<td><select data-skill="' + k + '" class="lv' + v + '"' + (p.role === k ? ' disabled' : '') + '>' + LV.map((l, i) => '<option value="' + i + '"' + (i === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></td>'; }).join('') + '<td><input type="date" data-sk="joined" value="' + h(hr.joined || '') + '"></td><td><input data-sk="certs" value="' + h((hr.certs || []).join(', ')) + '" placeholder="FIATA, khai báo hải quan"></td></tr>'; }).join('') + '</tbody></table></div><div class="row" style="margin-top:10px"><button class="pri sm" data-act="saveSkills">Lưu năng lực</button></div></section>' +
    '<section class="card" data-tone="' + (gaps.length ? 'amber' : 'green') + '"><h2>Người dự phòng cho từng vai trò</h2>' + (gaps.length ? '<p>Vai trò chưa có người thứ hai làm được: <b>' + gaps.map(h).join(', ') + '</b>. Cho một người khác kèm cặp vài lô rồi nâng mức lên "Làm được".</p>' : '<p>Vai trò nào cũng có ít nhất hai người làm được.</p>') + '</section>' +
    reviewHtml() + '<section class="card"><h2>Hội nhập nhân viên mới</h2>' + (newbies.length ? newbies.map((p) => { const hr = E2.profile(p); const done = E2.ONBOARD.filter((_, i) => hr.onboard[i]).length; return '<div class="onb"><b>' + h(p.name) + '</b> <span class="meta">vào làm ' + h(hr.joined) + ', ' + done + '/' + E2.ONBOARD.length + ' bước</span><ul class="checks">' + E2.ONBOARD.map((x, i) => '<li class="' + (hr.onboard[i] ? 'ok' : '') + '"><label><input type="checkbox" data-act="onboard" data-id="' + p.id + '" data-i="' + i + '"' + (hr.onboard[i] ? ' checked' : '') + '><span>' + h(x) + '</span></label></li>').join('') + '</ul></div>'; }).join('') : '<div class="meta">Chưa có ai vào làm trong 45 ngày gần đây. Ghi ngày vào làm ở ma trận năng lực để Nhịp mở danh sách hội nhập.</div>') + '</section>';
}
VIEWS.people = () => {
  const tabs = [['team', 'Đội ngũ'], ['skills', 'Năng lực và dự phòng'], ['leave', 'Nghỉ phép' + ((S.leaves || []).some((l) => l.status === 'pending') ? ' (' + (S.leaves || []).filter((l) => l.status === 'pending').length + ')' : '')]];
  return '<div><h1>Nhân sự</h1><p class="sub">Đội ngũ, điểm mạnh Nhịp tự ghi nhận sau mỗi lô, năng lực và người dự phòng cho từng vai trò, nghỉ phép. Thành viên tag bot trong nhóm Zalo và gõ "đăng ký &lt;tên&gt;" để nhận việc. Trưởng nhóm nhắn riêng cho bot kèm mã: <b>đăng ký ' + h(manager().name) + ' ' + h(S.regCode || '') + '</b>.</p></div>' +
    '<div class="tabs pagetabs">' + tabs.map(([k, l]) => '<button class="' + (hrTab === k ? 'on' : '') + '" data-act="hrTab" data-id="' + k + '">' + h(l) + '</button>').join('') + '</div>' +
    (hrTab === 'leave' ? hrLeave() : hrTab === 'skills' ? hrSkills() : soloRisk() + hrTeam() + importHtml());
};

// ---------- 1.7: sự cố dạng dự báo, quy trình xử lý, tác động ----------
const fmtSlack = (ms) => (ms >= 0 ? 'dư ' : 'trễ ') + U.dur(Math.abs(ms)).replace(/^(còn|quá) /, '');
function projChart(pr) {
  const n = now(), rows = pr.anchors;
  if (!rows.length) return '';
  const tMax = Math.max(...rows.map((a) => Math.max(a.cut, a.proj))) + 3600e3 * 2, W = 720, L = 130, R = 110, rowH = 34, Hh = rows.length * rowH + 26;
  const X = (t) => L + Math.max(0, Math.min(1, (t - n) / (tMax - n))) * (W - L - R);
  const col = { 'trễ': '#a3192b', 'sát': '#c27b12', 'kịp': '#1f9d68', 'xong': '#8fa3bf' };
  return '<svg class="chart proj" viewBox="0 0 ' + W + ' ' + Hh + '">' + rows.map((a, i) => { const y = 14 + i * rowH; const x2 = X(a.proj), xc = X(a.cut);
    return '<text x="0" y="' + (y + 13) + '" style="font-weight:700;fill:var(--ink)">' + h(a.label) + '</text><rect x="' + L + '" y="' + (y + 3) + '" width="' + Math.max(3, x2 - L) + '" height="14" rx="7" fill="' + col[a.status] + '" opacity=".85"/><line x1="' + xc + '" x2="' + xc + '" y1="' + y + '" y2="' + (y + 22) + '" stroke="#0e1d3a" stroke-width="2" stroke-dasharray="3 2"/><text x="' + (W - R + 8) + '" y="' + (y + 14) + '" style="fill:' + col[a.status] + ';font-weight:700">' + (a.done ? 'đã xong' : fmtSlack(a.slack)) + (a.delayed ? ' *' : '') + '</text>'; }).join('') +
    '<line x1="' + L + '" x2="' + L + '" y1="8" y2="' + (Hh - 14) + '" stroke="#9b2738" stroke-width="2"/><text x="' + (L + 4) + '" y="' + (Hh - 2) + '" style="fill:#9b2738;font-weight:700">bây giờ</text></svg><div class="legend"><span><i style="background:#1f9d68"></i>dự kiến xong kịp</span><span><i style="background:#c27b12"></i>sát hạn (dư dưới 2 giờ)</span><span><i style="background:#a3192b"></i>dự kiến trễ</span><span><i style="background:#0e1d3a"></i>vạch đứt: mốc cut-off</span>' + (rows.some((a) => a.delayed) ? '<span>* có sự cố đang làm chậm mốc này</span>' : '') + '</div>';
}
function projCard(sh) {
  const pr = E2.projectShipment(S, sh), rk = riskOf(sh);
  const cls = pr.status === 'Dự báo trễ' ? 'hi' : pr.status === 'Sát hạn' ? 'mid' : 'lo';
  return '<section class="card" data-tone="' + (cls === 'hi' ? 'wine' : cls === 'mid' ? 'amber' : 'green') + '"><h2><span>Lô ' + h(sh.code) + ' <span class="meta">' + h(sh.customer || '') + '</span></span><span class="risk ' + cls + '">' + h(pr.status) + '</span></h2>' +
    '<div class="projgrid"><div>' + projChart(pr) + '</div><div class="impact">' +
    (pr.incs.length ? '<b>Sự cố đang ảnh hưởng</b><ul class="kbl">' + pr.incs.map((i) => '<li>' + h(i.code + ' ' + i.label) + (i.container ? ', cont ' + h(i.container) : '') + ': ' + h((E2.IMPACT[i.type] || {}).why || '') + ', làm chậm thêm khoảng ' + ((E2.IMPACT[i.type] || {}).h || 0) + ' giờ</li>').join('') + '</ul>' : '') +
    (pr.impacts.length ? '<b>Tác động nếu không xử lý</b><ul class="kbl">' + pr.impacts.map((x) => '<li>' + h(x.text) + (x.who.length ? '. Liên quan: ' + h(x.who.join(', ')) : '') + '</li>').join('') + '</ul>' : '<b>Tác động</b><div class="meta">Theo tiến độ hiện tại, các mốc đều kịp. Nhịp tính lại khi có việc trễ, người vắng hoặc sự cố mới.</div>') +
    '</div></div>' + riskPanel(sh) + '</section>';
}
const FLOW = ['Phát hiện lỗi (nhân viên nhắn Zalo, email kho, hãng tàu)', 'Nhịp ghi sự cố, gắn đúng lô và container', 'Dự báo tác động lên các mốc cut-off', 'Phân công xử lý theo quy trình của loại lỗi', 'Nhắn riêng từng người qua Zalo kèm cách làm', 'Theo dõi từng bước, nhắc khi sắp trễ', 'Soạn tin báo khách, trưởng nhóm duyệt', 'Đóng sự cố, cập nhật năng lực và bài học'];
function flowHtml(i) {
  let stage = 0;
  if (i) { const ts = i.taskIds.map((id) => S.tasks.find((x) => x.id === id)).filter(Boolean); const dn = ts.filter((t) => t.status === 'done').length; stage = 5; if (dn) stage = 6; if (ts.some((t) => t.role === 'sales' && t.status === 'done')) stage = 7; if (i.status === 'closed') stage = 8; }
  return '<ol class="flow">' + FLOW.map((f, k) => '<li class="' + (!i ? '' : k < stage ? 'done' : k === stage ? 'now' : '') + '"><span>' + (k + 1) + '</span>' + h(f) + '</li>').join('') + '</ol>';
}
VIEWS.incidents = () => {
  const list = (S.incidents || []).slice().reverse();
  const act = activeShips().sort((a, b) => riskOf(b).score - riskOf(a).score);
  const open = list.filter((i) => i.status !== 'closed');
  const selShip = S.shipments.find((s) => s.id === incShipSel) || act[0] || S.shipments.slice(-1)[0];
  const conts = selShip ? (selShip.containers || [selShip.container]).filter(Boolean) : [];
  const card = (i) => { const sh = S.shipments.find((x) => x.id === i.shipmentId); const ts = i.taskIds.map((id) => S.tasks.find((x) => x.id === id)).filter(Boolean); const done = ts.filter((t) => t.status === 'done').length; const m = E2.IMPACT[i.type] || {};
    return '<div class="incident ' + (i.status === 'closed' ? 'closed' : '') + '"><div class="ih"><div><b style="color:var(--navy)">' + h(i.code) + ': ' + h(i.label) + '</b> <span class="sev' + (i.status === 'closed' ? ' ok' : i.sev === 'cao' ? '' : ' tb') + '">' + (i.status === 'closed' ? 'đã xử lý' : 'đang xử lý') + '</span><div class="meta">Lô <b>' + h(sh ? sh.code : 'chưa rõ') + '</b>' + (i.container ? ', cont <b>' + h(i.container) + '</b>' : '') + ', báo ' + U.stamp(i.at) + (i.by ? ' bởi ' + h(i.by) : '') + '</div></div><div style="min-width:160px;text-align:right"><div class="meta">' + done + '/' + ts.length + ' bước xong</div><div class="bar" style="margin-top:4px"><i style="width:' + (ts.length ? done / ts.length * 100 : 0) + '%"></i></div>' + (i.status !== 'closed' ? '<button class="sm" style="margin-top:8px" data-act="nudgeInc" data-id="' + i.id + '">Nhắc người xử lý qua Zalo</button>' : '') + '</div></div>' +
      '<div style="padding:12px 16px;display:grid;gap:10px">' + flowHtml(i) + (m.why ? '<div class="impactline"><b>Tác động:</b> ' + h(m.why) + '; mốc bị ảnh hưởng: ' + h(m.anchors.map((a) => a.toUpperCase()).join(', ')) + ', chậm thêm khoảng ' + m.h + ' giờ.</div>' : '') + '<details><summary class="meta">Nội dung báo và các bước xử lý (' + done + '/' + ts.length + ')</summary><div class="say">' + h(i.text) + '</div><ul class="checks">' + ts.map((t) => '<li class="' + (t.status === 'done' ? 'ok' : '') + '"><label class="click" data-task="' + t.id + '"><input type="checkbox" disabled' + (t.status === 'done' ? ' checked' : '') + '><span><b>' + h(t.title) + '</b><span class="meta">' + t.code + ', ' + h(person(t.personId).name) + ', ' + (t.status === 'done' ? 'xong ' + U.stamp(t.doneAt) : 'hạn ' + U.when(t.due)) + '</span></span></label></li>').join('') + '</ul></details></div></div>'; };
  return '<div><h1>Dự báo và sự cố</h1><p class="sub">Nhịp dự báo từng lô sẽ kịp hay trễ các mốc cut-off dựa trên khối lượng việc còn lại, người đang giữ việc và sự cố đang mở. Khi phát hiện lỗi, Nhịp chạy theo quy trình bên dưới và cho thấy tác động lên lô.</p></div>' +
    (act.length ? act.map(projCard).join('') : '<section class="card"><div class="empty">Chưa có lô nào đang chạy để dự báo.</div></section>') +
    '<section class="card" data-tone="navy"><h2><span>Quy trình khi phát hiện lỗi</span>' + (open[0] ? '<span class="meta">Đang hiển thị ' + h(open[0].code) + '</span>' : '') + '</h2>' + flowHtml(open[0]) + '</section>' +
    (list.length ? '<section class="card" data-tone="wine"><h2>Sự cố (' + open.length + ' đang xử lý)</h2>' + list.map(card).join('') + '</section>' : '') +
    '<section class="card"><details' + (list.length ? '' : ' open') + '><summary><b>Báo sự cố thủ công</b> <span class="meta">khi lỗi không đến qua Zalo hay email</span></summary><div class="form f4" style="margin-top:10px"><label>Lô<select id="incS">' + S.shipments.map((s) => '<option value="' + s.id + '"' + (selShip && s.id === selShip.id ? ' selected' : '') + '>' + h(s.code) + '</option>').join('') + '</select></label><label>Container<select id="incC"><option value="">Cả lô</option>' + conts.map((c) => '<option>' + h(c) + '</option>').join('') + '</select></label><label>Loại<select id="incT">' + Object.entries(SOP.INCIDENTS).map(([k, v]) => '<option value="' + k + '">' + h(v.label) + '</option>').join('') + '</select></label><label>Mô tả<input id="incX" placeholder="Ví dụ: 2 kiện ghế vỡ chân"></label></div><div class="row" style="margin-top:10px"><button class="pri" data-act="reportInc">Ghi sự cố và phân công</button><button data-act="useSample" data-f="bao-su-co-cont-mop.eml">Dùng email báo sự cố mẫu</button></div></details></section>';
};

// ---------- Kiến thức theo người ----------
const ROLE_KB = { manager: ['prevent', 'incoterms', 'fees', 'hr'], sales: ['incoterms', 'fees', 'docs'], docs: ['docs', 'vgm', 'bl', 'customs'], ops: ['vgm', 'cont', 'customs', 'fees'], acct: ['fees', 'bl', 'incoterms'] };
let kbWho = '';
function kbMine() {
  if (!kbWho) return '';
  const p = E2.findPerson(S, kbWho);
  if (!p) return '<section class="card" data-tone="amber"><div class="meta">Không thấy "' + h(kbWho) + '" trong đội. Tên trong đội: ' + h(S.people.map((x) => x.name).join(', ')) + '.</div></section>';
  const mine = S.tasks.filter((t) => t.personId === p.id && OPEN.includes(t.status)).sort((a, b) => a.due - b.due);
  const secs = (ROLE_KB[p.role] || []).map((id) => N.KB.sections.find((s) => s.id === id)).filter(Boolean);
  return '<section class="card" data-tone="violet"><h2><span>Chào ' + h(p.name) + ': ' + mine.length + ' việc đang làm</span>' + roleChip(p.role) + '</h2>' +
    (mine.length ? '<div class="kgrid">' + mine.map((t) => { const k = SOP.knowFor(t), sh = shipOf(t); return '<div class="kcard" style="--rc:' + (RC[t.role] || '#999') + '"><h4>' + t.code + ' ' + h(t.title) + '</h4><div class="meta">' + (sh ? 'Lô ' + h(sh.code) + ', ' : '') + 'hạn ' + U.when(t.due) + ' (' + U.dur(t.due - now()) + ')</div><div class="lb">Các bước</div><ol>' + SOP.guideFor(t).map((g) => '<li>' + h(g) + '</li>').join('') + '</ol>' + (k.why ? '<div class="lb">Vì sao quan trọng</div><div>' + h(k.why) + '</div>' : '') + (k.terms.length ? '<div class="lb">Thuật ngữ cần nắm</div><ul>' + k.terms.map((x) => '<li>' + h(x) + '</li>').join('') + '</ul>' : '') + (k.mistakes.length ? '<div class="lb bad">Lỗi hay gặp</div><ul class="bad">' + k.mistakes.map((x) => '<li>' + h(x) + '</li>').join('') + '</ul>' : '') + '</div>'; }).join('') + '</div>' : '<div class="meta">Bạn chưa có việc đang mở. Dưới đây là kiến thức nên nắm cho vai trò ' + h(roleLabel(p.role)) + '.</div>') +
    '<div class="lb" style="margin-top:12px">Kiến thức nên đọc cho vai trò ' + h(roleLabel(p.role)) + '</div><div class="chips">' + secs.map((s) => '<button class="chip2" data-act="kbTab" data-id="' + s.id + '">' + h(s.title) + '</button>').join('') + '</div></section>';
}

// ---------- Báo cáo tuần: bố cục màn hình rộng ----------
VIEWS.report = () => {
  const st = S.settings, mgr = S.people.find((p) => p.role === 'manager') || {};
  const d = repCache && repCache.data;
  const head = '<div><h1>Báo cáo tuần</h1><p class="sub">7 ngày gần nhất: việc xong, giờ công, đúng hạn, sự cố, điểm từng người quy đổi thang 10 và rủi ro tuần tới. Gửi trưởng nhóm bằng email kèm Excel và Word, hoặc để Nhịp tự gửi theo lịch.</p></div>';
  const ctl = '<section class="card" data-tone="wine"><div class="repctl"><div><b>Gửi tới ' + h(mgr.name || 'trưởng nhóm') + '</b><div class="meta">' + (mgr.email ? h(mgr.email) : 'chưa có email, thêm ở trang Nhân sự') + (ST.email && ST.email.ok ? '' : ', email chưa cài ở trang Cài đặt') + '</div></div><div class="row"><button class="pri" data-act="weeklySend">Gửi email kèm Excel và Word</button><button data-act="dlReport" data-k="xlsx">Tải Excel</button><button data-act="dlReport" data-k="docx">Tải Word</button></div><div class="row"><label class="inl">Tự gửi<select data-wset="weeklyDay">' + DAYS.map((x, i) => '<option value="' + i + '"' + (+st.weeklyDay === i ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label><label class="inl">lúc<select data-wset="weeklyHour">' + [8, 9, 12, 16, 17, 18].map((x) => '<option value="' + x + '"' + (+st.weeklyHour === x ? ' selected' : '') + '>' + x + ' giờ</option>').join('') + '</select></label><button class="sm" data-act="saveWeekly">Lưu lịch</button></div></div></section>';
  if (!d) return head + ctl + '<section class="card"><div class="empty">Đang tổng hợp báo cáo</div></section>';
  const pct = (x) => (x == null ? '—' : Math.round(x * 100) + '%'), hrs = (m) => (m / 60).toFixed(1).replace('.', ',') + ' giờ';
  const tile = (n, l, tone) => '<div class="kpi" data-tone="' + tone + '"><b>' + n + '</b><span>' + l + '</span></div>';
  const teamTxt = d.team10 == null ? 'Chưa đủ dữ liệu để chấm' : String(d.team10).replace('.', ',') + '/10, xếp loại ' + d.teamGrade.g + ' (' + d.teamGrade.t + ')';
  const people = '<section class="card"><h2>Khối lượng và điểm từng người</h2><div style="overflow:auto"><table class="reptable"><thead><tr><th>Người</th><th>Đã xong</th><th>Còn lại</th><th>Đúng hạn</th><th>Điểm /10</th><th>Xếp loại</th></tr></thead><tbody>' + d.per.map((x) => '<tr class="rrow" style="--rc:' + (RC[x.role] || '#999') + '"><td><b>' + h(x.name) + '</b><div>' + roleChip(x.role) + (x.away ? ' <span class="meta">đang vắng</span>' : '') + '</div></td><td>' + hrs(x.doneMin) + '<div class="meta">' + x.done + ' việc</div></td><td>' + hrs(x.openMin) + '<div class="meta">' + x.open + ' việc' + (x.lateOpen ? ', <b class="bad">' + x.lateOpen + ' quá hạn</b>' : '') + '</div></td><td>' + pct(x.rated ? x.onTime / x.rated : null) + '<div class="meta">' + x.early + ' trả sớm</div></td><td>' + (x.s10 == null ? '<span class="meta">—</span>' : '<b style="color:' + x.grade.c + '">' + String(x.s10).replace('.', ',') + '</b><div class="meter"><i style="width:' + x.s10 * 10 + '%;background:' + x.grade.c + '"></i></div>') + '</td><td>' + (x.grade.g === '—' ? '<span class="meta">' + h(x.grade.t) + '</span>' : '<b style="color:' + x.grade.c + '">' + x.grade.g + '</b> ' + h(x.grade.t)) + '</td></tr>').join('') + '</tbody></table></div><p class="meta">Đúng hạn 60%, trả trước hạn từ 1 giờ 20%, nhận việc trong 4 giờ 20%, trừ 1 điểm mỗi việc đang quá hạn. Cần ít nhất 3 việc xong mới chấm.</p></section>';
  const side = '<div style="display:grid;gap:18px;align-content:start">' + '<section class="card" data-tone="wine"><h2>Rủi ro cần để ý</h2>' + (d.risks.length ? '<ul class="kbl">' + d.risks.map((r) => '<li>' + h(r) + '</li>').join('') + '</ul>' : '<div class="meta">Không có.</div>') + '</section><section class="card" data-tone="green"><h2>Gợi ý tuần tới</h2>' + (d.tips.length ? '<ul class="kbl">' + d.tips.map((r) => '<li>' + h(r) + '</li>').join('') + '</ul>' : '<div class="meta">Không có.</div>') + '</section>' + (d.ships.length ? '<section class="card" data-tone="navy"><h2>Lô hàng trong tuần</h2><table><tbody>' + d.ships.map((s) => '<tr><td><b>' + h(s.code) + '</b><div class="meta">' + h(s.customer) + '</div></td><td>' + s.done + '/' + s.total + ' việc' + (s.late ? ', <b class="bad">' + s.late + ' trễ</b>' : '') + '</td></tr>').join('') + '</tbody></table></section>' : '') + '</div>';
  return head + ctl +
    '<section class="hero rephero"><div><div class="meta" style="color:#b8c5dc">Báo cáo tuần ' + U.dm(d.from) + ' đến ' + U.dm(d.now) + '</div><h1>Điểm đội: ' + h(teamTxt) + '</h1><p class="sub">' + d.done + ' việc xong (' + hrs(d.doneMin) + ' công), đúng hạn ' + pct(d.onTimeRate) + ', còn ' + d.open + ' việc đang mở, ' + d.incs + ' sự cố.</p></div></section>' +
    '<div class="kpis k8">' + tile(d.done, 'việc xong', 'green') + tile(pct(d.onTimeRate), 'đúng hạn', 'blue') + tile(d.overdue, 'đang quá hạn', d.overdue ? 'wine' : 'teal') + tile(d.incs + ' (' + d.incClosed + ')', 'sự cố (đã xử lý)', 'amber') + tile(hrs(d.doneMin), 'giờ công hoàn thành', 'violet') + tile(hrs(d.openMin), 'giờ công còn lại', 'orange') + tile(d.reminders, 'lần Nhịp tự nhắc', 'navy') + tile(d.handoffs, 'lần tự bàn giao', 'teal') + '</div>' +
    '<div class="grid21 repgrid">' + people + side + '</div>' +
    '<section class="card" data-tone="violet"><details><summary><b>Xem bản email trưởng nhóm sẽ nhận</b></summary><div class="mailview" style="margin-top:10px">' + repCache.html + '</div></details></section>';
};

function reviewHtml() {
  const revs = (S.reviews || []).slice().reverse();
  const live = activeShips();
  return '<section class="card" data-tone="violet"><h2>Tự cập nhật năng lực sau mỗi lô</h2><p class="meta" style="margin-top:-6px">Khi một lô xong hết việc, Nhịp xem từng người làm đúng hạn bao nhiêu việc, xong sớm việc nào, nhận việc nhanh không, có kiểm chéo, xử lý sự cố hay làm thay vai trò khác không. Từ đó Nhịp ghi điểm mạnh mới, nâng mức năng lực ở vai trò đã làm thay (tối đa "Làm được"), nhắn Zalo cho từng người và báo trưởng nhóm.</p>' +
    (live.length ? '<div class="row" style="margin:8px 0"><label class="inl">Mô phỏng hoàn tất lô<select id="simShip">' + live.map((s) => '<option value="' + s.id + '">' + h(s.code) + '</option>').join('') + '</select></label><button class="pri sm" data-act="simFinish">Chạy mô phỏng và cập nhật năng lực</button><span class="meta">Đánh dấu xong mọi việc còn lại của lô theo đúng người phụ trách, dùng để demo.</span></div>' : '') +
    (revs.length ? revs.map((r) => '<div class="revbox"><div class="row" style="justify-content:space-between"><b>Lô ' + h(r.code) + '</b><span class="meta">' + U.stamp(r.at) + '</span></div><table><thead><tr><th>Người</th><th>Đúng hạn</th><th>Điểm mạnh mới</th><th>Năng lực</th></tr></thead><tbody>' + r.people.map((x) => '<tr><td><b>' + h(x.name) + '</b></td><td>' + x.ot + '/' + x.n + (x.score10 != null ? '<div class="meta">' + String(x.score10).replace('.', ',') + '/10 ở lô này</div>' : '') + '</td><td>' + (x.gained.length ? '<ul class="tags" style="--rc:#7b4fd0">' + x.gained.map((g) => '<li class="auto">' + h(g) + '</li>').join('') + '</ul>' : '<span class="meta">không có</span>') + (x.needs.length ? '<div class="bad meta">' + h(x.needs.join('; ')) + '</div>' : '') + '</td><td>' + (x.skillUps.length ? h(x.skillUps.join('; ')) : '<span class="meta">giữ nguyên</span>') + '</td></tr>').join('') + '</tbody></table></div>').join('') : '<div class="meta">Chưa có lô nào hoàn tất.</div>') + '</section>';
}
// ---------- Hỏi Nhịp ----------
VIEWS.ask = () => '<div><h1>Hỏi Nhịp</h1><p class="sub">Hỏi bằng chữ hoặc bấm Nói để hỏi bằng giọng. Nhịp trả lời về việc, người, lô hàng, rủi ro và kiến thức nghiệp vụ. Trưởng nhóm cũng hỏi được khi nhắn riêng cho bot trên Zalo.</p></div><section class="card"><div class="row" style="margin-bottom:10px">' + ['Ai đang trễ?', 'Lô HCM-0412 còn gì?', 'Việc của ' + ((S.people.find((p) => p.role === 'docs') || {}).name || 'Vy'), 'Ai đang vướng?', 'Tình hình hôm nay'].map((q) => '<button class="sm" data-act="askq" data-q="' + h(q) + '">' + h(q) + '</button>').join('') + '</div><div class="chat" id="chat">' + (chat.map((m) => '<div class="msg ' + m.who + '">' + h(m.text) + (m.by === 'gemini' ? '<div class="meta" style="margin-top:4px">Gemini trả lời</div>' : '') + '</div>').join('') || '<div class="empty">Chưa có câu hỏi.</div>') + '</div><div class="row" style="margin-top:10px;flex-wrap:nowrap"><button class="mic' + (listening ? ' on' : '') + '" data-act="voice" title="Hỏi bằng giọng nói" aria-label="Hỏi bằng giọng nói"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1A7 7 0 0 0 19 12z" fill="currentColor"/></svg>' + (listening ? 'Đang nghe' : 'Nói') + '</button><input id="q" placeholder="Hỏi về việc, người, lô hàng, hoặc bấm Nói"><button class="pri" data-act="ask">Hỏi</button></div><label class="inl" style="margin-top:8px"><input type="checkbox" data-act="speakToggle" style="width:auto"' + (speakOn ? ' checked' : '') + '> Đọc to câu trả lời</label></section>';

// ---------- Nhật ký ----------
VIEWS.log = () => {
  const tabs = { all: 'Tất cả', send: 'Đã gửi Zalo', email: 'Email', done: 'Xong và bàn giao', remind: 'Nhắc và báo trễ', incident: 'Sự cố', approve: 'Duyệt', error: 'Lỗi' };
  const match = { all: () => true, send: (l) => l.kind === 'send' && !/^Email/.test(l.text), email: (l) => l.kind === 'send' && /^Email/.test(l.text), incident: (l) => l.kind === 'incident', done: (l) => ['done', 'handoff', 'accept'].includes(l.kind), remind: (l) => ['remind', 'escalate', 'alert', 'blocked'].includes(l.kind), approve: (l) => ['approve', 'plan', 'assign'].includes(l.kind), error: (l) => l.kind === 'error' }[logTab];
  const list = S.log.filter(match).slice().reverse();
  return '<div><h1>Nhật ký</h1><p class="sub">Mọi việc Nhịp đã đọc, quyết định và gửi, lưu trên máy chủ Nhịp nên tắt máy hay đổi máy không mất. Sao lưu ra file, hoặc Khôi phục từ file sao lưu của bản extension.</p></div><section class="card"><div class="row" style="justify-content:space-between"><div class="tabs">' + Object.entries(tabs).map(([k, l]) => '<button class="' + (logTab === k ? 'on' : '') + '" data-act="ltab" data-k="' + k + '">' + l + '</button>').join('') + '</div><div class="row"><button class="sm" data-act="exportCsv">Xuất CSV</button><button class="sm" data-act="exportJson">Sao lưu toàn bộ</button><label class="sm" style="font-size:13px"><input type="file" id="importFile" accept=".json" style="display:none"><button class="sm" data-act="importPick">Khôi phục</button></label></div></div><div class="feed">' + (list.slice(0, 400).map(evHtml).join('') || '<div class="empty">Chưa có.</div>') + '</div>' + (list.length > 400 ? '<p class="meta">Hiện 400 dòng mới nhất trên ' + list.length + '. Xuất CSV để xem đủ.</p>' : '') + '</section>';
};

// ---------- Kịch bản demo: tự đánh dấu bước nào đã xong ----------
VIEWS.demo = () => {
  const plan = S.plans.filter((p) => p.status === 'approved').slice(-1)[0];
  const tk = (guide) => (plan ? S.tasks.find((t) => t.planId === plan.id && t.guide === guide) : null);
  const pid = (role) => (S.people.find((p) => p.role === role) || {}).id;
  const nm = (role) => (S.people.find((p) => p.role === role) || { name: role }).name;
  const code = (g) => (tk(g) ? tk(g).code : 'NH-...'.replace('...', '00x'));
  const has = (kind, re) => S.log.some((l) => l.kind === kind && (!re || re.test(l.text)));
  const done = [
    S.people.filter((p) => p.chatId).length >= 2,
    !!plan,
    !!(tk('confirm') && tk('confirm').status === 'done'),
    !!(tk('collect') && tk('collect').status === 'done'),
    S.tasks.some((t) => t.status === 'blocked') || has('blocked'),
    has('cutoff'),
    has('remind') || has('escalate'),
    has('ask') || S.log.some((l) => l.kind === 'sim' && /\?/.test(l.text)),
    false
  ];
  const cur = done.findIndex((x) => !x);
  const say = (txt) => '<div class="say">' + h(txt) + '<button class="sm copy" data-act="copy" data-text="' + h(txt) + '">Chép</button></div>';
  const step = (i, who, phone, what, msg, btn) => '<div class="scene ' + (done[i] ? 'ok' : i === cur ? 'now' : '') + '"><span class="n">' + (done[i] ? '✓' : i + 1) + '</span><div><div class="who">' + h(who) + (phone ? ' · ' + h(phone) : '') + '</div><div>' + what + '</div>' + (msg ? say(msg) : '') + (btn ? '<div class="row" style="margin-top:6px">' + btn + '</div>' : '') + '</div></div>';
  const sim = (role, text, label) => '<button class="sm" data-act="sim" data-p="' + pid(role) + '" data-text="' + h(text) + '">Mô phỏng: ' + h(label || text) + '</button>';
  const pct = Math.round(done.filter(Boolean).length / (done.length - 1) * 100);
  return '<div><h1>Kịch bản demo · khoảng 10 phút</h1><p class="sub">Bước nào xong tự hiện dấu tích. Chạy được bằng điện thoại thật hoặc bằng nút Mô phỏng (đi qua đúng đường xử lý như tin thật, dùng khi mất mạng).</p></div>' +
    '<section class="card"><h2>Chuẩn bị và phân vai <span class="meta">tiến độ kịch bản ' + Math.min(pct, 100) + '%</span></h2><div class="bar" style="margin-bottom:12px"><i style="width:' + Math.min(pct, 100) + '%"></i></div><table><thead><tr><th>Người cầm máy</th><th>Đóng vai</th><th>Nhắn gì</th></tr></thead><tbody>' +
    '<tr><td>Laptop chiếu màn hình</td><td>' + h(nm('manager')) + ' · Trưởng nhóm</td><td>Mở trang Nhịp, Tài liệu demo, Giao việc</td></tr>' +
    ['sales', 'docs', 'ops'].map((r) => '<tr><td>Điện thoại ' + h(nm(r)) + '</td><td>' + h(nm(r)) + ' · ' + h(roleLabel(r)) + '</td><td>Chat riêng với Bot Nhịp</td></tr>').join('') +
    '<tr><td>Điện thoại của thầy (nếu thầy muốn thử)</td><td>Bất kỳ vai nào</td><td>Gõ thẻ vai ở đầu tin, ví dụ "[' + h(nm('docs')) + '] xong ' + code('si') + '"</td></tr></tbody></table>' +
    '<p class="hint">Trước giờ demo 15 phút: mỗi điện thoại nhắn "đăng ký &lt;tên đầy đủ&gt;", nhắn @bot trong nhóm Zalo một lần, rồi vào Kịch bản bấm "Xoá dữ liệu demo".</p></section>' +
    '<section class="card">' +
    step(0, 'Mỗi người trong đội', 'điện thoại', 'Mở chat riêng với Bot Nhịp, nhắn câu đăng ký bằng tên đầy đủ. Trang Nhân sự hiện "đã đăng ký".', 'đăng ký ' + nm('docs'), '<button class="sm" data-go="people">Mở Nhân sự</button>') +
    step(1, nm('manager') + ' (Trưởng nhóm)', 'laptop', 'Chiếu booking hãng tàu gửi, rồi đưa vào Nhịp. Nhịp đọc booking, lập 9 việc theo quy trình FCL xuất, hạn tính ngược từ cut-off, chia theo vai trò. Bấm Duyệt: ' + ['sales', 'docs', 'ops', 'acct'].map(nm).join(', ') + ' nhận tin riêng kèm cách làm.', '', '<button class="sm" data-act="viewMat" data-kind="booking">Chiếu booking</button><button class="pri sm" data-act="useDemo" data-kind="booking">Đưa booking vào Nhịp</button>') +
    step(2, nm('sales') + ' (Sales)', 'điện thoại', 'Nhận việc, xác nhận lịch với khách rồi báo xong. Nhịp tự báo ' + nm('sales') + ' lấy chứng từ và báo ' + nm('ops') + ' điều xe.', 'nhận\nxong ' + code('confirm'), sim('sales', 'nhận', nm('sales') + ' "nhận"') + sim('sales', 'xong ' + code('confirm'), nm('sales') + ' "xong ' + code('confirm') + '"')) +
    step(3, nm('sales'), 'điện thoại', 'Báo đã có invoice và packing list bằng lời tự nhiên. Nhịp hiểu đúng việc, đánh dấu chứng từ, bàn giao cho ' + nm('docs') + ' soạn SI.', 'em lấy được invoice với packing list rồi, xong nha', sim('sales', 'em lấy được invoice với packing list rồi, xong nha', nm('sales') + ' báo có chứng từ')) +
    step(4, nm('docs') + ' (Chứng từ)', 'điện thoại', 'Báo vướng. Nhịp báo trưởng nhóm ngay và soạn sẵn tin cho khách, chờ duyệt. Nhịp không tự nhắn khách.', 'vướng ' + code('si') + ' khách chưa xác nhận consignee', sim('docs', 'vướng ' + code('si') + ' khách chưa xác nhận consignee', nm('docs') + ' báo vướng')) +
    step(5, nm('manager'), 'laptop hoặc điện thoại', 'Hãng tàu gửi email dời cut-off. Đưa email vào Nhịp (hoặc nhắn bot một câu). Nhịp tính lại hạn các việc liên quan và báo đúng người.', 'dời cut-off SI lô HCM-0412 sang 2h chiều mai', '<button class="sm" data-act="viewMat" data-kind="notice">Chiếu email hãng tàu</button><button class="pri sm" data-act="useDemo" data-kind="notice">Đưa email vào Nhịp</button>') +
    step(6, 'Không ai làm gì', 'laptop', 'Tua đồng hồ: Nhịp nhắc trước hạn, nhắc khi đến hạn, quá hạn thì báo trưởng nhóm kèm việc đang kéo trễ. Máy tắt rồi mở lại, Nhịp gửi bù.', '', '<button class="sm" data-act="clock" data-add="21600000">Tua +6 giờ</button><button class="sm" data-act="clock" data-add="86400000">Tua +1 ngày</button>') +
    step(7, nm('manager'), 'điện thoại', 'Hỏi tình hình. Nhịp trả lời từ dữ liệu, không phụ thuộc Gemini.', 'có gì đang bất ổn không?', sim('manager', 'có gì đang bất ổn không?', 'hỏi "có gì bất ổn"') + '<button class="sm" data-go="ask">Mở Hỏi Nhịp</button>') +
    step(8, 'Tổng kết', 'laptop', 'Tổng quan: dòng thời gian lô, tình trạng việc, số tin Nhịp tự gửi, giờ công làm thay (ước tính), nhật ký đầy đủ để đối chiếu.', '', '<button class="sm" data-go="overview">Mở Tổng quan</button><button class="sm" data-go="log">Mở Nhật ký</button>') +
    '</section><section class="card"><h2>Gửi tin mô phỏng bất kỳ</h2><div class="row" style="flex-wrap:nowrap"><select id="simWho" style="max-width:200px">' + S.people.map((p) => '<option value="' + p.id + '">' + h(p.name) + '</option>').join('') + '</select><input id="simText" placeholder="Nội dung, ví dụ: xong SI"><button data-act="simFree">Gửi</button></div><div id="simOut" class="say" hidden></div></section>' +
    '<section class="card"><h2>Bắt đầu lại</h2><div class="row"><button class="danger" data-act="reset">Xoá dữ liệu demo (giữ nhân sự và kết nối)</button></div></section>';
};

// ---------- Cài đặt ----------
VIEWS.settings = () => {
  const c = ST.config || {}, st = S.settings;
  const src = (k) => (MAN[k] ? 'đã nhập ở đây' : CFG[k] ? 'đã có từ file nhip-config.js' : 'chưa có');
  const tog = (k, l) => '<label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" data-set="' + k + '" style="width:auto"' + (st[k] ? ' checked' : '') + '>' + l + '</label>';
  const num = (k, l) => '<label>' + l + '<input type="number" min="0" step="0.5" data-set="' + k + '" value="' + h(st[k]) + '"></label>';
  const stat = (name, s) => '<tr><td><b>' + name + '</b></td><td>' + (s && s.ok ? '<span class="zl ok">hoạt động</span>' : '<span class="zl no">' + h((s && s.msg) || 'chưa kiểm tra') + '</span>') + '</td></tr>';
  return '<div><h1>Cài đặt và kết nối</h1><p class="sub">Khoá lưu trên máy chủ Nhịp và không bao giờ hiện lại trên trang. Mỗi kết nối chạy độc lập: Gemini lỗi thì Nhịp vẫn đọc booking và nhắc việc bằng quy tắc; Zalo lỗi thì tin xếp hàng và tự gửi lại.</p></div>' +
    '<section class="card"><h2>Trạng thái <button class="sm" data-act="recheck">Kiểm tra lại</button></h2><table><tbody>' + stat('Zalo Bot', ST.zalo) + stat('Gemini', ST.gemini) + stat('Email', ST.email) + '<tr><td><b>Máy chủ</b></td><td>' + (c.found ? '<span class="zl ok">đã đọc</span> ' : '<span class="zl no">chưa có</span> ') + '<span class="meta">' + h((c.report || []).join(' · ')) + '</span></td></tr>' + vercelRow() + '</tbody></table></section>' +
    '<section class="card"><h2>Khoá kết nối</h2><p class="hint" style="margin-top:-6px">Dán khoá rồi bấm Lưu. Khoá lưu trên máy chủ, trang chỉ biết là đã có hay chưa. Có thể đặt sẵn trong Environment Variables của Vercel. Không chụp màn hình khi đang hiện khoá.</p><div class="form">' +
    '<label>Zalo Bot Token <span class="meta">(' + src('botToken') + ')</span><input type="text" class="secret" id="kTok" name="nhip-kTok" autocomplete="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore placeholder="dán token mới để thay"></label>' +
    '<label>Gemini API key <span class="meta">(' + src('geminiKey') + ')</span><input type="text" class="secret" id="kGem" name="nhip-kGem" autocomplete="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore placeholder="không bắt buộc"></label>' +
    '<label>URL Apps Script gửi email <span class="meta">(' + src('emailScriptUrl') + ')</span><input id="kUrl" placeholder="https://script.google.com/macros/s/…/exec"></label>' +
    '<label>Mã bí mật email, không bắt buộc với script bản 2 <span class="meta">(' + src('emailSecret') + ')</span><input type="text" class="secret" id="kSec" name="nhip-kSec" autocomplete="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore></label></div>' +
    '<div class="row" style="margin-top:10px"><button class="pri" data-act="saveKeys">Lưu và kiểm tra</button><input id="testTo" placeholder="email nhận thử" style="max-width:240px"><button data-act="testEmail">Gửi email thử</button></div></section>' +
    vercelCard() +
    '<section class="card"><h2>Mức tự chủ và lịch nhắc</h2><div class="form">' + tog('autoAssign', 'Tự giao việc ngay khi lập xong kế hoạch (tắt: chờ trưởng nhóm duyệt)') + tog('emailOn', 'Gửi email kèm hướng dẫn khi giao việc và khi đến hạn') +
    num('remindBeforeH', 'Nhắc trước hạn (giờ)') + num('ackAfterH', 'Nhắc xác nhận nếu chưa nhận việc sau (giờ)') + num('escalateAfterH', 'Báo trưởng nhóm khi quá hạn (giờ)') + num('digestHour', 'Giờ gửi tóm tắt cuối ngày') + num('detFreeDays', 'Số ngày miễn phí lưu cont rỗng (DET) theo hợp đồng hãng tàu') + tog('customerUpdates', 'Soạn sẵn tin cập nhật cho khách sau các mốc: nộp SI, hạ bãi, draft B/L') +
    tog('groupFallback', 'Ai chưa đăng ký Zalo riêng thì nhắn trong nhóm') + tog('demoTags', 'Chế độ demo: một điện thoại đóng nhiều vai bằng thẻ [Tên]') +
    '</div><div class="row" style="margin-top:10px"><button class="pri" data-act="saveSettings">Lưu cài đặt</button></div><p class="hint">Cố định, không đổi được: Nhịp không tự nhắn khách hàng (chỉ soạn để nhân viên gửi) và không báo giá. Điểm thang 10 trong báo cáo tuần dùng để cân việc và hỗ trợ; trưởng nhóm vẫn là người đánh giá.</p></section>';
};

// ---------- sự kiện ----------
document.addEventListener('click', async (e) => {
  const go = e.target.closest('[data-go]');
  if (go) { closeModal(); location.hash = go.dataset.go; return; }
  const gt = e.target.closest('[data-gotab],[data-tab]');
  if (gt) { taskTab = gt.dataset.gotab || gt.dataset.tab; personFilter = null; location.hash = 'tasks'; render(); return; }
  const pf = e.target.closest('[data-person]');
  if (pf) { personFilter = pf.dataset.person; taskTab = 'all'; location.hash = 'tasks'; render(); return; }
  const tr = e.target.closest('[data-task]');
  if (tr && !e.target.closest('button:not([data-task])')) { openTaskId = tr.dataset.task; drawTask(); return; }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const d = b.dataset, a = d.act;
  b.disabled = true;
  try { if (ACT[a]) await ACT[a](d, b); } finally { b.disabled = false; }
});
const ACT = {
  async clock(d) { await run({ cmd: 'clock', addMs: +d.add }, 'Đã tua đồng hồ. Nhịp vừa kiểm tra nhắc hạn.'); },
  async clockReset() { await run({ cmd: 'clock', reset: true }, 'Đồng hồ về giờ thật'); },
  async retry() { await run({ cmd: 'retryFailed' }, 'Đang gửi lại'); },
  async useDemo(d) { closeModal(); const t = await matText(d.kind); if (!t) return; const m = MATS.find((x) => x.kind === d.kind); location.hash = 'assign'; await analyzeText(t, m ? m.file : 'tài liệu mẫu'); },
  async viewMat(d) { const t = await matText(d.kind); openModal('<div class="row noprint" style="justify-content:space-between;margin-bottom:12px"><b>' + h((MATS.find((x) => x.kind === d.kind) || {}).title || '') + '</b><div class="row"><button class="pri sm" data-act="useDemo" data-kind="' + d.kind + '">Đưa vào Nhịp</button><button class="sm" data-act="printMat">In hoặc lưu PDF</button><button class="sm" data-act="closeModal">Đóng</button></div></div>' + sheetHtml(d.kind, t)); },
  async printMat() { window.print(); },
  async closeModal() { closeModal(); },
  async atab(d) { assignTab = d.k; render(); },
  async useSample(d) { try { const t = await sampleText(d.f); location.hash = 'assign'; await analyzeText(t, d.f); } catch (e) { banner('Không mở được file mẫu: ' + e.message, 'err'); } },
  async align(d) { await run({ cmd: 'clock', setNow: +d.t }, 'Đã đặt giờ demo về lúc vừa nhận booking'); if (lastText) await analyzeText(lastText, lastName); },
  async replan() { const f = {}; document.querySelectorAll('[data-sf]').forEach((i) => { f[i.dataset.sf] = i.type === 'datetime-local' ? fromLocal(i.value) : i.value.trim(); }); await analyzeText(shipToText(f), (draft && draft.name) || 'thông tin đã sửa'); },
  async confirmIncident() { if (!incidentDraft) return; const type = ($('incType') || {}).value || incidentDraft.type; const r = await run({ cmd: 'reportIncident', type, text: incidentDraft.text }, (x) => 'Đã ghi sự cố ' + x.code + ' và phân công ' + x.tasks + ' việc'); if (r.ok) { incidentDraft = null; location.hash = 'incidents'; render(); } },
  async dropIncident() { incidentDraft = null; render(); },
  async reportInc() { const x = ($('incX') || {}).value || ''; if (!x.trim()) { banner('Nhập mô tả sự cố', 'err'); return; } const r = await run({ cmd: 'reportIncident', type: $('incT').value, text: x, shipmentId: ($('incS') || {}).value || null, container: ($('incC') || {}).value || '' }, (y) => 'Đã ghi sự cố ' + y.code + ' và phân công ' + y.tasks + ' việc'); if (r.ok) $('incX').value = ''; },
  async ackInc(d) { await run({ cmd: 'ackIncident', id: d.id }); },
  async openIncidents() { location.hash = 'incidents'; },
  async peopleSample(d) { await importFile(d.f, async () => (await fetch(sampleUrl(d.f))).text(), async () => { const b = await (await fetch(sampleUrl(d.f))).blob(); return new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }); }); },
  async applyImport() { const list = collectPeople(); let n = 0; importList.forEach((p, i) => { const on = document.querySelector('[data-imp="' + i + '"]'); if (!on || !on.checked) return; const name = document.querySelector('[data-impn="' + i + '"]').value.trim(); if (!name) return; const role = document.querySelector('[data-impr="' + i + '"]').value, email = document.querySelector('[data-impe="' + i + '"]').value.trim(); const ex = list.find((x) => U.norm(x.name) === U.norm(name)); if (ex) { ex.role = role; if (email) ex.email = email; } else list.push({ name, role, email }); n++; }); const r = await run({ cmd: 'people', list }, 'Đã thêm hoặc cập nhật ' + n + ' người. Nhắc họ nhắn bot "đăng ký <tên>".'.replace('<tên>', 'tên của mình')); if (r.ok) { importList = null; render(); } },
  async docToggle(d) { await run({ cmd: 'docToggle', shipmentId: d.ship, name: d.name }); },
  async away(d) { const p = S.people.find((x) => x.id === d.id); const r = await run({ cmd: 'away', personId: d.id, on: d.on === '1' }, (x) => d.on === '1' ? (p ? p.name : '') + ' vắng: đã bàn giao ' + x.moved + ' việc cho ' + x.backup : (p ? p.name : '') + ' đã quay lại'); },
  async custUpdate(d) { const sh = S.shipments.find((x) => x.id === d.ship); if (!sh) return; const t = custUpdateText(sh); openModal('<div class="row noprint" style="justify-content:space-between;margin-bottom:10px"><b>Tin cập nhật cho khách lô ' + h(sh.code) + '</b><button class="sm" data-act="closeModal">Đóng</button></div><div class="say" id="custText">' + h(t) + '</div><div class="row" style="margin-top:10px"><button class="pri sm" data-act="copyCust">Chép tin</button><span class="meta">Nhịp không tự gửi cho khách. Bạn chép rồi gửi qua Zalo hoặc email của mình.</span></div>'); },
  async copyCust() { const el = $('custText'); if (!el) return; try { await navigator.clipboard.writeText(el.textContent); banner('Đã chép tin cho khách', 'ok'); } catch (e) { banner('Trình duyệt chặn chép tự động. Bôi đen đoạn tin rồi bấm Ctrl+C.', 'err'); } },
  async weeklySend() { const r = await run({ cmd: 'weeklySend' }); if (r.ok) banner(r.via.includes('mail') ? 'Đã xếp email báo cáo tuần kèm file Excel và Word gửi tới ' + r.to + (r.via.startsWith('dm') || r.via.startsWith('group') ? ', kèm tóm tắt trên Zalo' : '') : r.via === 'none' ? 'Chưa gửi được: ' + r.name + ' chưa có email và chưa đăng ký Zalo. Thêm email ở trang Nhân sự.' : 'Đã gửi tóm tắt qua Zalo. ' + r.name + ' chưa có email nên chưa gửi bản đầy đủ.', r.via === 'none' ? 'err' : 'ok'); repCache = null; loadReport(); },
  async dlReport(d) {
    const r = await run({ cmd: 'weeklyFiles' }); if (!r.ok) return;
    const f = (r.files || []).find((x) => x.name.endsWith('.' + d.k)); if (!f) { banner('Chưa tạo được file', 'err'); return; }
    const bin = atob(f.data), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([u8], { type: f.mimeType })); const a = document.createElement('a'); a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    banner('Đã tải ' + f.name, 'ok');
  },
  async saveWeekly() { const values = {}; document.querySelectorAll('[data-wset]').forEach((i) => { values[i.dataset.wset] = +i.value; }); await run({ cmd: 'settings', values }, 'Đã lưu lịch gửi báo cáo tuần'); },
  async cancelImport() { importList = null; render(); },
  async previewMail() { const r = await run({ cmd: 'previewMail', taskId: openTaskId }); if (!r.ok) return; openModal('<div class="row noprint" style="justify-content:space-between;margin-bottom:10px"><div><b>' + h(r.subject) + '</b><div class="meta">Gửi tới: ' + h(r.to || 'chưa có email (thêm ở trang Nhân sự)') + '</div></div><button class="sm" data-act="closeModal">Đóng</button></div><iframe class="mail" sandbox="" srcdoc="' + h(r.html) + '"></iframe>'); },
  async copy(d) { try { await navigator.clipboard.writeText(d.text); banner('Đã chép: ' + d.text.split('\n')[0], 'ok'); } catch (e) { banner('Không chép được, hãy bôi đen để chép', 'err'); } },
  async fillForm() { const t = await matText('booking'); const sh = N.P ? null : null; const get = (re) => (t.match(re) || [])[1] || ''; $('bf-code').value = 'HCM-0412'; $('bf-booking').value = 'OLK245810'; $('bf-cont').value = 'DEMU7781230'; $('bf-cust').value = 'Công ty TNHH Nội Thất An Phú'; $('bf-contact').value = 'Anh Tuấn'; const when = (label) => { const m = t.match(new RegExp(label + '[^:]*:\\s*(\\d{2}):(\\d{2}) (\\d{2})/(\\d{2})/(\\d{4})')); return m ? m[5] + '-' + m[4] + '-' + m[3] + 'T' + m[1] + ':' + m[2] : ''; }; $('bf-si').value = when('Cut-off SI'); $('bf-vgm').value = when('Cut-off VGM'); $('bf-cy').value = when('CY cut-off'); $('bf-etd').value = when('ETD'); },
  async analyzeForm() { const v = (id) => ($(id) || {}).value || ''; const f = (id) => { const ms = fromLocal(v(id)); return ms ? U.hm(ms) + ' ' + U.dm(ms) + '/' + new Date(ms).getFullYear() : ''; }; if (!v('bf-code') && !v('bf-booking')) { banner('Nhập ít nhất mã lô hoặc số booking', 'err'); return; } if (!v('bf-si') && !v('bf-vgm') && !v('bf-cy')) { banner('Nhập ít nhất một mốc cut-off', 'err'); return; } const text = ['Booking No.: ' + v('bf-booking'), 'Mã lô nội bộ: ' + v('bf-code'), 'Shipper: ' + v('bf-cust'), 'Người liên hệ: ' + v('bf-contact'), 'Container: ' + v('bf-cont'), f('bf-si') && 'Cut-off SI: ' + f('bf-si'), f('bf-vgm') && 'Cut-off VGM: ' + f('bf-vgm'), f('bf-cy') && 'CY cut-off: ' + f('bf-cy'), f('bf-etd') && 'ETD: ' + f('bf-etd')].filter(Boolean).join('\n'); await analyzeText(text, 'booking nhập theo mẫu'); },
  async applyNotice() { if (!notice) return; const r = await run({ cmd: 'moveCutoff', shipId: notice.shipId, anchor: notice.anchor, when: notice.when }, (x) => 'Đã dời cut-off ' + notice.anchor.toUpperCase() + ' lô ' + notice.code + ', tính lại ' + x.moved + ' việc và báo người phụ trách'); if (r.ok) { notice = null; render(); } },
  async dropNotice() { notice = null; render(); },
  async download(d) { const t = await matText(d.kind); if (!t) return; dl(new Blob([t], { type: 'text/plain;charset=utf-8' }), (MATS.find((x) => x.kind === d.kind) || {}).file || 'tai-lieu.txt'); },
  async analyze() { const t = ($('paste') || {}).value || ''; if (!t.trim()) { banner('Dán nội dung hoặc chọn file trước', 'err'); return; } await analyzeText(t, 'nội dung dán vào'); },
  async approvePlan() {
    const edits = readEdits();
    let planId = draft ? draft.id : (S.plans.find((p) => p.status === 'draft') || {}).id;
    if (draft) { draft.tasks.forEach((t) => { const e = edits.find((x) => x.tmp === t.tmp); if (e) { t.personId = e.personId; if (e.due) t.due = e.due; } }); const r = await run({ cmd: 'saveDraft', plan: draft }); if (!r.ok) return; if (r.created) { result = r; draft = null; render(); return; } planId = r.planId; }
    await waitState();
    const ap = S.approvals.find((x) => x.kind === 'plan' && x.planId === planId && x.status === 'pending');
    if (!ap) { banner('Không thấy kế hoạch chờ duyệt', 'err'); return; }
    const r = await run({ cmd: 'approve', id: ap.id, edits: draft ? null : edits });
    if (r.ok) { result = r; draft = null; render(); }
  },
  async holdPlan() { if (!draft) return; const edits = readEdits(); draft.tasks.forEach((t) => { const e = edits.find((x) => x.tmp === t.tmp); if (e) { t.personId = e.personId; if (e.due) t.due = e.due; } }); const r = await run({ cmd: 'saveDraft', plan: draft }, 'Đã lưu. Trưởng nhóm nhắn "duyệt" cho bot hoặc duyệt ở đây.'); if (r.ok) { draft = null; render(); } },
  async dropPlan() { const saved = S.plans.find((p) => p.status === 'draft'); if (draft) { draft = null; render(); return; } if (saved) { const ap = S.approvals.find((x) => x.planId === saved.id && x.status === 'pending'); if (ap) await run({ cmd: 'approve', id: ap.id, ok: false }, 'Đã bỏ kế hoạch'); } },
  async appr(d) { await run({ cmd: 'approve', id: d.id, ok: d.ok === '1' }, d.ok === '1' ? 'Đã duyệt' : 'Đã ghi nhận'); },
  async apprCopy(d) { const r = await run({ cmd: 'approve', id: d.id, ok: true }); if (r.ok && r.copy) { try { await navigator.clipboard.writeText(r.copy); banner('Đã chép tin cho khách. Dán vào Zalo hoặc email của khách để gửi.', 'ok'); } catch (e) { banner('Đã duyệt. Chép tay nội dung: ' + r.copy, 'ok'); } } },
  async ttab(d) { taskTab = d.k; render(); },
  async clearPerson() { personFilter = null; render(); },
  async ltab(d) { logTab = d.k; render(); },
  async closeTask() { openTaskId = null; $('drawer').hidden = true; },
  async tDone() { await run({ cmd: 'taskAction', id: openTaskId, action: 'done' }, 'Đã đánh dấu xong, Nhịp báo người làm bước tiếp theo'); },
  async tCancel() { const t = S.tasks.find((x) => x.id === openTaskId); const down = t ? S.tasks.filter((x) => (x.deps || []).includes(t.code) && x.status === 'waiting').map((x) => x.code) : []; if (confirmInline('Huỷ ' + (t ? t.code : 'việc này') + '?' + (down.length ? ' Các việc đang chờ nó (' + down.join(', ') + ') sẽ được tính lại: việc nào không còn chờ gì sẽ mở ngay.' : ''))) await run({ cmd: 'taskAction', id: openTaskId, action: 'cancel' }, (r) => 'Đã huỷ' + (r && r.opened && r.opened.length ? ', mở ngay ' + r.opened.join(', ') : '') + (r && r.still && r.still.length ? '; vẫn chờ: ' + r.still.map((x) => x.code + ' (chờ ' + x.left.join(', ') + ')').join('; ') : '')); },
  async tRemind() { await run({ cmd: 'taskAction', id: openTaskId, action: 'remind' }, 'Đã xếp tin nhắc'); },
  async tReassign() { await run({ cmd: 'taskAction', id: openTaskId, action: 'reassign', value: $('dPerson').value }, 'Đã giao lại và báo người mới'); },
  async tDue() { const v = fromLocal($('dDue').value); if (v) await run({ cmd: 'taskAction', id: openTaskId, action: 'due', value: v }, 'Đã đổi hạn'); },
  async sim(d) { const r = await run({ cmd: 'simulate', person: d.p, text: d.text }); if (r.ok) banner('Mô phỏng · Nhịp trả lời: ' + (r.reply || '(đang xử lý, xem Nhật ký)').split('\n').slice(0, 3).join(' '), 'ok'); },
  async simFree() { const t = $('simText').value.trim(); if (!t) return; const r = await run({ cmd: 'simulate', person: $('simWho').value, text: t }); const o = $('simOut'); if (o && r.ok) { o.hidden = false; o.textContent = 'Nhịp trả lời: ' + (r.reply || '(đang xử lý)'); } },
  async cutoff(d) { const inp = document.querySelector('[data-cutin="' + d.ship + ':' + d.k + '"]'); const v = fromLocal(inp && inp.value); if (!v) return; await run({ cmd: 'moveCutoff', shipId: d.ship, anchor: d.k, when: v }, (r) => 'Đã dời mốc, tính lại ' + r.moved + ' việc và báo người phụ trách'); },
  async addPerson() { const list = collectPeople(); list.push({ name: 'Người mới', role: 'ops', email: '' }); await run({ cmd: 'people', list }); },
  async rmPerson(d) { const list = collectPeople().filter((p) => p.id !== d.id); await run({ cmd: 'people', list }, 'Đã xoá'); },
  async savePeople() {
    const r = await run({ cmd: 'people', list: collectPeople() }, 'Đã lưu nhân sự'); if (!r.ok) return;
    for (const el of document.querySelectorAll('[data-hr="strengths"]')) await send({ cmd: 'hrSave', personId: el.dataset.id, hr: { strengths: el.value.split(',').map((x) => x.trim()).filter(Boolean) } });
  },
  async focusShip(d) { if (page === 'overview') { focusShip = d.id; render(); } else { shipView = d.id; location.hash = 'shipments'; render(); } },
  async shipView(d) { shipView = d.id; if (page !== 'shipments') location.hash = 'shipments'; render(); },
  async taskShip(d) { taskShip = d.id; render(); },
  async nudgeShip(d) { await run({ cmd: 'nudgeShip', shipmentId: d.id }, (r) => 'Đã nhắc ' + r.sent + ' người của lô qua Zalo, mỗi người một tin riêng'); },
  async toggleCheck(d) { await run({ cmd: 'toggleCheck', shipmentId: d.ship, key: d.key }); },
  async nudgeInc(d) { await run({ cmd: 'nudgeIncident', id: d.id }, (r) => 'Đã nhắc ' + r.sent + ' người xử lý sự cố qua Zalo'); },
  async kbTab(d) { kbTab = d.id; render(); },
  async kbSearch() { kbQuery = ($('kbq') || {}).value || ''; kbTab = 'all'; if (document.activeElement) document.activeElement.blur(); render(); },
  async kbClear() { kbQuery = ''; render(); },
  async hrTab(d) { hrTab = d.id; render(); },
  async attDemo() { await run({ cmd: 'attDemo' }, (r) => 'Đã tạo ' + r.rows + ' dòng chấm công mẫu (ghi rõ là dữ liệu mẫu)'); },
  async leaveAdd() { await run({ cmd: 'leaveAdd', personId: $('lvP').value, from: $('lvF').value, days: $('lvD').value, type: $('lvT').value }, 'Đã ghi nghỉ'); },
  async leaveOk(d) { await run({ cmd: 'leaveDecide', id: d.id, ok: true }, 'Đã duyệt nghỉ'); },
  async leaveNo(d) { await run({ cmd: 'leaveDecide', id: d.id, ok: false }, 'Đã từ chối'); },
  async togglePay() { showPay = !showPay; render(); },
  async savePay() {
    for (const tr of document.querySelectorAll('[data-hp]')) { const hr = {}; tr.querySelectorAll('[data-pay]').forEach((i) => { hr[i.dataset.pay] = +i.value || 0; }); await send({ cmd: 'hrSave', personId: tr.dataset.hp, hr }); }
    await run({ cmd: 'settings', values: { stdDays: +$('stdDays').value } }, 'Đã lưu lương');
  },
  async saveSkills() {
    for (const tr of document.querySelectorAll('[data-hs]')) { const skills = {}; tr.querySelectorAll('[data-skill]').forEach((i) => { if (!i.disabled) skills[i.dataset.skill] = +i.value; }); const j = tr.querySelector('[data-sk="joined"]'), c = tr.querySelector('[data-sk="certs"]'); await send({ cmd: 'hrSave', personId: tr.dataset.hs, hr: { skills, joined: j.value, certs: c.value.split(',').map((x) => x.trim()).filter(Boolean) } }); }
    banner('Đã lưu năng lực', 'ok');
  },
  async onboard(d) { const p = S.people.find((x) => x.id === d.id); if (!p) return; const ob = Object.assign({}, (p.hr || {}).onboard || {}); ob[d.i] = !ob[d.i]; await send({ cmd: 'hrSave', personId: d.id, hr: { onboard: ob } }); },
  async unreg(d) { await run({ cmd: 'unregister', id: d.id }, 'Đã huỷ đăng ký Zalo'); },
  async askq(d) { $('q').value = d.q; await ACT.ask(); },
  async ask() { const q = $('q').value.trim(); if (!q) return; if (document.activeElement) document.activeElement.blur(); chat.push({ who: 'me', text: q }); chat.push({ who: 'bot', text: 'Đang trả lời' }); render(); const r = await send({ cmd: 'ask', q }); chat.pop(); const ans = r.ok ? r.answer : 'Chưa trả lời được: ' + r.error; chat.push({ who: 'bot', text: ans, by: r.by }); render(); const c = $('chat'); if (c) c.scrollTop = c.scrollHeight; if (speakOn) speak(ans); },
  async voice() { startVoice(); },
  async speakToggle() { speakOn = !speakOn; if (!speakOn && window.speechSynthesis) speechSynthesis.cancel(); },
  async kbWho() { kbWho = (($('kbwho') || {}).value || '').trim(); if (document.activeElement) document.activeElement.blur(); render(); },
  async kbWhoClear() { kbWho = ''; render(); },
  async simFinish() { const id = ($('simShip') || {}).value; if (!id) return; const r = await run({ cmd: 'simulateFinish', shipmentId: id }, (x) => 'Đã mô phỏng xong ' + x.done + ' việc. ' + (x.review ? 'Nhịp cập nhật năng lực cho ' + x.review.people.length + ' người và nhắn Zalo từng người.' : '')); },
  async exportJson() { const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }); dl(blob, 'nhip-sao-luu-' + U.dm(Date.now()).replace('/', '-') + '.json'); },
  async exportCsv() { const rows = [['Thời gian', 'Loại', 'Nội dung']].concat(S.log.map((l) => [U.stamp(l.at), l.kind, l.text])); const csv = '\ufeff' + rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n'); dl(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'nhip-nhat-ky.csv'); },
  async importPick() { $('importFile').click(); },
  async recheck() { await run({ cmd: 'recheck' }, 'Đã kiểm tra lại kết nối'); },
  async saveKeys() { const values = { botToken: $('kTok').value, geminiKey: $('kGem').value, emailScriptUrl: $('kUrl').value, emailSecret: $('kSec').value }; Object.keys(values).forEach((k) => { if (!values[k]) delete values[k]; }); if (!Object.keys(values).length) { await run({ cmd: 'recheck' }, 'Đã kiểm tra lại'); return; } await run({ cmd: 'saveKeys', values }, 'Đã lưu và kiểm tra kết nối'); ['kTok', 'kGem', 'kSec'].forEach((id) => { if ($(id)) $(id).value = ''; }); },
  async testEmail() { const to = $('testTo').value.trim(); if (!/@/.test(to)) { banner('Nhập email nhận thử', 'err'); return; } await run({ cmd: 'testEmail', to }, (r) => 'Đã gửi email thử. Kiểm tra hộp thư và mục Spam.' + (r.remaining != null ? ' Hôm nay còn ' + r.remaining + ' email.' : '')); },
  async saveSettings() { const values = {}; document.querySelectorAll('[data-set]').forEach((i) => { values[i.dataset.set] = i.type === 'checkbox' ? i.checked : +i.value; }); await run({ cmd: 'settings', values }, 'Đã lưu cài đặt'); },
  async reset() { if (confirmInline('Xoá toàn bộ việc, lô và nhật ký demo?')) { result = null; draft = null; chat = []; notice = null; matCache = {}; incidentDraft = null; importList = null; await run({ cmd: 'reset', keepPeople: true }, 'Đã xoá dữ liệu demo'); } }
};
function confirmInline(q) { return window.confirm(q); }
function dl(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); }
function collectPeople() { return [...document.querySelectorAll('[data-pid]')].map((el) => ({ id: el.dataset.pid, name: el.querySelector('[data-f="name"]').value, role: el.querySelector('[data-f="role"]').value, email: el.querySelector('[data-f="email"]').value })); }
async function analyzeText(text, name) {
  banner('Nhịp đang đọc ' + name);
  const t0 = performance.now();
  const r = await send({ cmd: 'analyze', text, name });
  draftMs = Math.round(performance.now() - t0);
  if (!r.ok) { banner('Chưa đọc được: ' + r.error, 'err'); return; }
  lastText = text; lastName = name;
  if (r.notice) { notice = r.notice; draft = null; result = null; incidentDraft = null; banner(''); render(); return; }
  if (r.incident) { incidentDraft = r.incident; draft = null; notice = null; result = null; banner(''); render(); return; }
  if (!r.plan.tasks.length) { banner('Không tìm thấy việc nào trong nội dung này. Thử dán booking hoặc danh sách việc, mỗi việc một dòng.', 'err'); return; }
  draft = r.plan; result = null; banner('');
  render();
}
async function waitState() { await new Promise((r) => setTimeout(r, 120)); const st = await chrome.storage.local.get('nhipState'); if (st.nhipState) S = st.nhipState; }
document.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; if (e.target.id === 'kbq') ACT.kbSearch(); if (e.target.id === 'kbwho') ACT.kbWho(); if (e.target.id === 'q') ACT.ask(); });
// ---------- Giọng nói: hỏi bằng giọng, đọc câu trả lời (tiếng Việt) ----------
let listening = false, speakOn = false, recog = null;
function startVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { banner('Trình duyệt này chưa hỗ trợ nhận giọng nói. Dùng Chrome bản mới.', 'err'); return; }
  if (listening && recog) { recog.stop(); return; }
  recog = new SR(); recog.lang = 'vi-VN'; recog.interimResults = true; recog.maxAlternatives = 1;
  recog.onstart = () => { listening = true; render(); banner('Đang nghe, nói câu hỏi của bạn', 'ok'); };
  recog.onresult = (e) => { const t = Array.from(e.results).map((r) => r[0].transcript).join(''); const q = $('q'); if (q) q.value = t; if (e.results[e.results.length - 1].isFinal) { listening = false; recog.stop(); speakOn = true; ACT.ask(); } };
  recog.onerror = (e) => { listening = false; render(); banner(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Chrome chưa cho dùng micro. Bấm biểu tượng ổ khoá trên thanh địa chỉ, cho phép Micro rồi thử lại.' : e.error === 'no-speech' ? 'Chưa nghe thấy gì, bấm Nói và thử lại.' : e.error === 'network' ? 'Nhận giọng nói cần mạng Internet.' : 'Chưa nhận được giọng nói (' + e.error + ').', 'err'); };
  recog.onend = () => { if (listening) { listening = false; render(); } };
  const go = () => { try { recog.start(); } catch (err) { banner('Chưa bật được micro: ' + err.message, 'err'); } };
  // Trang tiện ích cần xin quyền micro một lần trước khi nhận giọng nói
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) navigator.mediaDevices.getUserMedia({ audio: true }).then((st) => { st.getTracks().forEach((t) => t.stop()); go(); }).catch(() => banner('Chrome chưa cho dùng micro. Bấm biểu tượng ổ khoá trên thanh địa chỉ, cho phép Micro rồi bấm Nói lại.', 'err'));
  else go();
}
function speak(text) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(String(text).replace(/NH-0*(\d+)/g, 'việc $1').slice(0, 600)); u.lang = 'vi-VN'; u.rate = 1.05;
  const v = speechSynthesis.getVoices().find((x) => /^vi/i.test(x.lang)); if (v) u.voice = v;
  speechSynthesis.speak(u);
}
document.addEventListener('change', async (e) => {
  if (e.target.id === 'incS') { incShipSel = e.target.value; render(); return; }
  if (e.target.id === 'file' && e.target.files[0]) { const f = e.target.files[0]; if (f.size > 15e6) { banner('File quá lớn (trên 15 MB).', 'err'); return; } try { await analyzeText(await fileToText(f), f.name); } catch (err) { banner('Không đọc được file ' + f.name + ': ' + err.message, 'err'); } }
  if (e.target.id === 'peopleFile' && e.target.files[0]) { const f = e.target.files[0]; await importFile(f.name, () => f.text(), () => new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); })); }
  if (e.target.id === 'importFile' && e.target.files[0]) { try { const data = JSON.parse(await e.target.files[0].text()); await run({ cmd: 'importData', data }, 'Đã khôi phục dữ liệu'); } catch (err) { banner('File sao lưu hỏng hoặc không phải của Nhịp', 'err'); } }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); if (e.key === 'Enter' && e.target.id === 'q') ACT.ask(); if (e.key === 'Enter' && e.target.id === 'simText') ACT.simFree(); if (e.key === 'Escape' && openTaskId) ACT.closeTask(); });
document.addEventListener('dragover', (e) => { const z = $('drop'); if (z) { e.preventDefault(); z.classList.add('over'); } });
document.addEventListener('dragleave', () => { const z = $('drop'); if (z) z.classList.remove('over'); });
document.addEventListener('drop', async (e) => { const z = $('drop'); if (!z) return; e.preventDefault(); z.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) { try { await analyzeText(await fileToText(f), f.name); } catch (err) { banner('Không đọc được file ' + f.name + ': ' + err.message, 'err'); } } });
// Chú thích khi rê chuột lên biểu đồ, nghiêng nhẹ thẻ, xoay container 3D theo chuột
let tipEl = null;
document.addEventListener('mousemove', (e) => {
  const t = e.target.closest && e.target.closest('[data-tip]');
  if (t) { if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'tip'; document.body.appendChild(tipEl); } tipEl.textContent = t.dataset.tip; tipEl.style.left = Math.min(e.clientX + 14, innerWidth - 290) + 'px'; tipEl.style.top = (e.clientY + 14) + 'px'; tipEl.hidden = false; } else if (tipEl) tipEl.hidden = true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const card = e.target.closest && e.target.closest('.tilt');
  document.querySelectorAll('.tilt[data-tilted]').forEach((c) => { if (c !== card) { c.style.transform = ''; delete c.dataset.tilted; } });
  if (card) { const r = card.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; card.style.transform = 'perspective(900px) rotateX(' + (-y * 4).toFixed(2) + 'deg) rotateY(' + (x * 5).toFixed(2) + 'deg) translateY(-2px)'; card.dataset.tilted = '1'; }
  const stage = $('stage'), cont = $('cont');
  if (stage && cont) { const r = stage.getBoundingClientRect(); const x = (e.clientX - (r.left + r.width / 2)) / innerWidth, y = (e.clientY - (r.top + r.height / 2)) / innerHeight; cont.style.transform = 'rotateX(' + (-14 - y * 18).toFixed(1) + 'deg) rotateY(' + (-28 + x * 50).toFixed(1) + 'deg)'; }
});
window.addEventListener('hashchange', () => { page = (location.hash || '#overview').slice(1); openTaskId = null; if (tipEl) tipEl.hidden = true; render(); window.scrollTo(0, 0); });

// ---------- tải và đồng bộ ----------
async function load() {
  const st = await chrome.storage.local.get(['nhipState', 'nhipStatus', 'cfg', 'manual']);
  ST = st.nhipStatus || {}; CFG = st.cfg || {}; MAN = st.manual || {};
  if (st.nhipState) { S = st.nhipState; render(); }
  else { $('view').innerHTML = '<div class="empty">Nhịp đang khởi động lần đầu</div>'; await send({ cmd: 'pump' }); const again = await chrome.storage.local.get('nhipState'); if (again.nhipState) { S = again.nhipState; render(); } else $('view').innerHTML = '<div class="card">Chưa đọc được dữ liệu từ máy chủ Nhịp. Tải lại trang sau vài giây.</div>'; }
}
chrome.storage.onChanged.addListener((ch) => {
  if (ch.nhipStatus) ST = ch.nhipStatus.newValue || {};
  if (ch.cfg) CFG = ch.cfg.newValue || {};
  if (ch.manual) MAN = ch.manual.newValue || {};
  if (ch.nhipState && ch.nhipState.newValue) S = ch.nhipState.newValue;
  render();
});
setInterval(() => { if (window.nhipAuthed && document.visibilityState === 'visible') send({ cmd: 'pump' }); }, 15000);
setInterval(() => { if (S && document.visibilityState === 'visible') render(); }, 30000);
var VIEWS;
window.nhipReady.then(load);

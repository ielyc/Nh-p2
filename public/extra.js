// Phần thêm của bản Vercel trên trang quản lý: chi phí phát sinh và đóng lô, duyệt bản nộp, kết nối Zalo và lịch chạy.
let VINFO = null, vinfoAsked = false;
function askVInfo() { if (vinfoAsked) return; vinfoAsked = true; send({ cmd: 'webInfo' }).then((r) => { vinfoAsked = false; if (r && r.ok) { VINFO = r.info; if (page === 'settings') render(); } }); }
function vercelRow() {
  if (!VINFO) askVInfo();
  const w = VINFO || {};
  const tickAgo = w.lastTick ? Math.round((Date.now() - w.lastTick) / 60000) : null;
  return '<tr><td><b>Lưu dữ liệu</b></td><td>' + (!VINFO ? '<span class="zl no">đang kiểm tra</span>' : w.store === 'redis' ? '<span class="zl ok">Upstash Redis</span>' : '<span class="zl no">chưa gắn Upstash: dữ liệu sẽ mất khi Vercel khởi động lại</span>') + '</td></tr>' +
    '<tr><td><b>Lịch chạy</b></td><td>' + (!VINFO ? '' : tickAgo == null ? '<span class="zl no">chưa chạy lần nào</span>' : tickAgo <= 3 ? '<span class="zl ok">chạy ' + (tickAgo ? tickAgo + ' phút trước' : 'vừa xong') + '</span>' : '<span class="zl no">lần cuối ' + tickAgo + ' phút trước: kiểm tra cron-job.org</span>') + '</td></tr>';
}
function vercelCard() {
  const w = VINFO || {};
  const copy = (t) => '<button class="sm" data-act="copyText" data-text="' + h(t) + '">Chép</button>';
  return '<section class="card" data-tone="violet"><h2>Nhận tin Zalo và lịch chạy</h2>' +
    '<p>' + (w.webhook ? '<span class="zl ok">Đã nối webhook</span> Zalo đẩy tin thẳng vào Nhịp, bot trả lời trong vài giây.' : '<span class="zl no">Chưa nối webhook</span> Nhịp chỉ nhận tin khi lịch chạy hỏi Zalo (mỗi phút), nên trả lời chậm hơn.') + '</p>' +
    '<div class="row"><button class="pri" data-act="zaloConnect">' + (w.webhook ? 'Nối lại webhook' : 'Nối webhook Zalo') + '</button>' + (w.webhook ? '<button data-act="zaloDisconnect">Tắt webhook</button>' : '') + '</div>' +
    (w.webhookUrl ? '<p class="meta">Zalo gửi tin tới: <code>' + h(w.webhookUrl) + '</code></p>' : '') +
    '<h3 style="margin-top:14px">Lịch chạy mỗi phút</h3><p class="hint">Gói miễn phí của Vercel chỉ cho lịch chạy mỗi ngày một lần. Để Nhịp tự nhắc hạn và dự báo trễ cả khi không ai mở trang, tạo một lịch ở cron-job.org (miễn phí) gọi link này mỗi phút:</p>' +
    (w.cronUrl ? '<div class="row"><code style="word-break:break-all">' + h(w.cronUrl) + '</code>' + copy(w.cronUrl) + '</div><p class="hint">Link có mã riêng, đừng đăng công khai.</p>' : '<p class="meta">Đang lấy link</p>') +
    '<div class="row" style="margin-top:10px"><button class="sm" data-act="logout">Đăng xuất trang này</button></div></section>' + linksCard();
}
function closeCard(sh) {
  if (sh.status === 'cancelled') return '';
  const m = N.E.shipMoney(S, sh), c = sh.close || {};
  const lv = (k) => c[k] ? '<span class="zl ok">' + N.E.CLOSE[k] + ' · ' + h(c[k].by || '') + ' ' + U.stamp(c[k].at) + '</span>' : (() => { const miss = N.E.closeCheck(S, sh, k); return '<button class="sm' + (miss.length ? '' : ' pri') + '" data-act="closeShip" data-id="' + sh.id + '" data-k="' + k + '"' + (miss.length ? ' title="' + h(miss.join('; ')) + '"' : '') + '>' + N.E.CLOSE[k] + '</button>' + (miss.length ? '<span class="meta"> ' + h(miss[0]) + '</span>' : ''); })();
  const rows = m.list.map((x) => '<tr><td>' + U.stamp(x.at) + '</td><td><b>' + U.money(x.amount) + '</b></td><td>' + h(x.desc) + '</td><td>' + h(x.by) + '</td><td>' + (x.status === 'approved' ? '<span class="zl ok">khách đồng ý</span>' : x.status === 'rejected' ? '<span class="zl no">không chi</span>' : '<span class="zl no">chờ khách duyệt</span>') + '</td></tr>').join('');
  return '<section class="card" data-tone="amber"><h2>Chi phí phát sinh và đóng lô · ' + h(sh.code) + '</h2>' +
    '<p class="hint">Chi phí ngoài báo giá phải được khách đồng ý trước khi chi tiếp. OPS nhắn bot "phí nâng hạ 350k lô ' + h(sh.code) + '" là Nhịp tự ghi và xin duyệt.</p>' +
    (rows ? '<table><thead><tr><th>Lúc</th><th>Số tiền</th><th>Nội dung</th><th>Người báo</th><th>Trạng thái</th></tr></thead><tbody>' + rows + '</tbody></table><p class="meta">Đã duyệt ' + U.money(m.approved) + (m.pending ? ', chờ duyệt ' + U.money(m.pending) : '') + '.</p>' : '<p class="meta">Chưa có chi phí phát sinh.</p>') +
    '<div class="row"><input id="cAmt-' + sh.id + '" placeholder="Số tiền, ví dụ 1.800.000 hoặc 350k" style="max-width:220px"><input id="cDesc-' + sh.id + '" placeholder="Chi cho việc gì" style="flex:1"><label class="inl"><input type="checkbox" id="cOk-' + sh.id + '" style="width:auto"> Khách đã đồng ý</label><button class="sm" data-act="addCost" data-id="' + sh.id + '">Ghi chi phí</button></div>' +
    '<div class="row" style="margin-top:10px">' + ['ops', 'fin', 'lock'].map(lv).join('') + '</div></section>';
}
// Thao tác của bản Vercel: kết nối Zalo, chép, đăng xuất, chi phí, đóng lô, trả lại bản nộp
Object.assign(ACT, {
  async zaloConnect() { const r = await send({ cmd: 'zaloConnect' }); if (!r.ok) { banner('Chưa nối được: ' + r.error, 'err'); return; } VINFO = r.info; banner('Đã nối webhook. Nhắn thử cho bot để kiểm tra.', 'ok'); render(); },
  async zaloDisconnect() { const r = await send({ cmd: 'zaloDisconnect' }); if (r.ok) { VINFO = r.info; banner('Đã tắt webhook. Nhịp tự hỏi Zalo theo lịch chạy.', 'ok'); render(); } else banner('Chưa tắt được: ' + r.error, 'err'); },
  async copyText(d) { try { await navigator.clipboard.writeText(d.text); banner('Đã chép.', 'ok'); } catch (e) { banner('Trình duyệt chặn chép tự động, bôi đen rồi chép tay nhé.', 'err'); } },
  logout() { window.nhipLogout(); },
  async addCost(d) { const amt = ($('cAmt-' + d.id) || {}).value || '', desc = ($('cDesc-' + d.id) || {}).value || ''; const n = U.parseMoney(amt) || +String(amt).replace(/\D/g, ''); if (!n) { banner('Nhập số tiền, ví dụ 1.800.000 hoặc 350k', 'err'); return; } if (!desc.trim()) { banner('Ghi chi phí này cho việc gì', 'err'); return; } await run({ cmd: 'addCost', shipmentId: d.id, amount: n, desc, customerOk: ($('cOk-' + d.id) || {}).checked }, 'Đã ghi chi phí ' + U.money(n)); },
  async closeShip(d) { await run({ cmd: 'closeShipment', shipmentId: d.id, level: d.k }, 'Đã xác nhận ' + N.E.CLOSE[d.k].toLowerCase()); },
  async apprReturn(d) { const why = ($('ret-' + d.id) || {}).value || ''; if (!why.trim()) { banner('Ghi lý do trả lại để người làm biết sửa chỗ nào', 'err'); return; } await run({ cmd: 'approve', id: d.id, ok: false, text: why }, 'Đã trả lại kèm lý do'); }
});
function attHtml(v) {
  const fs = (v.files || []).map((f) => '<a class="att" href="' + h(f.url) + '" target="_blank" rel="noopener"><span class="att-t">' + h((f.name.split('.').pop() || '').toUpperCase().slice(0, 4)) + '</span>' + h(f.name) + '<span class="meta">' + (f.size >= 1048576 ? (f.size / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round((f.size || 0) / 1024)) + ' KB') + '</span></a>').join('');
  const ls = (v.links || (v.link ? [v.link] : [])).map((l) => '<a class="att" href="' + h(l) + '" target="_blank" rel="noopener"><span class="att-t">LINK</span>' + h(l.replace(/^https:\/\//, '').slice(0, 48)) + '</a>').join('');
  return fs || ls ? '<div class="atts">' + fs + ls + '</div>' : '<span class="meta">Không kèm tệp</span>';
}
function verLine(v) {
  return '<div class="sub-out"><div><b>Bản ' + v.v + '</b> <span class="meta">' + h(v.by) + ' nộp lúc ' + U.stamp(v.at) + (v.via ? ' trên ' + h(v.via) : '') + '</span></div>' + (v.note ? '<div>' + h(v.note) + '</div>' : '') + attHtml(v) + '</div>';
}
function reviewBox(a) {
  const t = S.tasks.find((x) => x.id === a.taskId);
  const v = t && (t.versions || []).find((x) => x.v === a.v);
  return (v ? verLine(v) : '') + '<div class="row"><button class="pri sm" data-act="appr" data-id="' + a.id + '" data-ok="1">Duyệt bản ' + (a.v || '') + '</button><input id="ret-' + a.id + '" placeholder="Lý do trả lại" style="flex:1;min-width:160px"><button class="sm" data-act="apprReturn" data-id="' + a.id + '">Trả lại</button>' + (t ? '<button class="sm" data-task="' + t.id + '">Mở việc</button>' : '') + '</div>';
}
function outputBox(t) {
  const E = N.E, vs = t.versions || [];
  const VS = { pending: 'chờ duyệt', approved: 'đã duyệt', returned: 'bị trả lại', superseded: 'hết hiệu lực' };
  const pend = vs.filter((v) => v.status === 'pending').pop();
  if (!E.needsReview(t) && !vs.length) return '';
  const hist = vs.length ? '<div class="vlist">' + vs.slice().reverse().map((v) => '<div class="vrow"><div class="row" style="justify-content:space-between"><b>Bản ' + v.v + '</b><span class="pill ' + ({ pending: 'soon', approved: 'done', returned: 'late', superseded: 'cancelled' }[v.status] || '') + '">' + (VS[v.status] || v.status) + (v.reviewedBy ? ' · ' + h(v.reviewedBy) : '') + '</span></div><div class="meta">' + h(v.by) + ' nộp ' + U.stamp(v.at) + '</div>' + (v.note ? '<div>' + h(v.note) + '</div>' : '') + attHtml(v) + (v.reason ? '<div class="bad">Lý do trả lại: ' + h(v.reason) + '</div>' : '') + '</div>').join('') + '</div>' : '<p class="meta">Chưa có bản nào được nộp.</p>';
  const key = 'd-' + t.id, can = !['done', 'waiting', 'cancelled'].includes(t.status);
  NA.opts[key] = { label: 'Nộp bản ' + (vs.filter((v) => v.status !== 'superseded').length + 1) + ' thay ' + person(t.personId).name, need: true };
  return '<h2 style="margin-top:16px">Output: ' + h(E.outputName(t)) + '</h2><p class="hint" style="margin-top:-6px">Đã nhận, đã nộp, đã duyệt là ba trạng thái riêng. Bước sau chỉ mở khi bản nộp được duyệt; nộp bản mới thì bản cũ tự hết hiệu lực.</p>' + hist +
    (pend ? '<div class="row" style="margin-top:8px"><button class="pri sm" data-act="tReview" data-ok="1">Duyệt bản ' + pend.v + '</button><input id="dRet" placeholder="Lý do trả lại" style="flex:1;min-width:160px"><button class="sm" data-act="tReview" data-ok="0">Trả lại</button></div>' : '') +
    (can ? '<h3 style="margin-top:12px">Nộp thay ' + h(person(t.personId).name) + '</h3><p class="hint" style="margin:-4px 0 0">Dùng khi nhân viên gửi file qua kênh khác. Nhân viên tự nộp ở tab Công việc hoặc trang việc riêng.</p>' + NA.html(key, NA.opts[key]) : '');
}
Object.assign(ACT, {
  async tReview(d) { const ok = d.ok === '1', why = ($('dRet') || {}).value || ''; if (!ok && !why.trim()) { banner('Ghi lý do trả lại để người làm biết sửa chỗ nào', 'err'); return; } await run({ cmd: 'taskAction', id: openTaskId, action: ok ? 'review' : 'return', value: ok ? 'approve' : why }, ok ? 'Đã duyệt, Nhịp mở bước tiếp theo' : 'Đã trả lại kèm lý do'); drawTask(); },
  async loadLinks() { const r = await send({ cmd: 'staffLinks' }); if (r.ok) { LINKS = r.links; render(); } else banner('Chưa lấy được link: ' + r.error, 'err'); }
});

// ---------- Link trang việc riêng của từng người ----------
let LINKS = null;
function linksCard() {
  if (!LINKS) return '<section class="card"><h2>Trang việc riêng của từng người</h2><p class="hint">Mỗi người có một link riêng để xem việc xếp theo thời gian dư, bấm nhận việc, nộp bản kèm link file và báo vướng. Bot tự gửi link khi người đó đăng ký; nhắn "link" cho bot để lấy lại.</p><button class="sm" data-act="loadLinks">Hiện link của cả đội</button></section>';
  return '<section class="card"><h2>Trang việc riêng của từng người</h2><table><tbody>' + LINKS.map((l) => '<tr><td><b>' + h(l.name) + '</b></td><td>' + (l.url ? '<a href="' + h(l.url) + '" target="_blank" rel="noopener">mở trang</a> <button class="sm" data-act="copyText" data-text="' + h(l.url) + '">Chép</button>' : '<span class="meta">mở trang này trên link Vercel một lần để có link</span>') + '</td></tr>').join('') + '</tbody></table><p class="hint">Link có mã riêng của từng người, chỉ gửi cho đúng người.</p></section>';
}

// ---------- Trang Bản nộp: trưởng nhóm xem mọi output ----------
VIEWS.outputs = () => {
  const E = N.E, now = E.clock(S);
  const VS = { pending: ['chờ duyệt', 'soon'], approved: ['đã duyệt', 'done'], returned: ['bị trả lại', 'late'], superseded: ['hết hiệu lực', 'cancelled'] };
  const shipCode = (t) => { const sh = S.shipments.find((x) => x.id === t.shipmentId); return sh ? sh.code : ''; };
  const inLo = (t) => !t || taskShip === 'all' || (taskShip === 'none' ? !t.shipmentId : t.shipmentId === taskShip);
  const pend = S.approvals.filter((a) => a.kind === 'review' && a.status === 'pending' && inLo(S.tasks.find((x) => x.id === a.taskId))).sort((a, b) => a.at - b.at);
  const all = [];
  S.tasks.filter(inLo).forEach((t) => (t.versions || []).forEach((v) => all.push({ t, v })));
  all.sort((a, b) => b.v.at - a.v.at);
  const notYet = S.tasks.filter(inLo).filter((t) => E.needsReview(t) && !(t.versions || []).some((v) => v.status === 'pending') && !['done', 'waiting'].includes(t.status)).sort((a, b) => a.due - b.due);
  const cardP = (a) => { const t = S.tasks.find((x) => x.id === a.taskId); if (!t) return ''; return '<div class="pend-out"><div class="row" style="justify-content:space-between"><b>' + h(E.outputName(t)) + ' · ' + h(t.code) + (shipCode(t) ? ' · lô ' + h(shipCode(t)) : '') + '</b><span class="meta">hạn việc ' + U.when(t.due) + '</span></div><div class="meta">' + h(t.title) + '</div>' + reviewBox(a) + '</div>'; };
  return '<h1>Bản nộp</h1><p class="sub">Mọi output nhân viên nộp (Phiếu VGM, Draft B/L, Debit note, SI) cùng tệp đính kèm. Bấm vào tệp để mở, rồi Duyệt hoặc Trả lại kèm lý do. Chọn lô ở thanh trên để lọc.</p>' +
    '<section class="card" data-tone="amber"><h2>Chờ bạn duyệt (' + pend.length + ')</h2>' + (pend.length ? pend.map(cardP).join('') : '<p class="meta">Không có bản nào đang chờ duyệt.</p>') + '</section>' +
    '<section class="card"><h2>Chưa nộp</h2>' + (notYet.length ? '<table><thead><tr><th>Việc</th><th>Lô</th><th>Người làm</th><th>Hạn</th><th>Trạng thái</th></tr></thead><tbody>' + notYet.map((t) => { const p = S.people.find((x) => x.id === t.personId); const last = (t.versions || []).slice(-1)[0]; return '<tr data-task="' + t.id + '" style="cursor:pointer"><td><b>' + h(t.code) + '</b> ' + h(E.outputName(t)) + '</td><td>' + h(shipCode(t)) + '</td><td>' + h(p ? p.name : '') + '</td><td>' + U.when(t.due) + '</td><td>' + (last && last.status === 'returned' ? '<span class="pill late">bị trả bản ' + last.v + ', đang sửa</span>' : '<span class="meta">chưa có bản</span>') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="meta">Không còn output nào đang chờ nộp.</p>') + '</section>' +
    '<section class="card"><h2>Tất cả bản đã nộp</h2>' + (all.length ? '<table><thead><tr><th>Lúc nộp</th><th>Output</th><th>Lô</th><th>Người nộp</th><th>Bản</th><th>Trạng thái</th><th>File</th></tr></thead><tbody>' + all.map(({ t, v }) => { const st = VS[v.status] || [v.status, '']; return '<tr><td>' + U.stamp(v.at) + '</td><td><a href="#" data-task="' + t.id + '"><b>' + h(t.code) + '</b></a> ' + h(E.outputName(t)) + (v.note ? '<div class="meta">' + h(v.note) + '</div>' : '') + '</td><td>' + h(shipCode(t)) + '</td><td>' + h(v.by) + '</td><td>' + v.v + '</td><td><span class="pill ' + st[1] + '">' + st[0] + '</span>' + (v.reason ? '<div class="meta">Lý do: ' + h(v.reason) + '</div>' : '') + '</td><td>' + attHtml(v) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="meta">Chưa ai nộp bản nào. Nhân viên nộp trên trang việc riêng, hoặc nhắn bot "nộp NH-007 ghi chú".</p>') + '</section>';
};

// ---------- Trang AI Agent: Nhịp đang tự làm gì ----------
VIEWS.agent = () => {
  const E = N.E, now = E.clock(S), day = 24 * 3600e3;
  const today = S.log.filter((l) => now - l.at < day);
  const cnt = (re, kinds) => today.filter((l) => (!kinds || kinds.includes(l.kind)) && (!re || re.test(l.text))).length;
  const stats = [
    ['Việc tự chia và giao', S.tasks.filter((t) => now - (t.createdAt || 0) < day).length],
    ['Tin Nhịp tự gửi', cnt(null, ['send'])],
    ['Lần tự nhắc và cảnh báo', cnt(null, ['remind', 'alert', 'forecast'])],
    ['Tin tự do agent xử lý', cnt(/^Agent:/, ['ask'])],
    ['Bản nộp chờ duyệt', S.approvals.filter((a) => a.kind === 'review' && a.status === 'pending').length],
    ['Việc chờ bạn quyết', S.approvals.filter((a) => a.status === 'pending').length]
  ];
  const ICON = { plan: 'Lập kế hoạch', assign: 'Giao việc', send: 'Gửi tin', remind: 'Nhắc', alert: 'Cảnh báo', forecast: 'Dự báo', ask: 'Agent', agent: 'Agent', submit: 'Nhận bản nộp', review: 'Duyệt', cost: 'Chi phí', incident: 'Sự cố', approve: 'Đề xuất', close: 'Đóng lô', people: 'Nhân sự', done: 'Xong việc' };
  const feed = S.log.slice().reverse().filter((l) => ICON[l.kind]).slice(0, 40);
  const step = (n, t, d) => '<div class="card" style="margin:0;padding:12px 14px"><b>' + n + '. ' + t + '</b><div class="meta">' + d + '</div></div>';
  return '<h1>AI Agent</h1><p class="sub">Nhịp không chờ ai hỏi. Nó tự đọc tin Zalo và chứng từ, tự quyết việc tiếp theo, tự làm phần nội bộ, và chỉ dừng lại để con người duyệt những gì dính tới khách, tiền và trách nhiệm.</p>' +
    '<section class="card" data-tone="navy"><h2>Vòng làm việc của agent</h2><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">' +
    step(1, 'Nhận biết', 'Booking, email, tin Zalo riêng và nhóm, giờ cut-off, lịch chạy mỗi phút') +
    step(2, 'Hiểu', 'Quy tắc đọc mã lô, số cont, mốc; Gemini đọc tin tự do và chọn công cụ') +
    step(3, 'Quyết định', 'Ai làm, hạn nào, việc nào ít thời gian dư nhất, mốc nào sẽ trễ') +
    step(4, 'Hành động', 'Giao việc, nhắn riêng, gửi mail, mở sự cố, ghi chi phí, dời hạn các việc sau') +
    step(5, 'Chờ người duyệt', 'Kế hoạch, bản nộp, chi phí ngoài báo giá, tin gửi khách') +
    '</div></section>' +
    '<section class="card"><h2>24 giờ qua</h2><div class="kpis k8">' + stats.map(([l, v]) => '<div class="kpi"><b>' + v + '</b><span>' + l + '</span></div>').join('') + '</div></section>' +
    '<div class="grid2"><section class="card" data-tone="green"><h2>Agent tự làm</h2><ul><li>Đọc booking, lập 10 bước, chia theo vai trò và khối lượng</li><li>Nhắn riêng từng người kèm cách làm, gửi email</li><li>Mở bước sau khi bước trước được duyệt</li><li>Nhắc trước hạn, báo trưởng nhóm khi sát giờ</li><li>Dự báo lô trễ, chỉ ra việc đang chặn và người làm cùng</li><li>Mở sự cố theo loại, phân công, đếm ngược hạn pháp lý</li><li>Ghi chi phí phát sinh vào đúng lô</li><li>Soạn bàn giao, báo cáo tuần Excel và Word</li></ul></section>' +
    '<section class="card" data-tone="wine"><h2>Con người quyết</h2><ul><li>Duyệt kế hoạch giao việc</li><li>Duyệt hoặc trả lại bản nộp</li><li>Đồng ý chi phí ngoài báo giá</li><li>Gửi tin cho khách (Nhịp chỉ soạn sẵn)</li><li>Nhận hay từ chối trách nhiệm, ký bảo lãnh</li><li>Khoá lô</li></ul></section></div>' +
    '<section class="card"><h2>Nhịp vừa làm gì</h2>' + (feed.length ? '<div class="tl">' + feed.map((l) => '<div><time>' + U.stamp(l.at) + ' · ' + h(ICON[l.kind]) + '</time>' + h(l.text) + '</div>').join('') + '</div>' : '<p class="meta">Chưa có hoạt động. Thả một booking ở trang Giao việc để xem agent làm việc.</p>') + '</section>';
};


// ---------- Thanh chọn lô trên cùng (Công việc, Bản nộp) ----------
const LOBAR_PAGES = ['tasks', 'outputs'];
function loStats(sh) {
  const ts = S.tasks.filter((t) => (sh ? t.shipmentId === sh.id : true) && t.status !== 'cancelled');
  const open = ts.filter((t) => OPEN.includes(t.status));
  const outs = ts.filter((t) => N.E.REVIEW_KEYS.includes(t.key || t.guide));
  return { ts, open, done: ts.filter((t) => t.status === 'done').length, late: open.filter(isLate).length, blocked: open.filter((t) => t.status === 'blocked').length, sub: outs.filter((t) => t.status !== 'done' && (t.versions || []).some((v) => v.status === 'pending')).length, need: outs.filter((t) => ['todo', 'accepted', 'blocked'].includes(t.status) && !(t.versions || []).some((v) => v.status === 'pending')).length };
}
function lobarHtml() {
  const ships = S.shipments.filter((s) => s.status !== 'cancelled' && S.tasks.some((t) => t.shipmentId === s.id)).sort((a, b) => (riskOf(b).score - riskOf(a).score) || ((a.cutoffs && a.cutoffs.etd) || 0) - ((b.cutoffs && b.cutoffs.etd) || 0));
  if (!ships.length) return '';
  const badges = (st) => (st.late ? '<em class="bad">' + st.late + ' trễ</em>' : '') + (st.blocked ? '<em class="bad">' + st.blocked + ' vướng</em>' : '') + (st.sub ? '<em class="sub">' + st.sub + ' chờ duyệt</em>' : '') + (st.need ? '<em>' + st.need + ' output chưa nộp</em>' : '');
  const bar = (st) => '<span class="lo-bar" aria-hidden="true"><i style="transform:scaleX(' + (st.ts.length ? (st.done / st.ts.length).toFixed(3) : 0) + ')"></i></span>';
  const all = loStats(null);
  const tile = (id, on, inner, cls, label) => '<button class="lo ' + (cls || '') + (on ? ' on' : '') + '" data-act="taskShip" data-id="' + id + '" aria-pressed="' + on + '" aria-label="' + h(label) + '">' + inner + '</button>';
  const tiles = [tile('all', taskShip === 'all', '<span class="lo-top"><b>Tất cả lô</b><span class="lo-n">' + ships.length + ' lô</span></span><span class="lo-sub">' + all.open.length + ' việc đang mở</span>' + '<span class="lo-foot">' + bar(all) + '<span class="lo-badges">' + badges(all) + '</span></span>', 'lo-all', 'Xem tất cả lô')];
  ships.forEach((sh) => {
    const st = loStats(sh), r = riskOf(sh), lv = r.level === 'Cao' ? 'hi' : r.level === 'Trung bình' ? 'mid' : 'lo';
    tiles.push(tile(sh.id, taskShip === sh.id, '<span class="lo-top"><b>' + h(sh.code) + '</b><span class="lo-risk r-' + lv + '">Rủi ro ' + h(r.level.toLowerCase()) + '</span></span><span class="lo-sub"><span class="lo-cust">' + h((sh.customer || 'Chưa rõ khách').replace(/\s+(co\.?,?\s*ltd\.?|company|jsc)\.?$/i, '')) + '</span><span class="lo-next">' + h(nextCut(sh)) + '</span></span><span class="lo-foot">' + bar(st) + '<span class="lo-badges">' + (badges(st) || '<em class="ok">đúng tiến độ</em>') + '</span></span>', 'lv-' + lv, 'Lô ' + sh.code));
  });
  if (S.tasks.some((t) => !t.shipmentId && OPEN.includes(t.status))) tiles.push(tile('none', taskShip === 'none', '<span class="lo-top"><b>Việc lẻ</b></span><span class="lo-sub">không thuộc lô nào</span>', 'lo-all', 'Việc lẻ'));
  return '<nav class="lobar" aria-label="Chọn lô hàng"><div class="lo-track" id="loTrack">' + tiles.join('') + '</div></nav>';
}
function paintLobar() {
  let el = $('lobarWrap');
  const top = document.querySelector('header.top'); if (!top) return;
  if (!el) { el = document.createElement('div'); el.id = 'lobarWrap'; top.appendChild(el); }
  const on = LOBAR_PAGES.includes(page) && S && S.shipments.length;
  const sl = $('loTrack') ? $('loTrack').scrollLeft : 0;
  el.innerHTML = on ? lobarHtml() : '';
  if ($('loTrack')) { $('loTrack').scrollLeft = sl; const cur = $('loTrack').querySelector('.lo.on'); if (cur && !paintLobar.seen) { cur.scrollIntoView({ block: 'nearest', inline: 'nearest' }); paintLobar.seen = true; } }
}
document.addEventListener('keydown', (e) => {
  const b = e.target.closest && e.target.closest('.lo'); if (!b || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const all = [...document.querySelectorAll('.lo-track .lo')], i = all.indexOf(b), n = all[i + (e.key === 'ArrowRight' ? 1 : -1)];
  if (n) { e.preventDefault(); n.focus(); }
});

// ---------- Công việc: chia theo lô, nộp output ngay trong bảng ----------
const OPENROW = {};
const outState = (t) => {
  const vs = t.versions || [], last = vs[vs.length - 1];
  if (t.status === 'done') return ['đã duyệt', 'done'];
  if (last && last.status === 'pending') return ['chờ duyệt bản ' + last.v, 'soon'];
  if (last && last.status === 'returned') return ['bị trả bản ' + last.v, 'late'];
  if (t.status === 'waiting') return ['chưa tới lượt', 'waiting'];
  return ['chưa nộp', 'todo'];
};
function outCell(t) {
  if (!N.E.REVIEW_KEYS.includes(t.key || t.guide) && !(t.versions || []).length) return '<td class="oc"></td>';
  const [txt, cls] = outState(t), on = !!OPENROW[t.id];
  const pend = (t.versions || []).some((v) => v.status === 'pending') && t.status !== 'done';
  const lab = t.status === 'done' || t.status === 'waiting' ? 'Xem' : pend ? 'Xem và duyệt' : 'Nộp file';
  return '<td class="oc"><div class="oc-in"><span class="pill ' + cls + '">' + h(N.E.outputName(t)) + ': ' + txt + '</span><button class="sm' + (pend || t.status === 'done' || t.status === 'waiting' ? '' : ' pri') + '" data-act="naToggle" data-id="' + t.id + '" aria-expanded="' + on + '">' + (on ? 'Thu gọn' : lab) + '</button></div></td>';
}
function outPanel(t) {
  const vs = t.versions || [], E = N.E, owner = person(t.personId).name;
  const pend = vs.filter((v) => v.status === 'pending').pop();
  const VS = { pending: 'chờ duyệt', approved: 'đã duyệt', returned: 'bị trả lại', superseded: 'hết hiệu lực' };
  const key = 't-' + t.id, can = !['done', 'waiting', 'cancelled'].includes(t.status);
  NA.opts[key] = { label: 'Nộp bản ' + (vs.filter((v) => v.status !== 'superseded').length + 1), need: true, noteLabel: 'Ghi chú cho trưởng nhóm: bản này gồm gì, đã sửa chỗ nào so với bản trước' };
  const hist = vs.length ? vs.slice().reverse().slice(0, 3).map((v) => '<div class="vrow"><div class="row" style="justify-content:space-between"><b>Bản ' + v.v + '</b><span class="pill ' + ({ pending: 'soon', approved: 'done', returned: 'late', superseded: 'cancelled' }[v.status] || '') + '">' + (VS[v.status] || v.status) + '</span></div><div class="meta">' + h(v.by) + ' nộp ' + U.stamp(v.at) + '</div>' + (v.note ? '<div>' + h(v.note) + '</div>' : '') + attHtml(v) + (v.reason ? '<div class="bad">Lý do trả lại: ' + h(v.reason) + '</div>' : '') + '</div>').join('') + (vs.length > 3 ? '<p class="meta">Xem đủ ' + vs.length + ' bản ở trang Bản nộp</p>' : '') : '<p class="meta">Chưa có bản nào.</p>';
  const left = '<div class="op-col"><h4>Các bản đã nộp</h4>' + hist + (pend ? '<div class="op-rev"><button class="pri sm" data-act="rowReview" data-id="' + t.id + '" data-ok="1">Duyệt bản ' + pend.v + '</button><input id="rr-' + t.id + '" placeholder="Lý do trả lại, ví dụ sai số seal" aria-label="Lý do trả lại"><button class="sm" data-act="rowReview" data-id="' + t.id + '" data-ok="0">Trả lại</button></div>' : '') + '</div>';
  const right = '<div class="op-col"><h4>' + (can ? 'Nộp ' + h(E.outputName(t)) + ' của ' + h(owner) : t.status === 'waiting' ? 'Chưa tới lượt' : 'Đã xong') + '</h4>' + (can ? NA.html(key, NA.opts[key]) : t.status === 'waiting' ? '<p class="meta">Mở khi ' + h((t.deps || []).join(', ')) + ' xong. Nhịp sẽ tự nhắn ' + h(owner) + ' khi tới lượt.</p>' : '<p class="meta">Bản cuối đã được duyệt, bước tiếp theo của lô đã mở.</p>') + '</div>';
  return '<tr class="op-row"><td colspan="6"><div class="op">' + left + right + '</div></td></tr>';
}
function loHead(sh) {
  let pr = null; try { pr = N.E.projectShipment(S, sh); } catch (e) { /* bỏ qua */ }
  const r = riskOf(sh), st = loStats(sh);
  const ms = [['si', 'SI cut-off'], ['vgm', 'VGM cut-off'], ['cy', 'CY cut-off'], ['etd', 'Tàu chạy (ETD)']].filter(([k]) => sh.cutoffs && sh.cutoffs[k]).map(([k, l]) => {
    const a = pr && pr.anchors.find((x) => x.k === k), at = sh.cutoffs[k];
    const cls = a ? (a.done ? 'ok' : a.status === 'trễ' ? 'bad' : a.status === 'sát' ? 'warn' : '') : at < now() ? 'past' : '';
    return '<div class="ms ' + cls + '"><span>' + l + '</span><b>' + U.when(at) + '</b><small>' + (a && a.done ? 'đã xong' : at < now() ? 'đã qua' : U.dur(at - now())) + (a && !a.done ? ', dự kiến ' + (a.slack >= 0 ? 'kịp' : 'trễ') : '') + '</small></div>';
  }).join('');
  const outs = S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled' && N.E.REVIEW_KEYS.includes(t.key || t.guide));
  return '<section class="card lohead" data-tone="navy"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="margin:0">Lô ' + h(sh.code) + '</h2><div class="meta">' + [sh.customer, sh.booking ? 'booking ' + sh.booking : '', sh.vessel ? 'tàu ' + sh.vessel : '', [sh.pol, sh.pod].filter(Boolean).join(' đi '), (sh.containers || [sh.container]).filter(Boolean).join(', ')].filter(Boolean).map(h).join(' · ') + '</div></div><div class="row">' + riskChip(r) + '<span class="meta">' + st.done + '/' + st.ts.length + ' việc xong</span><button class="sm" data-go="shipments">Mở trang lô</button></div></div>' +
    (ms ? '<div class="mss">' + ms + '</div>' : '') +
    (outs.length ? '<div class="outs"><span class="meta">Output của lô:</span>' + outs.map((t) => { const [txt, cls] = outState(t); return '<button class="pill ' + cls + ' outchip" data-act="naToggle" data-id="' + t.id + '" data-scroll="1">' + h(N.E.outputName(t)) + ': ' + txt + '</button>'; }).join('') + '</div>' : '') + '</section>';
}
VIEWS.tasks = () => {
  const tabs = { open: 'Đang mở', late: 'Quá hạn', blocked: 'Vướng', done: 'Đã xong', all: 'Tất cả' };
  const F = { open: (t) => OPEN.includes(t.status), late: isLate, blocked: (t) => t.status === 'blocked', done: (t) => t.status === 'done', all: () => true };
  const inShip = (t) => taskShip === 'all' || (taskShip === 'none' ? !t.shipmentId : t.shipmentId === taskShip);
  if (taskShip !== 'all' && taskShip !== 'none' && !S.shipments.some((s) => s.id === taskShip)) taskShip = 'all';
  const scope = S.tasks.filter((t) => (t.status !== 'cancelled' || taskTab === 'all') && inShip(t) && (!personFilter || t.personId === personFilter));
  const list = scope.filter(F[taskTab]).sort((a, b) => (a.status === 'done') - (b.status === 'done') || a.due - b.due);
  const row = (t) => '<tr class="click rrow" style="--rc:' + (RC[t.role] || '#999') + '" data-task="' + t.id + '"><td class="code">' + t.code + '</td><td>' + h(t.title) + '<div class="meta">' + (t.incidentId ? '<b class="bad">sự cố</b>, ' : '') + (t.effort || 30) + ' phút công</div></td><td>' + h(person(t.personId).name) + '<div>' + roleChip(t.role) + '</div></td><td>' + dueHtml(t) + '</td><td>' + pill(t) + '</td>' + outCell(t) + '</tr>' + (OPENROW[t.id] ? outPanel(t) : '');
  const table = (rows) => '<div class="tscroll"><table class="ttab"><thead><tr><th>Mã</th><th>Việc</th><th>Người làm</th><th>Hạn</th><th>Trạng thái</th><th>Output</th></tr></thead><tbody>' + rows.map(row).join('') + '</tbody></table></div>';
  let body;
  if (!list.length) body = '<div class="empty">Không có việc nào ở mục này' + (taskShip !== 'all' ? ' trong lô đang chọn' : '') + '.</div>';
  else if (taskShip === 'all') {
    body = S.shipments.filter((s) => list.some((t) => t.shipmentId === s.id)).map((s) => { const st = loStats(s); return '<div class="tgroup"><div class="tgh"><b>Lô ' + h(s.code) + '</b><span class="meta">' + h(s.customer || '') + ', ' + st.done + '/' + st.ts.length + ' việc xong, ' + h(nextCut(s)) + '</span>' + riskChip(riskOf(s)) + '<button class="sm" data-act="taskShip" data-id="' + s.id + '">Chỉ xem lô này</button></div>' + table(list.filter((t) => t.shipmentId === s.id)) + '</div>'; }).join('');
    const loose = list.filter((t) => !t.shipmentId);
    if (loose.length) body += '<div class="tgroup"><div class="tgh"><b>Việc lẻ</b><span class="meta">không thuộc lô nào</span></div>' + table(loose) + '</div>';
  } else body = table(list);
  const sh = S.shipments.find((s) => s.id === taskShip);
  return '<div><h1>Công việc' + (personFilter ? ' của ' + h(person(personFilter).name) + ' <button class="link" data-act="clearPerson">xem tất cả</button>' : '') + '</h1><p class="sub">Chọn lô ở thanh trên cùng. Việc có output (Phiếu VGM, Draft B/L, Debit note) nộp file ngay trong bảng, trưởng nhóm duyệt tại chỗ. Bấm vào dòng để xem cách làm, lịch sử, giao lại.</p></div>' +
    (sh ? loHead(sh) : '') +
    '<section class="card">' + roleLegend() + '<div class="tabs" style="margin-top:10px">' + Object.entries(tabs).map(([k, l]) => '<button class="' + (taskTab === k ? 'on' : '') + '" data-act="ttab" data-k="' + k + '">' + l + ' (' + scope.filter(F[k]).length + ')</button>').join('') + '</div>' + body + '</section>';
};
Object.assign(ACT, {
  async naToggle(d) {
    OPENROW[d.id] = !OPENROW[d.id] || !!d.scroll;
    const t = S.tasks.find((x) => x.id === d.id);
    if (d.scroll && t && taskTab !== 'all' && !({ open: OPEN.includes(t.status), late: isLate(t), blocked: t.status === 'blocked', done: t.status === 'done' })[taskTab]) taskTab = 'all';
    render();
    if (OPENROW[d.id]) { const r = document.querySelector('tr[data-task="' + d.id + '"]'); if (r && d.scroll) r.scrollIntoView({ block: 'center' }); }
  },
  async rowReview(d) {
    const ok = d.ok === '1', why = (($('rr-' + d.id) || {}).value || '').trim();
    if (!ok && !why) { banner('Ghi lý do trả lại để người làm biết sửa chỗ nào', 'err'); const i = $('rr-' + d.id); if (i) i.focus(); return; }
    await run({ cmd: 'taskAction', id: d.id, action: ok ? 'review' : 'return', value: ok ? 'approve' : why }, ok ? 'Đã duyệt, Nhịp mở bước tiếp theo và báo người làm' : 'Đã trả lại kèm lý do, Nhịp đã nhắn người làm');
  }
});
NA.uploader = (f) => send({ cmd: 'uploadFile', name: f.name, data: f.data });
NA.onSubmit = async (key, p, done) => {
  const id = key.slice(2), t = S.tasks.find((x) => x.id === id);
  const r = await run({ cmd: 'submitOutput', taskId: id, note: p.note, files: p.files, links: p.links }, (x) => 'Đã nộp ' + (t ? N.E.outputName(t) : 'bản') + ' bản ' + x.v + ', chờ duyệt. Nhịp đã báo trưởng nhóm.');
  if (r.ok) { NA.clear(key); render(); if (openTaskId) drawTask(); } else done();
};

// ---------- vẽ thêm sau mỗi lần trang vẽ lại ----------
const _render = render;
render = function () { _render(); if (S) paintLobar(); };

// ---------- Trợ lý Nhịp ở góc phải ----------
window.nhipReady.then(() => {
  const start = () => {
    if (!S || window.NhipBot._on) return; window.NhipBot._on = true;
    const m = N.E.manager(S);
    NhipBot.init({
      scope: 'manager', name: m ? m.name : 'bạn',
      suggest: N.E.chatSuggest ? N.E.chatSuggest(S, '', m, 'manager') : ['Có gì đang trễ không?', 'VGM là gì?'],
      ask: (q, history) => { const ui = window.NhipUI && window.NhipUI(q); if (ui) return Promise.resolve(ui); return send({ cmd: 'chat', q, history, lang: window.NhipLang ? window.NhipLang() : 'vi' }).then((r) => (r && r.ok === false && !r.answer ? { answer: r.error } : r)); },
      onCode: (code) => {
        const t = S.tasks.find((x) => x.code === code);
        if (t) { openTaskId = t.id; drawTask(); return false; }
        const sh = S.shipments.find((x) => x.code === code);
        if (sh) { taskShip = sh.id; location.hash = 'tasks'; page = 'tasks'; render(); return false; }
        return false;
      }
    });
  };
  const wait = setInterval(() => { if (S && window.nhipAuthed) { clearInterval(wait); start(); } }, 400);
});

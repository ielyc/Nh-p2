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
function reviewBox(a) {
  const t = S.tasks.find((x) => x.id === a.taskId);
  return '<div class="row"><button class="pri sm" data-act="appr" data-id="' + a.id + '" data-ok="1">Duyệt bản ' + (a.v || '') + '</button><input id="ret-' + a.id + '" placeholder="Lý do trả lại" style="flex:1;min-width:160px"><button class="sm" data-act="apprReturn" data-id="' + a.id + '">Trả lại</button>' + (t ? '<button class="sm" data-task="' + t.id + '">Mở việc</button>' : '') + '</div>';
}
Object.assign(ACT, {
  async zaloConnect() { const r = await send({ cmd: 'zaloConnect' }); if (!r.ok) { banner('Chưa nối được: ' + r.error, 'err'); return; } VINFO = r.info; banner('Đã nối webhook. Nhắn thử cho bot để kiểm tra.', 'ok'); render(); },
  async zaloDisconnect() { const r = await send({ cmd: 'zaloDisconnect' }); if (r.ok) { VINFO = r.info; banner('Đã tắt webhook. Nhịp tự hỏi Zalo theo lịch chạy.', 'ok'); render(); } else banner('Chưa tắt được: ' + r.error, 'err'); },
  async copyText(d) { try { await navigator.clipboard.writeText(d.text); banner('Đã chép.', 'ok'); } catch (e) { banner('Trình duyệt chặn chép tự động, bôi đen rồi chép tay nhé.', 'err'); } },
  logout() { window.nhipLogout(); },
  async addCost(d) { const amt = ($('cAmt-' + d.id) || {}).value || '', desc = ($('cDesc-' + d.id) || {}).value || ''; const n = U.parseMoney(amt) || +String(amt).replace(/\D/g, ''); if (!n) { banner('Nhập số tiền, ví dụ 1.800.000 hoặc 350k', 'err'); return; } if (!desc.trim()) { banner('Ghi chi phí này cho việc gì', 'err'); return; } await run({ cmd: 'addCost', shipmentId: d.id, amount: n, desc, customerOk: ($('cOk-' + d.id) || {}).checked }, 'Đã ghi chi phí ' + U.money(n)); },
  async closeShip(d) { await run({ cmd: 'closeShipment', shipmentId: d.id, level: d.k }, 'Đã xác nhận ' + N.E.CLOSE[d.k].toLowerCase()); },
  async apprReturn(d) { const why = ($('ret-' + d.id) || {}).value || ''; if (!why.trim()) { banner('Ghi lý do trả lại để người làm biết sửa chỗ nào', 'err'); return; } await run({ cmd: 'approve', id: d.id, ok: false, text: why }, 'Đã trả lại kèm lý do'); }
});

// ---------- Nộp output trong ô chi tiết việc ----------
function outputBox(t) {
  const E = N.E, vs = t.versions || [];
  const VS = { pending: 'chờ duyệt', approved: 'đã duyệt', returned: 'bị trả lại', superseded: 'hết hiệu lực' };
  const pend = vs.filter((v) => v.status === 'pending').pop();
  const hist = vs.length ? '<table style="margin-top:6px"><thead><tr><th>Bản</th><th>Người nộp</th><th>Lúc</th><th>Trạng thái</th><th>Ghi chú</th></tr></thead><tbody>' + vs.slice().reverse().map((v) => '<tr><td><b>' + v.v + '</b></td><td>' + h(v.by) + '</td><td>' + U.stamp(v.at) + '</td><td>' + (VS[v.status] || v.status) + (v.reviewedBy ? ' · ' + h(v.reviewedBy) : '') + (v.reason ? '<br><span class="meta">Lý do: ' + h(v.reason) + '</span>' : '') + '</td><td>' + h(v.note || '') + (v.link ? ' <a href="' + h(v.link) + '" target="_blank" rel="noopener">mở file</a>' : '') + '</td></tr>').join('') + '</tbody></table>' : '<p class="meta">Chưa có bản nào được nộp.</p>';
  if (!E.needsReview(t) && !vs.length) return '';
  return '<h2 style="margin-top:16px">Output: ' + h(E.outputName(t)) + '</h2><p class="hint" style="margin-top:-6px">Ba trạng thái tách riêng: đã nhận, đã nộp, đã duyệt. Bước sau chỉ mở khi bản nộp được duyệt; nộp bản mới thì bản cũ tự hết hiệu lực.</p>' + hist +
    (pend ? '<div class="row" style="margin-top:8px"><button class="pri sm" data-act="tReview" data-ok="1">Duyệt bản ' + pend.v + '</button><input id="dRet" placeholder="Lý do trả lại" style="flex:1;min-width:160px"><button class="sm" data-act="tReview" data-ok="0">Trả lại</button></div>' : '') +
    (t.status !== 'done' && t.status !== 'waiting' ? '<div class="form" style="margin-top:10px"><label>Nộp thay người làm (khi họ gửi file qua kênh khác)<textarea id="dNote" placeholder="Bản nộp gồm gì, đã sửa gì"></textarea></label><label>Link file<input id="dLink" placeholder="https://drive.google.com/..."></label><div class="row"><button class="sm" data-act="tSubmit">Nộp bản ' + (vs.filter((v) => v.status !== 'superseded').length + 1) + '</button></div></div>' : '');
}
Object.assign(ACT, {
  async tSubmit() { const note = ($('dNote') || {}).value || '', link = (($('dLink') || {}).value || '').trim(); if (!note.trim() && !link) { banner('Ghi chú bản nộp hoặc dán link file', 'err'); return; } if (link && !/^https?:\/\//.test(link)) { banner('Link file phải bắt đầu bằng https://', 'err'); return; } await run({ cmd: 'submitOutput', taskId: openTaskId, note, link }, 'Đã nộp bản, chờ duyệt'); drawTask(); },
  async tReview(d) { const ok = d.ok === '1', why = ($('dRet') || {}).value || ''; if (!ok && !why.trim()) { banner('Ghi lý do trả lại để người làm biết sửa chỗ nào', 'err'); return; } await run({ cmd: 'taskAction', id: openTaskId, action: ok ? 'review' : 'return', value: ok ? 'approve' : why }, ok ? 'Đã duyệt, Nhịp mở bước tiếp theo' : 'Đã trả lại kèm lý do'); drawTask(); },
  async loadLinks() { const r = await send({ cmd: 'staffLinks' }); if (r.ok) { LINKS = r.links; render(); } else banner('Chưa lấy được link: ' + r.error, 'err'); }
});

// ---------- Link trang việc riêng của từng người ----------
let LINKS = null;
function linksCard() {
  if (!LINKS) return '<section class="card"><h2>Trang việc riêng của từng người</h2><p class="hint">Mỗi người có một link riêng để xem việc xếp theo thời gian dư, bấm nhận việc, nộp bản kèm link file và báo vướng. Bot tự gửi link khi người đó đăng ký; nhắn "link" cho bot để lấy lại.</p><button class="sm" data-act="loadLinks">Hiện link của cả đội</button></section>';
  return '<section class="card"><h2>Trang việc riêng của từng người</h2><table><tbody>' + LINKS.map((l) => '<tr><td><b>' + h(l.name) + '</b></td><td>' + (l.url ? '<a href="' + h(l.url) + '" target="_blank" rel="noopener">mở trang</a> <button class="sm" data-act="copyText" data-text="' + h(l.url) + '">Chép</button>' : '<span class="meta">mở trang này trên link Vercel một lần để có link</span>') + '</td></tr>').join('') + '</tbody></table><p class="hint">Link có mã riêng của từng người, chỉ gửi cho đúng người.</p></section>';
}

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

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
    '<div class="row" style="margin-top:10px"><button class="sm" data-act="logout">Đăng xuất trang này</button></div></section>';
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

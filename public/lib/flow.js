// Quy trình vận hành sát thực tế (theo tài liệu "Vận hành một lô hàng ở forwarder"):
// - tách 3 trạng thái: đã nhận, đã nộp, đã duyệt; output có số bản, bản cũ hết hiệu lực, bị trả lần 2 thì báo trưởng nhóm
// - xếp việc theo thời gian dư; báo sớm khi dự báo một mốc sẽ trễ; kế hoạch buổi sáng cho từng người
// - chi phí ngoài báo giá phải được duyệt; đóng lô 3 mức: xong vận hành, xong tài chính, khoá lô
// - sự cố nặng (rơi cont, cháy tàu, tổn thất chung, mất cắp, giao nhầm) kèm thời hạn pháp lý
// Chạy được ở máy chủ và trên trang web. Không gọi mạng.
self.N = self.N || {};
(() => {
  const { U, E, SOP } = N;
  const H = 3600000;
  const OPEN = ['waiting', 'todo', 'accepted', 'blocked'];
  const pname = (S, id) => (S.people.find((p) => p.id === id) || {}).name || '';
  const hist = (S, t, text) => { t.history = t.history || []; t.history.push({ at: E.clock(S), text }); };
  const shipOf = (S, t) => S.shipments.find((x) => x.id === t.shipmentId) || null;

  // ---------- 1. Nộp output và duyệt ----------
  const OUT = { vgm: 'Phiếu VGM', bl: 'Draft B/L đã đối chiếu', invoice: 'Debit note', si: 'SI nháp' };
  E.REVIEW_KEYS = ['vgm', 'bl', 'invoice'];
  const stepOf = (t) => t.key || t.guide;
  E.needsReview = (t) => !!t && E.REVIEW_KEYS.includes(stepOf(t)) && !t.reviewed;
  E.outputName = (t) => OUT[stepOf(t)] || 'Kết quả';
  const attText = (v) => (v.files || []).map((f) => '\nTệp: ' + f.name + (f.url && /^https/.test(f.url) ? ' ' + f.url : '')).join('') + (v.links || (v.link ? [v.link] : [])).map((l) => '\nLink: ' + l).join('');
  E.attText = attText;
  const isMgrName = (S, by) => { const m = E.manager(S); return !!m && !!by && U.norm(m.name) === U.norm(by); };
  // Tệp và link đính kèm bản nộp: chỉ nhận link https, tối đa 5 link và 8 tệp
  E.urlsIn = (txt) => (String(txt || '').match(/https?:\/\/[^\s<>"']+/g) || []).map((u) => u.replace(/[),.;]+$/, ''));
  E.normAtt = (att) => {
    const a = typeof att === 'string' ? { links: att ? [att] : [] } : (att || {});
    const links = [...new Set((a.links || []).map((x) => String(x || '').trim()).filter((x) => /^https:\/\/\S+$/.test(x)))].slice(0, 5).map((x) => x.slice(0, 500));
    const files = (a.files || []).filter((f) => f && f.id && f.name).slice(0, 8).map((f) => ({ id: String(f.id), name: String(f.name).slice(0, 120), size: +f.size || 0, type: String(f.type || ''), url: String(f.url || '') }));
    return { links, files };
  };
  E.hasAtt = (att) => { const a = E.normAtt(att); return a.links.length + a.files.length > 0; };
  E.submitOutput = (S, t, by, note, att) => {
    const now = E.clock(S), mgr = E.manager(S), sh = shipOf(S, t);
    const A = E.normAtt(att);
    t.versions = t.versions || [];
    t.versions.forEach((v) => { if (v.status === 'pending') v.status = 'superseded'; });
    const v = { v: t.versions.length + 1, at: now, by: by || pname(S, t.personId), note: String(note || '').slice(0, 300), links: A.links, files: A.files, link: A.links[0] || '', status: 'pending' };
    t.versions.push(v);
    if (t.status === 'todo') t.status = 'accepted';
    t.acceptedAt = t.acceptedAt || now; t.submittedAt = now;
    S.approvals.forEach((a) => { if (a.kind === 'review' && a.taskId === t.id && a.status === 'pending') { a.status = 'done'; a.doneBy = 'có bản mới'; } });
    const a = { id: U.uid(), kind: 'review', taskId: t.id, v: v.v, status: 'pending', at: now, title: 'Duyệt ' + E.outputName(t) + ' bản ' + v.v + ' · ' + t.code + (sh ? ' lô ' + sh.code : '') + ' (' + v.by + ' nộp)', detail: t.title + (v.note ? '\nGhi chú: ' + v.note : '') + attText(v) };
    S.approvals.push(a);
    hist(S, t, 'Nộp ' + E.outputName(t) + ' bản ' + v.v + ' (' + v.by + '), chờ duyệt');
    E.log(S, 'submit', v.by + ' nộp ' + E.outputName(t) + ' bản ' + v.v + ' cho ' + t.code + ', chờ trưởng nhóm duyệt');
    if (mgr) E.dm(S, mgr.id, v.by + ' nộp ' + E.outputName(t) + ' bản ' + v.v + ' cho ' + t.code + ' · ' + t.title + (v.note ? '\nGhi chú: ' + v.note : '') + attText(v) + '\nNhắn "duyệt ' + t.code + '" nếu đúng, hoặc "trả ' + t.code + ' <lý do>" để người làm sửa.', 'review-ask:' + t.id + ':' + v.v);
    (S.__subm = S.__subm || []).push(t.id);
    return v;
  };
  E.reviewOutput = (S, t, ok, by, reason) => {
    const v = (t.versions || []).filter((x) => x.status === 'pending').pop();
    if (!v) return { error: t.code + ' chưa có bản nộp nào đang chờ duyệt' };
    const now = E.clock(S);
    v.status = ok ? 'approved' : 'returned'; v.reviewedBy = by; v.reviewedAt = now; if (!ok) v.reason = String(reason || 'chưa ghi lý do').slice(0, 300);
    S.approvals.forEach((a) => { if (a.kind === 'review' && a.taskId === t.id && a.status === 'pending') { a.status = ok ? 'done' : 'rejected'; a.doneBy = by; } });
    if (ok) { t.reviewed = true; hist(S, t, 'Duyệt bản ' + v.v + ' (' + by + ')'); E.setDone(S, t, by, 'duyệt bản ' + v.v, true); return { ok: true, v: v.v }; }
    t.rejects = (t.rejects || 0) + 1;
    hist(S, t, 'Trả lại bản ' + v.v + ' (' + by + '): ' + v.reason);
    E.dm(S, t.personId, 'Bản ' + v.v + ' của ' + t.code + ' · ' + t.title + ' bị trả lại: ' + v.reason + '\nSửa xong nhắn "xong ' + t.code + '" để nộp bản ' + (v.v + 1) + '. Hạn vẫn là ' + U.when(t.due) + '.', 'review-ret:' + t.id + ':' + v.v);
    E.log(S, 'review', by + ' trả lại bản ' + v.v + ' của ' + t.code + ': ' + v.reason);
    if (t.rejects >= 2) { const m = E.manager(S); if (m) E.dm(S, m.id, t.code + ' đã bị trả lại ' + t.rejects + ' lần. Nên gọi trực tiếp ' + pname(S, t.personId) + ' để gỡ, hoặc giao người kèm.', 'review-2:' + t.id + ':' + t.rejects); }
    return { ok: true, returned: v.v };
  };
  const origSetDone = E.setDone;
  E.setDone = (S, t, by, via, force) => {
    if (!force && via !== 'mô phỏng' && E.needsReview(t) && !isMgrName(S, by)) {
      if (!E.hasAtt(S.__att)) { S.__needFile = t.id; return 'need-file'; }
      E.submitOutput(S, t, by, S.__attNote || '', S.__att); return 'submitted';
    }
    return origSetDone(S, t, by, via);
  };
  const origResolve = E.resolveApproval;
  E.resolveApproval = (S, id, ok, by, extra) => {
    const a = S.approvals.find((x) => x.id === id);
    if (a && a.status === 'pending' && a.kind === 'review') { const t = S.tasks.find((x) => x.id === a.taskId); if (!t) return { error: 'Không thấy việc' }; return E.reviewOutput(S, t, ok, by, (extra && extra.text) || (extra && extra.reason)); }
    if (a && a.status === 'pending' && a.kind === 'cost') { const c = (S.costs || []).find((x) => x.id === a.costId); a.status = ok ? 'done' : 'rejected'; a.doneBy = by; if (c) { c.status = ok ? 'approved' : 'rejected'; c.decidedBy = by; c.decidedAt = E.clock(S); E.log(S, 'cost', by + (ok ? ' duyệt' : ' không duyệt') + ' chi phí ' + U.money(c.amount) + ' lô ' + ((S.shipments.find((s) => s.id === c.shipmentId) || {}).code || '')); } return { ok: true }; }
    if (a && a.status === 'pending' && a.kind === 'note') { a.status = ok ? 'done' : 'rejected'; a.doneBy = by; E.log(S, 'approve', by + (ok ? ' duyệt ' : ' bỏ ') + a.title); return { ok: true }; }
    return origResolve(S, id, ok, by, extra);
  };

  // ---------- 2. Thời gian dư: hạn chót - bây giờ - số giờ còn cần làm ----------
  E.remainMs = (t) => Math.round((t.effort || 30) * (1 - (t.progress || 0) / 100)) * 60000;
  E.slackMs = (S, t) => (t.due || 0) - E.clock(S) - E.remainMs(t);
  E.bySlack = (S, list) => list.slice().sort((a, b) => E.slackMs(S, a) - E.slackMs(S, b));
  E.planText = (S, p) => {
    const l = E.bySlack(S, S.tasks.filter((t) => t.personId === p.id && OPEN.includes(t.status) && t.status !== 'waiting'));
    if (!l.length) return '';
    return 'Kế hoạch hôm nay của ' + p.name + ', xếp theo thời gian dư (làm việc ít dư nhất trước):\n' + l.slice(0, 8).map((t, i) => { const s = E.slackMs(S, t); return (i + 1) + '. ' + t.code + ' · ' + t.title + ' · ' + (s < 0 ? 'đã thiếu ' + U.dur(-s).replace(/^còn /, '') : 'dư ' + U.dur(s).replace(/^còn /, '')) + (t.status === 'blocked' ? ' · đang vướng' : '') + (t.versions && t.versions.some((v) => v.status === 'pending') ? ' · đã nộp, chờ duyệt' : ''); }).join('\n');
  };

  // ---------- 3. Chi phí ngoài báo giá ----------
  U.money = U.money || ((n) => (Math.round(+n || 0)).toLocaleString('vi-VN') + 'đ');
  U.parseMoney = (s) => {
    const t = U.norm(s).replace(/,/g, '.');
    let m = t.match(/(\d+(?:\.\d+)?)\s*(tr|trieu|m)\b/); if (m) return Math.round(parseFloat(m[1]) * 1e6);
    m = t.match(/(\d+(?:\.\d+)?)\s*(k|nghin|ngan)\b/); if (m) return Math.round(parseFloat(m[1]) * 1e3);
    m = t.match(/(\d{1,3}(?:\.\d{3})+|\d{4,})\s*(d|vnd|dong)?/); if (m) return +m[1].replace(/\./g, '');
    m = t.match(/(\d+(?:\.\d+)?)\s*(usd|\$)/); if (m) return Math.round(parseFloat(m[1]) * 25000);
    return 0;
  };
  E.addCost = (S, { shipmentId, amount, desc, by, customerOk }) => {
    const sh = S.shipments.find((x) => x.id === shipmentId) || S.shipments[S.shipments.length - 1];
    if (!sh) return { error: 'Chưa có lô nào để ghi chi phí' };
    amount = Math.round(+amount || 0); if (amount <= 0) return { error: 'Số tiền không hợp lệ' };
    S.costs = S.costs || [];
    const c = { id: U.uid(), shipmentId: sh.id, amount, desc: String(desc || 'chi phí phát sinh').slice(0, 200), by: by || '', at: E.clock(S), status: customerOk ? 'approved' : 'pending' };
    S.costs.push(c);
    sh.timeline.push({ at: c.at, text: 'Ghi chi phí ngoài báo giá ' + U.money(amount) + ': ' + c.desc + ' (' + c.by + ')' });
    E.log(S, 'cost', (by || 'Nhịp') + ' ghi chi phí ' + U.money(amount) + ' lô ' + sh.code + ': ' + c.desc);
    if (!customerOk) {
      S.approvals.push({ id: U.uid(), kind: 'cost', costId: c.id, status: 'pending', at: c.at, title: 'Chi phí ngoài báo giá lô ' + sh.code + ': ' + U.money(amount), detail: c.desc + ' (' + c.by + ' báo). Khách đã đồng ý trả chưa? Duyệt nghĩa là đã có xác nhận của khách, Nhịp cộng vào debit note.' });
      const sales = S.tasks.find((t) => t.shipmentId === sh.id && t.role === 'sales'); const mgr = E.manager(S);
      const msg = 'Lô ' + sh.code + ' phát sinh ' + U.money(amount) + ' ngoài báo giá: ' + c.desc + ' (' + (by || '?') + ' báo).\nCần xin khách xác nhận trước khi chi tiếp, rồi nhắn "duyệt" hoặc duyệt trên trang Nhịp.';
      if (sales) E.dm(S, sales.personId, msg, 'cost-sales:' + c.id);
      if (mgr && (!sales || sales.personId !== mgr.id)) E.dm(S, mgr.id, msg, 'cost-mgr:' + c.id);
    }
    return { ok: true, cost: c, code: sh.code };
  };
  E.shipMoney = (S, sh) => { const l = (S.costs || []).filter((c) => c.shipmentId === sh.id); return { list: l, approved: l.filter((c) => c.status === 'approved').reduce((a, c) => a + c.amount, 0), pending: l.filter((c) => c.status === 'pending').reduce((a, c) => a + c.amount, 0) }; };

  // ---------- 4. Đóng lô 3 mức ----------
  E.CLOSE = { ops: 'Xong vận hành', fin: 'Xong tài chính', lock: 'Khoá lô' };
  E.closeCheck = (S, sh, level) => {
    const ts = S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled');
    const miss = [];
    const c = sh.close || {};
    if (level === 'ops') { const open = ts.filter((t) => t.role !== 'acct' && (t.key || t.guide) !== 'invoice' && t.status !== 'done'); if (open.length) miss.push('còn ' + open.length + ' việc vận hành chưa xong (' + open.slice(0, 4).map((t) => t.code).join(', ') + ')'); }
    if (level === 'fin') { const inv = ts.filter((t) => ((t.key || t.guide) === 'invoice' || t.role === 'acct') && t.status !== 'done'); if (inv.length) miss.push('debit note chưa được duyệt'); const m = E.shipMoney(S, sh); if (m.pending) miss.push('còn ' + U.money(m.pending) + ' chi phí chờ khách duyệt'); }
    if (level === 'lock') { if (!c.ops) miss.push('chưa xong vận hành'); if (!c.fin) miss.push('chưa xong tài chính'); const inc = (S.incidents || []).filter((i) => i.shipmentId === sh.id && i.status !== 'closed'); if (inc.length) miss.push('còn sự cố ' + inc.map((i) => i.code).join(', ') + ' chưa đóng'); }
    return miss;
  };
  E.closeShipment = (S, shipmentId, level, by) => {
    const sh = S.shipments.find((x) => x.id === shipmentId); if (!sh) return { error: 'Không thấy lô' };
    if (!E.CLOSE[level]) return { error: 'Mức đóng lô không hợp lệ' };
    const miss = E.closeCheck(S, sh, level);
    if (miss.length) return { error: 'Chưa thể "' + E.CLOSE[level] + '" cho lô ' + sh.code + ': ' + miss.join('; ') };
    sh.close = sh.close || {}; sh.close[level] = { at: E.clock(S), by: by || '' };
    sh.timeline.push({ at: E.clock(S), text: E.CLOSE[level] + ' (' + (by || '') + ')' });
    E.log(S, 'close', (by || '') + ' xác nhận ' + E.CLOSE[level].toLowerCase() + ' lô ' + sh.code);
    return { ok: true };
  };

  // ---------- 5. Sự cố nặng và thời hạn pháp lý ----------
  const LEGAL = 'Thời hạn: báo hư hỏng không thấy từ bên ngoài cho hãng tàu trong 3 ngày từ ngày nhận hàng (BLHH 2015, Đ.174); khiếu nại công ty logistics trong 14 ngày (LTM 2005, Đ.237); khởi kiện hãng tàu trong 1 năm (BLHH 2015, Đ.169). Vận đơn có thể chọn luật khác, đọc điều khoản vận đơn.';
  const SEVERE = {
    overboard: { label: 'Container rơi xuống biển', sev: 'rất cao', re: /(rơi xuống biển|rơi khỏi tàu|lost overboard|mất cont trên biển|overboard)/, steps: [
      { role: 'sales', title: 'Xác minh với hãng tàu: số cont của lô có trong danh sách mất không, ghi nguồn tin và giờ', offH: 1, effort: 30, know: ['Không báo khách "mất hàng" chỉ dựa vào tin báo chí'] },
      { role: 'manager', title: 'Chỉ định một người phụ trách sự cố, dừng các nhắc giao hàng của lô', offH: 2, effort: 20, know: ['Một người nắm toàn bộ thông tin từ lúc nhận tin đến lúc đóng hồ sơ'] },
      { role: 'sales', title: 'Soạn báo khách: điều đã biết, điều chưa biết, giờ cập nhật tiếp; nhắc khách báo bảo hiểm hàng hoá', offH: 4, effort: 30, know: ['Trưởng nhóm duyệt nội dung trước khi gửi'] },
      { role: 'docs', title: 'Gửi thông báo tổn thất bằng văn bản cho hãng tàu, báo bảo hiểm trách nhiệm của công ty', offH: 24, effort: 60, know: [LEGAL] },
      { role: 'sales', title: 'So sánh phương án: gửi lô thay, đổi tuyến, đi hàng không; khách chốt bằng văn bản', offH: 72, effort: 60, know: ['Lô thay thế có mã riêng, nối với lô cũ'] },
      { role: 'docs', title: 'Gom hồ sơ khiếu nại: B/L, booking, invoice, packing list, ảnh, xác nhận mất hàng, thư thông báo', offH: 24 * 7, effort: 120, know: [LEGAL] }
    ] },
    fire: { label: 'Cháy tàu hoặc cháy container', sev: 'rất cao', re: /(cháy tàu|cháy cont|cháy container|hoả hoạn|hỏa hoạn|fire on board)/, steps: [
      { role: 'sales', title: 'Hỏi hãng tàu: cont của lô bị cháy, dính nước chữa cháy hay chỉ bị giữ lại', offH: 1, effort: 30, know: ['Ghi giờ và nguồn tin'] },
      { role: 'manager', title: 'Chỉ định người phụ trách sự cố, dừng nhắc tự động của lô', offH: 2, effort: 20, know: [] },
      { role: 'docs', title: 'Kiểm tra lại khai báo hàng nguy hiểm của lô, gửi thông báo tổn thất cho hãng tàu', offH: 24, effort: 60, know: [LEGAL] },
      { role: 'ops', title: 'Yêu cầu giám định trước khi mở và nhận hàng', offH: 48, effort: 40, know: ['Nhận hàng rồi mới phát hiện ám khói, ướt thì khó đòi bồi thường'] }
    ] },
    general_average: { label: 'Tổn thất chung (General Average)', sev: 'rất cao', re: /(tổn thất chung|general average|\bga\b|mắc cạn)/, steps: [
      { role: 'docs', title: 'Chuyển thư của bên phân bổ tổn thất (adjuster) cho chủ hàng thật sự', offH: 4, effort: 30, know: ['Hàng còn nguyên vẫn có thể phải đóng góp'] },
      { role: 'sales', title: 'Báo khách: hàng chưa được trả cho đến khi bảo lãnh được chấp nhận; hỏi khách có bảo hiểm không', offH: 8, effort: 30, know: ['Có bảo hiểm: hãng bảo hiểm cấp bảo lãnh. Không có: bảo lãnh ngân hàng hoặc đặt cọc'] },
      { role: 'manager', title: 'Báo bảo hiểm trách nhiệm của công ty, lưu mọi thư từ; không tự ký cam kết thay chủ hàng', offH: 24, effort: 30, know: ['Forwarder không tự ký bảo lãnh'] },
      { role: 'docs', title: 'Theo dõi bảo lãnh của từng chủ hàng (hàng LCL)', offH: 24 * 7, effort: 60, know: ['Thiếu một người có thể giữ cả container'] }
    ] },
    theft: { label: 'Mất cắp hoặc xe gặp tai nạn', sev: 'rất cao', re: /(mất cắp|trộm|cướp|tai nạn xe|xe bị tai nạn|lật xe)/, steps: [
      { role: 'ops', title: 'Hỏi an toàn tài xế trước, gọi cứu hộ, báo công an, giữ hiện trường và ảnh số chì', offH: 1, effort: 40, know: ['An toàn của người luôn đi trước mọi việc khác'] },
      { role: 'manager', title: 'Chỉ định người phụ trách sự cố, báo bảo hiểm trách nhiệm', offH: 2, effort: 20, know: [] },
      { role: 'sales', title: 'Báo khách điều đã biết và giờ cập nhật tiếp', offH: 4, effort: 20, know: ['Trưởng nhóm duyệt trước khi gửi'] },
      { role: 'docs', title: 'Lập biên bản, gom hồ sơ khiếu nại', offH: 24, effort: 60, know: [LEGAL] }
    ] },
    misdelivery: { label: 'Giao nhầm người hoặc mất vận đơn gốc', sev: 'rất cao', re: /(giao nhầm|thả nhầm|mất vận đơn|mất b\/l|mất bill|release nhầm)/, steps: [
      { role: 'ops', title: 'Yêu cầu dừng giao hàng ngay, xác định ai đang giữ hàng và ai giữ vận đơn', offH: 1, effort: 30, know: ['Không giao khi chưa có vận đơn gốc, telex release hoặc lệnh hợp lệ'] },
      { role: 'manager', title: 'Báo bảo hiểm trách nhiệm và luật sư', offH: 4, effort: 30, know: ['Forwarder có thể phải đền giá trị lô hàng'] },
      { role: 'docs', title: 'Đối chiếu người nhận với chứng từ, gom bằng chứng', offH: 24, effort: 60, know: [LEGAL] }
    ] }
  };
  Object.keys(SEVERE).forEach((k) => { if (!SOP.INCIDENTS[k]) SOP.INCIDENTS[k] = SEVERE[k]; });
  const origDetect = SOP.detectIncident;
  SOP.detectIncident = (text) => { const t = String(text || '').toLowerCase(); for (const k of Object.keys(SEVERE)) if (SEVERE[k].re.test(t)) return k; return origDetect(text); };
  if (E.IMPACT) { E.IMPACT.overboard = E.IMPACT.overboard || { anchors: ['etd'], h: 24 * 7, why: 'Phải gửi lô thay thế' }; }

  // Nộp output phải có tệp hoặc link để người duyệt mở ra kiểm tra
  const needFileText = (S, t) => { const p = S.people.find((x) => x.id === t.personId); const link = E.__meLink && p ? E.__meLink(S, p) : ''; return E.outputName(t) + ' của ' + t.code + ' cần nộp kèm file để trưởng nhóm mở ra kiểm tra, Nhịp chưa ghi nhận bản nộp.\n- Tải file lên (PDF, ảnh, Excel, Word, nhiều file một lần) ở trang việc riêng' + (link ? ': ' + link : ' (nhắn "link" để lấy)') + '\n- Hoặc nhắn: nộp ' + t.code + ' <link Google Drive>'; };
  E.needFileText = needFileText;
  // ---------- 6. Tin nhắn: "trả NH-x lý do", "nộp NH-x", báo chi phí ----------
  const origText = E.handleText;
  E.handleText = (S, args) => {
    const raw = String(args.text || '').trim();
    const actor = args.chatId ? S.people.find((p) => p.chatId === args.chatId) : ((args.fromId && S.people.find((p) => p.groupUid === args.fromId)) || E.findPerson(S, args.fromName));
    const n = U.norm(raw);
    const codeOf = (s) => { const m = s.match(/\bNH-?(\d{1,4})\b/i); return m ? 'NH-' + m[1].padStart(3, '0') : null; };
    if (actor && E.manager(S) && actor.id === E.manager(S).id) {
      const m = raw.match(/^(?:trả|tra|trả lại|tra lai|không duyệt|khong duyet)\s+(NH-?\d{1,4})\s*[:,-]?\s*(.*)$/i);
      if (m) { const t = S.tasks.find((x) => x.code === codeOf(m[1])); if (!t) return { reply: 'Không thấy việc ' + m[1] + '.' }; const r = E.reviewOutput(S, t, false, actor.name, m[2] || ''); return { reply: r.error || 'Đã trả lại bản ' + r.returned + ' của ' + t.code + ' cho ' + pname(S, t.personId) + ' kèm lý do.' }; }
      const d = raw.match(/^(?:duyệt|duyet)\s+(NH-?\d{1,4})\b/i);
      if (d) { const t = S.tasks.find((x) => x.code === codeOf(d[1])); if (t && (t.versions || []).some((v) => v.status === 'pending')) { const r = E.reviewOutput(S, t, true, actor.name); return { reply: r.error || 'Đã duyệt bản ' + r.v + ' của ' + t.code + '. Nhịp chuyển bước tiếp theo.' }; } }
    }
    if (actor && /^(?:nộp|nop)\s+(NH-?\d{1,4})/i.test(raw)) {
      const t = S.tasks.find((x) => x.code === codeOf(raw));
      if (t && OPEN.includes(t.status) && (t.personId === actor.id || (E.manager(S) || {}).id === actor.id)) {
        if (E.needsReview(t)) {
          const links = E.urlsIn(raw), note = raw.replace(/^(?:nộp|nop)\s+NH-?\d{1,4}\s*/i, '').replace(/https?:\/\/\S+/g, '').trim();
          if (!links.length) return { reply: needFileText(S, t) };
          const v = E.submitOutput(S, t, actor.name, note, { links }); S.__subm = [];
          return { reply: 'Đã nhận ' + E.outputName(t) + ' bản ' + v.v + ' cho ' + t.code + ' (' + links.length + ' link). Nhịp đã gửi trưởng nhóm duyệt; bản cũ (nếu có) hết hiệu lực.' };
        }
      }
    }
    if (actor && /(chi phí|chi phi|phát sinh|phat sinh|phí|tốn|đóng tiền|trả tiền|biên lai|bien lai)/i.test(raw) && U.parseMoney(raw) > 0 && /(lô|lo|HCM|HPH|[A-Z]{2,4}-\d{3,5}|phí|phi|chi)/i.test(raw) && !/^(xong|nhận|nhan|vướng|vuong)\b/i.test(n)) {
      const code = (raw.match(/\b([A-Z]{2,4}-\d{3,5})\b/i) || [])[1];
      const sh = code ? S.shipments.find((x) => U.norm(x.code) === U.norm(code)) : (S.tasks.filter((t) => t.personId === actor.id && OPEN.includes(t.status)).map((t) => shipOf(S, t)).find(Boolean) || null);
      if (sh) { const r = E.addCost(S, { shipmentId: sh.id, amount: U.parseMoney(raw), desc: raw, by: actor.name }); return { reply: r.error || 'Đã ghi ' + U.money(r.cost.amount) + ' chi phí phát sinh vào lô ' + sh.code + '. Nhịp đã báo Sales và trưởng nhóm xin khách xác nhận trước khi chi tiếp. Giữ biên lai để đính kèm debit note.' }; }
    }
    // Tin trò chuyện tự do (hỏi cách xử lý, nhờ việc, tình huống phát sinh): để agent đọc hiểu, không ép vào khuôn lệnh.
    // Lệnh ngắn, booking, sự cố, xin nghỉ, dời cut-off vẫn đi qua quy tắc cho nhanh và chắc.
    if (actor && args.channel !== 'agent' && args.channel !== 'mô phỏng' && !(S.pending && S.pending[args.chatId || actor.id])) {
      const r = N.P.parseReply(raw);
      const cmdLike = ['done', 'blocked', 'progress', 'extend', 'accept', 'register'].includes(r.intent) || r.approveWord || /^(xong|nhận|nhan|vướng|vuong|gia hạn|gia han|nộp|nop|duyệt|duyet|trả|tra|giao|chuyển|huỷ|hủy|huy|dời|doi|việc|viec|đăng ký|dang ky)\b/i.test(raw);
      const special = SOP.detectIncident(raw) || /(nghỉ|nghi phep|ốm|vắng|vang mat|cut-?off|báo cáo tuần|bao cao tuan)/i.test(raw) || (N.P.extractShipment(raw, E.clock(S)) || {}).isShipment;
      const chatty = raw.length >= 28 || /\?/.test(raw) || /\b(sao|the nao|nen|giup|lam gi|hoi|tai sao|vi sao|co nen|duoc khong|bao gio|khi nao|xu ly|tu van|goi y)\b/.test(n);
      if (!cmdLike && !special && (chatty || raw.split(/\s+/).length >= 2)) return { followup: { type: 'ask', text: raw, chatId: args.chatId, asker: actor.name } };
    }
    S.__subm = []; S.__att = { links: E.urlsIn(raw) }; S.__attNote = raw.replace(/https?:\/\/\S+/g, '').replace(/^(xong|nộp|nop)\s+NH-?\d{1,4}\s*/i, '').trim(); delete S.__needFile;
    const out = origText(S, args) || {};
    delete S.__att; delete S.__attNote;
    if (S.__needFile) { const t = S.tasks.find((x) => x.id === S.__needFile); delete S.__needFile; if (t) out.reply = needFileText(S, t); }
    if (S.__subm && S.__subm.length && out.reply) {
      const t = S.tasks.find((x) => x.id === S.__subm[S.__subm.length - 1]);
      if (t) { const v = t.versions[t.versions.length - 1]; out.reply = 'Đã nhận ' + E.outputName(t) + ' bản ' + v.v + ' cho ' + t.code + ' · ' + t.title + '. Việc này cần trưởng nhóm duyệt trước khi chuyển bước; Nhịp đã gửi duyệt và sẽ báo lại kết quả.'; }
    }
    delete S.__subm;
    if (out.reply && /^Nhịp chưa hiểu tin này/.test(out.reply)) return { followup: { type: 'ask', text: raw, chatId: args.chatId, asker: actor ? actor.name : '' } };
    return out;
  };

  // ---------- 7. Chủ động: dự báo trễ, kế hoạch buổi sáng, nhắc duyệt ----------
  const origTick = E.tick;
  E.tick = (S) => {
    const r = origTick(S);
    const now = E.clock(S), d = new Date(now), hour = d.getHours(), day = E.ymd ? E.ymd(now) : d.toDateString();
    S.flow = S.flow || { brief: {}, proj: {}, revNag: {} };
    // kế hoạch buổi sáng 8 giờ, mỗi người một lần mỗi ngày
    if (hour >= 8 && hour < 11 && d.getDay() !== 0) S.people.forEach((p) => { if (S.flow.brief[p.id] === day) return; const txt = E.planText(S, p); if (!txt) return; S.flow.brief[p.id] = day; E.dm(S, p.id, 'Chào buổi sáng. ' + txt + '\nXong việc nào nhắn "xong NH-..."; vướng thì nhắn "vướng NH-... lý do".', 'brief:' + p.id + ':' + day); });
    // dự báo trễ: báo ngay khi một lô chuyển sang "Dự báo trễ", kèm việc đang chặn và gợi ý
    if (E.projectShipment) S.shipments.forEach((sh) => {
      if (!S.tasks.some((t) => t.shipmentId === sh.id && OPEN.includes(t.status))) return;
      let pr; try { pr = E.projectShipment(S, sh); } catch (e) { return; }
      const late = pr.anchors.filter((a) => !a.done && a.status === 'trễ');
      const sig = late.map((a) => a.k).join(',');
      if (!late.length) { S.flow.proj[sh.id] = ''; return; }
      if (S.flow.proj[sh.id] === sig) return;
      S.flow.proj[sh.id] = sig;
      const blockers = S.tasks.filter((t) => t.shipmentId === sh.id && OPEN.includes(t.status) && late.some((a) => t.anchor === a.k)).slice(0, 4);
      const mgr = E.manager(S);
      const tips = blockers.map((t) => { const owner = S.people.find((p) => p.id === t.personId); const b = E.backupFor && owner ? E.backupFor(S, owner) : null; return '- ' + t.code + ' ' + t.title + ' (' + pname(S, t.personId) + ')' + (t.status === 'blocked' ? ': đang vướng ' + (t.blockReason || '') : '') + (b && b.id !== t.personId ? '. Có thể nhờ ' + b.name + ' làm cùng' : ''); }).join('\n');
      const msg = 'DỰ BÁO TRỄ lô ' + sh.code + ': ' + late.map((a) => a.label + ' thiếu ' + U.dur(-a.slack).replace(/^(còn|quá) /, '')).join(', ') + '.\nViệc đang quyết định mốc này:\n' + tips + '\nGợi ý: nhắn "giao NH-... cho <tên>" để chia bớt, hoặc hỏi hãng tàu gia hạn ngay từ bây giờ.';
      if (mgr) E.dm(S, mgr.id, msg, 'proj:' + sh.id + ':' + sig + ':' + Math.floor(now / (6 * H)));
      [...new Set(blockers.map((t) => t.personId))].forEach((pid) => { if (mgr && pid === mgr.id) return; E.dm(S, pid, 'Lô ' + sh.code + ' đang được dự báo trễ ' + late.map((a) => a.label).join(', ') + '. Việc của bạn nên làm ngay: ' + blockers.filter((t) => t.personId === pid).map((t) => t.code).join(', ') + '. Cần hỗ trợ thì nhắn "vướng NH-... lý do".', 'proj-p:' + sh.id + ':' + pid + ':' + sig); });
      E.log(S, 'forecast', 'Dự báo trễ lô ' + sh.code + ' (' + late.map((a) => a.label).join(', ') + '), đã báo trưởng nhóm và người phụ trách');
    });
    // Ngưỡng báo theo vai trò (tài liệu quy trình): SI/VGM còn 24 giờ chưa nộp báo người làm, còn 6 giờ báo trưởng nhóm
    const mgr0 = E.manager(S);
    S.tasks.filter((t) => ['si', 'vgm'].includes(t.anchor) && OPEN.includes(t.status) && t.status !== 'waiting').forEach((t) => {
      const sh = shipOf(S, t); const cut = sh && sh.cutoffs && sh.cutoffs[t.anchor]; if (!cut) return;
      const left = cut - now, lab = t.anchor === 'si' ? 'cut-off SI' : 'cut-off VGM';
      const sub = (t.versions || []).some((v) => v.status === 'pending');
      if (left <= 24 * H && left > 6 * H && !S.flow.revNag['24:' + t.id] && !sub) { S.flow.revNag['24:' + t.id] = 1; E.dm(S, t.personId, 'Còn ' + U.dur(left).replace(/^còn /, '') + ' tới ' + lab + ' lô ' + sh.code + ' mà ' + t.code + ' · ' + t.title + ' chưa nộp. Bạn đang thiếu gì, đang chờ ai? Nhắn "vướng ' + t.code + ' <lý do>" để Nhịp báo đúng người.', 'th24:' + t.id); }
      if (left <= 6 * H && left > 0 && !S.flow.revNag['6:' + t.id] && mgr0 && mgr0.id !== t.personId) { S.flow.revNag['6:' + t.id] = 1; E.dm(S, mgr0.id, 'Cảnh báo: còn ' + U.dur(left).replace(/^còn /, '') + ' tới ' + lab + ' lô ' + sh.code + ', ' + t.code + ' (' + pname(S, t.personId) + ') ' + (sub ? 'đã nộp, đang chờ bạn duyệt.' : 'chưa nộp.') + ' Cần hỏi hãng tàu gia hạn hoặc chia người làm cùng không?', 'th6:' + t.id); E.log(S, 'forecast', 'Còn dưới 6 giờ tới ' + lab + ' lô ' + sh.code + ', đã báo trưởng nhóm'); }
    });
    // Còn 2 ngày miễn phí lưu cont: hỏi OPS khi nào hạ bãi (engine tự báo thêm khi còn 1 ngày)
    S.shipments.forEach((sh) => {
      if (!sh.emptyOut || sh.gateIn) return;
      const end = sh.emptyOut + (S.settings.detFreeDays || 5) * 24 * H;
      if (end - now <= 48 * H && end - now > 24 * H && !S.flow.revNag['det2d:' + sh.id]) {
        S.flow.revNag['det2d:' + sh.id] = 1;
        const op = S.tasks.find((t) => t.shipmentId === sh.id && t.role === 'ops');
        if (op) E.dm(S, op.personId, 'Lô ' + sh.code + ' còn khoảng 2 ngày miễn phí lưu cont (hết ' + U.when(end) + '). Khi nào hạ bãi được? Nhắn lại để Nhịp ghi vào lô.', 'det2d:' + sh.id);
        E.log(S, 'forecast', 'Còn 2 ngày miễn phí DET lô ' + sh.code + ', đã hỏi OPS lịch hạ bãi');
      }
    });
    // bản nộp chờ duyệt quá 2 giờ: nhắc trưởng nhóm một lần
    S.approvals.filter((a) => a.kind === 'review' && a.status === 'pending' && now - a.at > 2 * H && !S.flow.revNag[a.id]).forEach((a) => { S.flow.revNag[a.id] = 1; const m = E.manager(S); if (m) E.dm(S, m.id, 'Bản nộp đang chờ bạn duyệt hơn 2 giờ: ' + a.title + '. Người làm chưa thể chuyển bước.', 'rev-nag:' + a.id); });
    return r;
  };
})();

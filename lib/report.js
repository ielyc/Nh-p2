// Báo cáo tuần cho trưởng nhóm: tổng quan, khối lượng theo giờ công, điểm quy đổi thang 10, rủi ro tuần tới.
// Chỉ đọc trạng thái S và xếp email vào hàng đợi (qua E.dm), không gọi mạng.
self.N = self.N || {};
(() => {
  const U = N.U, SOP = N.SOP, E = N.E;
  const H = 3600e3, DAY = 24 * H;
  const OPEN = ['waiting', 'todo', 'accepted', 'blocked'];
  const esc = U.esc;
  const pct = (x) => (x == null ? '—' : Math.round(x * 100) + '%');
  const hrs = (m) => (m / 60).toFixed(1).replace('.', ',') + ' giờ';

  // Điểm 0..1 đổi sang thang 10 và xếp loại
  E.scale10 = (score) => (score == null ? null : Math.round(score * 100) / 10);
  E.grade = (s10) => (s10 == null ? { g: '—', t: 'Chưa đủ 3 việc để chấm', c: '#6f7b90' } : s10 >= 8.5 ? { g: 'A', t: 'Xuất sắc', c: '#0f6b46' } : s10 >= 7 ? { g: 'B', t: 'Tốt', c: '#2c5aa0' } : s10 >= 5.5 ? { g: 'C', t: 'Đạt', c: '#9a5b06' } : { g: 'D', t: 'Cần hỗ trợ', c: '#a3192b' });

  E.weekKey = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const y = new Date(d.getFullYear(), 0, 4); return d.getFullYear() + '-T' + (1 + Math.round(((d - y) / DAY - 3 + ((y.getDay() + 6) % 7)) / 7)); };
  E.weeklyDue = (S) => { const now = E.clock(S), st = S.settings, d = new Date(now); return S.tasks.length > 0 && st.weeklyDay != null && d.getDay() === +st.weeklyDay && d.getHours() >= +st.weeklyHour && S.lastWeekly !== E.weekKey(now); };

  E.weeklyData = (S, days = 7) => {
    const now = E.clock(S), from = now - days * DAY;
    const tasks = S.tasks.filter((t) => t.status !== 'cancelled');
    const done = tasks.filter((t) => t.status === 'done' && t.doneAt >= from);
    const open = tasks.filter((t) => OPEN.includes(t.status));
    const overdue = open.filter((t) => t.due < now);
    const ratedAll = done.filter(E.fairDone), onTime = ratedAll.filter((t) => t.doneAt <= t.due).length;
    const per = S.people.map((p) => {
      const d = done.filter((t) => t.personId === p.id), o = open.filter((t) => t.personId === p.id);
      const rated = d.filter(E.fairDone), ot = rated.filter((t) => t.doneAt <= t.due).length, early = rated.filter((t) => t.due - t.doneAt >= H).length;
      const acc = tasks.filter((t) => t.personId === p.id && t.acceptedAt && t.acceptedAt >= from).map((t) => (t.acceptedAt - (t.readyAt || t.createdAt)) / 60e3).filter((x) => x >= 0);
      const avgAcc = acc.length ? acc.reduce((a, b) => a + b, 0) / acc.length : null;
      const lateOpen = o.filter((t) => t.due < now).length;
      const parts = rated.length < E.MIN_SAMPLE ? [] : [[ot / rated.length, 0.6], [early / rated.length, 0.2], [avgAcc == null ? null : Math.max(0, Math.min(1, 1 - avgAcc / 240)), 0.2]].filter((x) => x[0] != null);
      const w = parts.reduce((a, x) => a + x[1], 0);
      let score = w ? parts.reduce((a, x) => a + x[0] * x[1], 0) / w : null;
      if (score != null && lateOpen) score = Math.max(0, score - 0.1 * lateOpen);
      const s10 = E.scale10(score);
      return { id: p.id, name: p.name, role: p.role, away: !!p.away, done: d.length, rated: rated.length, onTime: ot, early, avgAcc, lateOpen, doneMin: d.reduce((a, t) => a + (t.effort || 30), 0), openMin: o.reduce((a, t) => a + (t.effort || 30), 0), open: o.length, score, s10, grade: E.grade(s10) };
    });
    const scored = per.filter((x) => x.s10 != null);
    const team10 = scored.length ? Math.round((scored.reduce((a, x) => a + x.s10, 0) / scored.length) * 10) / 10 : null;
    const incs = (S.incidents || []).filter((i) => i.at >= from);
    const closed = incs.filter((i) => i.closedAt);
    const avgClose = closed.length ? closed.reduce((a, i) => a + (i.closedAt - i.at), 0) / closed.length : null;
    const logN = (k) => S.log.filter((l) => l.at >= from && l.kind === k).length;
    const ships = S.shipments.filter((sh) => tasks.some((t) => t.shipmentId === sh.id && (t.createdAt >= from || t.doneAt >= from || OPEN.includes(t.status))));
    const shipRows = ships.map((sh) => { const ts = tasks.filter((t) => t.shipmentId === sh.id); const dn = ts.filter((t) => t.status === 'done').length; return { code: sh.code, customer: sh.customer || '', done: dn, total: ts.length, late: ts.filter((t) => OPEN.includes(t.status) && t.due < now).length, etd: sh.cutoffs.etd }; });
    // Rủi ro tuần tới
    const risks = [];
    overdue.slice(0, 6).forEach((t) => risks.push(t.code + ' của ' + (S.people.find((p) => p.id === t.personId) || {}).name + ' quá hạn ' + U.dur(now - t.due).replace('quá ', '') + ': ' + t.title));
    S.shipments.forEach((sh) => ['si', 'vgm'].forEach((k) => { const c = sh.cutoffs[k]; const d = sh.docs.find((x) => x.name === k.toUpperCase()); if (c && c > now && c - now < 3 * DAY && d && !d.done) risks.push('Lô ' + sh.code + ': cut-off ' + k.toUpperCase() + ' ' + U.when(c) + ', chưa có ' + d.name); }));
    Object.keys(SOP.ROLES).forEach((r) => { const ppl = S.people.filter((p) => p.role === r && !p.away); if (r !== 'manager' && ppl.length === 1 && open.some((t) => t.role === r)) risks.push('Vai trò ' + SOP.ROLES[r].label + ' chỉ có ' + ppl[0].name + '. Nếu vắng, việc dồn về trưởng nhóm. Nên chỉ định người dự phòng.'); });
    S.people.filter((p) => p.away).forEach((p) => risks.push(p.name + ' đang vắng, việc đã bàn giao cho ' + ((S.people.find((x) => x.id === p.away.backupId) || {}).name || 'người khác') + '.'));
    const loads = per.filter((x) => !x.away && x.role !== 'manager').sort((a, b) => b.openMin - a.openMin);
    const tips = [];
    if (loads.length > 1 && loads[0].openMin - loads[loads.length - 1].openMin >= 180) tips.push('Cân lại việc: ' + loads[0].name + ' đang giữ ' + hrs(loads[0].openMin) + ' công, ' + loads[loads.length - 1].name + ' chỉ ' + hrs(loads[loads.length - 1].openMin) + '.');
    per.filter((x) => x.grade.g === 'D').forEach((x) => tips.push('Hỏi ' + x.name + ' đang vướng gì: tỉ lệ đúng hạn ' + pct(x.rated ? x.onTime / x.rated : null) + (x.lateOpen ? ', ' + x.lateOpen + ' việc quá hạn' : '') + '.'));
    if (incs.length) tips.push('Có ' + incs.length + ' sự cố trong tuần. Xem lại nguyên nhân lặp lại (cùng kho, cùng nhà xe) để chặn từ đầu.');
    return { now, from, days, done: done.length, doneMin: done.reduce((a, t) => a + (t.effort || 30), 0), created: tasks.filter((t) => t.createdAt >= from).length, open: open.length, openMin: open.reduce((a, t) => a + (t.effort || 30), 0), overdue: overdue.length, onTimeRate: ratedAll.length ? onTime / ratedAll.length : null, per, team10, teamGrade: E.grade(team10), incs: incs.length, incClosed: closed.length, avgClose, reminders: logN('remind'), handoffs: logN('handoff'), escalations: logN('escalate'), ships: shipRows, risks, tips };
  };

  E.weeklyReport = (S, days = 7) => {
    const d = E.weeklyData(S, days), mgr = E.manager(S);
    const range = U.dm(d.from) + ' đến ' + U.dm(d.now) + '/' + new Date(d.now).getFullYear();
    const tile = (n, l, bg, fg) => '<td style="padding:4px"><div style="background:' + bg + ';border-radius:10px;padding:10px 12px"><div style="font-size:22px;font-weight:700;color:' + fg + '">' + n + '</div><div style="font-size:12px;color:#46536b">' + l + '</div></div></td>';
    const bar = (v, c) => '<div style="background:#e6e9ef;border-radius:99px;height:8px;width:120px"><div style="background:' + c + ';height:8px;border-radius:99px;width:' + Math.round((v || 0) * 10) + '%"></div></div>';
    const prow = d.per.map((x) => { const rc = SOP.COLORS[x.role] || '#46536b'; return '<tr style="background:' + rc + '12"><td style="padding:7px 8px;border-left:4px solid ' + rc + '"><b>' + esc(x.name) + '</b><br><span style="color:#6f7b90;font-size:12px">' + esc((SOP.ROLES[x.role] || {}).label || x.role) + (x.away ? ', đang vắng' : '') + '</span></td><td style="padding:7px 8px">' + hrs(x.doneMin) + '<br><span style="color:#6f7b90;font-size:12px">' + x.done + ' việc</span></td><td style="padding:7px 8px">' + hrs(x.openMin) + '<br><span style="color:#6f7b90;font-size:12px">' + x.open + ' việc' + (x.lateOpen ? ', <b style="color:#a3192b">' + x.lateOpen + ' quá hạn</b>' : '') + '</span></td><td style="padding:7px 8px">' + pct(x.rated ? x.onTime / x.rated : null) + '<br><span style="color:#6f7b90;font-size:12px">' + x.early + ' trả sớm</span></td><td style="padding:7px 8px">' + (x.s10 == null ? '—' : '<b style="font-size:16px;color:' + x.grade.c + '">' + String(x.s10).replace('.', ',') + '</b>/10') + bar(x.s10, x.grade.c) + '</td><td style="padding:7px 8px"><b style="color:' + x.grade.c + '">' + x.grade.g + '</b> ' + esc(x.grade.t) + '</td></tr>'; }).join('');
    const srow = d.ships.map((s) => '<tr><td style="padding:5px 8px"><b>' + esc(s.code) + '</b> <span style="color:#6f7b90">' + esc(s.customer) + '</span></td><td style="padding:5px 8px">' + s.done + '/' + s.total + ' việc' + (s.late ? ', <b style="color:#a3192b">' + s.late + ' trễ</b>' : '') + '</td><td style="padding:5px 8px">ETD ' + (s.etd ? U.when(s.etd) : '—') + '</td></tr>').join('');
    const list = (arr, c) => (arr.length ? '<ul style="margin:6px 0 0;padding-left:18px;color:' + c + '">' + arr.map((x) => '<li style="margin:3px 0">' + esc(x) + '</li>').join('') + '</ul>' : '<p style="color:#6f7b90;margin:6px 0 0">Không có.</p>');
    const html = '<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;line-height:1.55;color:#132033;max-width:680px">' +
      '<div style="background:#0e1d3a;color:#fff;border-radius:14px;padding:16px 18px"><div style="font-size:12px;color:#b8c5dc">Báo cáo tuần · ' + esc(range) + '</div><div style="font-size:20px;font-weight:700;margin-top:2px">Điểm đội ' + (d.team10 == null ? '—' : String(d.team10).replace('.', ',') + '/10 · ' + d.teamGrade.g + ' ' + esc(d.teamGrade.t)) + '</div><div style="color:#d7deea;margin-top:4px">' + d.done + ' việc xong (' + hrs(d.doneMin) + ' công), đúng hạn ' + pct(d.onTimeRate) + ', còn ' + d.open + ' việc đang mở.</div></div>' +
      '<table style="width:100%;border-collapse:collapse;margin-top:10px"><tr>' + tile(d.done, 'việc xong', '#e3f3ea', '#0f6b46') + tile(pct(d.onTimeRate), 'đúng hạn', '#e8eef8', '#2c5aa0') + tile(d.overdue, 'đang quá hạn', d.overdue ? '#fbe8ea' : '#f1f3f6', d.overdue ? '#a3192b' : '#46536b') + tile(d.incs, 'sự cố (' + d.incClosed + ' đã xử lý)', '#fdf1dd', '#9a5b06') + '</tr><tr>' + tile(hrs(d.doneMin), 'giờ công hoàn thành', '#f2edfb', '#5b3aa8') + tile(hrs(d.openMin), 'giờ công còn lại', '#fdf0e3', '#a85a0c') + tile(d.reminders, 'lần Nhịp tự nhắc', '#eef1f6', '#14213d') + tile(d.handoffs, 'lần tự bàn giao', '#e7f5f1', '#0f6b5a') + '</tr></table>' +
      '<h3 style="margin:18px 0 6px;font-size:15px">Khối lượng và điểm từng người</h3><table style="width:100%;border-collapse:separate;border-spacing:0 4px;font-size:13px"><tr style="color:#6f7b90;text-align:left"><th style="padding:4px 8px">Người</th><th style="padding:4px 8px">Đã xong</th><th style="padding:4px 8px">Còn lại</th><th style="padding:4px 8px">Đúng hạn</th><th style="padding:4px 8px">Điểm</th><th style="padding:4px 8px">Xếp loại</th></tr>' + prow + '</table>' +
      '<p style="color:#6f7b90;font-size:12px;margin:6px 0 0">Cách tính điểm: đúng hạn 60%, trả trước hạn từ 1 giờ 20%, nhận việc nhanh (trong 4 giờ) 20%, trừ 1 điểm cho mỗi việc đang quá hạn. Cần ít nhất 3 việc xong mới chấm; việc đến tay quá muộn không tính cho người nhận. Thang 10: A từ 8,5, B từ 7, C từ 5,5, D dưới 5,5. Dùng để cân việc và hỗ trợ, không thay cho đánh giá của trưởng nhóm.</p>' +
      (srow ? '<h3 style="margin:18px 0 6px;font-size:15px">Lô hàng trong tuần</h3><table style="width:100%;border-collapse:collapse;font-size:13px;background:#f7f6f3;border-radius:10px">' + srow + '</table>' : '') +
      '<h3 style="margin:18px 0 0;font-size:15px;color:#a3192b">Rủi ro cần để ý</h3>' + list(d.risks, '#6e1220') +
      '<h3 style="margin:18px 0 0;font-size:15px;color:#0f6b46">Gợi ý cho tuần tới</h3>' + list(d.tips, '#0b4d33') +
      (d.avgClose != null ? '<p style="color:#46536b;margin-top:12px">Thời gian xử lý sự cố trung bình: ' + U.dur(d.avgClose).replace('còn ', '') + '.</p>' : '') +
      '<p style="color:#6f7b90;font-size:12px;margin-top:16px">Nhịp tự tổng hợp từ dữ liệu giao việc và tin báo của đội. Gửi tới ' + esc(mgr.name) + '.</p></div>';
    const text = 'Báo cáo tuần ' + range + '\nĐiểm đội: ' + (d.team10 == null ? '—' : String(d.team10).replace('.', ',') + '/10 (' + d.teamGrade.g + ')') + '\nXong ' + d.done + ' việc (' + hrs(d.doneMin) + ' công), đúng hạn ' + pct(d.onTimeRate) + ', quá hạn ' + d.overdue + ', sự cố ' + d.incs + '.\n' + d.per.filter((x) => x.done || x.open).map((x) => '- ' + x.name + ': ' + hrs(x.doneMin) + ' xong, ' + hrs(x.openMin) + ' còn lại, điểm ' + (x.s10 == null ? '—' : String(x.s10).replace('.', ',') + ' ' + x.grade.g)).join('\n') + (d.risks.length ? '\nRủi ro: ' + d.risks.slice(0, 3).join('; ') : '');
    return { subject: '[Nhịp] Báo cáo tuần ' + range, html, text, data: d };
  };


  // ---------- File Excel và Word chính thức gửi trưởng nhóm ----------
  const ST_LBL = { waiting: 'Chờ việc trước', todo: 'Chưa nhận', accepted: 'Đang làm', blocked: 'Đang vướng', done: 'Xong', cancelled: 'Đã huỷ' };
  const roleL = (r) => (SOP.ROLES[r] || {}).label || r;
  const dmy = (ms) => { const d = new Date(ms); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); };
  const r1 = (v) => Math.round(v * 10) / 10;
  E.weeklyFiles = (S) => {
    if (!N.OOXML) return [];
    const O = N.OOXML, d = E.weeklyData(S), now = d.now, from = d.from, mgr = E.manager(S);
    const period = dmy(from) + ' đến ' + dmy(now), tag = E.weekKey(now);
    const pname = (id) => (S.people.find((p) => p.id === id) || {}).name || '';
    const ship = (id) => S.shipments.find((x) => x.id === id) || {};
    const tasks = S.tasks.filter((t) => t.status !== 'cancelled' && (t.createdAt >= from || (t.doneAt && t.doneAt >= from) || OPEN.includes(t.status))).sort((a, b) => a.due - b.due);
    const result = (t) => (t.status === 'done' ? (t.doneAt <= t.due ? { v: 'Đúng hạn', s: 'good' } : { v: 'Trễ ' + U.dur(t.doneAt - t.due).replace(/^(quá|còn) /, ''), s: 'bad' }) : t.due < now ? { v: 'Đang quá hạn', s: 'bad' } : { v: 'Chưa đến hạn', s: 'text' });
    const incs = (S.incidents || []).filter((i) => i.at >= from || i.status !== 'closed');
    const gradeS = (g) => (g === 'A' ? 'good' : g === 'D' ? 'bad' : g === 'C' ? 'warn' : 'bold');
    const book = { title: 'Báo cáo tuần ' + period, sheets: [
      { name: 'Tổng quan', cols: [36, 18, 52], rows: [
        [{ v: 'Báo cáo tuần nhóm điều phối', s: 'title' }],
        [{ v: 'Kỳ báo cáo: ' + period + '. Người nhận: ' + mgr.name + '. Lập lúc ' + U.hm(now) + ' ' + dmy(now) + '.', s: 'muted' }],
        null,
        [{ v: 'Chỉ số', s: 'h' }, { v: 'Giá trị', s: 'h' }, { v: 'Ghi chú', s: 'h' }],
        [{ v: 'Điểm đội (thang 10)', s: 'bold' }, d.team10 == null ? { v: 'Chưa đủ dữ liệu', s: 'text' } : { v: d.team10, s: 'num1' }, { v: d.teamGrade.g === '—' ? d.teamGrade.t : d.teamGrade.g + ', ' + d.teamGrade.t, s: gradeS(d.teamGrade.g) }],
        ['Việc hoàn thành', d.done, 'Trong 7 ngày gần nhất'],
        ['Giờ công hoàn thành', { v: r1(d.doneMin / 60), s: 'num1' }, 'Ước tính theo thời lượng chuẩn của từng bước'],
        ['Tỉ lệ đúng hạn', d.onTimeRate == null ? '—' : { v: d.onTimeRate, s: 'pct' }, 'Trên số việc hoàn thành'],
        ['Việc đang mở', d.open, ''],
        ['Giờ công còn lại', { v: r1(d.openMin / 60), s: 'num1' }, ''],
        ['Việc đang quá hạn', { v: d.overdue, s: d.overdue ? 'bad' : 'int' }, d.overdue ? 'Xem trang Công việc' : 'Không có'],
        ['Sự cố trong kỳ', d.incs, d.incClosed + ' đã xử lý xong' + (d.avgClose != null ? ', trung bình ' + U.dur(d.avgClose).replace(/^(còn|quá) /, '') : '')],
        ['Lần Nhịp tự nhắc việc', d.reminders, ''],
        ['Lần tự bàn giao bước tiếp theo', d.handoffs, ''],
        ['Lần báo trưởng nhóm vì quá hạn', d.escalations, ''],
        null,
        [{ v: 'Cách tính điểm', s: 'sub' }],
        [{ v: 'Đúng hạn 60%, trả trước hạn từ 1 giờ 20%, nhận việc trong 4 giờ 20%, trừ 1 điểm cho mỗi việc đang quá hạn. Cần ít nhất 3 việc xong mới chấm; việc đến tay quá muộn không tính cho người nhận. Xếp loại: A từ 8,5; B từ 7; C từ 5,5; D dưới 5,5. Dùng để cân việc và hỗ trợ, không thay cho đánh giá của trưởng nhóm.', s: 'muted' }]
      ], merges: ['A1:C1', 'A2:C2', 'A18:C18'], heights: { 17: 48 } },
      { name: 'Nhân sự', cols: [20, 22, 11, 13, 12, 14, 10, 11, 10, 15, 10, 16, 20], freeze: 1, filter: [1, d.per.length + 1], rows: [
        ['Người', 'Vai trò', 'Việc xong', 'Giờ công xong', 'Việc đang mở', 'Giờ công còn lại', 'Quá hạn', 'Đúng hạn', 'Trả sớm', 'Nhận việc TB (phút)', 'Điểm /10', 'Xếp loại', 'Ghi chú'].map((v) => ({ v, s: 'h' })),
        ...d.per.map((x) => [{ v: x.name, s: 'bold' }, roleL(x.role), x.done, { v: r1(x.doneMin / 60), s: 'num1' }, x.open, { v: r1(x.openMin / 60), s: 'num1' }, { v: x.lateOpen, s: x.lateOpen ? 'bad' : 'int' }, x.rated ? { v: x.onTime / x.rated, s: 'pct' } : '—', x.early, x.avgAcc == null ? '—' : Math.round(x.avgAcc), x.s10 == null ? '—' : { v: x.s10, s: 'num1' }, { v: x.grade.g === '—' ? x.grade.t : x.grade.g + ', ' + x.grade.t, s: x.grade.g === '—' ? 'muted' : gradeS(x.grade.g) }, x.away ? 'Đang vắng' : ''])
      ] },
      { name: 'Công việc', cols: [9, 11, 46, 16, 18, 17, 17, 17, 15, 16, 10], freeze: 1, filter: [1, tasks.length + 1], rows: [
        ['Mã', 'Lô', 'Việc', 'Người làm', 'Vai trò', 'Giao lúc', 'Hạn', 'Xong lúc', 'Trạng thái', 'Kết quả', 'Phút công'].map((v) => ({ v, s: 'h' })),
        ...tasks.map((t) => [{ v: t.code, s: 'bold' }, ship(t.shipmentId).code || '', t.title, pname(t.personId), roleL(t.role), { v: t.createdAt, s: 'date' }, { v: t.due, s: 'date' }, { v: t.doneAt || 0, s: 'date' }, ST_LBL[t.status] || t.status, result(t), t.effort || 30])
      ] },
      { name: 'Lô hàng', cols: [12, 26, 14, 15, 17, 17, 17, 17, 12, 9, 34], freeze: 1, rows: [
        ['Mã lô', 'Khách hàng', 'Booking', 'Container', 'Cut-off SI', 'Cut-off VGM', 'CY cut-off', 'ETD', 'Việc xong', 'Trễ', 'Chứng từ còn thiếu'].map((v) => ({ v, s: 'h' })),
        ...S.shipments.map((sh) => { const ts = S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled'); const late = ts.filter((t) => OPEN.includes(t.status) && t.due < now).length; return [{ v: sh.code, s: 'bold' }, sh.customer || '', sh.booking || '', sh.container || '', { v: sh.cutoffs.si || 0, s: 'date' }, { v: sh.cutoffs.vgm || 0, s: 'date' }, { v: sh.cutoffs.cy || 0, s: 'date' }, { v: sh.cutoffs.etd || 0, s: 'date' }, ts.filter((t) => t.status === 'done').length + '/' + ts.length, { v: late, s: late ? 'bad' : 'int' }, sh.docs.filter((x) => !x.done).map((x) => x.name).join(', ') || 'Đủ']; })
      ] },
      { name: 'Sự cố', cols: [10, 26, 11, 11, 17, 14, 17, 16, 50], freeze: 1, rows: [
        ['Mã', 'Loại', 'Mức', 'Lô', 'Báo lúc', 'Trạng thái', 'Xử lý xong', 'Thời gian xử lý (giờ)', 'Mô tả'].map((v) => ({ v, s: 'h' })),
        ...(incs.length ? incs.map((i) => [{ v: i.code, s: 'bold' }, i.label, { v: i.sev, s: i.sev === 'cao' ? 'bad' : 'warn' }, ship(i.shipmentId).code || '', { v: i.at, s: 'date' }, i.status === 'closed' ? 'Đã xử lý' : i.status === 'handling' ? 'Đang xử lý' : 'Mới', { v: i.closedAt || 0, s: 'date' }, i.closedAt ? { v: r1((i.closedAt - i.at) / H), s: 'num1' } : '—', i.text.replace(/\s+/g, ' ').slice(0, 300)]) : [[{ v: 'Không có sự cố trong kỳ', s: 'muted' }]])
      ] },
      { name: 'Rủi ro và đề xuất', cols: [6, 110], rows: [
        [{ v: 'Rủi ro cần để ý', s: 'sub' }],
        ...(d.risks.length ? d.risks.map((r, i) => [i + 1, { v: r, s: 'text' }]) : [['', { v: 'Không có', s: 'muted' }]]),
        null,
        [{ v: 'Đề xuất cho tuần tới', s: 'sub' }],
        ...(d.tips.length ? d.tips.map((r, i) => [i + 1, { v: r, s: 'text' }]) : [['', { v: 'Không có', s: 'muted' }]])
      ] }
    ] };
    const GF = { A: 'E3F3EA', B: 'E8EEF8', C: 'FDF1DD', D: 'FBE8EA' };
    const doc = { title: 'Báo cáo tuần ' + period, footer: 'Nhịp tổng hợp tự động, kỳ ' + period, blocks: [
      { title: 'Báo cáo tuần nhóm điều phối' },
      { p: 'Kỳ báo cáo: ' + period + '. Người nhận: ' + mgr.name + '. Lập lúc ' + U.hm(now) + ' ' + dmy(now) + '.', muted: true },
      { h1: '1. Tóm tắt' },
      { p: 'Trong 7 ngày qua, đội hoàn thành ' + d.done + ' việc, tương đương ' + String(r1(d.doneMin / 60)).replace('.', ',') + ' giờ công, tỉ lệ đúng hạn ' + pct(d.onTimeRate) + '. Hiện còn ' + d.open + ' việc đang mở (' + String(r1(d.openMin / 60)).replace('.', ',') + ' giờ công), trong đó ' + d.overdue + ' việc quá hạn. Có ' + d.incs + ' sự cố, ' + d.incClosed + ' sự cố đã xử lý xong. Điểm đội: ' + (d.team10 == null ? 'chưa đủ dữ liệu' : String(d.team10).replace('.', ',') + '/10, xếp loại ' + d.teamGrade.g + ' (' + d.teamGrade.t + ')') + '.' },
      { table: { widths: [4800, 4838], head: ['Chỉ số', 'Giá trị'], rows: [['Việc hoàn thành', String(d.done)], ['Giờ công hoàn thành', String(r1(d.doneMin / 60)).replace('.', ',') + ' giờ'], ['Tỉ lệ đúng hạn', pct(d.onTimeRate)], ['Việc đang quá hạn', { v: String(d.overdue), color: d.overdue ? 'A3192B' : undefined, bold: !!d.overdue }], ['Sự cố (đã xử lý)', d.incs + ' (' + d.incClosed + ')'], ['Lần Nhịp tự nhắc / tự bàn giao', d.reminders + ' / ' + d.handoffs]] } },
      { h1: '2. Khối lượng và điểm từng người' },
      { table: { widths: [1900, 1700, 1250, 1250, 1100, 1100, 1338], head: ['Người', 'Vai trò', 'Đã xong', 'Còn lại', 'Đúng hạn', 'Điểm /10', 'Xếp loại'], rows: d.per.map((x) => [{ v: x.name + (x.away ? ' (vắng)' : ''), bold: true }, roleL(x.role), String(r1(x.doneMin / 60)).replace('.', ',') + ' giờ, ' + x.done + ' việc', String(r1(x.openMin / 60)).replace('.', ',') + ' giờ' + (x.lateOpen ? ', ' + x.lateOpen + ' quá hạn' : ''), x.rated ? pct(x.onTime / x.rated) : '—', x.s10 == null ? '—' : String(x.s10).replace('.', ','), { v: x.grade.g === '—' ? x.grade.t : x.grade.g + ', ' + x.grade.t, bold: x.grade.g !== '—', color: x.grade.g === '—' ? '6F7B90' : undefined, fill: GF[x.grade.g] }]) } },
      { p: 'Cách tính điểm: đúng hạn 60%, trả trước hạn từ 1 giờ 20%, nhận việc trong 4 giờ 20%, trừ 1 điểm cho mỗi việc đang quá hạn. Cần ít nhất 3 việc xong mới chấm; việc đến tay quá muộn không tính cho người nhận. Xếp loại A từ 8,5; B từ 7; C từ 5,5; D dưới 5,5. Điểm dùng để cân việc và hỗ trợ, không thay cho đánh giá của trưởng nhóm.', muted: true },
      { h1: '3. Lô hàng' },
      d.ships.length ? { table: { widths: [1500, 3000, 1700, 1500, 1938], head: ['Mã lô', 'Khách hàng', 'Tiến độ', 'Việc trễ', 'ETD'], rows: d.ships.map((s) => [{ v: s.code, bold: true }, s.customer, s.done + '/' + s.total + ' việc', { v: String(s.late), color: s.late ? 'A3192B' : undefined }, s.etd ? U.when(s.etd) : '—']) } } : { p: 'Không có lô hàng trong kỳ.', muted: true },
      { h1: '4. Sự cố' },
      incs.length ? { table: { widths: [1000, 2400, 900, 1300, 1700, 2338], head: ['Mã', 'Loại', 'Mức', 'Lô', 'Trạng thái', 'Thời gian xử lý'], rows: incs.map((i) => [{ v: i.code, bold: true }, i.label, { v: i.sev, color: i.sev === 'cao' ? 'A3192B' : '9A5B06', bold: true }, ship(i.shipmentId).code || '', i.status === 'closed' ? 'Đã xử lý' : 'Đang xử lý', i.closedAt ? U.dur(i.closedAt - i.at).replace(/^(còn|quá) /, '') : '—']) } } : { p: 'Không có sự cố trong kỳ.', muted: true },
      { h1: '5. Rủi ro cần để ý' },
      d.risks.length ? { bullets: d.risks } : { p: 'Không có.', muted: true },
      { h1: '6. Đề xuất cho tuần tới' },
      d.tips.length ? { bullets: d.tips } : { p: 'Không có.', muted: true },
      { p: 'Chi tiết từng việc, lô hàng và sự cố có trong file Excel gửi kèm.', muted: true }
    ] };
    return [
      { name: 'Bao-cao-tuan-Nhip-' + tag + '.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', data: O.b64(O.xlsx(book)) },
      { name: 'Bao-cao-tuan-Nhip-' + tag + '.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', data: O.b64(O.docx(doc)) }
    ];
  };
  E.sendWeekly = (S, mode) => {
    const r = E.weeklyReport(S), mgr = E.manager(S), now = E.clock(S);
    const key = mode === 'auto' ? 'weekly:' + E.weekKey(now) : 'weekly-now:' + now;
    if (mode === 'auto') S.lastWeekly = E.weekKey(now);
    let files = []; try { files = E.weeklyFiles(S); } catch (e) { E.log(S, 'error', 'Chưa tạo được file Excel/Word: ' + e.message); }
    const via = E.dm(S, mgr.id, r.text + (mgr.email && S.settings.emailOn ? '\nBản đầy đủ kèm file Excel và Word đã gửi email ' + mgr.email + '.' : '\nFile Excel và Word tải ở trang Báo cáo tuần của Nhịp.'), key, { subject: r.subject, html: r.html, text: r.text, attachments: files });
    E.log(S, 'digest', 'Gửi báo cáo tuần cho ' + mgr.name + (via.includes('mail') ? ' (Zalo và email ' + mgr.email + ')' : via === 'none' ? ' (chưa có kênh gửi)' : ' (Zalo, chưa có email)'));
    return { via, to: mgr.email || '', name: mgr.name };
  };
})();

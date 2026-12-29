// Dự báo rủi ro từng lô, nhân sự (chấm công, nghỉ phép, lương ước tính, năng lực), trả lời kiến thức qua Zalo.
// Chỉ thao tác trên S, không gọi mạng.
self.N = self.N || {};
(() => {
  const U = N.U, SOP = N.SOP, E = N.E;
  const H = 3600e3, DAY = 24 * H, MIN = 60e3;
  const OPEN = ['waiting', 'todo', 'accepted', 'blocked'];
  const pname = (S, id) => (S.people.find((p) => p.id === id) || {}).name || '';
  const roleL = (r) => (SOP.ROLES[r] || {}).label || r;
  const ymd = (ms) => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  E.ymd = ymd;

  // ---------- Dự báo rủi ro cho từng lô ----------
  // Mỗi yếu tố: điểm, lý do, việc phòng ngừa (ai làm), để trưởng nhóm tick theo dõi.
  E.shipRisk = (S, sh) => {
    const now = E.clock(S), out = [];
    const ts = S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled');
    const open = ts.filter((t) => OPEN.includes(t.status));
    if (sh.status === 'cancelled') return { score: 0, level: 'Đã huỷ', items: [] };
    const add = (key, pts, why, todo, role) => out.push({ key, pts, why, todo, role, owner: (open.find((t) => t.role === role) || {}).personId || (E.manager(S) || {}).id });
    // 1. Thời gian còn lại so với khối lượng còn phải làm trước mỗi mốc
    for (const [k, lbl] of [['si', 'cut-off SI'], ['vgm', 'cut-off VGM'], ['cy', 'CY cut-off']]) {
      const c = sh.cutoffs[k]; if (!c || c < now) continue;
      const need = open.filter((t) => t.anchor === k).reduce((a, t) => a + (t.effort || 30), 0) * MIN;
      if (!need) continue;
      const left = c - now;
      if (left < need * 1.5) add('time-' + k, 30, 'Còn ' + U.dur(left).replace('còn ', '') + ' đến ' + lbl + ' mà còn ' + Math.round(need / MIN) + ' phút việc chưa xong', 'Ưu tiên các việc trước ' + lbl + ', báo khách chuẩn bị sẵn thông tin', k === 'si' ? 'docs' : 'ops');
      else if (left < need * 4 && left < 24 * H) add('time-' + k, 15, lbl + ' trong ' + U.dur(left).replace('còn ', '') + ', khối lượng còn ' + Math.round(need / MIN) + ' phút', 'Kiểm tra tiến độ các việc trước ' + lbl + ' trong sáng nay', k === 'si' ? 'docs' : 'ops');
    }
    // 2. Việc quá hạn
    const late = open.filter((t) => t.due < now);
    if (late.length) add('late', Math.min(30, 12 * late.length), late.length + ' việc đang quá hạn: ' + late.map((t) => t.code).join(', '), 'Gọi người phụ trách, gia hạn hoặc chia lại việc', 'manager');
    // 3. Chứng từ thiếu sát mốc
    const miss = sh.docs.filter((d) => !d.done);
    const firstCut = Math.min(...['si', 'vgm'].map((k) => sh.cutoffs[k] || Infinity));
    if (miss.length && firstCut - now < 36 * H && firstCut > now) add('docs', 15, 'Còn thiếu ' + miss.map((d) => d.name).join(', ') + ' trong khi mốc gần nhất còn ' + U.dur(firstCut - now).replace('còn ', ''), 'Nhắc khách gửi chứng từ, chuẩn bị bản nháp từ booking', 'sales');
    // 4. Người phụ trách vắng hoặc quá tải
    const byP = {}; open.forEach((t) => { byP[t.personId] = (byP[t.personId] || 0) + 1; });
    Object.keys(byP).forEach((pid) => { const p = S.people.find((x) => x.id === pid); if (!p) return; const load = E.loadMin(S, pid); if (p.away) add('away-' + pid, 20, p.name + ' đang vắng mà còn giữ việc của lô', 'Bàn giao cho người dự phòng', 'manager'); else if (load > 8 * 60) add('load-' + pid, 10, p.name + ' đang giữ ' + (load / 60).toFixed(1).replace('.', ',') + ' giờ công, dễ trễ', 'Chuyển bớt việc sang người nhẹ hơn', 'manager'); });
    // 5. Mốc rơi vào cuối tuần hoặc đầu tuần
    const cutDays = ['si', 'vgm', 'cy'].map((k) => sh.cutoffs[k]).filter((c) => c && c > now);
    if (cutDays.some((c) => { const d = new Date(c); return d.getDay() === 0 || (d.getDay() === 1 && d.getHours() < 12); })) add('weekend', 10, 'Có mốc cut-off vào Chủ nhật hoặc sáng thứ Hai', 'Hoàn tất chứng từ trước chiều thứ Bảy', 'docs');
    // 6. Thời gian miễn phí lưu cont
    if (sh.emptyOut && !sh.gateIn) { const end = sh.emptyOut + (S.settings.detFreeDays || 5) * DAY; if (end - now < DAY) add('det', end < now ? 20 : 12, end < now ? 'Đã hết thời gian miễn phí lưu cont rỗng' : 'Còn chưa tới 1 ngày miễn phí lưu cont rỗng', 'Hạ bãi sớm, xin gia hạn miễn phí với hãng tàu nếu cần', 'ops'); }
    // 7. Sự cố đang mở
    const incs = (S.incidents || []).filter((i) => i.shipmentId === sh.id && i.status !== 'closed');
    if (incs.length) add('inc', 15 * incs.length, incs.length + ' sự cố đang xử lý: ' + incs.map((i) => i.code + ' ' + i.label).join(', '), 'Theo dõi các việc xử lý sự cố, báo khách phương án', 'manager');
    // 8. Số container sai số kiểm tra
    (sh.containers || [sh.container]).filter(Boolean).forEach((c) => { const d = N.P.checkDigit(c); if (d !== null && d !== +c[10]) add('cont-' + c, 20, 'Số container ' + c + ' sai số kiểm tra', 'Xác nhận lại số cont với hãng tàu trước khi nộp SI và VGM', 'docs'); });
    // 9. Việc phụ thuộc khách chưa xong khi SI gần
    const collect = open.find((t) => t.guide === 'collect');
    if (collect && sh.cutoffs.si && sh.cutoffs.si - now < 30 * H && sh.cutoffs.si > now) add('customer', 12, 'Khách chưa gửi invoice và packing list, SI còn ' + U.dur(sh.cutoffs.si - now).replace('còn ', ''), 'Gọi điện khách, gửi mẫu cần điền sẵn', 'sales');
    const score = Math.min(100, out.reduce((a, x) => a + x.pts, 0));
    sh.checks = sh.checks || {};
    return { score, level: score >= 45 ? 'Cao' : score >= 20 ? 'Trung bình' : 'Thấp', items: out.map((x) => Object.assign(x, { done: !!sh.checks[x.key] })) };
  };
  E.toggleCheck = (S, shipmentId, key, by) => { const sh = S.shipments.find((x) => x.id === shipmentId); if (!sh) return null; sh.checks = sh.checks || {}; sh.checks[key] = !sh.checks[key]; sh.timeline.push({ at: E.clock(S), text: (sh.checks[key] ? 'Đã xử lý rủi ro: ' : 'Mở lại rủi ro: ') + key + (by ? ' (' + by + ')' : '') }); return sh.checks[key]; };
  // Nhắc từng thành viên của một lô qua Zalo: việc của họ và rủi ro liên quan
  E.nudgeShipment = (S, shipmentId, by) => {
    const sh = S.shipments.find((x) => x.id === shipmentId); if (!sh) return { error: 'Không thấy lô' };
    const risk = E.shipRisk(S, sh), now = E.clock(S);
    const open = S.tasks.filter((t) => t.shipmentId === sh.id && OPEN.includes(t.status));
    const pids = [...new Set(open.map((t) => t.personId))];
    pids.forEach((pid) => {
      const mine = open.filter((t) => t.personId === pid);
      const p = S.people.find((x) => x.id === pid) || {};
      const rs = risk.items.filter((x) => !x.done && (x.owner === pid || mine.some((t) => t.role === x.role)));
      E.dm(S, pid, (by || 'Trưởng nhóm') + ' nhắc lô ' + sh.code + ' (rủi ro ' + risk.level.toLowerCase() + '):\n' + mine.map((t) => '- ' + t.code + ' ' + t.title + ', ' + U.dur(t.due - now)).join('\n') + (rs.length ? '\nCần chú ý: ' + rs.map((x) => x.why).join('; ') : '') + '\nXong việc nào nhắn "xong NH-..." nhé.', 'nudge:' + sh.id + ':' + pid + ':' + Math.floor(now / (10 * MIN)));
    });
    E.log(S, 'remind', (by || 'Trưởng nhóm') + ' nhắc ' + pids.length + ' người của lô ' + sh.code);
    return { sent: pids.length };
  };

  // ---------- Nhân sự ----------
  E.profile = (p) => (p.hr = Object.assign({ title: '', joined: '', base: 0, allowance: 0, leaveDays: 12, strengths: [], certs: [], skills: {}, onboard: {} }, p.hr || {}));
  // Chấm công qua Zalo: "vào ca" / "tan ca"
  E.checkIn = (S, pid, kind, src) => {
    S.attendance = S.attendance || []; const now = E.clock(S), day = ymd(now);
    let a = S.attendance.find((x) => x.pid === pid && x.date === day);
    if (!a) { a = { pid, date: day, in: null, out: null, src: src || 'zalo' }; S.attendance.push(a); }
    if (kind === 'in') { if (!a.in) a.in = now; } else a.out = now;
    return a;
  };
  const STD = 8; // giờ làm bình thường mỗi ngày
  E.attStats = (S, pid, fromMs, toMs) => {
    const rows = (S.attendance || []).filter((a) => a.pid === pid && a.in && Date.parse(a.date) >= fromMs - DAY && Date.parse(a.date) <= toMs);
    let hours = 0, ot = 0, otWeekend = 0, late = 0, days = 0;
    rows.forEach((a) => { const end = a.out || a.in; const hrs = Math.max(0, (end - a.in) / H - (end - a.in > 6 * H ? 1 : 0)); const wd = new Date(a.in).getDay(); days++; hours += hrs; if (wd === 0) otWeekend += hrs; else ot += Math.max(0, hrs - STD); const d = new Date(a.in); if (d.getHours() * 60 + d.getMinutes() > 8 * 60 + 15) late++; });
    return { days, hours, ot, otWeekend, late, rows };
  };
  E.leaveUsed = (S, pid, year) => (S.leaves || []).filter((l) => l.pid === pid && l.status === 'approved' && l.type === 'phep' && new Date(l.from).getFullYear() === year).reduce((a, l) => a + l.days, 0);
  E.addLeave = (S, pid, { days, type, reason, from }) => {
    S.leaves = S.leaves || [];
    const l = { id: U.uid(), pid, from: from || ymd(E.clock(S) + DAY), days: days || 1, type: type || 'phep', reason: reason || '', status: 'pending', at: E.clock(S) };
    S.leaves.push(l); return l;
  };
  // Lương ước tính tháng (trước thuế TNCN): lương thoả thuận + phụ cấp + làm thêm (150% ngày thường, 200% ngày nghỉ hằng tuần) - nghỉ không lương - BHXH, BHYT, BHTN người lao động 10,5%
  E.payroll = (S, p, monthMs) => {
    const hr = E.profile(p), d = new Date(monthMs), from = new Date(d.getFullYear(), d.getMonth(), 1).getTime(), to = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59).getTime();
    const std = S.settings.stdDays || 26, hourly = hr.base / (std * STD);
    const st = E.attStats(S, p.id, from, to);
    const otPay = hourly * (st.ot * 1.5 + st.otWeekend * 2);
    const unpaid = (S.leaves || []).filter((l) => l.pid === p.id && l.status === 'approved' && l.type === 'khongluong' && Date.parse(l.from) >= from && Date.parse(l.from) <= to).reduce((a, l) => a + l.days, 0);
    const deduct = hr.base / std * unpaid, ins = hr.base * 0.105;
    return { base: hr.base, allowance: hr.allowance, otHours: st.ot + st.otWeekend, otPay, unpaid, deduct, ins, gross: hr.base + hr.allowance + otPay - deduct, net: hr.base + hr.allowance + otPay - deduct - ins };
  };
  // Điểm mạnh và điểm cần hỗ trợ suy ra từ dữ liệu làm việc
  E.strengths = (S, p) => {
    const mine = S.tasks.filter((t) => t.personId === p.id && t.status === 'done');
    const out = [], need = [];
    const byG = {}; mine.forEach((t) => { (byG[t.guide] = byG[t.guide] || []).push(t); });
    Object.entries(byG).forEach(([g, l]) => { const ok = l.filter((t) => t.doneAt <= t.due).length; const name = (SOP.FCL_EXPORT.find((s) => s.guide === g) || {}).title || g; if (l.length >= 2 && ok === l.length) out.push('Đúng hạn ' + l.length + '/' + l.length + ' việc "' + name.toLowerCase() + '"'); if (l.length >= 2 && ok / l.length < 0.5) need.push('Hay trễ ở "' + name.toLowerCase() + '"'); });
    const early = mine.filter((t) => t.due - t.doneAt >= 2 * H).length; if (early >= 2) out.push('Hay xong sớm trước hạn từ 2 giờ (' + early + ' lần)');
    const acc = S.tasks.filter((t) => t.personId === p.id && t.acceptedAt).map((t) => (t.acceptedAt - (t.readyAt || t.createdAt)) / MIN).filter((x) => x >= 0);
    if (acc.length >= 2 && acc.reduce((a, b) => a + b, 0) / acc.length < 30) out.push('Nhận việc nhanh, trung bình dưới 30 phút');
    const incs = S.tasks.filter((t) => t.personId === p.id && t.incidentId && t.status === 'done').length; if (incs) out.push('Đã xử lý ' + incs + ' việc sự cố');
    const lateOpen = S.tasks.filter((t) => t.personId === p.id && OPEN.includes(t.status) && t.due < E.clock(S)).length; if (lateOpen) need.push(lateOpen + ' việc đang quá hạn');
    return { auto: out, need };
  };
  // Người dự phòng: ưu tiên người cùng vai trò, rồi người có kỹ năng vai trò đó từ mức 2 (làm được) trở lên
  const baseBackup = E.backupFor;
  E.backupFor = (S, p, exclude) => {
    const same = E.pickForRole(S, p.role, null, exclude || p.id); if (same) return same;
    const skilled = S.people.filter((x) => x.id !== p.id && !x.away && ((E.profile(x).skills || {})[p.role] || 0) >= 2).sort((a, b) => E.loadMin(S, a.id) - E.loadMin(S, b.id))[0];
    return skilled || baseBackup(S, p, exclude);
  };
  E.ONBOARD = ['Tạo tài khoản hệ thống hãng tàu và e-booking', 'Đọc quy trình xuất FCL và các lỗi hay gặp trong Kiến thức', 'Đăng ký Zalo với Bot Nhịp', 'Kèm cặp 2 lô cùng người hướng dẫn', 'Tự làm 1 lô có người kiểm chéo', 'Nắm danh bạ hãng tàu, nhà xe, kho thường dùng'];


  // ---------- Sau mỗi lô: tự cập nhật điểm mạnh và năng lực theo kết quả làm việc ----------
  E.reviewShipment = (S, sh, by) => {
    S.reviews = S.reviews || [];
    if (S.reviews.some((r) => r.shipmentId === sh.id)) return S.reviews.find((r) => r.shipmentId === sh.id);
    const ts = S.tasks.filter((t) => t.shipmentId === sh.id && t.status === 'done');
    const rev = { id: U.uid(), shipmentId: sh.id, code: sh.code, at: E.clock(S), people: [] };
    [...new Set(ts.map((t) => t.personId))].forEach((pid) => {
      const p = S.people.find((x) => x.id === pid); if (!p) return;
      const hr = E.profile(p); hr.badges = hr.badges || []; hr.reviews = hr.reviews || [];
      const mine = ts.filter((t) => t.personId === pid);
      const ot = mine.filter((t) => t.doneAt <= t.due), late = mine.filter((t) => t.doneAt > t.due);
      const early = mine.map((t) => [t, t.due - t.doneAt]).sort((a, b) => b[1] - a[1])[0];
      const acc = mine.filter((t) => t.acceptedAt).map((t) => (t.acceptedAt - (t.readyAt || t.createdAt)) / MIN).filter((x) => x >= 0);
      const avgAcc = acc.length ? Math.round(acc.reduce((a, b) => a + b, 0) / acc.length) : null;
      const gained = [], skillUps = [], needs = [];
      if (mine.length && ot.length === mine.length) gained.push('Đúng hạn ' + mine.length + '/' + mine.length + ' việc ở lô ' + sh.code);
      if (early && early[1] >= 2 * H) gained.push('Xong "' + early[0].title.toLowerCase().replace(/\s*\(lô [^)]+\)/, '') + '" sớm ' + Math.round(early[1] / H) + ' giờ trước hạn');
      if (avgAcc != null && avgAcc >= 1 && avgAcc <= 30) gained.push('Nhận việc nhanh, trung bình ' + avgAcc + ' phút');
      if (mine.some((t) => t.guide === 'si_check')) gained.push('Kiểm chéo SI lô ' + sh.code + ' trước khi nộp');
      if (mine.some((t) => t.guide === 'si_submit' && t.doneAt <= t.due)) gained.push('Nộp SI lô ' + sh.code + ' trước cut-off');
      if (mine.some((t) => t.guide === 'gatein' && t.doneAt <= t.due)) gained.push('Hạ bãi lô ' + sh.code + ' kịp CY cut-off');
      mine.filter((t) => t.incidentId).forEach((t) => { const i = (S.incidents || []).find((x) => x.id === t.incidentId); if (i) gained.push('Xử lý sự cố ' + i.label.toLowerCase() + ' lô ' + sh.code); });
      // Làm thay vai trò khác: nâng năng lực vai trò đó lên một bậc (tối đa "Làm được")
      [...new Set(mine.filter((t) => t.role !== p.role && t.role !== 'manager').map((t) => t.role))].forEach((r) => {
        const cur = hr.skills[r] || 0, okR = mine.filter((t) => t.role === r && t.doneAt <= t.due).length;
        if (okR && cur < 2) { hr.skills[r] = cur + 1; skillUps.push(roleL(r) + ': ' + ['Chưa biết', 'Đang học', 'Làm được'][cur] + ' lên ' + ['Chưa biết', 'Đang học', 'Làm được'][cur + 1]); }
        if (okR) gained.push('Đỡ việc ' + roleL(r) + ' ở lô ' + sh.code);
      });
      if (late.length) needs.push('Trễ ' + late.length + ' việc ở lô ' + sh.code + ': ' + late.map((t) => t.code).join(', '));
      // Gộp thành điểm mạnh lâu dài khi lặp lại qua nhiều lô
      const past = hr.reviews.concat([{ code: sh.code, ot: ot.length, n: mine.length, guides: mine.filter((t) => t.doneAt <= t.due).map((t) => t.guide) }]);
      const gCount = {}; past.forEach((r) => (r.guides || []).forEach((g) => { gCount[g] = (gCount[g] || 0) + 1; }));
      Object.entries(gCount).filter(([, c]) => c >= 2).forEach(([g, c]) => { const st = SOP.FCL_EXPORT.find((x) => x.guide === g); const t = 'Vững việc "' + (st ? st.title.toLowerCase() : g) + '" (' + c + ' lô đúng hạn)'; if (!hr.badges.some((b) => b.text === t)) gained.push(t); });
      const score10 = mine.length ? Math.round((ot.length / mine.length * 8 + (early && early[1] >= H ? 1 : 0) + (avgAcc != null && avgAcc <= 60 ? 1 : 0)) * 10) / 10 : null;
      hr.reviews.push({ code: sh.code, at: rev.at, n: mine.length, ot: ot.length, score10, guides: mine.filter((t) => t.doneAt <= t.due).map((t) => t.guide) });
      gained.forEach((t) => { if (!hr.badges.some((b) => b.text === t)) hr.badges.push({ text: t, code: sh.code, at: rev.at }); });
      hr.badges = hr.badges.slice(-12);
      rev.people.push({ pid, name: p.name, n: mine.length, ot: ot.length, score10, gained, skillUps, needs });
      if (gained.length || skillUps.length) E.dm(S, pid, 'Lô ' + sh.code + ' đã xong. Nhịp ghi nhận cho bạn:\n' + gained.map((g) => '- ' + g).join('\n') + (skillUps.length ? '\nNăng lực mới: ' + skillUps.join('; ') : '') + '\nCảm ơn bạn!', 'review:' + sh.id + ':' + pid);
    });
    S.reviews.push(rev);
    const mgr = E.manager(S);
    E.dm(S, mgr.id, 'Lô ' + sh.code + ' hoàn tất. Nhịp đã cập nhật năng lực:\n' + rev.people.map((x) => '- ' + x.name + ': ' + x.ot + '/' + x.n + ' đúng hạn' + (x.gained.length ? ', +' + x.gained.length + ' điểm mạnh' : '') + (x.skillUps.length ? ', ' + x.skillUps.join('; ') : '') + (x.needs.length ? ', cần hỗ trợ: ' + x.needs.join('; ') : '')).join('\n'), 'review-mgr:' + sh.id);
    E.log(S, 'people', 'Đánh giá sau lô ' + sh.code + ': cập nhật điểm mạnh cho ' + rev.people.length + ' người');
    return rev;
  };
  // Điểm mạnh theo vai trò khi chưa có dữ liệu (thay cho ô nhập tay)
  E.ROLE_STRENGTHS = { manager: ['Điều phối nhiều lô cùng lúc', 'Ra quyết định khi có sự cố'], sales: ['Giữ liên lạc với khách', 'Chốt lịch đóng hàng'], docs: ['Cẩn thận số liệu chứng từ', 'Nắm cut-off SI, VGM'], ops: ['Điều xe, xử lý tại bãi', 'Nắm giờ cảng và depot'], acct: ['Đối soát phí local', 'Lập debit note đúng hạn'] };

  // ---------- Dự báo tiến độ từng lô: các mốc có kịp không, tác động nếu trễ ----------
  const IMPACT = { damage: { anchors: ['si'], h: 3, why: 'Phải đóng lại hoặc thay hàng, cập nhật packing list và SI' }, spill: { anchors: ['si', 'vgm'], h: 4, why: 'Đếm lại kiện, cân lại, sửa packing list' }, container: { anchors: ['vgm', 'cy'], h: 6, why: 'Đổi cont, đóng hàng lại, cân lại VGM' }, truck: { anchors: ['cy'], h: 2, why: 'Xe trễ làm chậm hạ bãi' }, docs: { anchors: ['si'], h: 2, why: 'Sửa SI hoặc vận đơn' }, rollover: { anchors: ['etd'], h: 7 * 24, why: 'Chuyển sang chuyến sau' } };
  E.IMPACT = IMPACT;
  const addWork = (start, minutes) => { let t = start, left = minutes; let guard = 0; while (left > 0 && guard++ < 60) { const d = new Date(t); const dayStart = new Date(d); dayStart.setHours(7, 30, 0, 0); const dayEnd = new Date(d); dayEnd.setHours(20, 0, 0, 0); if (t < dayStart.getTime()) t = dayStart.getTime(); if (t >= dayEnd.getTime()) { const n = new Date(d); n.setDate(n.getDate() + 1); n.setHours(7, 30, 0, 0); t = n.getTime(); continue; } const can = (dayEnd.getTime() - t) / MIN; const use = Math.min(can, left); t += use * MIN; left -= use; } return t; };
  E.projectShipment = (S, sh) => {
    const now = E.clock(S);
    const ts = S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled').sort((a, b) => a.due - b.due);
    const incs = (S.incidents || []).filter((i) => i.shipmentId === sh.id && i.status !== 'closed');
    const delay = {}; incs.forEach((i) => { const m = IMPACT[i.type]; if (m) m.anchors.forEach((a) => { delay[a] = (delay[a] || 0) + m.h * H; }); });
    const fin = {}, busy = {}, st0 = {};
    const finish = (t, depth = 0) => {
      if (fin[t.code] != null) return fin[t.code];
      if (t.status === 'done') return (fin[t.code] = t.doneAt);
      let start = now;
      (t.deps || []).forEach((c) => { const d = ts.find((x) => x.code === c); if (d && depth < 20) start = Math.max(start, finish(d, depth + 1)); });
      start = Math.max(start, busy[t.personId] || now);
      if (t.status === 'blocked') start += 4 * H;
      if (t.simDelay) start += t.simDelay;
      const p = S.people.find((x) => x.id === t.personId); if (p && p.away) start += 8 * H;
      st0[t.code] = start;
      let end = addWork(start, (t.effort || 30) * 1.3);
      if (delay[t.anchor]) end += delay[t.anchor];
      busy[t.personId] = end;
      return (fin[t.code] = end);
    };
    ts.forEach((t) => finish(t));
    const anchors = [['si', 'Cut-off SI'], ['vgm', 'Cut-off VGM'], ['cy', 'CY cut-off'], ['etd', 'Tàu chạy (ETD)']].map(([k, label]) => {
      const cut = sh.cutoffs[k]; if (!cut) return null;
      const feed = ts.filter((t) => t.anchor === k);
      let proj = feed.length ? Math.max(...feed.map((t) => fin[t.code])) : null;
      if (k === 'etd' && delay.etd) proj = cut + delay.etd;
      if (proj == null) return null;
      const slack = cut - proj, done = feed.every((t) => t.status === 'done');
      return { k, label, cut, proj, slack, done, status: done ? 'xong' : slack < 0 ? 'trễ' : slack < 2 * H ? 'sát' : 'kịp', delayed: !!delay[k] };
    }).filter(Boolean);
    const IMP = { si: 'Nộp SI sau cut-off: mất phí nộp trễ hoặc phí sửa vận đơn, có thể bị loại khỏi chuyến', vgm: 'Thiếu VGM đúng hạn: cont không được xếp lên tàu', cy: 'Không kịp hạ bãi: rớt tàu, phải đổi sang chuyến sau, phát sinh lưu bãi và phải báo lại khách', etd: 'Tàu chạy muộn hoặc phải đổi chuyến: báo khách ngày đến mới, kiểm tra phí lưu cont' };
    const impacts = anchors.filter((a) => a.status === 'trễ' || a.status === 'sát').map((a) => ({ k: a.k, text: IMP[a.k], who: [...new Set(ts.filter((t) => t.anchor === a.k && t.status !== 'done').map((t) => pname(S, t.personId)))] }));
    const worst = anchors.filter((a) => !a.done).sort((a, b) => a.slack - b.slack)[0];
    return { anchors, impacts, incs, worst, status: !worst ? 'xong' : worst.slack < 0 ? 'Dự báo trễ' : worst.slack < 2 * H ? 'Sát hạn' : 'Dự báo kịp', taskFinish: fin, taskStart: st0 };
  };
  // ---------- Kiến thức: tra nhanh qua Zalo ----------
  E.kbLookup = (q) => {
    const K = N.KB; if (!K) return null;
    const t = U.norm(q).replace(/\b(la gi|nghia la gi|nghia la|la sao|giai thich|cho hoi|hoi)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return null;
    const hit = K.glossary.find(([k]) => U.norm(k).split(/[\/,()]/).map((x) => x.trim()).filter(Boolean).some((x) => x.length > 1 && (t === x || t.includes(x) || x.includes(t))));
    return hit ? hit[0] + ': ' + hit[1] : null;
  };

  // ---------- Tin nhắn Zalo thêm cho các việc trên ----------
  E.extraText = (S, actor, raw, r, chatId, channel) => {
    const t = r.t;
    if (/^(vao ca|check ?in|co mat|bat dau lam|den cong ty)\b/.test(t)) { const a = E.checkIn(S, actor.id, 'in', 'zalo'); E.log(S, 'people', actor.name + ' vào ca ' + U.hm(a.in)); return { reply: 'Đã chấm công vào ca lúc ' + U.hm(a.in) + '. ' + (openCount(S, actor.id) ? 'Hôm nay bạn có ' + openCount(S, actor.id) + ' việc đang mở, nhắn "việc" để xem.' : '') }; }
    if (/^(tan ca|check ?out|ve nha|het ca|nghi lam)\b/.test(t)) { const a = E.checkIn(S, actor.id, 'out', 'zalo'); const hrs = a.in ? ((a.out - a.in) / H).toFixed(1).replace('.', ',') : null; E.log(S, 'people', actor.name + ' tan ca ' + U.hm(a.out)); return { reply: 'Đã chấm công tan ca lúc ' + U.hm(a.out) + (hrs ? ', hôm nay ' + hrs + ' giờ.' : '. Hôm nay bạn chưa chấm vào ca.') }; }
    if (/\b(la gi|nghia la)\b/.test(t)) { const k = E.kbLookup(raw); if (k) return { reply: k + '\nXem thêm ở trang Kiến thức của Nhịp.' }; }
    if (/\b(rui ro|nguy co)\b/.test(t)) { const code = (raw.match(/\b([A-Z]{2,4}-\d{3,5})\b/i) || [])[1]; const sh = code ? S.shipments.find((x) => U.norm(x.code) === U.norm(code)) : null; if (sh) { const rk = E.shipRisk(S, sh); return { reply: 'Lô ' + sh.code + ': rủi ro ' + rk.level.toLowerCase() + ' (' + rk.score + '/100).' + (rk.items.length ? '\n' + rk.items.map((x) => '- ' + x.why + '. Nên: ' + x.todo).join('\n') : '\nChưa thấy rủi ro đáng kể.') }; } }
    if (/\b(con bao nhieu ngay phep|ngay phep con|phep con)\b/.test(t)) { const hr = E.profile(actor), used = E.leaveUsed(S, actor.id, new Date(E.clock(S)).getFullYear()); return { reply: 'Bạn còn ' + Math.max(0, hr.leaveDays - used) + '/' + hr.leaveDays + ' ngày phép năm nay.' }; }
    return null;
  };
  const openCount = (S, pid) => S.tasks.filter((t) => t.personId === pid && OPEN.includes(t.status)).length;
})();

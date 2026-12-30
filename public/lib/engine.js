// Bộ não của Nhịp. Chỉ thao tác trên đối tượng trạng thái S (không gọi mạng):
// tin cần gửi được xếp vào hàng đợi S.outbox, background.js gửi đi và thử lại nếu lỗi.
self.N = self.N || {};
(() => {
  const U = N.U, P = N.P, SOP = N.SOP;
  const E = (N.E = {});
  const H = 3600e3, MIN = 60e3;
  const OPEN = ['waiting', 'todo', 'accepted', 'blocked'];
  // Ước tính thời gian người điều phối phải tự làm cho mỗi việc Nhịp làm thay (phút). Hiện công khai trên trang Tổng quan.
  const SAVED = { plan: 20, assignMsg: 2, reminder: 3, escalate: 5, handoff: 3, digest: 10, reply: 2, cutoff: 10 };

  E.regCode = () => 1000 + Math.floor(Math.random() * 9000);
  E.fresh = (now) => ({ regCode: E.regCode(),
    v: 2, offsetMs: 0, seq: 0, createdAt: now,
    people: SOP.DEMO_PEOPLE.map((p) => ({ id: U.uid(), name: p.name, role: p.role, email: p.email, chatId: null, aliases: [] })),
    shipments: [], tasks: [], plans: [], approvals: [], incidents: [], log: [], outbox: [], sent: {}, pending: {},
    bot: { groupId: null, name: '' },
    stats: { autoMsgs: 0, plans: 0, tasks: 0, reminders: 0, escalations: 0, handoffs: 0, replies: 0, savedMin: 0 },
    settings: { autoAssign: false, remindBeforeH: 2, ackAfterH: 1, escalateAfterH: 1, digestHour: 17, weeklyDay: 5, weeklyHour: 17, detFreeDays: 5, customerUpdates: true, demoTags: true, groupFallback: true, readGroup: true, emailOn: true },
    lastDigest: ''
  });
  E.clock = (S) => Date.now() + (S.offsetMs || 0);

  // ---------- nhật ký ----------
  E.log = (S, kind, text, extra) => {
    S.log.push(Object.assign({ id: U.uid(), at: E.clock(S), kind, text }, extra || {}));
    if (S.log.length > 4000) S.log.splice(0, S.log.length - 4000);
  };
  const save = (S, k, n = 1) => { S.stats.savedMin += (SAVED[k] || 0) * n; };

  // ---------- người và vai trò ----------
  E.manager = (S) => S.people.find((p) => p.role === 'manager') || S.people[0];
  E.findPerson = (S, name) => {
    const n = U.norm(name).replace(/^(anh|chi|em|ban|a|c)\s+/, '');
    if (!n) return null;
    return S.people.find((p) => U.norm(p.name) === n || (p.aliases || []).some((a) => U.norm(a) === n))
      || ((l) => (l.length === 1 ? l[0] : null))(S.people.filter((p) => U.norm(p.name).split(' ').pop() === n.split(' ').pop())) // trùng tên cuối (Minh Hiếu, Duy Hiếu) thì không đoán
      || S.people.find((p) => U.norm(SOP.ROLES[p.role] ? SOP.ROLES[p.role].label : '') === n || p.role === n) || null;
  };
  E.load = (S, pid) => S.tasks.filter((t) => t.personId === pid && OPEN.includes(t.status)).length;
  // Khối lượng tính bằng phút công của việc đang mở (không đếm số việc)
  E.loadMin = (S, pid) => S.tasks.filter((t) => t.personId === pid && OPEN.includes(t.status)).reduce((a, t) => a + (t.effort || 30), 0);
  // Chọn người cùng vai trò đang nhẹ việc nhất; bỏ qua người đang vắng và người bị loại trừ (kiểm chéo)
  E.pickForRole = (S, role, extraLoad, exclude) => {
    const cands = S.people.filter((p) => p.role === role && !p.away && p.id !== exclude);
    if (!cands.length) return null;
    return cands.map((p) => [p, E.loadMin(S, p.id) + ((extraLoad && extraLoad[p.id]) || 0)]).sort((a, b) => a[1] - b[1])[0][0];
  };
  E.backupFor = (S, p, exclude) => E.pickForRole(S, p.role, null, exclude || p.id) || ((m) => (m && m.id !== p.id && !m.away ? m : S.people.find((x) => x.id !== p.id && !x.away)))(E.manager(S));
  const pname = (S, id) => { const p = S.people.find((x) => x.id === id); return p ? p.name : 'chưa có người'; };
  const roleLabel = (r) => (SOP.ROLES[r] ? SOP.ROLES[r].label : r);

  // ---------- hàng đợi gửi ----------
  function enqueue(S, item) {
    if (S.sent[item.opKey] || S.outbox.some((o) => o.opKey === item.opKey)) return false;
    S.outbox.push(Object.assign({ id: U.uid(), tries: 0, nextAt: 0, status: 'queued', at: E.clock(S) }, item));
    return true;
  }
  // Gửi riêng cho một người. Chưa đăng ký Zalo riêng thì gửi vào nhóm (nếu bật), kèm email nếu có.
  E.dm = (S, personId, text, opKey, mail) => {
    const p = S.people.find((x) => x.id === personId);
    if (!p) return 'none';
    let via = 'none';
    if (p.chatId) { if (enqueue(S, { kind: 'zalo', chatId: p.chatId, text, opKey, label: 'Nhắn riêng ' + p.name })) S.stats.autoMsgs++; via = 'dm'; }
    else if (S.settings.groupFallback && S.bot.groupId) { if (enqueue(S, { kind: 'zalo', chatId: S.bot.groupId, text: p.name + ' ơi, ' + text.charAt(0).toLowerCase() + text.slice(1), opKey, label: 'Nhắn trong nhóm cho ' + p.name })) S.stats.autoMsgs++; via = 'group'; }
    if (via === 'none') {
      S.unreach = S.unreach || {};
      if (!S.unreach[p.id] || E.clock(S) - S.unreach[p.id] > 6 * H) { S.unreach[p.id] = E.clock(S); E.log(S, 'error', 'Chưa có đường gửi cho ' + p.name + ': chưa đăng ký Zalo riêng (nhắn bot "đăng ký ' + p.name + '") và nhóm chưa kết nối. Tin vẫn hiện trên trang Nhịp.'); }
    }
    if (mail && p.email && S.settings.emailOn) { enqueue(S, { kind: 'email', to: p.email, subject: mail.subject, html: mail.html, text: mail.text || text, attachments: mail.attachments && mail.attachments.length ? mail.attachments : undefined, opKey: opKey + ':mail', label: 'Email cho ' + p.name }); via += '+mail'; }
    return via;
  };
  E.toChat = (S, chatId, text, opKey) => enqueue(S, { kind: 'zalo', chatId, text, opKey: opKey || 'reply:' + U.uid(), label: 'Trả lời' });
  E.group = (S, text, opKey) => (S.bot.groupId ? enqueue(S, { kind: 'zalo', chatId: S.bot.groupId, text, opKey, label: 'Gửi nhóm' }) : false);

  // ---------- email kèm hướng dẫn ----------
  E.mailFor = (...a) => mailFor(...a);
  function mailFor(S, p, tasks, head) {
    const rows = tasks.map((t) => {
      const sh = S.shipments.find((s) => s.id === t.shipmentId);
      return '<tr><td style="padding:6px 10px 6px 0;font-weight:600">' + U.esc(t.code) + '</td><td style="padding:6px 10px 6px 0">' + U.esc(t.title) + (sh ? ' <span style="color:#5b6b80">(lô ' + U.esc(sh.code) + ')</span>' : '') + '</td><td style="padding:6px 0;white-space:nowrap">' + U.esc(U.when(t.due)) + '</td></tr>';
    }).join('');
    const guides = tasks.map((t) => { const k = SOP.knowFor(t); return '<div style="margin:16px 0 0;padding:12px 14px;border-left:3px solid ' + (SOP.COLORS[t.role] || '#0e1d3a') + ';background:#f7f6f3"><b>' + U.esc(t.code + ' · ' + t.title) + '</b><p style="margin:8px 0 4px;font-weight:600">Các bước</p><ol style="margin:0;padding-left:20px">' + SOP.guideFor(t).map((g) => '<li>' + U.esc(g) + '</li>').join('') + '</ol>' + (k.why ? '<p style="margin:8px 0 2px;font-weight:600">Vì sao quan trọng</p><p style="margin:0">' + U.esc(k.why) + '</p>' : '') + (k.terms.length ? '<p style="margin:8px 0 2px;font-weight:600">Thuật ngữ</p><ul style="margin:0;padding-left:20px">' + k.terms.map((x) => '<li>' + U.esc(x) + '</li>').join('') + '</ul>' : '') + (k.mistakes.length ? '<p style="margin:8px 0 2px;font-weight:600;color:#9b2738">Lỗi hay gặp</p><ul style="margin:0;padding-left:20px">' + k.mistakes.map((x) => '<li>' + U.esc(x) + '</li>').join('') + '</ul>' : '') + '</div>'; }).join('');
    return {
      subject: '[Nhịp] ' + head + ' (' + tasks.length + ' việc)',
      html: '<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;line-height:1.55;color:#132033;max-width:600px"><p>Chào ' + U.esc(p.name) + ',</p><p>' + U.esc(head) + ':</p><table style="border-collapse:collapse">' + rows + '</table>' + guides + '<p style="margin-top:16px">Xong việc nào thì nhắn cho Bot Nhịp trên Zalo, ví dụ "xong ' + U.esc(tasks[0].code) + '". Vướng thì nhắn "vướng ' + U.esc(tasks[0].code) + ' lý do".</p><p style="color:#8593a6;font-size:12px">Email tự động từ Nhịp. Hướng dẫn là quy trình mẫu của nhóm.</p></div>',
      text: head + '\n' + tasks.map((t) => t.code + ' ' + t.title + ' · hạn ' + U.when(t.due)).join('\n')
    };
  }

  // ---------- lập kế hoạch từ file ----------
  // Hạn rơi vào ban đêm (21h đến 7h) thì kéo về 18h tối hôm trước nếu còn kịp; việc tính từ lúc giao thì dời sang 7h30 sáng.
  function workHours(due, now, fromNow) {
    due = noSunday(due, now, fromNow);
    const d = new Date(due), hr = d.getHours();
    if (hr >= 7 && hr < 21) return due;
    if (fromNow) { const m = new Date(due); if (hr >= 21) m.setDate(m.getDate() + 1); m.setHours(7, 30, 0, 0); return m.getTime(); }
    const e = new Date(due); if (hr < 7) e.setDate(e.getDate() - 1); e.setHours(18, 0, 0, 0);
    return e.getTime() >= now + H ? e.getTime() : due;
  }
  // Hạn rơi vào Chủ nhật thì kéo về 17h thứ Bảy (nếu còn kịp); việc tính từ lúc giao thì dời sang 7h30 thứ Hai
  function noSunday(due, now, fromNow) {
    const d = new Date(due); if (d.getDay() !== 0) return due;
    if (fromNow) { const mon = new Date(due); mon.setDate(mon.getDate() + 1); mon.setHours(7, 30, 0, 0); return mon.getTime(); }
    const sat = new Date(due); sat.setDate(sat.getDate() - 1); sat.setHours(17, 0, 0, 0);
    return sat.getTime() >= now + H ? sat.getTime() : due; // không kịp thì giữ nguyên, không bao giờ dời qua sau mốc cut-off
  }
  E.workHours = workHours;
  // Trả về bản nháp. Không đổi S. ai: kết quả Gemini (nếu có) cho yêu cầu tự do hoặc để bổ sung thông tin lô.
  E.buildPlan = (S, { text, name }, ai) => {
    const now = E.clock(S);
    const notes = [];
    let by = 'rules';
    const sh = P.extractShipment(text, now);
    if (ai && ai.shipment) {
      const a = ai.shipment;
      ['code', 'booking', 'container', 'customer', 'contact', 'vessel', 'pol', 'pod'].forEach((k) => { if (!sh[k] && a[k]) { sh[k] = String(a[k]); by = 'rules+gemini'; } });
      ['si', 'vgm', 'cy', 'etd'].forEach((k) => { if (!sh.cutoffs[k] && a[k]) { const ms = U.parseWhen(String(a[k]), now) || Date.parse(a[k]); if (ms) { sh.cutoffs[k] = ms; by = 'rules+gemini'; } } });
      sh.isShipment = sh.isShipment || (!!(sh.code || sh.booking) && ['si', 'vgm', 'cy'].some((k) => sh.cutoffs[k]));
    }
    const extra = {};
    const owner = {}; // một lô một người phụ trách mỗi vai trò (trừ bước kiểm chéo)
    const pickRole = (role, effort, exclude) => { if (!exclude && owner[role]) { extra[owner[role]] = (extra[owner[role]] || 0) + (effort || 30); return owner[role]; } const p = E.pickForRole(S, role, extra, exclude) || ((m) => (m.id !== exclude ? m : null))(E.manager(S)) || E.manager(S); extra[p.id] = (extra[p.id] || 0) + (effort || 30); if (!exclude) owner[role] = p.id; if (p.role !== role) notes.push((exclude ? 'Kiểm chéo cần người thứ hai: chỉ có 1 người làm ' + roleLabel(role) + ' nên giao cho ' : 'Chưa có ai giữ vai trò ' + roleLabel(role) + ' (hoặc đang vắng), tạm giao cho ') + p.name); return p.id; };
    let tasks = [], kind;
    if (sh.isShipment) {
      kind = 'shipment';
      const c = sh.cutoffs;
      // Mốc thiếu thì suy ra từ mốc khác để vẫn lập đủ kế hoạch, và ghi rõ để người duyệt sửa.
      if (!c.si && c.vgm) { c.si = c.vgm - 7 * H; notes.push('Booking không ghi cut-off SI, tạm tính trước VGM 7 giờ'); }
      if (!c.vgm && c.si) { c.vgm = c.si + 7 * H; notes.push('Booking không ghi cut-off VGM, tạm tính sau SI 7 giờ'); }
      if (!c.cy && c.vgm) { c.cy = c.vgm + 19 * H; notes.push('Booking không ghi CY cut-off, tạm tính sau VGM 19 giờ'); }
      if (!c.etd && c.cy) { c.etd = c.cy + 20 * H; notes.push('Booking không ghi ETD, tạm tính sau CY 20 giờ'); }
      tasks = SOP.FCL_EXPORT.map((st) => {
        const base = st.anchor === 'now' ? now : c[st.anchor];
        let due = Math.round((base + st.offH * H) / (15 * MIN)) * 15 * MIN;
        due = workHours(due, now, st.anchor === 'now');
        let urgent = false;
        if (due < now + 30 * MIN) { due = now + 60 * MIN; urgent = true; }
        return { tmp: st.key, title: st.title, role: st.role, personId: null, notSameAs: st.notSameAs, due, deps: st.deps.slice(), guide: st.guide, docs: st.docs || [], anchor: st.anchor, offH: st.offH, urgent, effort: st.effort || 30 };
      });
      // Giao người theo thứ tự; bước kiểm chéo phải là người khác người soạn (nguyên tắc 4 mắt)
      tasks.forEach((t) => { const ex = t.notSameAs ? (tasks.find((x) => x.tmp === t.notSameAs) || {}).personId : null; t.personId = pickRole(t.role, t.effort, ex); delete t.notSameAs; });
      notes.push(...P.dataChecks(text, sh));
      if (tasks.some((t) => t.urgent)) notes.push('Một số mốc đã quá sát giờ hiện tại, Nhịp đặt hạn sau 1 giờ và đánh dấu gấp');
      // File mẫu có ngày cố định: nếu mốc đã qua hoặc còn quá xa, đề xuất đặt giờ demo về lúc vừa nhận booking
      const first = Math.min(...['si', 'vgm', 'cy'].map((k) => c[k]).filter(Boolean));
      if (first < now + 3 * H || first > now + 4 * 24 * H) var align = first - 26 * H;
      const ex = S.shipments.find((x) => (sh.code && x.code === sh.code) || (sh.booking && x.booking === sh.booking));
      if (ex) { const n = S.tasks.filter((t) => t.shipmentId === ex.id && t.status !== 'cancelled').length; if (n) notes.push('Lô ' + ex.code + ' đã có ' + n + ' việc. Duyệt lần này chỉ thêm các bước còn thiếu, không tạo trùng.'); }
    } else {
      const rows = P.parseTable(text, now);
      let items;
      if (rows && rows.length) { kind = 'table'; items = rows; }
      else if (ai && Array.isArray(ai.tasks) && ai.tasks.length) { kind = 'free'; by = 'gemini'; items = ai.tasks.slice(0, 15).map((t) => ({ title: String(t.title || '').slice(0, 160), who: t.person || t.role || '', due: t.due ? U.parseWhen(String(t.due), now) || Date.parse(t.due) : null })); }
      else { kind = 'free'; items = P.splitLines(text, now); if (items.length) notes.push('Chia theo từng dòng bằng quy tắc (chưa dùng Gemini)'); }
      tasks = items.filter((i) => i.title).map((i, idx) => {
        let p = i.who ? E.findPerson(S, i.who) : null;
        const role = p ? p.role : (SOP.ROLES[i.who] ? i.who : SOP.guessRole(i.title));
        const personId = p ? p.id : pickRole(role);
        if (p) extra[p.id] = (extra[p.id] || 0) + 1;
        const tomorrow = new Date(now); tomorrow.setDate(tomorrow.getDate() + 1); tomorrow.setHours(17, 0, 0, 0);
        return { tmp: 't' + idx, title: i.title, role, personId, due: i.due || tomorrow.getTime(), deps: [], guide: 'generic', docs: [], effort: 30 };
      });
    }
    return { id: U.uid(), name: name || 'Nội dung dán vào', kind, by, createdAt: now, status: 'draft', shipment: sh.isShipment ? sh : null, tasks, notes, align: typeof align !== 'undefined' ? align : null };
  };

  E.addDraft = (S, plan) => {
    S.plans = S.plans.filter((p) => p.status !== 'draft');
    S.approvals = S.approvals.filter((a) => !(a.kind === 'plan' && a.status === 'pending'));
    S.plans.push(plan);
    S.approvals.push({ id: U.uid(), kind: 'plan', planId: plan.id, status: 'pending', at: E.clock(S), title: 'Duyệt kế hoạch: ' + plan.tasks.length + ' việc' + (plan.shipment ? ' cho lô ' + (plan.shipment.code || plan.shipment.booking) : '') });
    E.log(S, 'plan', 'Lập kế hoạch từ ' + plan.name + ': ' + plan.tasks.length + ' việc, chia cho ' + new Set(plan.tasks.map((t) => t.personId)).size + ' người' + (plan.by !== 'rules' ? ' (có dùng Gemini)' : ''));
    if (S.settings.autoAssign) return E.approvePlan(S, plan.id, 'Nhịp (tự giao)');
    return { planId: plan.id };
  };

  // Duyệt: tạo lô, tạo việc, nhắn từng người.
  E.approvePlan = (S, planId, by, edits) => {
    const plan = S.plans.find((p) => p.id === planId);
    if (!plan || plan.status !== 'draft') return { error: 'Kế hoạch không còn chờ duyệt' };
    if (edits) edits.forEach((e) => { const t = plan.tasks.find((x) => x.tmp === e.tmp); if (t) { if (e.personId) t.personId = e.personId; if (e.due) t.due = e.due; if (e.remove) t.removed = true; } });
    const now = E.clock(S);
    let ship = null;
    if (plan.shipment) {
      const s = plan.shipment;
      ship = S.shipments.find((x) => (s.code && x.code === s.code) || (s.booking && x.booking === s.booking));
      if (!ship) {
        ship = { id: U.uid(), code: s.code || s.booking, booking: s.booking, container: s.container, containers: (s.containers && s.containers.length ? s.containers : [s.container].filter(Boolean)), customer: s.customer, contact: s.contact, vessel: s.vessel, pol: s.pol, pod: s.pod, cargo: s.cargo, cutoffs: Object.assign({}, s.cutoffs), docs: SOP.DOCS.map((d) => ({ name: d, done: false })), alerts: {}, createdAt: now, source: plan.name, timeline: [] };
        S.shipments.push(ship);
      }
      ship.timeline.push({ at: now, text: 'Mở hồ sơ lô từ ' + plan.name });
    }
    const idOf = {};
    let live = plan.tasks.filter((t) => !t.removed);
    if (ship) {
      // Booking gửi lại hoặc bấm duyệt hai lần: bỏ các bước lô này đã có, không tạo việc trùng
      const have = new Set(S.tasks.filter((t) => t.shipmentId === ship.id && t.status !== 'cancelled').map((t) => t.guide + '|' + t.title));
      const skip = live.filter((t) => have.has(t.guide + '|' + t.title));
      if (skip.length) { skip.forEach((t) => { const ex = S.tasks.find((x) => x.shipmentId === ship.id && x.guide === t.guide && x.title === t.title); if (ex) idOf[t.tmp] = ex.code; }); live = live.filter((t) => !skip.includes(t)); }
      if (!live.length) { plan.status = 'approved'; S.approvals.forEach((a) => { if (a.planId === planId && a.status === 'pending') a.status = 'done'; }); E.log(S, 'plan', 'Lô ' + ship.code + ' đã đủ việc, không tạo thêm (tránh trùng)'); return { created: 0, delivery: [], duplicate: true }; }
    }
    live.forEach((t) => { S.seq++; idOf[t.tmp] = 'NH-' + String(S.seq).padStart(3, '0'); });
    const created = live.map((t) => {
      const deps = t.deps.filter((d) => idOf[d]).map((d) => idOf[d]);
      const task = { id: idOf[t.tmp], code: idOf[t.tmp], title: t.title, role: t.role, personId: t.personId, shipmentId: ship ? ship.id : null, due: t.due, anchor: t.anchor || null, offH: t.offH, deps, guide: t.guide, docs: t.docs || [], effort: t.effort || 30, steps: t.steps, know: t.know, incidentId: t.incidentId || null, status: deps.length ? 'waiting' : 'todo', progress: 0, urgent: !!t.urgent, createdAt: now, planId: plan.id, rem: {}, history: [{ at: now, text: 'Giao cho ' + pname(S, t.personId) + ' (' + roleLabel(t.role) + ')' + (by ? ', ' + by + ' duyệt' : '') }] };
      S.tasks.push(task);
      return task;
    });
    plan.status = 'approved'; plan.approvedBy = by; plan.approvedAt = now; plan.taskIds = created.map((t) => t.id);
    S.approvals.forEach((a) => { if (a.planId === planId && a.status === 'pending') { a.status = 'done'; a.doneBy = by; } });
    S.stats.plans++; S.stats.tasks += created.length;
    save(S, 'plan'); save(S, 'assignMsg', new Set(created.map((t) => t.personId)).size);
    // Mỗi người nhận một tin gộp tất cả việc của mình, việc làm được ngay đặt lên đầu.
    const byPerson = {};
    created.forEach((t) => { (byPerson[t.personId] = byPerson[t.personId] || []).push(t); });
    const delivery = [];
    for (const [pid, list] of Object.entries(byPerson)) {
      list.sort((a, b) => (a.status === 'todo' ? 0 : 1) - (b.status === 'todo' ? 0 : 1) || a.due - b.due);
      const p = S.people.find((x) => x.id === pid);
      const lines = list.map((t, i) => (i + 1) + '. ' + t.code + ' · ' + t.title + '\n   Hạn: ' + U.when(t.due) + (t.status === 'waiting' ? ' (bắt đầu sau khi ' + t.deps.join(', ') + ' xong)' : t.urgent ? ' · GẤP' : ''));
      const first = list.find((t) => t.status === 'todo');
      const kn = first ? SOP.knowFor(first) : null;
      const guide = first ? '\n\nCách làm ' + first.code + ':\n' + SOP.guideFor(first).map((g) => '- ' + g).join('\n') + (kn && kn.why ? '\nVì sao quan trọng: ' + kn.why : '') + (kn && kn.mistakes.length ? '\nLỗi hay gặp: ' + kn.mistakes.join('; ') : '') : '';
      const text = 'Nhịp giao việc' + (ship ? ' lô ' + ship.code : '') + ' (' + roleLabel(p.role) + '):\n' + lines.join('\n') + guide + '\n\nTrả lời: "nhận" · "xong ' + list[0].code + '" · "vướng ' + list[0].code + ' lý do" · "việc" để xem lại.';
      const via = E.dm(S, pid, text, 'assign:' + plan.id + ':' + pid, mailFor(S, p, list, 'Bạn được giao việc' + (ship ? ' lô ' + ship.code : '')));
      list.forEach((t) => { t.deliveredVia = via; t.history.push({ at: now, text: via === 'none' ? 'Chưa gửi được: ' + p.name + ' chưa đăng ký Zalo và nhóm chưa kết nối' : 'Đã gửi ' + (via.startsWith('dm') ? 'tin riêng' : 'tin trong nhóm') + (via.includes('mail') ? ' và email' : '') }); });
      delivery.push({ name: p.name, via, count: list.length });
    }
    if (ship) E.group(S, 'Nhịp đã mở lô ' + ship.code + (ship.customer ? ' (' + ship.customer + ')' : '') + ': ' + created.length + ' việc cho ' + delivery.map((d) => d.name + ' ' + d.count).join(', ') + '. Cut-off SI ' + U.when(ship.cutoffs.si) + '.', 'grp-plan:' + plan.id);
    E.log(S, 'assign', (by || 'Nhịp') + ' duyệt kế hoạch. Đã giao ' + created.length + ' việc: ' + delivery.map((d) => d.name + ' (' + d.count + (d.via === 'none' ? ', chưa gửi được' : '') + ')').join(', '));
    return { created: created.length, delivery };
  };

  // ---------- việc ----------
  const openOf = (S, pid) => S.tasks.filter((t) => t.personId === pid && OPEN.includes(t.status)).sort((a, b) => a.due - b.due);
  E.openOf = openOf;
  const hist = (S, t, text) => t.history.push({ at: E.clock(S), text });

  function release(S, done) {
    // Bàn giao: việc nào chờ việc vừa xong mà nay đủ điều kiện thì báo người làm.
    const ready = S.tasks.filter((t) => t.status === 'waiting' && t.deps.includes(done.code) && t.deps.every((d) => { const x = S.tasks.find((y) => y.code === d); return !x || x.status === 'done' || x.status === 'cancelled'; }));
    ready.forEach((t) => {
      t.status = 'todo'; t.readyAt = E.clock(S);
      hist(S, t, 'Sẵn sàng làm vì ' + done.code + ' đã xong');
      const kn = SOP.knowFor(t);
      E.dm(S, t.personId, 'Đến lượt bạn: ' + t.code + ' · ' + t.title + ' (hạn ' + U.when(t.due) + '). ' + pname(S, done.personId) + ' vừa xong ' + done.code + '.\nCách làm:\n' + SOP.guideFor(t).map((g) => '- ' + g).join('\n') + (kn.why ? '\nVì sao quan trọng: ' + kn.why : '') + (kn.mistakes.length ? '\nLỗi hay gặp: ' + kn.mistakes.join('; ') : ''), 'handoff:' + t.code, mailFor(S, S.people.find((x) => x.id === t.personId) || {}, [t], 'Đến lượt bạn làm ' + t.code));
      S.stats.handoffs++; save(S, 'handoff');
      E.log(S, 'handoff', 'Bàn giao: ' + done.code + ' xong, báo ' + pname(S, t.personId) + ' làm ' + t.code);
    });
    return ready;
  }
  E.setDone = (S, t, by, via) => {
    if (!t || t.status === 'done') return null;
    t.status = 'done'; t.progress = 100; t.doneAt = E.clock(S);
    const late = t.doneAt > t.due;
    hist(S, t, 'Xong' + (by ? ' (' + by + (via ? ', ' + via : '') + ')' : '') + (late ? ' · trễ ' + U.dur(t.doneAt - t.due).replace('quá ', '') : ''));
    const sh = S.shipments.find((s) => s.id === t.shipmentId);
    if (sh) {
      (t.docs || []).forEach((dn) => { const d = sh.docs.find((x) => x.name === dn); if (d && !d.done) { d.done = true; sh.timeline.push({ at: t.doneAt, text: 'Đã có ' + dn + ' (' + t.code + ')' }); } });
      sh.timeline.push({ at: t.doneAt, text: t.code + ' xong: ' + t.title });
    }
    E.log(S, 'done', t.code + ' xong: ' + t.title + ' · ' + pname(S, t.personId) + (via ? ' (' + via + ')' : '') + (late ? ' · trễ hạn' : ''));
    S.approvals.forEach((a) => { if (a.taskId === t.id && a.status === 'pending' && a.kind !== 'customer') { a.status = 'done'; a.doneBy = 'tự đóng vì việc đã xong'; } });
    syncIncident(S, t);
    if (sh) milestone(S, sh, t);
    const ready = release(S, t);
    if (sh && S.tasks.filter((x) => x.shipmentId === sh.id).every((x) => x.status === 'done' || x.status === 'cancelled')) {
      E.dm(S, E.manager(S).id, 'Lô ' + sh.code + ' đã xong toàn bộ ' + S.tasks.filter((x) => x.shipmentId === sh.id).length + ' việc.', 'ship-done:' + sh.id);
      E.log(S, 'done', 'Lô ' + sh.code + ' hoàn tất');
      if (E.reviewShipment) E.reviewShipment(S, sh);
    }
    return { ready };
  };
  // Mốc quan trọng: bắt đầu tính thời gian miễn phí cont rỗng, soạn sẵn tin cập nhật cho khách (người duyệt mới gửi)
  function milestone(S, sh, t) {
    const at = t.doneAt;
    if (t.guide === 'truck' && !sh.emptyOut) { sh.emptyOut = at; sh.timeline.push({ at, text: 'Lấy cont rỗng, bắt đầu tính ' + S.settings.detFreeDays + ' ngày miễn phí lưu cont (DET)' }); }
    if (t.guide === 'gatein') { sh.gateIn = at; }
    const msg = { si_submit: 'bên em đã nộp SI cho hãng tàu, trước hạn cut-off ' + U.when(sh.cutoffs.si) + '. Bên em sẽ gửi draft B/L để anh/chị kiểm tra ngay khi hãng tàu phát hành.', gatein: 'container ' + (sh.container || '') + ' đã hạ bãi cảng ' + (sh.pol || '') + ' lúc ' + U.when(at) + ', kịp CY cut-off. Tàu dự kiến chạy ' + U.when(sh.cutoffs.etd) + '.', bl: 'bên em đã gửi draft B/L. Anh/chị kiểm tra tên consignee, số kiện, trọng lượng và phản hồi giúp em trong hôm nay để kịp phát hành.' }[t.guide];
    if (!msg || !S.settings.customerUpdates) return;
    // Mỗi mốc chỉ soạn một tin cho khách, kể cả khi việc bị mở lại rồi xong lại
    if (S.approvals.some((a) => a.kind === 'customer' && a.taskId === t.id && /xong\)$/.test(a.title || ''))) return;
    S.approvals.push({ id: U.uid(), kind: 'customer', taskId: t.id, status: 'pending', at, title: 'Cập nhật cho khách lô ' + sh.code + ' (' + t.code + ' xong)', detail: 'Chào ' + (sh.contact || 'anh/chị') + ', lô ' + sh.code + (sh.booking ? ' (booking ' + sh.booking + ')' : '') + ': ' + msg });
    E.log(S, 'approve', 'Soạn sẵn tin cập nhật cho khách lô ' + sh.code + ' sau ' + t.code);
  }
  E.toggleDoc = (S, shipmentId, name) => {
    const sh = S.shipments.find((x) => x.id === shipmentId); if (!sh) return null;
    const d = sh.docs.find((x) => x.name === name); if (!d) return null;
    d.done = !d.done; sh.timeline.push({ at: E.clock(S), text: (d.done ? 'Đã có ' : 'Đánh dấu còn thiếu ') + name + ' (trên trang Nhịp)' });
    if (!d.done && sh.alerts) Object.keys(sh.alerts).forEach((k) => { if (k.toUpperCase() === name) delete sh.alerts[k]; });
    return d;
  };
  // Nghỉ phép hoặc vắng: bàn giao toàn bộ việc đang mở cho người cùng vai trò nhẹ việc nhất (không có thì trưởng nhóm)
  E.setAway = (S, pid, on, by) => {
    const p = S.people.find((x) => x.id === pid); if (!p) return { error: 'Không thấy người này' };
    if (!on) { p.away = null; E.log(S, 'people', p.name + ' đã quay lại làm việc'); return { moved: 0 }; }
    const backup = E.backupFor(S, p);
    if (!backup) return { error: 'Không còn ai để bàn giao' };
    p.away = { at: E.clock(S), backupId: backup.id };
    const open = S.tasks.filter((t) => t.personId === p.id && OPEN.includes(t.status));
    open.forEach((t) => { t.personId = backup.id; t.rem = {}; if (t.status === 'accepted') t.status = 'todo'; hist(S, t, 'Bàn giao từ ' + p.name + ' (vắng) sang ' + backup.name); });
    if (open.length) {
      const lines = open.map((t) => { const sh = S.shipments.find((x) => x.id === t.shipmentId); return '- ' + t.code + ' · ' + t.title + (sh ? ' (lô ' + sh.code + ')' : '') + ' · hạn ' + U.when(t.due) + (t.progress ? ' · đã làm ' + t.progress + '%' : '') + (t.blockReason && t.status === 'blocked' ? ' · đang vướng: ' + t.blockReason : ''); }).join('\n');
      E.dm(S, backup.id, p.name + ' vắng, Nhịp bàn giao ' + open.length + ' việc cho bạn:\n' + lines + '\nCách làm và kiến thức của từng việc có trong email và trên trang Nhịp. Nhắn "nhận" để xác nhận.', 'away:' + p.id + ':' + p.away.at, mailFor(S, backup, open, 'Bàn giao việc từ ' + p.name));
      const mgr = E.manager(S); if (mgr.id !== backup.id) E.dm(S, mgr.id, p.name + ' vắng. Nhịp đã bàn giao ' + open.length + ' việc cho ' + backup.name + '.', 'away-mgr:' + p.id + ':' + p.away.at);
    }
    E.log(S, 'reassign', p.name + ' vắng' + (by ? ' (' + by + ' báo)' : '') + ': bàn giao ' + open.length + ' việc cho ' + backup.name);
    return { moved: open.length, backup: backup.name };
  };
  E.setBlocked = (S, t, reason, by) => {
    // Việc đã xong hoặc đã huỷ: báo vấn đề KHÔNG được đổi trạng thái. Chỉ trưởng nhóm mở lại bằng lệnh rõ ràng.
    if (t.status === 'done' || t.status === 'cancelled') {
      const was = t.status;
      hist(S, t, 'Được báo vấn đề sau khi ' + (was === 'done' ? 'đã xong' : 'đã huỷ') + ': ' + reason + (by ? ' (' + by + ')' : '') + '. Trạng thái giữ nguyên.');
      const title = t.code + ' (' + (was === 'done' ? 'đã xong' : 'đã huỷ') + ') được báo có vấn đề';
      if (!S.approvals.some((a) => a.kind === 'issue' && a.taskId === t.id && a.status === 'pending' && a.detail === reason)) S.approvals.push({ id: U.uid(), kind: 'issue', taskId: t.id, status: 'pending', at: E.clock(S), title, detail: reason });
      E.dm(S, E.manager(S).id, title + ' bởi ' + (by || 'nhân viên') + ': ' + reason + '\nTrạng thái vẫn là ' + (was === 'done' ? 'Xong' : 'Đã huỷ') + '. Nếu cần làm lại, nhắn "mở lại ' + t.code + '" hoặc bấm Mở lại trên trang Nhịp.', 'issue:' + t.id + ':' + U.norm(reason).slice(0, 40));
      E.log(S, 'blocked', title + ': ' + reason + ' · giữ trạng thái ' + was);
      return 'kept';
    }
    t.status = 'blocked'; t.blockReason = reason; t.blockedAt = E.clock(S);
    hist(S, t, 'Vướng: ' + reason + (by ? ' (' + by + ')' : ''));
    const mgr = E.manager(S);
    const sh = S.shipments.find((s) => s.id === t.shipmentId);
    const needsCustomer = /khach|consignee|invoice|packing|chung tu|xac nhan/.test(U.norm(reason));
    if (!S.approvals.some((a) => a.kind === 'blocked' && a.taskId === t.id && a.status === 'pending')) S.approvals.push({ id: U.uid(), kind: 'blocked', taskId: t.id, status: 'pending', at: E.clock(S), title: t.code + ' của ' + pname(S, t.personId) + ' đang vướng', detail: reason });
    if (needsCustomer && sh && !S.approvals.some((a) => a.kind === 'customer' && a.taskId === t.id && a.status === 'pending')) {
      const sales = E.pickForRole(S, 'sales');
      S.approvals.push({ id: U.uid(), kind: 'customer', taskId: t.id, status: 'pending', at: E.clock(S), title: 'Tin nhắn khách cho lô ' + sh.code, detail: 'Chào ' + (sh.contact || 'anh/chị') + ', bên em đang chuẩn bị lô ' + sh.code + ' (booking ' + (sh.booking || '') + '). Để kịp cut-off ' + U.when(sh.cutoffs.si) + ', nhờ anh/chị hỗ trợ: ' + reason.replace(/^(khách|khach)\s*/i, '') + '. Em cảm ơn ạ.', owner: sales ? sales.name : '' });
    }
    E.dm(S, mgr.id, t.code + ' của ' + pname(S, t.personId) + ' đang vướng: ' + reason + '\nViệc: ' + t.title + ' · hạn ' + U.when(t.due) + (needsCustomer ? '\nNhịp đã soạn sẵn tin cho khách trên trang Nhịp, chờ bạn duyệt.' : '') + '\nTrả lời "gia hạn ' + t.code + ' 17h mai" hoặc xử lý trên trang Nhịp.', 'blocked:' + t.code + ':' + U.hash(reason));
    S.stats.escalations++; save(S, 'escalate');
    E.log(S, 'blocked', t.code + ' vướng: ' + reason + ' · đã báo ' + mgr.name);
  };
  E.setDue = (S, t, due, by, why, unblock) => {
    const old = t.due; t.due = due; t.rem = {};
    hist(S, t, 'Đổi hạn ' + U.when(old) + ' → ' + U.when(due) + (why ? ' (' + why + ')' : '') + (by ? ' · ' + by : ''));
    if (unblock && t.status === 'blocked') t.status = t.deps.length && t.deps.some((d) => { const x = S.tasks.find((y) => y.code === d); return x && x.status !== 'done'; }) ? 'waiting' : 'todo';
  };

  // Dời mốc của lô: tính lại hạn mọi việc gắn với mốc đó, báo đúng người bị ảnh hưởng.
  E.moveCutoff = (S, sh, anchor, when, by) => {
    const old = sh.cutoffs[anchor];
    sh.cutoffs[anchor] = when; sh.alerts = {};
    sh.timeline.push({ at: E.clock(S), text: 'Đổi ' + anchor.toUpperCase() + ' ' + (old ? U.when(old) : '') + ' → ' + U.when(when) + (by ? ' (' + by + ')' : '') });
    const moved = S.tasks.filter((t) => t.shipmentId === sh.id && t.anchor === anchor && OPEN.includes(t.status));
    const per = {};
    moved.forEach((t) => { const nd = Math.round((when + (t.offH || 0) * H) / (15 * MIN)) * 15 * MIN; E.setDue(S, t, nd, by, 'dời cut-off ' + anchor.toUpperCase()); (per[t.personId] = per[t.personId] || []).push(t); });
    Object.entries(per).forEach(([pid, list]) => E.dm(S, pid, 'Hãng tàu dời cut-off ' + anchor.toUpperCase() + ' lô ' + sh.code + ' sang ' + U.when(when) + '. Hạn mới:\n' + list.map((t) => t.code + ' · ' + t.title + ': ' + U.when(t.due)).join('\n'), 'cutoff:' + sh.id + ':' + anchor + ':' + when + ':' + pid));
    E.group(S, 'Lô ' + sh.code + ': cut-off ' + anchor.toUpperCase() + ' dời sang ' + U.when(when) + '. Nhịp đã cập nhật ' + moved.length + ' việc và báo người phụ trách.', 'grp-cutoff:' + sh.id + ':' + anchor + ':' + when);
    save(S, 'cutoff');
    E.log(S, 'cutoff', 'Lô ' + sh.code + ': dời ' + anchor.toUpperCase() + ' sang ' + U.when(when) + ', tính lại ' + moved.length + ' việc' + (by ? ' (' + by + ')' : ''));
    return moved.length;
  };

  // ---------- sự cố: hàng vỡ, đổ hàng, cont hư, rớt tàu, xe trễ, sai chứng từ ----------
  E.reportIncident = (S, { type, text, by, shipmentId, via, container }) => {
    const def = SOP.INCIDENTS[type]; if (!def) return null;
    const now = E.clock(S);
    { const m = U.cleanMail(text); if (m.subject) text = m.subject + '\n' + m.body; }
    S.incidents = S.incidents || []; S.incSeq = (S.incSeq || 0) + 1;
    const low = String(text).toUpperCase();
    const sh = (shipmentId && S.shipments.find((x) => x.id === shipmentId)) || S.shipments.find((x) => [x.code, x.container, x.booking].some((k) => k && low.includes(String(k).toUpperCase()))) || S.shipments[S.shipments.length - 1] || null;
    const cont = container || (String(text).toUpperCase().match(/\b[A-Z]{3}U\d{7}\b/) || [])[0] || (sh && sh.containers && sh.containers.length === 1 ? sh.containers[0] : sh ? sh.container : '') || '';
    const inc = { id: U.uid(), code: 'SC-' + String(S.incSeq).padStart(3, '0'), type, label: def.label, sev: def.sev, text: String(text).slice(0, 400), by: by || '', via: via || '', at: now, status: 'open', container: cont, shipmentId: sh ? sh.id : null, taskIds: [], ack: false, timeline: [{ at: now, text: 'Báo sự cố' + (by ? ' (' + by + ')' : '') + ': ' + String(text).slice(0, 160) }] };
    const extra = {};
    def.steps.forEach((st) => {
      const p = E.pickForRole(S, st.role, extra) || E.manager(S); extra[p.id] = (extra[p.id] || 0) + (st.effort || 30);
      S.seq++; const code = 'NH-' + String(S.seq).padStart(3, '0');
      const t = { id: code, code, title: st.title + (sh ? ' (lô ' + sh.code + ')' : ''), role: st.role, personId: p.id, shipmentId: sh ? sh.id : null, due: now + st.offH * H, deps: [], guide: 'generic', docs: [], effort: st.effort || 30, steps: [st.title], know: st.know && st.know.length ? st.know : null, incidentId: inc.id, status: 'todo', progress: 0, urgent: true, createdAt: now, rem: {}, history: [{ at: now, text: 'Tạo từ sự cố ' + inc.code + ', giao ' + p.name }] };
      S.tasks.push(t); inc.taskIds.push(t.id);
      E.dm(S, p.id, 'SỰ CỐ ' + inc.code + ' · ' + def.label + (sh ? ' · lô ' + sh.code : '') + '\nViệc của bạn: ' + code + ' · ' + st.title + ' (cần xong trước ' + U.when(t.due) + ')' + (st.know && st.know.length ? '\nLưu ý: ' + st.know.join('; ') : '') + '\nXong thì nhắn "xong ' + code + '".', 'inc:' + inc.id + ':' + code);
    });
    S.incidents.push(inc);
    if (sh) sh.timeline.push({ at: now, text: 'Sự cố ' + inc.code + ': ' + def.label });
    const mgr = E.manager(S);
    E.dm(S, mgr.id, 'SỰ CỐ ' + inc.code + ' (' + def.sev + '): ' + def.label + (sh ? ' · lô ' + sh.code : '') + '\nNgười báo: ' + (by || 'không rõ') + '\nNội dung: ' + String(text).slice(0, 200) + '\nNhịp đã phân công ' + inc.taskIds.length + ' việc: ' + inc.taskIds.map((id) => { const t = S.tasks.find((x) => x.id === id); return id + ' ' + pname(S, t.personId); }).join(', ') + '.', 'inc-mgr:' + inc.id);
    E.group(S, 'Sự cố ' + inc.code + ': ' + def.label + (sh ? ' (lô ' + sh.code + ')' : '') + '. Nhịp đã phân công xử lý.', 'inc-grp:' + inc.id);
    S.stats.escalations++; save(S, 'escalate');
    E.log(S, 'incident', 'Sự cố ' + inc.code + ' ' + def.label + (sh ? ' lô ' + sh.code : '') + ' · phân công ' + inc.taskIds.length + ' việc' + (by ? ' · ' + by + ' báo' : ''));
    return inc;
  };
  const syncIncident = (S, t) => {
    if (!t.incidentId) return;
    const inc = (S.incidents || []).find((x) => x.id === t.incidentId); if (!inc) return;
    const ts = inc.taskIds.map((id) => S.tasks.find((x) => x.id === id)).filter(Boolean);
    inc.timeline.push({ at: E.clock(S), text: t.code + ' xong: ' + t.title });
    if (ts.every((x) => x.status === 'done' || x.status === 'cancelled')) { inc.status = 'closed'; inc.closedAt = E.clock(S); inc.timeline.push({ at: inc.closedAt, text: 'Đã xử lý xong sự cố' }); E.log(S, 'incident', 'Sự cố ' + inc.code + ' đã xử lý xong'); E.dm(S, E.manager(S).id, 'Sự cố ' + inc.code + ' (' + inc.label + ') đã xử lý xong ' + ts.length + ' việc.', 'inc-close:' + inc.id); }
    else inc.status = 'handling';
  };

  // ---------- chỉ số cam kết: dựa trên giờ nhận việc và giờ báo xong ----------
  // Chấm công bằng: việc đến tay quá muộn (nhận lúc đã không đủ thời gian làm) không tính đúng hay trễ cho người nhận
  E.fairDone = (t) => !((t.readyAt || t.createdAt) + (t.effort || 30) * MIN > t.due);
  E.MIN_SAMPLE = 3; // ít hơn 3 việc xong thì chưa chấm điểm
  E.metrics = (S) => {
    const now = E.clock(S);
    const per = S.people.map((p) => {
      const mine = S.tasks.filter((t) => t.personId === p.id && t.status !== 'cancelled');
      const open = mine.filter((t) => OPEN.includes(t.status));
      const done = mine.filter((t) => t.status === 'done');
      const rated = done.filter(E.fairDone);
      const onTime = rated.filter((t) => t.doneAt <= t.due).length;
      const early = rated.filter((t) => t.due - t.doneAt >= H).length;
      const acc = mine.filter((t) => t.acceptedAt).map((t) => (t.acceptedAt - (t.readyAt || t.createdAt)) / MIN).filter((x) => x >= 0);
      const avgAcc = acc.length ? acc.reduce((a, b) => a + b, 0) / acc.length : null;
      const lateOpen = open.filter((t) => t.due < now).length;
      const loadMin = open.reduce((a, t) => a + (t.effort || 30), 0);
      const doneMin = done.reduce((a, t) => a + (t.effort || 30), 0);
      const onTimeRate = rated.length ? onTime / rated.length : null;
      const resp = avgAcc == null ? null : Math.max(0, Math.min(1, 1 - avgAcc / 240)); // nhận trong 4 giờ
      const parts = rated.length < E.MIN_SAMPLE ? [] : [[onTimeRate, .6], [early / rated.length, .2], [resp, .2]].filter((x) => x[0] != null);
      const w = parts.reduce((a, x) => a + x[1], 0);
      let score = w ? parts.reduce((a, x) => a + x[0] * x[1], 0) / w : null;
      if (score != null && lateOpen) score = Math.max(0, score - 0.1 * lateOpen);
      return { id: p.id, name: p.name, role: p.role, open: open.length, done: done.length, rated: rated.length, onTime, early, onTimeRate, avgAcc, lateOpen, loadMin, doneMin, score };
    });
    const scored = per.filter((x) => x.score != null);
    return { per, team: scored.length ? scored.reduce((a, x) => a + x.score, 0) / scored.length : null };
  };

  // ---------- duyệt ----------
  E.resolveApproval = (S, id, ok, by, extra) => {
    const a = S.approvals.find((x) => x.id === id);
    if (!a || a.status !== 'pending') return { error: 'Mục này không còn chờ duyệt' };
    if (a.kind === 'plan') return ok ? E.approvePlan(S, a.planId, by, extra && extra.edits) : (a.status = 'rejected', S.plans.forEach((p) => { if (p.id === a.planId) p.status = 'rejected'; }), E.log(S, 'plan', by + ' bỏ kế hoạch'), {});
    if (a.kind === 'away') { a.status = ok ? 'done' : 'rejected'; a.doneBy = by; const lv = (S.leaves || []).find((l) => l.id === a.leaveId); if (lv) lv.status = ok ? 'approved' : 'rejected'; const p = S.people.find((x) => x.id === a.personId); if (!ok) { if (p) E.dm(S, p.id, by + ' chưa duyệt bàn giao. Bạn liên hệ trưởng nhóm nhé.', 'away-no:' + a.id); return {}; } const res = E.setAway(S, a.personId, true, by); if (p && !res.error) E.dm(S, p.id, by + ' đã duyệt. ' + res.moved + ' việc của bạn đã chuyển cho ' + res.backup + '.', 'away-ok:' + a.id); return res; }
    if (a.kind === 'cancelShip') {
      a.status = ok ? 'done' : 'rejected'; a.doneBy = by; if (!ok) return {};
      const sh = S.shipments.find((x) => x.id === a.shipmentId); if (!sh) return { error: 'Không thấy lô' };
      const open = S.tasks.filter((t) => t.shipmentId === sh.id && OPEN.includes(t.status));
      open.forEach((t) => { t.status = 'cancelled'; hist(S, t, 'Huỷ vì lô ' + sh.code + ' bị huỷ (' + by + ')'); });
      [...new Set(open.map((t) => t.personId))].forEach((pid) => E.dm(S, pid, 'Lô ' + sh.code + ' đã huỷ. Bạn dừng các việc: ' + open.filter((t) => t.personId === pid).map((t) => t.code).join(', ') + '.', 'cancel:' + sh.id + ':' + pid));
      sh.status = 'cancelled'; sh.timeline.push({ at: E.clock(S), text: 'Lô bị huỷ, dừng ' + open.length + ' việc (' + by + ')' });
      S.approvals.forEach((x) => { if (x.status === 'pending' && open.some((t) => t.id === x.taskId)) x.status = 'done'; });
      E.log(S, 'approve', by + ' huỷ lô ' + sh.code + ', dừng ' + open.length + ' việc'); return { cancelled: open.length };
    }
    const t = S.tasks.find((x) => x.id === a.taskId);
    a.status = ok ? 'done' : 'rejected'; a.doneBy = by;
    if (a.kind === 'extend' && ok && t) {
      E.setDue(S, t, a.newDue, by, 'gia hạn', true);
      E.dm(S, t.personId, by + ' đã duyệt gia hạn ' + t.code + ' đến ' + U.when(a.newDue) + '.', 'ext-ok:' + a.id);
      E.log(S, 'approve', by + ' duyệt gia hạn ' + t.code + ' đến ' + U.when(a.newDue));
    } else if (a.kind === 'extend' && t) {
      E.dm(S, t.personId, by + ' chưa đồng ý gia hạn ' + t.code + '. Hạn vẫn là ' + U.when(t.due) + '.', 'ext-no:' + a.id);
      E.log(S, 'approve', by + ' không duyệt gia hạn ' + t.code);
    } else if (a.kind === 'customer') {
      E.log(S, 'approve', by + (ok ? ' duyệt tin gửi khách (nhân viên tự gửi, Nhịp không tự nhắn khách)' : ' bỏ tin gửi khách'));
      return { copy: ok ? (extra && extra.text) || a.detail : null };
    } else if (a.kind === 'blocked' && ok && t && t.status === 'blocked') {
      t.status = 'accepted'; t.blockReason = '';
      hist(S, t, by + ' đã xử lý vướng mắc, tiếp tục làm');
      E.dm(S, t.personId, by + ' đã xử lý vướng mắc của ' + t.code + '. Bạn tiếp tục làm nhé, hạn ' + U.when(t.due) + '.', 'unblock:' + a.id);
      E.log(S, 'approve', by + ' đã xử lý vướng ' + t.code + ', báo ' + pname(S, t.personId) + ' tiếp tục');
    } else {
      E.log(S, 'approve', by + ' đã xử lý: ' + a.title);
    }
    return {};
  };

  // ---------- trả lời câu hỏi bằng dữ liệu (không cần AI) ----------
  E.answer = (S, q, asker) => {
    const t = U.norm(q), now = E.clock(S);
    const fmtT = (x) => x.code + ' ' + x.title + ' · ' + pname(S, x.personId) + ' · ' + (x.status === 'done' ? 'xong' : U.dur(x.due - now));
    const code = (q.match(/\b([A-Z]{2,4}-\d{3,5})\b/i) || [])[1];
    const sh = code && S.shipments.find((s) => U.norm(s.code) === U.norm(code) || U.norm(s.booking) === U.norm(code));
    if (sh) {
      const open = S.tasks.filter((x) => x.shipmentId === sh.id && OPEN.includes(x.status));
      const miss = sh.docs.filter((d) => !d.done).map((d) => d.name);
      return 'Lô ' + sh.code + ': cut-off SI ' + U.when(sh.cutoffs.si) + ', VGM ' + U.when(sh.cutoffs.vgm) + ', CY ' + U.when(sh.cutoffs.cy) + '.\nChứng từ còn thiếu: ' + (miss.join(', ') || 'không') + '.\nViệc chưa xong (' + open.length + '):\n' + (open.map(fmtT).join('\n') || 'không còn');
    }
    if (/\b(tre|qua han|cham)\b/.test(t)) { const l = S.tasks.filter((x) => OPEN.includes(x.status) && x.due < now); return l.length ? 'Đang trễ ' + l.length + ' việc:\n' + l.map(fmtT).join('\n') : 'Không có việc nào trễ.'; }
    if (/\b(vuong|ket)\b/.test(t)) { const l = S.tasks.filter((x) => x.status === 'blocked'); return l.length ? l.map((x) => x.code + ' ' + pname(S, x.personId) + ': ' + x.blockReason).join('\n') : 'Không ai báo vướng.'; }
    const who = S.people.find((p) => new RegExp('\\b' + U.norm(p.name) + '\\b').test(t));
    if (who) { const l = openOf(S, who.id); return 'Việc của ' + who.name + ' (' + roleLabel(who.role) + '):\n' + (l.map(fmtT).join('\n') || 'không có việc đang mở'); }
    if (/\b(ranh|ban|nhieu viec|it viec|khoi luong|tai viec|ai lam duoc|can viec)\b/.test(t)) { const rows = S.people.filter((p) => !p.away).map((p) => [p, E.loadMin(S, p.id)]).sort((a, b) => a[1] - b[1]); return 'Khối lượng đang mở (giờ công ước tính):\n' + rows.map(([p, m]) => '- ' + p.name + ' (' + roleLabel(p.role) + '): ' + (m / 60).toFixed(1).replace('.', ',') + ' giờ, ' + openOf(S, p.id).length + ' việc').join('\n') + '\nRảnh nhất: ' + rows[0][0].name + '.' + (S.people.some((p) => p.away) ? '\nĐang vắng: ' + S.people.filter((p) => p.away).map((p) => p.name).join(', ') + '.' : ''); }
    if (/\b(bat on|van de|rui ro|nguy co|chu y|canh bao|nong|gap|lo lang|on khong|sao roi)\b/.test(t)) return E.riskText(S);
    if (/\b(hom nay|tinh hinh|tong quan|bao cao|tom tat)\b/.test(t)) return E.digestText(S);
    if (/\b(sap|sap den|24 gio|ngay mai)\b/.test(t)) { const l = S.tasks.filter((x) => OPEN.includes(x.status) && x.due >= now && x.due < now + 24 * H); return l.length ? 'Sắp đến hạn trong 24 giờ:\n' + l.map(fmtT).join('\n') : 'Không có việc nào đến hạn trong 24 giờ.'; }
    return null;
  };
  // Báo cáo rủi ro bằng dữ liệu: dùng khi được hỏi "có gì bất ổn", và làm câu trả lời dự phòng khi Gemini lỗi.
  E.riskText = (S) => {
    const now = E.clock(S);
    const open = S.tasks.filter((x) => OPEN.includes(x.status));
    const late = open.filter((x) => x.due < now), blocked = open.filter((x) => x.status === 'blocked');
    const soon = open.filter((x) => x.due >= now && x.due < now + 6 * H && x.status !== 'blocked');
    const unack = open.filter((x) => x.status === 'todo' && now - (x.readyAt || x.createdAt) > S.settings.ackAfterH * H);
    const cut = [];
    S.shipments.forEach((sh) => [['si', 'SI'], ['vgm', 'VGM']].forEach(([k, d]) => { const c = sh.cutoffs[k]; const doc = sh.docs.find((x) => x.name === d); if (c && doc && !doc.done && c - now < 12 * H) cut.push('Lô ' + sh.code + ': ' + (c < now ? 'đã qua' : 'còn ' + U.dur(c - now).replace('còn ', '')) + ' đến cut-off ' + d + ', chưa có ' + d); }));
    const unreg = S.people.filter((p) => !p.chatId && !p.groupUid && open.some((x) => x.personId === p.id));
    const lines = [];
    if (cut.length) lines.push('Sát cut-off:\n' + cut.map((x) => '- ' + x).join('\n'));
    if (late.length) lines.push('Quá hạn (' + late.length + '):\n' + late.map((x) => '- ' + x.code + ' ' + x.title + ' · ' + pname(S, x.personId) + ' · ' + U.dur(x.due - now)).join('\n'));
    if (blocked.length) lines.push('Đang vướng:\n' + blocked.map((x) => '- ' + x.code + ' ' + pname(S, x.personId) + ': ' + x.blockReason).join('\n'));
    if (soon.length) lines.push('Đến hạn trong 6 giờ:\n' + soon.map((x) => '- ' + x.code + ' ' + x.title + ' · ' + pname(S, x.personId) + ' · ' + U.hm(x.due)).join('\n'));
    if (unack.length) lines.push('Chưa xác nhận đã nhận việc: ' + [...new Set(unack.map((x) => pname(S, x.personId)))].join(', '));
    if (unreg.length) lines.push('Chưa đăng ký Zalo nên chưa nhận được tin: ' + unreg.map((p) => p.name).join(', '));
    return lines.length ? 'Những điểm cần chú ý lúc ' + U.hm(now) + ':\n\n' + lines.join('\n\n') : 'Chưa thấy gì bất ổn: không có việc trễ, vướng, hay lô sát cut-off. ' + open.length + ' việc đang chạy đúng hạn.';
  };
  E.digestText = (S) => {
    const now = E.clock(S);
    const open = S.tasks.filter((x) => OPEN.includes(x.status));
    const late = open.filter((x) => x.due < now), soon = open.filter((x) => x.due >= now && x.due < now + 24 * H);
    const doneToday = S.tasks.filter((x) => x.status === 'done' && U.dm(x.doneAt) === U.dm(now));
    return 'Tóm tắt ' + U.dm(now) + ' từ Nhịp\nXong hôm nay: ' + doneToday.length + ' · Đang mở: ' + open.length + ' · Trễ: ' + late.length + ' · Đến hạn trong 24 giờ: ' + soon.length +
      (late.length ? '\nĐang trễ:\n' + late.map((x) => '- ' + x.code + ' ' + x.title + ' (' + pname(S, x.personId) + ')').join('\n') : '') +
      (soon.length ? '\nSắp đến hạn:\n' + soon.slice(0, 8).map((x) => '- ' + x.code + ' ' + x.title + ' (' + pname(S, x.personId) + ', ' + U.hm(x.due) + ')').join('\n') : '');
  };

  // ---------- tin nhắn từ Zalo ----------
  function resolveTask(S, actor, r, isMgr) {
    const pool = isMgr ? S.tasks.filter((t) => OPEN.includes(t.status)) : openOf(S, actor.id);
    if (r.code) { const t = S.tasks.find((x) => x.code === r.code); return t && (isMgr || t.personId === actor.id) ? [t] : []; }
    const words = r.t.split(/[^a-z0-9/]+/).filter((w) => w.length >= 2 && !['xong', 'roi', 'da', 'em', 'anh', 'chi', 'viec', 'nha', 'nhe', 'a', 'la', 'cho', 'lo', 'vuong', 'nhan'].includes(w));
    const scored = pool.map((t) => [t, words.filter((w) => U.norm(t.title).split(/[^a-z0-9/]+/).includes(w)).length]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
    if (scored.length && (scored.length === 1 || scored[0][1] > scored[1][1])) return [scored[0][0]];
    const mine = openOf(S, actor.id).filter((t) => t.status !== 'waiting');
    if (mine.length === 1) return mine;
    return mine.length ? mine : openOf(S, actor.id);
  }
  const listText = (S, p) => { const l = openOf(S, p.id); return l.length ? 'Việc của ' + p.name + ':\n' + l.map((t, i) => (i + 1) + '. ' + t.code + ' · ' + t.title + ' · ' + U.dur(t.due - E.clock(S)) + (t.status === 'waiting' ? ' (đang chờ ' + t.deps.join(', ') + ')' : t.status === 'blocked' ? ' (vướng)' : '')).join('\n') : p.name + ' chưa có việc nào đang mở.'; };
  const HELP = 'Nhắn cho Nhịp:\n- "sự cố: hàng bị vỡ 3 kiện lô HCM-0412" khi có sự cố\n- "nhận" để nhận việc\n- "xong NH-012" hoặc "xong SI" khi làm xong\n- "vướng NH-012 khách chưa gửi invoice"\n- "gia hạn NH-012 17h mai"\n- "mai em nghỉ ốm" để xin vắng; trưởng nhóm duyệt thì Nhịp tự bàn giao\n- "việc" để xem việc của bạn\n- Trưởng nhóm: hỏi "ai trễ", "lô HCM-0412", gửi nội dung booking để Nhịp chia việc, "dời cut-off SI lô HCM-0412 sang 14h mai"';

  // Áp một ý định lên một việc. Trả về câu trả lời cho người gửi.
  function act(S, actor, r, t, via) {
    const by = actor.name;
    if (r.intent === 'done') { E.setDone(S, t, by, via); S.stats.replies++; save(S, 'reply'); const nxt = openOf(S, actor.id).filter((x) => x.status !== 'waiting'); return 'Đã ghi xong ' + t.code + ' · ' + t.title + '.' + (nxt.length ? ' Việc tiếp theo của bạn: ' + nxt[0].code + ' · ' + nxt[0].title + ' (hạn ' + U.when(nxt[0].due) + ').' : ' Bạn đã hết việc đang mở.'); }
    if (r.intent === 'blocked') { const k = E.setBlocked(S, t, r.reason || r.text, by); if (k === 'kept') return t.code + ' đã ' + (t.status === 'done' ? 'xong' : 'huỷ') + ' nên Nhịp giữ nguyên trạng thái và báo trưởng nhóm vấn đề: ' + (r.reason || r.text) + '. Nếu cần làm lại, trưởng nhóm sẽ mở lại việc.'; return 'Đã báo trưởng nhóm việc ' + t.code + ' đang vướng: ' + (r.reason || r.text) + '.'; }
    if (r.intent === 'progress') { t.acceptedAt = t.acceptedAt || E.clock(S); if (r.pct != null) t.progress = r.pct; hist(S, t, 'Tiến độ ' + (r.pct != null ? r.pct + '%' : 'đang làm') + ' (' + by + ')'); if (t.status === 'todo') t.status = 'accepted'; E.log(S, 'progress', t.code + ': ' + by + ' báo ' + (r.pct != null ? r.pct + '%' : 'đang làm')); return 'Đã ghi tiến độ ' + t.code + (r.pct != null ? ': ' + r.pct + '%' : '') + '.'; }
    if (r.intent === 'extend') {
      const nd = U.parseWhen(r.text, E.clock(S));
      if (!nd) return 'Bạn muốn gia hạn ' + t.code + ' đến lúc nào? Ví dụ: "gia hạn ' + t.code + ' 17h mai".';
      if (E.manager(S).id === actor.id) { E.setDue(S, t, nd, by, 'trưởng nhóm đổi hạn', true); E.dm(S, t.personId, by + ' đổi hạn ' + t.code + ' sang ' + U.when(nd) + '.', 'due-mgr:' + t.code + ':' + nd); E.log(S, 'approve', by + ' đổi hạn ' + t.code + ' sang ' + U.when(nd)); return 'Đã đổi hạn ' + t.code + ' sang ' + U.when(nd) + ' và báo ' + pname(S, t.personId) + '.'; }
      const a = { id: U.uid(), kind: 'extend', taskId: t.id, newDue: nd, status: 'pending', at: E.clock(S), title: by + ' xin gia hạn ' + t.code + ' đến ' + U.when(nd), detail: t.title + ' · hạn hiện tại ' + U.when(t.due) };
      S.approvals.push(a);
      E.dm(S, E.manager(S).id, by + ' xin gia hạn ' + t.code + ' (' + t.title + ') từ ' + U.when(t.due) + ' đến ' + U.when(nd) + '.\nNhắn "duyệt" để đồng ý, hoặc xử lý trên trang Nhịp.', 'ext-ask:' + a.id);
      E.log(S, 'approve', by + ' xin gia hạn ' + t.code + ', chờ trưởng nhóm duyệt');
      return 'Đã gửi trưởng nhóm duyệt gia hạn ' + t.code + ' đến ' + U.when(nd) + '.';
    }
    return '';
  }
  // Xử lý một tin từ người (Zalo riêng, nhóm, hoặc mô phỏng). Trả về { reply, followup }.
  E.handleText = (S, { chatId, fromName, fromId, text, channel }) => {
    let raw = String(text || '').trim();
    if (!raw) return {};
    let actor = chatId ? S.people.find((p) => p.chatId === chatId) : ((fromId && S.people.find((p) => p.groupUid === fromId)) || E.findPerson(S, fromName));
    const tag = raw.match(/^\[([^\]]{1,30})\]\s*([\s\S]*)$/);
    if (tag && S.settings.demoTags) { const p = E.findPerson(S, tag[1]); if (p) { actor = p; raw = tag[2].trim(); } }
    const r = P.parseReply(raw);
    if (r.intent === 'register' && channel === 'group') {
      const p = E.findPerson(S, r.name.replace(/\s\d{4}\s*$/, ''));
      if (!p) return { reply: 'Nhịp chưa có "' + r.name + '" trong danh sách nhân sự. Các tên hiện có: ' + S.people.map((x) => x.name).join(', ') + '. Nhắn lại: @Bot đăng ký <tên>.' };
      if (p.role === 'manager') return { reply: 'Trưởng nhóm đăng ký bằng tin nhắn riêng với bot, kèm mã 4 số, để mã không lộ trong nhóm.' };
      if (p.groupUid && fromId && p.groupUid !== fromId) {
        E.log(S, 'error', 'Từ chối nhận tên ' + p.name + ' trong nhóm từ ' + (fromName || fromId) + ': tên đã có người nhận');
        return { reply: 'Tên ' + p.name + ' đã có người khác nhận trong nhóm. Nếu nhận nhầm, nhờ trưởng nhóm bấm "huỷ" ở trang Nhân sự rồi đăng ký lại.' };
      }
      S.people.forEach((x) => { if (fromId && x.groupUid === fromId && x.id !== p.id) x.groupUid = null; });
      if (fromId) p.groupUid = fromId;
      p.zaloName = fromName || p.zaloName; p.groupAt = E.clock(S);
      E.log(S, 'people', p.name + ' (' + roleLabel(p.role) + ') đăng ký nhận việc trong nhóm Zalo' + (fromName ? ' (' + fromName + ')' : ''));
      const l = openOf(S, p.id);
      return { reply: 'Đã ghi nhận ' + (fromName || 'bạn') + ' là ' + p.name + ' · ' + roleLabel(p.role) + '. Nhịp sẽ giao việc cho bạn trong nhóm này, có gọi tên bạn. Khi báo việc, tag bot rồi gõ, ví dụ: @Bot AI Agent Nhịp xong.' + (l.length ? '\n\n' + listText(S, p) : '') };
    }
    if (r.intent === 'register' && channel === 'private') {
      const codeIn = (r.name.match(/\s(\d{4})\s*$/) || [])[1];
      const p = E.findPerson(S, r.name.replace(/\s\d{4}\s*$/, ''));
      if (p && p.chatId && p.chatId !== chatId) {
        E.dm(S, p.id, 'Có một tài khoản Zalo khác (' + (fromName || 'không rõ tên') + ') vừa thử đăng ký tên ' + p.name + '. Nhịp đã từ chối. Nếu đó là bạn đổi điện thoại, nhờ trưởng nhóm bấm "huỷ" đăng ký cũ trên trang Nhịp.', 'reg-try:' + p.id + ':' + chatId);
        E.log(S, 'error', 'Từ chối đăng ký trùng tên ' + p.name + ' từ Zalo khác (' + (fromName || chatId) + ')');
        return { reply: 'Tên ' + p.name + ' đã được đăng ký trên một Zalo khác. Nếu bạn đổi điện thoại, nhờ trưởng nhóm bấm "huỷ" đăng ký cũ ở trang Nhân sự rồi đăng ký lại.' };
      }
      if (p && p.role === 'manager' && p.chatId !== chatId && codeIn !== String(S.regCode)) {
        E.log(S, 'error', 'Từ chối đăng ký trưởng nhóm ' + p.name + ' vì thiếu hoặc sai mã (' + (fromName || chatId) + ')');
        return { reply: 'Đăng ký trưởng nhóm cần mã 4 số hiện trên trang Nhân sự của Nhịp. Nhắn: "đăng ký ' + p.name + ' <mã>".' };
      }
      if (!p) return { reply: 'Nhịp chưa có "' + r.name + '" trong danh sách nhân sự. Các tên hiện có: ' + S.people.map((x) => x.name).join(', ') + '. Nhắn lại "đăng ký <tên>".' };
      S.people.forEach((x) => { if (x.chatId === chatId && x.id !== p.id) x.chatId = null; });
      p.chatId = chatId; p.zaloName = fromName || p.zaloName; p.registeredAt = E.clock(S);
      E.log(S, 'people', p.name + ' (' + roleLabel(p.role) + ') đăng ký nhận việc qua Zalo riêng');
      // Gửi lại các việc đã giao trước khi đăng ký.
      const l = openOf(S, p.id);
      return { reply: 'Đã đăng ký: ' + p.name + ' · ' + roleLabel(p.role) + '. Từ giờ Nhịp nhắn riêng cho bạn khi được giao việc, đến lượt làm, và khi sắp đến hạn.' + (l.length ? '\n\n' + listText(S, p) : '') + '\n\n' + HELP };
    }
    if (!actor) return channel === 'private' ? { reply: 'Chào bạn. Nhắn "đăng ký <tên của bạn>" để nhận việc từ Nhịp. Tên trong nhóm: ' + S.people.map((x) => x.name).join(', ') + '.' } : {};
    const isMgr = actor.role === 'manager';
    // Trả lời một lựa chọn đang chờ (người gửi nhắn "1", "2")
    const pend = S.pending[chatId || actor.id];
    if (r.intent === 'choice' && pend) {
      delete S.pending[chatId || actor.id];
      const t = S.tasks.find((x) => x.id === pend.ids[r.num - 1]);
      if (!t) return { reply: 'Số này không có trong danh sách.' };
      return { reply: act(S, actor, Object.assign({}, pend.r), t, channel === 'private' ? 'Zalo riêng' : channel) };
    }
    if (r.intent === 'help') return { reply: HELP };
    const incType = SOP.detectIncident(raw);
    if (incType && r.intent !== 'done') {
      const inc = E.reportIncident(S, { type: incType, text: raw, by: actor.name, via: channel });
      return { reply: 'Đã ghi sự cố ' + inc.code + ' (' + inc.label + ') và báo trưởng nhóm. Nhịp đã phân công ' + inc.taskIds.length + ' việc xử lý; bạn sẽ nhận tin nếu có việc của mình.' };
    }
    if (E.extraText) { const ex = E.extraText(S, actor, raw, r, chatId, channel); if (ex) return ex; }
    if (r.intent === 'list') return { reply: listText(S, actor) };
    if (/^(cam on|thanks|thank you|ok|oke|okie|da|vang|👍)\W*$/.test(r.t) || /^(cam on|thanks)\b/.test(r.t)) return channel === 'group' ? {} : { reply: 'Dạ. Có việc gì Nhịp sẽ báo bạn.' };
    // Báo nghỉ, vắng: trưởng nhóm duyệt rồi Nhịp tự bàn giao
    if (!isMgr && /\b(xin nghi|nghi phep|nghi om|nghi benh|bi om|bi benh|mai em nghi|hom nay em nghi|em nghi|vang mat|khong di lam|xin vang)\b/.test(r.t)) {
      if (S.approvals.some((a) => a.kind === 'away' && a.personId === actor.id && a.status === 'pending')) return { reply: 'Nhịp đã báo trưởng nhóm rồi, đang chờ duyệt.' };
      const open = openOf(S, actor.id), backup = E.backupFor(S, actor);
      const lv = E.addLeave ? E.addLeave(S, actor.id, { days: +((r.t.match(/(\d+)\s*ngay/) || [])[1] || 1), type: /\b(om|benh)\b/.test(r.t) ? 'om' : /khong luong/.test(r.t) ? 'khongluong' : 'phep', reason: raw, from: E.ymd(E.clock(S) + (/\b(mai|ngay mai)\b/.test(r.t) ? 24 * H : 0)) }) : null;
      const a = { id: U.uid(), kind: 'away', personId: actor.id, leaveId: lv && lv.id, status: 'pending', at: E.clock(S), title: actor.name + ' báo vắng: bàn giao ' + open.length + ' việc cho ' + (backup ? backup.name : 'người khác'), detail: raw };
      S.approvals.push(a);
      const mgr = E.manager(S);
      E.dm(S, mgr.id, actor.name + ' báo: "' + raw + '"\nĐang giữ ' + open.length + ' việc' + (open.length ? ' (' + open.map((t) => t.code).join(', ') + ')' : '') + '. Nhắn "duyệt" để Nhịp bàn giao cho ' + (backup ? backup.name : 'người khác') + ', hoặc duyệt trên trang Nhịp.', 'away-ask:' + a.id);
      E.log(S, 'approve', actor.name + ' báo vắng, chờ trưởng nhóm duyệt bàn giao');
      return { reply: 'Nhịp đã báo trưởng nhóm. Khi được duyệt, ' + open.length + ' việc của bạn sẽ chuyển cho ' + (backup ? backup.name : 'người khác') + ' kèm hướng dẫn. Chúc bạn mau khoẻ.' };
    }
    if (isMgr && /\b(bao cao tuan|gui bao cao)\b/.test(r.t)) { const w = E.sendWeekly ? E.sendWeekly(S, 'manual') : null; return { reply: w ? 'Nhịp đã gửi báo cáo tuần' + (w.via.includes('mail') ? ' kèm file Excel và Word vào email ' + w.to : '. Bạn chưa có email nên file Excel và Word tải ở trang Báo cáo tuần') + '.' : 'Chưa gửi được báo cáo.' }; }
    // Khách huỷ lô: hỏi xác nhận trước khi huỷ mọi việc đang mở
    if (isMgr && /\b(huy lo|huy booking|khach huy|cancel)\b/.test(r.t)) {
      const code = (raw.match(/\b([A-Z]{2,4}-\d{3,5})\b/i) || [])[1];
      const sh = code ? S.shipments.find((x) => U.norm(x.code) === U.norm(code) || U.norm(x.booking || '') === U.norm(code)) : null;
      if (!sh) return { reply: 'Huỷ lô nào? Nhắn kèm mã lô, ví dụ "huỷ lô HCM-0412".' };
      const open = S.tasks.filter((t) => t.shipmentId === sh.id && OPEN.includes(t.status));
      const a = { id: U.uid(), kind: 'cancelShip', shipmentId: sh.id, status: 'pending', at: E.clock(S), title: 'Huỷ lô ' + sh.code + ' (' + open.length + ' việc đang mở)', detail: raw };
      S.approvals.push(a);
      return { reply: 'Lô ' + sh.code + ' còn ' + open.length + ' việc đang mở. Nhắn "duyệt" để Nhịp huỷ các việc này và báo từng người. Lưu ý báo hãng tàu huỷ booking ' + (sh.booking || '') + ' để tránh phí.' };
    }
    if (isMgr) {
      if (r.approveWord || /^(duyet|dong y)\b/.test(r.t)) {
        const pendA = S.approvals.filter((a) => a.status === 'pending' && a.kind !== 'customer' && a.kind !== 'blocked');
        const a = r.code ? pendA.find((x) => { const t = S.tasks.find((y) => y.id === x.taskId); return t && t.code === r.code; }) : pendA[pendA.length - 1];
        if (a) { const res = E.resolveApproval(S, a.id, true, actor.name); return { reply: res.error ? res.error : 'Đã duyệt: ' + a.title + (res.created ? '. Đã giao ' + res.created + ' việc.' : res.cancelled != null ? '. Đã dừng ' + res.cancelled + ' việc và báo từng người.' : res.moved != null ? '. Đã chuyển ' + res.moved + ' việc cho ' + res.backup + '.' : '.') }; }
      }
      const ra = raw.match(/^(?:giao|chuyển|chuyen|đổi người|doi nguoi)\s+(NH-?\d{1,4})\s+(?:cho|sang|qua)\s+(.+?)\s*\.?$/i);
      if (ra) {
        const code = 'NH-' + ra[1].replace(/^NH-?/i, '').padStart(3, '0');
        const t = S.tasks.find((x) => x.code === code && OPEN.includes(x.status));
        const p = E.findPerson(S, ra[2]);
        if (!t) return { reply: 'Không thấy việc ' + code + ' đang mở.' };
        if (!p) return { reply: 'Không rõ "' + ra[2] + '" là ai. Tên trong nhóm: ' + S.people.map((x) => x.name).join(', ') + '.' };
        const old = pname(S, t.personId); t.personId = p.id; t.rem = {}; if (t.status === 'accepted') t.status = 'todo';
        hist(S, t, actor.name + ' giao lại từ ' + old + ' cho ' + p.name);
        const k = SOP.knowFor(t);
        E.dm(S, p.id, actor.name + ' giao thêm cho bạn: ' + t.code + ' · ' + t.title + ' (hạn ' + U.when(t.due) + ').\nCách làm:\n' + SOP.guideFor(t).map((g) => '- ' + g).join('\n') + (k.why ? '\nVì sao quan trọng: ' + k.why : ''), 'reassign:' + t.code + ':' + p.id, mailFor(S, p, [t], 'Bạn được giao thêm việc'));
        E.log(S, 'assign', actor.name + ' giao lại ' + t.code + ' từ ' + old + ' cho ' + p.name);
        return { reply: 'Đã chuyển ' + t.code + ' từ ' + old + ' sang ' + p.name + ' và gửi hướng dẫn cho ' + p.name + '.' };
      }
      const cc = P.parseCutoffChange(raw, E.clock(S));
      if (cc) {
        const sh = cc.code ? S.shipments.find((s) => s.code === cc.code) : S.shipments[S.shipments.length - 1];
        if (!sh) return { reply: 'Nhịp chưa có lô ' + (cc.code || '') + '.' };
        const n = E.moveCutoff(S, sh, cc.anchor, cc.when, actor.name);
        return { reply: 'Đã dời cut-off ' + cc.anchor.toUpperCase() + ' lô ' + sh.code + ' sang ' + U.when(cc.when) + ', cập nhật ' + n + ' việc và báo người phụ trách.' };
      }
      const sh = P.extractShipment(raw, E.clock(S));
      if (sh.isShipment || /^(giao|chia viec|lap ke hoach)\b/.test(r.t)) return { followup: { type: 'plan', text: raw.replace(/^(giao|chia việc|lập kế hoạch)\s*:?\s*/i, ''), name: 'tin Zalo của ' + actor.name, chatId } };
    }
    if (['done', 'blocked', 'progress', 'extend', 'accept'].includes(r.intent)) {
      if (r.intent === 'accept' && !r.code) {
        const l = openOf(S, actor.id).filter((t) => t.status === 'todo' || t.status === 'waiting');
        if (!l.length) return channel === 'group' ? {} : { reply: 'Bạn không có việc mới cần nhận.' };
        l.forEach((t) => { if (t.status === 'todo') t.status = 'accepted'; t.acceptedAt = E.clock(S); hist(S, t, 'Đã nhận (' + actor.name + ')'); });
        E.log(S, 'accept', actor.name + ' nhận ' + l.length + ' việc: ' + l.map((t) => t.code).join(', '));
        return { reply: 'Đã ghi nhận ' + l.length + ' việc. Nhịp sẽ nhắc trước hạn ' + S.settings.remindBeforeH + ' giờ.' };
      }
      const cands = resolveTask(S, actor, r, isMgr);
      if (!cands.length) return channel === 'group' ? {} : { reply: 'Nhịp không tìm thấy việc phù hợp. ' + listText(S, actor) };
      if (cands.length > 1) {
        if (channel === 'group') return {};
        S.pending[chatId || actor.id] = { r: { intent: r.intent, reason: r.reason, pct: r.pct, text: r.text, t: r.t }, ids: cands.map((t) => t.id), at: E.clock(S) };
        return { reply: 'Bạn đang nói việc nào? Nhắn số:\n' + cands.map((t, i) => (i + 1) + '. ' + t.code + ' · ' + t.title).join('\n') };
      }
      if (r.intent === 'accept') { const t = cands[0]; if (t.status === 'todo') t.status = 'accepted'; t.acceptedAt = t.acceptedAt || E.clock(S); hist(S, t, 'Đã nhận (' + actor.name + ')'); E.log(S, 'accept', actor.name + ' nhận ' + t.code); return { reply: 'Đã nhận ' + t.code + '.' }; }
      return { reply: act(S, actor, r, cands[0], channel === 'private' ? 'Zalo riêng' : channel === 'group' ? 'nhóm Zalo' : channel) };
    }
    if (channel === 'group') return {};
    const ans = E.answer(S, raw, actor);
    if (ans) return { reply: ans };
    if (r.intent === 'ask') return { followup: { type: 'ask', text: raw, chatId, asker: actor.name } };
    return { reply: 'Nhịp chưa hiểu tin này.\n' + HELP };
  };

  // Một update từ Zalo Bot API
  E.handleUpdate = (S, u) => {
    const msg = u && (u.message || u.edited_message);
    if (!msg || !msg.chat) return {};
    const chat = msg.chat;
    const fromName = (msg.from && (msg.from.display_name || msg.from.name)) || '';
    const text = String(msg.text || '').trim();
    if (chat.chat_type === 'GROUP') {
      if (!S.bot.groupId) { S.bot.groupId = chat.id; E.log(S, 'settings', 'Bot đã kết nối nhóm Zalo'); E.group(S, 'Nhịp đã kết nối nhóm. Việc giao, nhắc hạn và cảnh báo lô sẽ gửi tại đây hoặc nhắn riêng từng người.', 'grp-hello:' + chat.id); return {}; }
      if (chat.id !== S.bot.groupId) return {};
      const q = text.replace(/@\S+(\s+(AI|Agent|Nhịp|Nhip|Bot))*/gi, '').trim();
      if (!q) return {};
      const out = E.handleText(S, { chatId: null, fromName, fromId: msg.from && msg.from.id, text: q, channel: 'group' });
      if (out.reply) return { reply: out.reply, chatId: chat.id };
      const ans = E.answer(S, q);
      if (ans) return { reply: ans, chatId: chat.id };
      return out.followup ? { followup: Object.assign(out.followup, { chatId: chat.id }) } : { followup: { type: 'ask', text: q, chatId: chat.id } };
    }
    const out = E.handleText(S, { chatId: chat.id, fromName, text, channel: 'private' });
    return Object.assign({ chatId: chat.id }, out);
  };

  // ---------- kiểm tra theo thời gian (chạy mỗi lần thức dậy; máy tắt thì lần mở sau gửi bù) ----------
  E.tick = (S) => {
    const now = E.clock(S), st = S.settings;
    let n = 0;
    for (const t of S.tasks) {
      if (!OPEN.includes(t.status) || !t.due) continue;
      t.rem = t.rem || {};
      const left = t.due - now;
      const p = S.people.find((x) => x.id === t.personId);
      if (!p) continue;
      const catchup = (stage) => (left < -2 * H && !t.rem[stage] ? ' (Nhịp gửi bù sau khi máy mở lại)' : '');
      // Quá hạn lâu: báo trưởng nhóm (kể cả việc đang chờ, vì việc trước nó đang kéo trễ)
      if (left <= -st.escalateAfterH * H && !t.rem.esc) {
        t.rem.esc = t.rem.over = t.rem.pre = t.rem.ack = now;
        const mgr = E.manager(S);
        const blocker = t.status === 'waiting' ? t.deps.map((d) => S.tasks.find((x) => x.code === d)).filter((x) => x && x.status !== 'done') : [];
        if (mgr.id !== t.personId || blocker.length) E.dm(S, mgr.id, t.code + ' của ' + p.name + ' quá hạn ' + U.dur(-left).replace('quá ', '') + ': ' + t.title + (blocker.length ? '\nĐang chờ: ' + blocker.map((b) => b.code + ' của ' + pname(S, b.personId)).join(', ') : '') + '\nNhắn "gia hạn ' + t.code + ' <giờ mới>" hoặc giao lại trên trang Nhịp.', 'esc:' + t.code + ':' + t.due);
        if (t.status !== 'waiting') E.dm(S, p.id, t.code + ' đã quá hạn ' + U.dur(-left).replace('quá ', '') + ', Nhịp đã báo trưởng nhóm. Nếu đã xong, nhắn "xong ' + t.code + '"; vướng thì nhắn "vướng ' + t.code + ' lý do".', 'over2:' + t.code + ':' + t.due);
        hist(S, t, 'Quá hạn, đã báo trưởng nhóm'); S.stats.escalations++; save(S, 'escalate');
        E.log(S, 'escalate', t.code + ' của ' + p.name + ' quá hạn, đã báo ' + mgr.name); n++; continue;
      }
      if (t.status === 'waiting') continue;
      if (left <= 0 && !t.rem.over) {
        t.rem.over = t.rem.pre = t.rem.ack = now;
        E.dm(S, p.id, t.code + ' vừa đến hạn (' + U.when(t.due) + '): ' + t.title + '. Xong rồi thì nhắn "xong ' + t.code + '", cần thêm thời gian thì nhắn "gia hạn ' + t.code + ' <giờ>".' + catchup('over'), 'over:' + t.code + ':' + t.due, mailFor(S, p, [t], 'Việc đã đến hạn'));
        hist(S, t, 'Đến hạn, đã nhắc ' + p.name); S.stats.reminders++; save(S, 'reminder');
        E.log(S, 'remind', 'Nhắc ' + p.name + ': ' + t.code + ' đến hạn'); n++; continue;
      }
      if (left > 0 && left <= st.remindBeforeH * H && !t.rem.pre) {
        t.rem.pre = t.rem.ack = now;
        E.dm(S, p.id, 'Nhắc việc: ' + t.code + ' · ' + t.title + ' ' + U.dur(left) + ' (hạn ' + U.when(t.due) + ').' + (t.progress ? ' Tiến độ đang ghi: ' + t.progress + '%.' : ''), 'pre:' + t.code + ':' + t.due);
        hist(S, t, 'Nhắc trước hạn'); S.stats.reminders++; save(S, 'reminder');
        E.log(S, 'remind', 'Nhắc ' + p.name + ': ' + t.code + ' ' + U.dur(left)); n++; continue;
      }
      // Giao rồi mà chưa ai nhận
      const since = now - (t.readyAt || t.createdAt);
      if (t.status === 'todo' && since >= st.ackAfterH * H && !t.rem.ack) {
        t.rem.ack = now;
        E.dm(S, p.id, 'Bạn chưa xác nhận ' + t.code + ' · ' + t.title + ' (hạn ' + U.when(t.due) + '). Nhắn "nhận" để Nhịp biết bạn đã thấy việc.', 'ack:' + t.code);
        S.stats.reminders++; save(S, 'reminder'); E.log(S, 'remind', 'Nhắc ' + p.name + ' xác nhận ' + t.code); n++;
      }
    }
    // Lô sắp đến cut-off mà chứng từ còn thiếu
    for (const sh of S.shipments) {
      for (const [k, doc] of [['si', 'SI'], ['vgm', 'VGM']]) {
        const c = sh.cutoffs[k]; if (!c) continue;
        const d = sh.docs.find((x) => x.name === doc);
        if (d && !d.done && c - now <= 3 * H && c > now && !(sh.alerts || {})[k]) {
          sh.alerts = sh.alerts || {}; sh.alerts[k] = now;
          const owner = S.tasks.find((t) => t.shipmentId === sh.id && (t.docs || []).includes(doc) && t.status !== 'done');
          const text = 'Lô ' + sh.code + ' còn ' + U.dur(c - now).replace('còn ', '') + ' đến cut-off ' + doc + ' (' + U.when(c) + ') mà chưa có ' + doc + '.' + (owner ? ' Phụ trách: ' + pname(S, owner.personId) + ' (' + owner.code + ').' : '');
          E.dm(S, E.manager(S).id, text, 'cut:' + sh.id + ':' + k + ':' + c);
          if (owner && owner.personId !== E.manager(S).id) E.dm(S, owner.personId, text, 'cut-own:' + sh.id + ':' + k + ':' + c);
          sh.timeline.push({ at: now, text: 'Cảnh báo sát cut-off ' + doc });
          E.log(S, 'alert', text); n++;
        }
      }
    }
    // Thời gian miễn phí cont rỗng (DET): cảnh báo vàng trước 1 ngày, đỏ khi hết mà cont chưa hạ bãi
    for (const sh of S.shipments) {
      if (!sh.emptyOut || sh.gateIn) continue;
      const end = sh.emptyOut + st.detFreeDays * 24 * H; sh.alerts = sh.alerts || {};
      const ops = S.tasks.find((t) => t.shipmentId === sh.id && t.guide === 'gatein');
      for (const [k, cond, text] of [['det1', end - now <= 24 * H && end > now, 'Lô ' + sh.code + ': cont ' + (sh.container || '') + ' còn ' + U.dur(end - now).replace('còn ', '') + ' miễn phí lưu cont (hết ' + U.when(end) + ') mà chưa hạ bãi. Hạ sớm để tránh phí DET.'], ['det2', end <= now, 'Lô ' + sh.code + ': cont ' + (sh.container || '') + ' đã hết thời gian miễn phí lưu cont từ ' + U.when(end) + '. Phí DET đang tính theo ngày.']]) {
        if (!cond || sh.alerts[k]) continue;
        sh.alerts[k] = now; sh.timeline.push({ at: now, text: k === 'det1' ? 'Cảnh báo sắp hết miễn phí DET' : 'Hết miễn phí DET' });
        if (ops) E.dm(S, ops.personId, text, k + ':' + sh.id);
        E.dm(S, E.manager(S).id, text, k + '-mgr:' + sh.id); E.log(S, 'alert', text); n++;
      }
    }
    // Báo cáo tuần tự động (mặc định thứ Sáu 17h)
    if (E.weeklyDue && E.weeklyDue(S)) { E.sendWeekly(S, 'auto'); n++; }
    // Tóm tắt cuối ngày cho trưởng nhóm
    const today = U.dm(now);
    if (new Date(now).getHours() >= st.digestHour && S.lastDigest !== today && S.tasks.length) {
      S.lastDigest = today;
      E.dm(S, E.manager(S).id, E.digestText(S), 'digest:' + today);
      save(S, 'digest'); E.log(S, 'digest', 'Gửi tóm tắt cuối ngày cho ' + E.manager(S).name); n++;
    }
    for (const k of Object.keys(S.pending)) if (now - S.pending[k].at > 30 * MIN) delete S.pending[k];
    return n;
  };

  // Prompt cho Gemini (chỉ dùng khi quy tắc không đủ)
  E.planPrompt = (S, text) => 'Bạn là trợ lý điều phối của một công ty forwarder Việt Nam. Bây giờ là ' + U.when(E.clock(S)) + ' ' + new Date(E.clock(S)).getFullYear() + '.\n' +
    'Nhân sự và vai trò: ' + S.people.map((p) => p.name + ' (' + p.role + ': ' + roleLabel(p.role) + ')').join('; ') + '.\n' +
    'Đọc nội dung dưới đây. Nếu là booking hoặc thông tin lô hàng thì điền "shipment". Nếu là yêu cầu công việc thì chia thành các việc cụ thể, mỗi việc giao cho đúng vai trò.\n' +
    'Trả về JSON đúng khuôn: {"shipment":{"code":"","booking":"","container":"","customer":"","contact":"","si":"YYYY-MM-DD HH:MM","vgm":"YYYY-MM-DD HH:MM","cy":"YYYY-MM-DD HH:MM","etd":"YYYY-MM-DD HH:MM"} hoặc null, "tasks":[{"title":"việc ngắn gọn","role":"manager|sales|docs|ops|acct","person":"tên nếu nội dung có chỉ định, không thì rỗng","due":"YYYY-MM-DD HH:MM hoặc rỗng"}]}\n' +
    'Không bịa thông tin không có trong nội dung; trường không có thì để rỗng.\n\nNội dung:\n' + String(text).slice(0, 6000);
  E.askPrompt = (S, q) => {
    const now = E.clock(S);
    const ctx = { now: U.when(now), people: S.people.map((p) => ({ name: p.name, role: roleLabel(p.role) })), shipments: S.shipments.map((s) => ({ code: s.code, booking: s.booking, si: U.when(s.cutoffs.si), vgm: U.when(s.cutoffs.vgm), cy: U.when(s.cutoffs.cy), missingDocs: s.docs.filter((d) => !d.done).map((d) => d.name) })), tasks: S.tasks.slice(-60).map((t) => ({ code: t.code, title: t.title, person: pname(S, t.personId), status: t.status, due: U.when(t.due), block: t.blockReason || undefined })) };
    return 'Bạn là Nhịp, trợ lý điều phối. Trả lời ngắn (tối đa 6 dòng), tiếng Việt, chỉ dựa trên dữ liệu JSON dưới đây; không có thì nói không có. Không báo giá, không hứa với khách.\nDữ liệu: ' + JSON.stringify(ctx) + '\nCâu hỏi: ' + q + '\nTrả về JSON: {"answer":"..."}';
  };

  // Tệp booking mẫu với ngày tính theo hôm nay (để demo hôm nào cũng đúng)
  E.demoBooking = (now) => {
    const d = new Date(now); const day = (n, h, m = 0) => { const x = new Date(d); x.setDate(x.getDate() + n); x.setHours(h, m, 0, 0); return x.getTime(); };
    const f = (ms) => U.hm(ms) + ' ' + U.dm(ms) + '/' + new Date(ms).getFullYear();
    return ['OCEANLINK DEMO LINE - BOOKING CONFIRMATION', '(MẪU DEMO: công ty, số booking, số container đều hư cấu)', '', 'Booking No.: OLK245810', 'Mã lô nội bộ: HCM-0412', 'Shipper: Công ty TNHH Nội Thất An Phú (hư cấu)', 'Người liên hệ: Anh Tuấn', 'Vessel/Voyage: DEMO STAR 026W', 'POL: Cát Lái (VNCLI)', 'POD: Rotterdam (NLRTM)', 'Container: 1 x 40HC - DEMU7781230', 'Hàng hoá: Bàn ghế gỗ, 28 kiện, 6.420 kg', '', 'Cut-off SI: ' + f(day(1, 10)), 'Cut-off VGM: ' + f(day(1, 17)), 'CY cut-off (hàng vào cảng): ' + f(day(2, 12)), 'ETD: ' + f(day(3, 8))].join('\n');
  };
  // Thông báo dời cut-off của hãng tàu (email tiếng Anh như thật)
  E.demoNotice = (now, S) => {
    // Dời SI thêm 4 giờ so với mốc hiện tại của lô HCM-0412 (chưa có lô thì lấy 14h ngày mai)
    const sh = S && S.shipments && S.shipments.find((x) => x.code === 'HCM-0412');
    const d = new Date(sh && sh.cutoffs.si ? sh.cutoffs.si + 4 * 3600e3 : now);
    if (!(sh && sh.cutoffs.si)) { d.setDate(d.getDate() + 1); d.setHours(14, 0, 0, 0); }
    return ['From: Customer Service <cs@oceanlink-demo.example>', 'Subject: [OceanLink Demo] SCHEDULE CHANGE - DEMO STAR 026W - Booking OLK245810', '', 'Dear Valued Customer,', '', 'Please be informed that due to berth congestion at Cat Lai, the closing time for vessel DEMO STAR 026W has been changed as below:', '', 'Booking No.: OLK245810 (your ref: HCM-0412)', 'SI cut-off revised to ' + U.hm(d.getTime()) + ' ' + U.dm(d.getTime()) + '/' + d.getFullYear(), 'VGM and CY cut-off remain unchanged.', '', 'We apologize for any inconvenience caused.', 'OceanLink Demo Line (fictional carrier for demonstration)'].join('\n');
  };
  // Email khách yêu cầu (nội dung tự do, cần chia việc)
  E.demoRequest = (now, S) => ['From: Anh Tuấn - Nội Thất An Phú (khách hư cấu)', 'Subject: Chuẩn bị lô mới đi Busan', '', 'Chào em,', 'Tuần sau bên anh có thêm 1 lô 20 feet đi Busan, hàng ghế gỗ.', '- Em báo giá cước Cát Lái - Busan giúp anh trước 11h sáng mai', '- Kiểm tra lịch tàu tuần sau và giữ chỗ', '- Gửi anh mẫu packing list để kho điền', '- Gửi lại debit note lô HCM-0412 cho kế toán bên anh', 'Cảm ơn em.'].join('\n');
  E.demoTable = (now) => {
    const d = new Date(now); const day = (n, h) => { const x = new Date(d); x.setDate(x.getDate() + n); x.setHours(h, 0, 0, 0); return U.dm(x.getTime()) + '/' + x.getFullYear() + ' ' + U.hm(x.getTime()); };
    return ['Công việc,Người phụ trách,Hạn', 'Gửi báo giá tuyến Cát Lái - Busan cho khách Hòa Phát,Khang,' + day(1, 11), 'Kiểm tra lịch tàu tuần sau và đặt chỗ,Khang,' + day(1, 16), 'Đối soát công nợ tháng 12 với hãng tàu,Linh,' + day(2, 17), 'Chuẩn bị bộ chứng từ mẫu cho khách mới,Vy,' + day(2, 12)].join('\n');
  };
})();

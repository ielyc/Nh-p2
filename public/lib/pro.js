// Nhịp bản nâng cấp: hải trình và toạ độ cảng, sự cố có xác nhận và leo thang, DEM/DET và L/C,
// soạn tin 4 bên, giải trình quyết định, phát lại chuỗi hành động của agent, kiểm thử logic ngay trên web.
// Dùng chung cho máy chủ và trang. Không gọi mạng.
self.N = self.N || {};
(() => {
  const { U, E, SOP } = N;
  const H = 3600e3, DAY = 24 * H, MIN = 60e3;
  const OPEN = ['waiting', 'todo', 'accepted', 'blocked'];
  const pname = (S, id) => (S.people.find((p) => p.id === id) || {}).name || 'chưa giao';
  const shipOf = (S, t) => S.shipments.find((x) => x.id === t.shipmentId) || null;
  const dur = (ms) => U.dur(Math.abs(ms)).replace(/^(còn|quá) /, '');

  // ---------- 1. Cảng và hành lang hàng hải (toạ độ tham khảo, không dùng để dẫn đường) ----------
  const PORTS = {
    VNSGN: ['Cát Lái (TP.HCM)', 10.761, 106.791], VNCLI: ['Cát Lái (TP.HCM)', 10.761, 106.791], VNCMT: ['Cái Mép', 10.52, 107.03], VNHPH: ['Hải Phòng', 20.85, 106.75], VNDAD: ['Đà Nẵng', 16.12, 108.22], VNUIH: ['Quy Nhơn', 13.77, 109.24],
    SGSIN: ['Singapore', 1.264, 103.84], MYPKG: ['Port Klang', 3.0, 101.39], THLCH: ['Laem Chabang', 13.08, 100.88], IDJKT: ['Tanjung Priok', -6.1, 106.88], PHMNL: ['Manila', 14.58, 120.96],
    CNSHA: ['Thượng Hải', 31.23, 121.8], CNNGB: ['Ninh Ba', 29.93, 121.85], CNSZX: ['Thâm Quyến', 22.48, 113.88], HKHKG: ['Hồng Kông', 22.3, 114.17], TWKHH: ['Cao Hùng', 22.6, 120.28],
    KRPUS: ['Busan', 35.08, 129.08], JPYOK: ['Yokohama', 35.44, 139.66], JPTYO: ['Tokyo', 35.62, 139.78], JPOSA: ['Osaka', 34.64, 135.4],
    LKCMB: ['Colombo', 6.95, 79.84], INNSA: ['Nhava Sheva', 18.95, 72.95], AEJEA: ['Jebel Ali', 25.01, 55.06], OMSLL: ['Salalah', 16.95, 54.0], EGPSD: ['Port Said', 31.26, 32.3],
    NLRTM: ['Rotterdam', 51.95, 4.05], DEHAM: ['Hamburg', 53.54, 9.98], BEANR: ['Antwerp', 51.27, 4.33], GBFXT: ['Felixstowe', 51.95, 1.32], FRLEH: ['Le Havre', 49.48, 0.12], ESVLC: ['Valencia', 39.44, -0.32], ITGOA: ['Genoa', 44.4, 8.92], GRPIR: ['Piraeus', 37.94, 23.62],
    USLAX: ['Los Angeles', 33.73, -118.26], USLGB: ['Long Beach', 33.75, -118.2], USOAK: ['Oakland', 37.8, -122.32], USSEA: ['Seattle', 47.6, -122.36], USNYC: ['New York', 40.67, -74.04], USSAV: ['Savannah', 32.08, -81.09], USHOU: ['Houston', 29.73, -95.27],
    AUSYD: ['Sydney', -33.97, 151.2], AUMEL: ['Melbourne', -37.83, 144.92]
  };
  const W = {
    vt: ['Ngoài khơi Vũng Tàu', 10.1, 107.45], scs: ['Biển Đông', 12.5, 112.5], sin: ['Eo Singapore', 1.2, 104.0], mal: ['Eo Malacca', 3.2, 100.6], dondra: ['Mũi Dondra (Sri Lanka)', 5.75, 80.6],
    arab: ['Biển Ả Rập', 12.0, 60.0], aden: ['Vịnh Aden', 12.4, 45.5], red: ['Biển Đỏ', 20.0, 38.5], suez: ['Kênh Suez', 30.4, 32.35], crete: ['Nam Crete', 34.3, 25.0],
    sicily: ['Eo Sicily', 37.2, 11.5], gib: ['Eo Gibraltar', 35.95, -5.6], fin: ['Mũi Finisterre', 43.2, -10.0], biscay: ['Vịnh Biscay', 46.5, -6.5], dover: ['Eo Dover', 51.0, 1.5], io1: ['Nam Ấn Độ Dương', -12.0, 66.0], agul: ['Mũi Hảo Vọng (Agulhas)', -35.6, 20.5], namib: ['Ngoài khơi Namibia', -22.0, 10.5], wafr: ['Ngoài khơi Tây Phi', 6.0, -15.0], canary: ['Quần đảo Canary', 28.5, -16.5],
    luzon: ['Eo Luzon', 20.5, 121.0], taiwan: ['Eo Đài Loan', 24.0, 119.5], ecs: ['Biển Hoa Đông', 30.0, 125.0], korea: ['Eo Triều Tiên', 34.0, 128.5],
    pac1: ['Tây Thái Bình Dương', 30.0, 140.0], pac2: ['Bắc Thái Bình Dương', 42.0, 170.0], pac3: ['Đông Thái Bình Dương', 40.0, -150.0], pac4: ['Ngoài khơi California', 34.5, -125.0],
    panama: ['Kênh Panama', 9.1, -79.7], carib: ['Biển Caribe', 15.0, -75.0], usse: ['Ngoài khơi Florida', 27.0, -79.5], arafura: ['Biển Arafura', -10.0, 133.0], coral: ['Biển San Hô', -20.0, 155.0]
  };
  const REGION = (code) => {
    if (!code) return '';
    const c = code.slice(0, 2);
    if (['NL', 'DE', 'BE', 'GB', 'FR'].includes(c)) return 'nweu';
    if (['ES', 'IT', 'GR'].includes(c)) return 'med';
    if (['EG'].includes(c)) return 'suez';
    if (['AE', 'OM', 'IN', 'LK'].includes(c)) return 'me';
    if (c === 'US') return ['USNYC', 'USSAV', 'USHOU'].includes(code) ? 'usec' : 'uswc';
    if (['JP', 'KR'].includes(c)) return 'neasia';
    if (['CN', 'HK', 'TW'].includes(c)) return 'china';
    if (c === 'AU') return 'au';
    return 'sea';
  };
  const LANES = {
    nweu: ['vt', 'sin', 'mal', 'dondra', 'arab', 'aden', 'red', 'suez', 'crete', 'sicily', 'gib', 'fin', 'biscay', 'dover'],
    med: ['vt', 'sin', 'mal', 'dondra', 'arab', 'aden', 'red', 'suez', 'crete'],
    suez: ['vt', 'sin', 'mal', 'dondra', 'arab', 'aden', 'red'],
    me: ['vt', 'sin', 'mal', 'dondra'],
    uswc: ['vt', 'scs', 'luzon', 'pac1', 'pac2', 'pac3', 'pac4'],
    usec: ['vt', 'scs', 'luzon', 'pac1', 'pac2', 'pac3', 'pac4', 'panama', 'carib', 'usse'],
    neasia: ['vt', 'scs', 'taiwan', 'ecs', 'korea'],
    china: ['vt', 'scs'],
    au: ['vt', 'sin', 'arafura', 'coral'],
    sea: ['vt']
  };
  N.GEO = { PORTS, W, LANES };
  // danh sách cảng cho bản đồ mạng lưới (chỉ đọc): mã UN/LOCODE, tên, vĩ độ, kinh độ
  E.PORT_LIST = () => Object.entries(PORTS).map(([code, p]) => ({ code, name: p[0], lat: p[1], lon: p[2] }));
  E.portCode = (txt) => {
    const t = String(txt || '').toUpperCase();
    const m = t.match(/\b([A-Z]{2}[A-Z0-9]{3})\b/g) || [];
    const hit = m.find((c) => PORTS[c]); if (hit) return hit;
    const n = U.norm(txt);
    const byName = Object.keys(PORTS).find((k) => n && n.includes(U.norm(PORTS[k][0]).split(' (')[0]));
    if (byName) return byName;
    if (/cat lai|ho chi minh|hcm|sai gon/.test(n)) return 'VNSGN';
    return null;
  };
  const hav = (a, b) => { const R = 3440.065, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r; const x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  E.route = (S, sh, opt = {}) => {
    const pc = E.portCode(sh.pol), dc = E.portCode(sh.pod);
    if (!pc || !dc) return { error: 'Chưa nhận ra cảng ' + (!pc ? 'đi (' + (sh.pol || 'trống') + ')' : 'đến (' + (sh.pod || 'trống') + ')') + '. Ghi mã cảng UN/LOCODE, ví dụ VNCLI, NLRTM.', pc, dc };
    let lane = (LANES[REGION(dc)] || []).slice();
    if (!pc.startsWith('VN')) lane = lane.filter((k) => k !== 'vt');
    if (REGION(pc) === REGION(dc)) lane = [];
    if (opt.via === 'cape' && lane.includes('suez')) { const pre = lane.slice(0, lane.indexOf('arab')); const post = lane.includes('gib') ? lane.slice(lane.indexOf('gib')) : ['gib', 'sicily', 'crete']; lane = pre.concat(['io1', 'agul', 'namib', 'wafr', 'canary'], post); }
    const pts = [{ name: PORTS[pc][0] + ' (' + pc + ')', lat: PORTS[pc][1], lon: PORTS[pc][2], kind: 'pol' }]
      .concat(lane.map((k) => ({ name: W[k][0], lat: W[k][1], lon: W[k][2], kind: 'wp' })))
      .concat([{ name: PORTS[dc][0] + ' (' + dc + ')', lat: PORTS[dc][1], lon: PORTS[dc][2], kind: 'pod' }]);
    const legs = []; let nm = 0;
    for (let i = 1; i < pts.length; i++) { const d = hav([pts[i - 1].lat, pts[i - 1].lon], [pts[i].lat, pts[i].lon]); legs.push(d); nm += d; }
    const etd = sh.cutoffs && sh.cutoffs.etd, speed = 16; // hải lý mỗi giờ, tốc độ khai thác hay gặp của tàu container
    const sail = nm / speed * H;
    const eta = (!opt.via && sh.eta) || (etd ? etd + sail + 2 * DAY : null); // cộng 2 ngày cho trung chuyển và chờ cầu bến
    const now = E.clock(S);
    let frac = 0;
    if (etd && eta && now > etd) frac = Math.min(1, (now - etd) / (eta - etd));
    // ETA theo từng điểm: chia thời gian theo quãng đường
    let acc = 0;
    pts.forEach((p, i) => { if (i) acc += legs[i - 1]; p.nm = Math.round(acc); p.eta = etd && eta ? etd + (eta - etd) * (acc / nm) : null; });
    let pos = pts[0];
    if (frac > 0) {
      let target = nm * frac, s = 0;
      for (let i = 1; i < pts.length; i++) { if (s + legs[i - 1] >= target) { const k = (target - s) / legs[i - 1]; pos = { lat: pts[i - 1].lat + (pts[i].lat - pts[i - 1].lat) * k, lon: pts[i - 1].lon + (pts[i].lon - pts[i - 1].lon) * k, name: 'Giữa ' + pts[i - 1].name + ' và ' + pts[i].name }; break; } s += legs[i - 1]; }
      if (frac >= 1) pos = pts[pts.length - 1];
    }
    return { pc, dc, pts, nm: Math.round(nm), eta, etaEstimated: !sh.eta, frac, pos, stage: !etd ? 'chưa có ETD' : now < etd ? 'chưa chạy' : frac >= 1 ? 'đã tới cảng đến' : 'đang trên biển' };
  };
  // Mức theo dõi theo độ cao sóng có ý nghĩa Hs (m) và gió giật (km/h); ngưỡng chỉnh được ở Cài đặt
  E.seaLevel = (S, hs, gust) => {
    const st = (S && S.settings) || {}, hw = st.waveWatch || 2.0, ha = st.waveAlert || 3.0, gw = st.gustWatch || 50, ga = st.gustAlert || 75;
    if (hs == null && gust == null) return 'NO_DATA';
    if ((hs != null && hs >= ha) || (gust != null && gust >= ga)) return 'ALERT';
    if ((hs != null && hs >= hw) || (gust != null && gust >= gw)) return 'WATCH';
    return 'SAFE';
  };

  // ---------- 2. Sự cố: 6 bước, bắt buộc xác nhận, quá hạn thì leo thang ----------
  E.INC_STEPS = ['Phát hiện', 'Phân công', 'Đã báo', 'Đã xác nhận', 'Đang xử lý', 'Đã đóng'];
  E.incPhase = (S, inc) => {
    if (inc.status === 'closed') return 5;
    const ts = (inc.taskIds || []).map((id) => S.tasks.find((t) => t.id === id)).filter(Boolean);
    if (inc.ack && ts.some((t) => t.status === 'done' || t.status === 'accepted')) return 4;
    if (inc.ack) return 3;
    return 2;
  };
  E.ackSlaMin = (S) => (S.settings && S.settings.ackSlaMin) || 30;
  E.ackIncident = (S, id, by, note) => {
    const inc = (S.incidents || []).find((x) => x.id === id || x.code === id);
    if (!inc) return { error: 'Không thấy sự cố ' + id };
    if (inc.status === 'closed') return { error: inc.code + ' đã đóng' };
    if (inc.ack) return { error: inc.code + ' đã được ' + inc.ack.by + ' xác nhận lúc ' + U.hm(inc.ack.at) };
    const now = E.clock(S);
    inc.ack = { by: by || 'không rõ', at: now, note: String(note || '').slice(0, 300) };
    inc.timeline.push({ at: now, text: 'Xác nhận tiếp nhận (' + inc.ack.by + ')' + (inc.ack.note ? ': ' + inc.ack.note : '') + ' · sau ' + dur(now - inc.at) });
    E.log(S, 'incident', inc.ack.by + ' xác nhận tiếp nhận sự cố ' + inc.code + ' sau ' + dur(now - inc.at) + (inc.ack.note ? ': ' + inc.ack.note : ''));
    const m = E.manager(S); if (m && U.norm(m.name) !== U.norm(inc.ack.by)) E.dm(S, m.id, inc.ack.by + ' đã xác nhận xử lý sự cố ' + inc.code + ' · ' + inc.label + (inc.ack.note ? '\nGhi chú: ' + inc.ack.note : ''), 'inc-ack:' + inc.id);
    return { ok: true, code: inc.code };
  };
  E.slaCheck = (S) => {
    const now = E.clock(S), sla = E.ackSlaMin(S) * MIN, out = [];
    (S.incidents || []).forEach((inc) => {
      if (inc.status === 'closed' || inc.ack || inc.escalated || now - inc.at < sla) return;
      inc.escalated = now;
      inc.timeline.push({ at: now, text: 'Leo thang: quá ' + E.ackSlaMin(S) + ' phút chưa ai xác nhận' });
      const owners = [...new Set((inc.taskIds || []).map((id) => (S.tasks.find((t) => t.id === id) || {}).personId).filter(Boolean))];
      const m = E.manager(S);
      if (m) E.dm(S, m.id, 'LEO THANG sự cố ' + inc.code + ' · ' + inc.label + ': đã ' + dur(now - inc.at) + ' chưa ai xác nhận tiếp nhận. Người được giao: ' + owners.map((id) => pname(S, id)).join(', ') + '. Gọi điện trực tiếp, hoặc nhắn "nhận ' + inc.code + ' <ghi chú>" để xác nhận.', 'inc-esc:' + inc.id);
      owners.forEach((id) => E.dm(S, id, 'Sự cố ' + inc.code + ' chưa được xác nhận, Nhịp đã báo trưởng nhóm. Nhắn "nhận ' + inc.code + ' <đang làm gì>" ngay khi bắt đầu xử lý.', 'inc-esc-own:' + inc.id + ':' + id));
      E.log(S, 'escalate', 'Leo thang sự cố ' + inc.code + ': quá ' + E.ackSlaMin(S) + ' phút chưa xác nhận');
      out.push(inc.code);
    });
    return out;
  };

  // ---------- 3. DEM/DET và L/C theo từng lô ----------
  E.setDD = (S, shipmentId, v) => {
    const sh = S.shipments.find((x) => x.id === shipmentId); if (!sh) return { error: 'Không thấy lô' };
    const num = (x) => (x === '' || x == null ? null : Math.max(0, Math.round(+String(x).replace(/[^\d]/g, '')) || 0));
    const day = (x) => (x ? (typeof x === 'number' ? x : Date.parse(x)) || null : null);
    sh.dd = Object.assign({}, sh.dd || {}, { freeDet: num(v.freeDet), freeDem: num(v.freeDem), rateDet: num(v.rateDet), rateDem: num(v.rateDem), lcShipBy: day(v.lcShipBy), lcExpiry: day(v.lcExpiry) });
    sh.timeline.push({ at: E.clock(S), text: 'Cập nhật thời gian miễn phí, phí lưu cont và hạn L/C' });
    sh.ddNag = {};
    return { ok: true };
  };
  E.ddCalc = (S, sh) => {
    const d = sh.dd || {}, now = E.clock(S), c = sh.cutoffs || {};
    const freeDet = d.freeDet != null ? d.freeDet : (S.settings.detFreeDays || 5), freeDem = d.freeDem != null ? d.freeDem : 5;
    const days = (a, b) => (a && b && b > a ? Math.ceil((b - a) / DAY) : 0);
    // Hàng xuất: DET tính từ lúc lấy cont rỗng tới lúc hạ bãi cảng; DEM tính từ lúc hạ bãi tới khi tàu chạy
    const detEnd = sh.gateIn || now, detUsed = days(sh.emptyOut, detEnd);
    const detPlan = sh.emptyOut ? days(sh.emptyOut, sh.gateIn || c.cy || now) : 0;
    const demEnd = Math.min(now, c.etd || now), demUsed = days(sh.gateIn, demEnd);
    const demPlan = days(sh.gateIn || c.cy, c.etd);
    const over = (used, free) => Math.max(0, used - free);
    const cost = over(detPlan, freeDet) * (d.rateDet || 0) + over(demPlan, freeDem) * (d.rateDem || 0);
    const items = [];
    if (sh.emptyOut && detPlan > freeDet) items.push({ lv: 'ALERT', text: 'DET dự kiến ' + detPlan + ' ngày, quá ' + (detPlan - freeDet) + ' ngày miễn phí' });
    else if (sh.emptyOut && freeDet - detPlan <= 1) items.push({ lv: 'WATCH', text: 'DET còn ' + Math.max(0, freeDet - detPlan) + ' ngày miễn phí' });
    if (demPlan > freeDem) items.push({ lv: 'ALERT', text: 'DEM dự kiến ' + demPlan + ' ngày, quá ' + (demPlan - freeDem) + ' ngày miễn phí' });
    let lc = null;
    if (d.lcShipBy && c.etd) { const m = d.lcShipBy - c.etd; lc = { shipBy: d.lcShipBy, marginMs: m }; if (m < 0) items.push({ lv: 'ALERT', text: 'Tàu chạy ' + U.when(c.etd) + ', sau hạn giao hàng muộn nhất của L/C (' + U.when(d.lcShipBy) + ') ' + dur(m) + '. Cần khách xin sửa L/C trước khi tàu chạy' }); else if (m < 2 * DAY) items.push({ lv: 'WATCH', text: 'Hạn giao hàng L/C chỉ dư ' + dur(m) + ' so với ETD, tàu trễ là vi phạm L/C' }); }
    if (d.lcExpiry) { const left = d.lcExpiry - now; lc = Object.assign(lc || {}, { expiry: d.lcExpiry, leftMs: left }); if (left < 0) items.push({ lv: 'ALERT', text: 'L/C đã hết hiệu lực từ ' + U.when(d.lcExpiry) + ' (' + dur(left) + ' trước). Bộ chứng từ xuất trình sau hạn sẽ bị từ chối' }); else if (left < 3 * DAY) items.push({ lv: 'WATCH', text: 'L/C hết hiệu lực sau ' + dur(left) + ', Kế toán chuẩn bị bộ chứng từ xuất trình' }); }
    const lv = items.some((x) => x.lv === 'ALERT') ? 'ALERT' : items.length ? 'WATCH' : 'SAFE';
    return { freeDet, freeDem, detUsed, detPlan, demUsed, demPlan, detLeft: freeDet - detPlan, demLeft: freeDem - demPlan, cost, rateSet: !!(d.rateDet || d.rateDem), lc, items, lv, started: !!sh.emptyOut };
  };
  const ddTick = (S) => {
    S.shipments.filter((sh) => sh.status !== 'cancelled' && sh.dd).forEach((sh) => {
      const r = E.ddCalc(S, sh); sh.ddNag = sh.ddNag || {};
      r.items.forEach((it) => {
        const k = it.lv + ':' + it.text.slice(0, 40); if (sh.ddNag[k]) return; sh.ddNag[k] = 1;
        const m = E.manager(S), acct = E.pickForRole(S, 'acct');
        [m, acct].filter(Boolean).forEach((p) => E.dm(S, p.id, (it.lv === 'ALERT' ? 'CẢNH BÁO' : 'Lưu ý') + ' lô ' + sh.code + ': ' + it.text + '.', 'dd:' + sh.id + ':' + p.id + ':' + U.hash(k)));
        E.log(S, 'forecast', 'Lô ' + sh.code + ': ' + it.text);
      });
    });
  };

  // ---------- 4. Soạn tin 4 bên (Nhịp chỉ soạn, người bấm gửi) ----------
  E.drafts = (S, sh) => {
    const c = sh.cutoffs || {}, ts = S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled');
    const inc = (S.incidents || []).filter((i) => i.shipmentId === sh.id && i.status !== 'closed');
    let pr = null; try { pr = E.projectShipment(S, sh); } catch (e) { /* bỏ qua */ }
    const late = pr && pr.anchors.find((a) => !a.done && a.slack < 0);
    const r = E.route ? E.route(S, sh) : null;
    const dd = E.ddCalc(S, sh), m = E.shipMoney ? E.shipMoney(S, sh) : { approved: 0, pending: 0, list: [] };
    const cont = (sh.containers || [sh.container]).filter(Boolean).join(', ');
    const sig = '\n\nTrân trọng,\n' + ((E.manager(S) || {}).name || 'Đội điều phối') + ' · Nhịp Logistics';
    const status = late ? 'đang có nguy cơ trễ mốc ' + late.label + ' (' + U.when(late.cut) + '), bên em đang xử lý' : 'đang chạy đúng kế hoạch';
    return [
      { to: 'Khách hàng', icon: 'K', subject: 'Cập nhật lô ' + sh.code + (sh.booking ? ' · booking ' + sh.booking : ''), body: 'Kính gửi ' + (sh.contact || 'anh/chị') + (sh.customer ? ' (' + sh.customer + ')' : '') + ',\n\nBên em cập nhật lô ' + sh.code + ': lô ' + status + '.\n- Tàu ' + (sh.vessel || 'theo booking') + ', ETD ' + U.when(c.etd) + (r && r.eta ? ', ETA dự kiến ' + U.when(r.eta) + (r.etaEstimated ? ' (ước tính)' : '') : '') + '\n- Cut-off SI ' + U.when(c.si) + ', VGM ' + U.when(c.vgm) + '\n- Container: ' + (cont || 'chưa có số') + (inc.length ? '\n- Sự cố đang xử lý: ' + inc.map((i) => i.label).join(', ') + '. Bên em sẽ báo ngay khi có kết quả.' : '') + ((sh.docs || []).some((d) => !d.done && /invoice|packing/i.test(d.name)) ? '\n\nAnh/chị gửi giúp em commercial invoice và packing list để kịp nộp SI.' : '') + sig },
      { to: 'Hãng tàu', icon: 'H', subject: 'Lô ' + sh.code + ' · booking ' + (sh.booking || '') + (inc.length ? ' · thông báo sự cố' : ' · xác nhận lịch'), body: 'Kính gửi bộ phận chứng từ và khai thác,\n\nBooking ' + (sh.booking || sh.code) + ', tàu ' + (sh.vessel || '') + ', cont ' + (cont || '') + '.\n' + (inc.length ? 'Bên em ghi nhận: ' + inc.map((i) => i.label + (i.container ? ' (cont ' + i.container + ')' : '')).join('; ') + '. Đề nghị hãng tàu xác nhận phương án xử lý bằng văn bản' + (inc.some((i) => /hong|mop|container/.test(U.norm(i.label))) ? ' và cấp cont thay thế' : '') + '.\n' : 'Bên em xác nhận sẽ nộp SI trước ' + U.when(c.si) + ' và VGM trước ' + U.when(c.vgm) + '. Đề nghị hãng tàu báo ngay nếu có thay đổi lịch tàu hoặc cut-off.\n') + (dd.items.some((x) => /DET|DEM/.test(x.text)) ? 'Bên em xin thêm thời gian miễn phí lưu cont cho lô này nếu được.\n' : '') + sig },
      { to: 'Nhà xe / Hải quan', icon: 'X', subject: 'Lịch kéo cont và hạ bãi lô ' + sh.code, body: 'Chào anh,\n\nLô ' + sh.code + ' cần:\n- Lấy cont rỗng' + (sh.emptyOut ? ' (đã lấy ' + U.when(sh.emptyOut) + ')' : '') + ', đóng hàng tại kho khách\n- Hạ bãi cảng ' + (sh.pol || '') + ' trước CY cut-off ' + U.when(c.cy) + '\n- Mang theo số booking ' + (sh.booking || '') + (cont ? ', cont ' + cont : '') + '\n' + (ts.some((t) => /khai|hai quan|to khai/.test(U.norm(t.title))) ? '- Tờ khai hải quan cần thông quan trước khi hạ bãi; luồng vàng hoặc đỏ báo ngay để bố trí kiểm hoá\n' : '') + 'Có trục trặc về xe, cont hay giờ đóng hàng, anh báo em ngay để kịp xử lý.' + sig },
      { to: 'Kế toán / Ban giám đốc', icon: 'G', subject: 'Tóm tắt lô ' + sh.code + ' · rủi ro và chi phí', body: 'Tóm tắt lô ' + sh.code + (sh.customer ? ' (' + sh.customer + ')' : '') + ':\n- Tiến độ: ' + ts.filter((t) => t.status === 'done').length + '/' + ts.length + ' việc, ' + status + '\n- Chi phí phát sinh: đã duyệt ' + U.money(m.approved) + ', chờ duyệt ' + U.money(m.pending) + '\n- DEM/DET: ' + (dd.started ? 'DET dự kiến ' + dd.detPlan + '/' + dd.freeDet + ' ngày miễn phí' : 'chưa lấy cont rỗng') + (dd.rateSet && dd.cost ? ', phí lưu cont ước tính ' + U.money(dd.cost) : '') + '\n' + (dd.lc ? '- L/C: ' + (dd.lc.expiry ? 'hết hiệu lực ' + U.when(dd.lc.expiry) : '') + (dd.lc.shipBy ? '; hạn giao hàng ' + U.when(dd.lc.shipBy) : '') + '\n' : '') + (inc.length ? '- Sự cố đang mở: ' + inc.map((i) => i.code + ' ' + i.label).join(', ') + '\n' : '') + (dd.items.length ? '- Cần chú ý: ' + dd.items.map((x) => x.text).join('; ') + '\n' : '') + sig }
    ];
  };

  // ---------- 5. Giải trình: phần nào quy tắc tự quyết, phần nào AI viết ----------
  E.explain = (S, sh) => {
    let pr = null, rk = null; try { pr = E.projectShipment(S, sh); rk = E.shipRisk(S, sh); } catch (e) { /* bỏ qua */ }
    const plan = (S.plans || []).find((p) => (p.taskIds || []).some((id) => (S.tasks.find((t) => t.id === id) || {}).shipmentId === sh.id));
    const rules = [];
    (pr ? pr.anchors : []).forEach((a) => rules.push({ name: 'Mốc ' + a.label, formula: 'dư = cut-off (' + U.when(a.cut) + ') − giờ dự kiến xong các việc trước mốc (' + (a.proj ? U.when(a.proj) : 'chưa tính') + ')', value: a.done ? 'đã xong' : (a.slack >= 0 ? 'dư ' : 'thiếu ') + dur(a.slack), verdict: a.done ? 'OK' : a.slack < 0 ? 'TRỄ' : a.slack < 2 * H ? 'SÁT' : 'KỊP' }));
    const open = E.bySlack(S, S.tasks.filter((t) => t.shipmentId === sh.id && OPEN.includes(t.status) && t.status !== 'waiting')).slice(0, 3);
    open.forEach((t) => rules.push({ name: 'Thứ tự ' + t.code, formula: 'thời gian dư = hạn (' + U.when(t.due) + ') − bây giờ − công còn lại (' + Math.round(E.remainMs(t) / MIN) + ' phút)', value: (E.slackMs(S, t) >= 0 ? 'dư ' : 'thiếu ') + dur(E.slackMs(S, t)), verdict: E.slackMs(S, t) < 0 ? 'TRỄ' : 'XẾP THEO DƯ ÍT NHẤT' }));
    rules.push({ name: 'Chia việc', formula: 'mỗi bước giao cho người đúng vai trò đang có ít phút công nhất; bước kiểm chéo phải khác người soạn', value: S.tasks.filter((t) => t.shipmentId === sh.id).length + ' việc', verdict: 'QUY TẮC' });
    if (rk) rules.push({ name: 'Điểm rủi ro', formula: 'cộng điểm cho chứng từ còn thiếu, mốc sát, việc trễ, sự cố mở, người vắng', value: rk.score + '/100', verdict: rk.level.toUpperCase() });
    rules.push({ name: 'Bản nộp output', formula: 'VGM, draft B/L, debit note phải có tệp hoặc link và được trưởng nhóm duyệt mới mở bước sau', value: S.tasks.filter((t) => t.shipmentId === sh.id && (t.versions || []).length).length + ' việc đã nộp', verdict: 'QUY TẮC' });
    const ai = [
      { name: 'Đọc booking', text: plan ? (plan.by === 'rules' ? 'Đọc hoàn toàn bằng quy tắc (mã lô, booking, cut-off, số cont), không cần Gemini.' : 'Quy tắc đọc trước, Gemini bổ sung các trường còn trống. Người duyệt kế hoạch đã xem lại trước khi giao.') : 'Lô nhập tay.' },
      { name: 'Trả lời tin nhắn tự do', text: 'Gemini đọc tin, chọn công cụ có sẵn (tra lô, cập nhật việc, báo sự cố, soạn đề xuất) rồi trả lời. Các con số luôn lấy từ dữ liệu của Nhịp, Gemini không tự tính.' },
      { name: 'Việc dính tới khách, tiền, trách nhiệm', text: 'Không tự làm. Gemini chỉ soạn đề xuất, trưởng nhóm duyệt mới gửi.' }
    ];
    const caveats = ['Thời gian công của mỗi bước là ước tính mặc định của quy trình mẫu.', 'ETA tự tính theo quãng đường và tốc độ 16 hải lý mỗi giờ khi booking không ghi ETA.', 'Thời tiết là dự báo Open-Meteo tại điểm tham khảo, không phải đo thực tế trên tàu.', 'Nhịp không báo giá và không tự gửi tin cho khách.'];
    return { rules, ai, caveats, score: rk ? rk.score : null };
  };

  // ---------- 6. Phát lại chuỗi hành động của agent cho một lô ----------
  const TAG = { plan: ['ĐỌC VÀ LẬP KẾ HOẠCH', 'ingest'], assign: ['GIAO VIỆC', 'tool'], handoff: ['BÀN GIAO', 'tool'], remind: ['NHẮC', 'tool'], send: ['GỬI TIN', 'tool'], forecast: ['DỰ BÁO', 'rule'], incident: ['SỰ CỐ', 'rule'], escalate: ['LEO THANG', 'human'], submit: ['NHẬN BẢN NỘP', 'human'], review: ['DUYỆT', 'human'], approve: ['CHỜ NGƯỜI DUYỆT', 'human'], cost: ['CHI PHÍ', 'human'], done: ['XONG', 'done'], agent: ['AGENT', 'ai'], reassign: ['GIAO LẠI', 'tool'], people: ['NHÂN SỰ', 'tool'], cutoff: ['ĐỔI MỐC', 'rule'] };
  E.replay = (S, sh) => {
    const codes = new Set(S.tasks.filter((t) => t.shipmentId === sh.id).map((t) => t.code));
    const incs = new Set((S.incidents || []).filter((i) => i.shipmentId === sh.id).map((i) => i.code));
    const hit = (txt) => txt.includes(sh.code) || [...codes].some((c) => txt.includes(c)) || [...incs].some((c) => txt.includes(c));
    const steps = (S.log || []).filter((l) => l.text && hit(l.text)).map((l) => { const t = TAG[l.kind] || [String(l.kind || 'GHI NHẬN').toUpperCase(), 'tool']; return { at: l.at, tag: t[0], cls: t[1], text: l.text }; });
    const first = Math.min(sh.createdAt || Infinity, ...steps.map((x) => x.at)) - 2;
    const byP = {}; S.tasks.filter((t) => t.shipmentId === sh.id && t.createdAt <= (sh.createdAt || 0) + 5000).forEach((t) => { byP[t.personId] = (byP[t.personId] || 0) + 1; });
    if (Object.keys(byP).length) steps.push({ at: (sh.createdAt || first) + 1, tag: 'GIAO VIỆC', cls: 'tool', text: 'Chia ' + Object.values(byP).reduce((a, b) => a + b, 0) + ' việc theo vai trò và khối lượng: ' + Object.entries(byP).map(([id, n]) => pname(S, id) + ' ' + n).join(', ') + '. Mỗi người nhận tin Zalo riêng kèm cách làm và email.' });
    steps.unshift({ at: first, tag: 'NHẬN BOOKING', cls: 'ingest', text: 'Mở hồ sơ lô ' + sh.code + ' từ ' + (sh.source || 'nhập tay') + ': ' + [sh.booking && 'booking ' + sh.booking, sh.vessel && 'tàu ' + sh.vessel, sh.pol && sh.pod && sh.pol + ' đi ' + sh.pod].filter(Boolean).join(', ') });
    return steps.sort((a, b) => a.at - b.at).slice(0, 80);
  };

  // ---------- 7. Kiểm thử logic ngay trên web (chạy trên bản sao dữ liệu, không gửi tin thật) ----------
  E.selfTest = (S0) => {
    const rows = [];
    const run = (id, group, name, input, expected, fn) => { const t0 = Date.now(); let actual; try { actual = fn(); } catch (e) { actual = 'LỖI: ' + (e.message || e); } rows.push({ id, group, name, input, expected: String(expected), actual: String(actual), pass: String(actual) === String(expected), ms: Date.now() - t0 }); };
    const fresh = () => { const S = JSON.parse(JSON.stringify(S0)); S.outbox = []; S.sent = {}; return S; };
    const now0 = E.clock(S0);
    const mk = (S, o) => { const p = S.people.find((x) => x.role === (o.role || 'ops')) || S.people[0]; const t = Object.assign({ id: 'T' + U.uid(), code: 'NH-9' + String(S.tasks.length).padStart(2, '0'), title: 'Việc thử', role: p.role, personId: p.id, shipmentId: null, due: now0 + 4 * H, deps: [], guide: 'generic', docs: [], effort: 60, status: 'todo', progress: 0, history: [], rem: {} }, o); S.tasks.push(t); return t; };
    run('T01', 'Thời gian dư', 'Thời gian dư = hạn − bây giờ − công còn lại', 'hạn +4 giờ, công 60 phút, đã làm 50%', '3 giờ 30 phút', () => { const S = fresh(); const t = mk(S, { progress: 50 }); const v = E.slackMs(S, t); return Math.floor(v / H) + ' giờ ' + Math.round((v % H) / MIN) + ' phút'; });
    run('T02', 'Thời gian dư', 'Việc ít dư nhất xếp trước, không theo thứ tự giao', 'A hạn +6h công 30p, B hạn +5h công 4h', 'B trước A', () => { const S = fresh(); const a = mk(S, { due: now0 + 6 * H, effort: 30 }), b = mk(S, { due: now0 + 5 * H, effort: 240 }); return E.bySlack(S, [a, b])[0] === b ? 'B trước A' : 'A trước B'; });
    run('T03', 'Bản nộp', 'Báo xong VGM mà không kèm file thì chưa ghi bản nộp', 'xong VGM, không có tệp', 'chưa nộp', () => { const S = fresh(); const t = mk(S, { guide: 'vgm' }); const r = E.setDone(S, t, pname(S, t.personId), 'zalo'); return r === 'need-file' && !(t.versions || []).length && t.status !== 'done' ? 'chưa nộp' : 'đã ghi'; });
    run('T04', 'Bản nộp', 'Nộp bản mới làm bản cũ hết hiệu lực', 'nộp 2 lần kèm link https', 'bản 1 hết hiệu lực, bản 2 chờ duyệt', () => { const S = fresh(); const t = mk(S, { guide: 'vgm' }); E.submitOutput(S, t, 'A', 'b1', { links: ['https://drive.google.com/1'] }); E.submitOutput(S, t, 'A', 'b2', { links: ['https://drive.google.com/2'] }); return (t.versions[0].status === 'superseded' ? 'bản 1 hết hiệu lực' : 'bản 1 ' + t.versions[0].status) + ', ' + (t.versions[1].status === 'pending' ? 'bản 2 chờ duyệt' : 'bản 2 ' + t.versions[1].status); });
    run('T05', 'Bản nộp', 'Trả lại bản nộp thì người làm nhận đúng lý do', 'trả lại: sai số seal', 'có tin kèm lý do', () => { const S = fresh(); const t = mk(S, { guide: 'vgm' }); S.people.forEach((p, i) => { p.chatId = 'T' + i; }); E.submitOutput(S, t, 'A', '', { links: ['https://drive.google.com/1'] }); E.reviewOutput(S, t, false, 'Trưởng nhóm', 'sai số seal'); return S.outbox.some((o) => /sai số seal/.test(o.text || '')) ? 'có tin kèm lý do' : 'không có tin'; });
    run('T06', 'An toàn dữ liệu', 'Chỉ nhận link https, bỏ link http và link lạ', 'https, http, ftp', '1 link', () => E.normAtt({ links: ['https://drive.google.com/a', 'http://a.b', 'ftp://x'] }).links.length + ' link');
    run('T07', 'Chi phí', 'Đọc số tiền viết tắt trong tin nhắn', '"350k", "1,8tr", "1.800.000"', '350000 1800000 1800000', () => ['350k', '1,8tr', '1.800.000'].map((x) => U.parseMoney(x)).join(' '));
    run('T08', 'Sự cố', 'Nhận ra sự cố từ tin nhắn tự do', '"cont bị móp góc phải"', 'có sự cố', () => (SOP.detectIncident('anh ơi cont bị móp góc phải') ? 'có sự cố' : 'không'));
    run('T09', 'Sự cố', 'Quá ' + E.ackSlaMin(S0) + ' phút chưa xác nhận thì leo thang và báo trưởng nhóm', 'sự cố mở ' + (E.ackSlaMin(S0) + 1) + ' phút trước, chưa xác nhận', 'ĐÃ LEO THANG', () => { const S = fresh(); S.people.forEach((p, i) => { p.chatId = 'T' + i; }); S.incidents = S.incidents || []; S.incidents.push({ id: 'i1', code: 'SC-901', label: 'Thử', status: 'open', at: now0 - (E.ackSlaMin(S) + 1) * MIN, taskIds: [], timeline: [], ack: false }); E.slaCheck(S); const m = E.manager(S); return S.incidents.find((x) => x.id === 'i1').escalated && S.outbox.some((o) => o.chatId === m.chatId && /LEO THANG/.test(o.text)) ? 'ĐÃ LEO THANG' : 'CHƯA'; });
    run('T10', 'Chi phí', 'Chi phí ngoài báo giá phải chờ duyệt, không tự chấp nhận', 'phí nâng hạ 350.000đ', 'pending', () => { const S = fresh(); const sh = S.shipments[0] || (S.shipments.push({ id: 's1', code: 'TST-001', cutoffs: {}, docs: [], timeline: [] }), S.shipments[0]); const r = E.addCost(S, { shipmentId: sh.id, amount: 350000, desc: 'phí nâng hạ', by: 'OPS' }); return r.cost ? r.cost.status : r.error; });
    run('T11', 'Kiến thức', 'Tra đúng mục kinh nghiệm xử lý', '"rớt tàu thì làm gì"', 'Rớt tàu (rollover) thì làm gì', () => ((E.kbSearch('rớt tàu thì làm gì')[0] || {}).title || 'không thấy'));
    run('T12', 'Hải trình', 'Nhận ra cảng và dựng tuyến Cát Lái đi Rotterdam qua Suez', 'POL "CAT LAI (VNCLI)", POD "ROTTERDAM (NLRTM)"', 'qua Kênh Suez', () => { const r = E.route(S0, { pol: 'CAT LAI, HO CHI MINH (VNCLI)', pod: 'ROTTERDAM (NLRTM)', cutoffs: {} }); return r.pts && r.pts.some((p) => /Suez/.test(p.name)) ? 'qua Kênh Suez' : (r.error || 'không qua Suez'); });
    return rows;
  };

  // ---------- 8. Tin nhắn: "nhận SC-001 <ghi chú>" để xác nhận sự cố ----------
  const origText = E.handleText;
  E.handleText = (S, args) => {
    const raw = String(args.text || '').trim();
    const m = raw.match(/^(?:đã nhận|da nhan|nhận|nhan|ack|xác nhận|xac nhan)\s+(SC-?\d{1,4})\b\s*[:,-]?\s*(.*)$/i);
    if (m) {
      const actor = args.chatId ? S.people.find((p) => p.chatId === args.chatId) : E.findPerson(S, args.fromName);
      if (!actor) return { reply: 'Bạn cần đăng ký với Nhịp trước: nhắn "đăng ký <tên>".' };
      const code = 'SC-' + m[1].replace(/\D/g, '').padStart(3, '0');
      const r = E.ackIncident(S, code, actor.name, m[2]);
      return { reply: r.error || 'Đã ghi bạn xác nhận xử lý ' + code + '. Nhịp đã báo trưởng nhóm. Xong từng bước thì nhắn "xong <mã việc>".' };
    }
    return origText(S, args);
  };
  const origTick = E.tick;
  E.tick = (S, ...a) => { const r = origTick(S, ...a); try { E.slaCheck(S); ddTick(S); } catch (e) { /* không để lỗi phụ chặn vòng chạy */ } return r; };

  // ---------- 9. Mô phỏng sự cố trước khi nó xảy ra (chạy trên bản sao, không đổi dữ liệu thật) ----------
  E.SIMS = {
    docs_late: { label: 'Khách gửi chứng từ trễ', unit: 'giờ', def: 12, max: 72, guides: ['collect', 'si', 'si_check'], kb: 'Rớt tàu (rollover) thì làm gì', inc: null },
    truck_late: { label: 'Xe kéo hoặc đóng hàng trễ', unit: 'giờ', def: 8, max: 48, guides: ['truck'], inc: 'truck' },
    cont_damage: { label: 'Cont rỗng hỏng ở depot', unit: 'giờ', def: 6, max: 48, guides: ['truck', 'vgm'], inc: 'container' },
    red_lane: { label: 'Tờ khai luồng đỏ, kiểm hoá', unit: 'giờ', def: 10, max: 48, guides: ['gatein'], inc: null },
    cutoff_early: { label: 'Hãng tàu đẩy cut-off sớm', unit: 'giờ', def: 12, max: 48, cutoff: -1, inc: null },
    staff_away: { label: 'Một người nghỉ đột xuất', unit: 'người', def: 1, max: 1, away: true, inc: null },
    rollover: { label: 'Rớt tàu, đi chuyến sau', unit: 'ngày', def: 7, max: 14, etd: 1, inc: 'rollover' },
    storm: { label: 'Bão trên tuyến, tàu giảm tốc', unit: 'giờ', def: 36, max: 120, eta: 1, inc: null }
  };
  function applyScenario(S, S0, sh, kind, n) {
    const def = E.SIMS[kind], notes = [], who = [];
    if (def.guides) {
      const ts = S.tasks.filter((t) => t.shipmentId === sh.id && def.guides.includes(t.guide));
      ts.filter((t) => t.status === 'done').forEach((t) => notes.push(t.code + ' (' + t.title + ') đã xong nên không bị ảnh hưởng'));
      const first = ts.filter((t) => t.status !== 'done').sort((a, b) => a.due - b.due)[0];
      if (first) { first.simDelay = n * H; who.push(first.personId); notes.push(first.code + ' (' + first.title + ') bắt đầu muộn ' + n + ' giờ, các bước sau dồn theo'); S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'done' && (t.deps || []).includes(first.code)).forEach((t) => who.push(t.personId)); }
      else notes.push('Các bước liên quan đã xong, kịch bản này không còn ảnh hưởng lô');
    }
    if (def.cutoff) ['si', 'vgm', 'cy'].forEach((k) => { if (sh.cutoffs[k]) sh.cutoffs[k] -= n * H; });
    if (def.etd) { ['etd'].forEach((k) => { if (sh.cutoffs[k]) sh.cutoffs[k] += n * DAY; }); if (sh.eta) sh.eta += n * DAY; }
    if (def.eta) { const r = E.route(S, sh); if (r.eta) sh.eta = r.eta + n * H; }
    if (def.away) {
      const load = {}; S.tasks.filter((t) => t.shipmentId === sh.id && OPEN.includes(t.status)).forEach((t) => { load[t.personId] = (load[t.personId] || 0) + (t.effort || 30); });
      const pid = Object.keys(load).sort((a, b) => load[b] - load[a])[0];
      if (pid) { const r = E.setAway(S, pid, true, 'mô phỏng'); notes.push(pname(S0, pid) + ' nghỉ: ' + (r.moved || 0) + ' việc chuyển cho ' + (r.backup || 'trưởng nhóm')); who.push(pid); }
    }
    return { notes, who };
  }
  E.applyScenario = applyScenario;
  E.simulate = (S0, shId, kind, amount) => {
    const def = E.SIMS[kind]; if (!def) return { error: 'Không có kịch bản ' + kind };
    const S = JSON.parse(JSON.stringify(S0)); S.outbox = [];
    const sh = S.shipments.find((x) => x.id === shId); if (!sh) return { error: 'Không thấy lô' };
    const B = JSON.parse(JSON.stringify(S0)); B.outbox = []; const sh0 = B.shipments.find((x) => x.id === shId);
    const n = Math.max(0, Math.min(def.max, +amount || def.def));
    const before = { pr: E.projectShipment(B, sh0), dd: E.ddCalc(B, sh0), rk: E.shipRisk(B, sh0), route: E.route(B, sh0) };
    const { notes, who } = applyScenario(S, S0, sh, kind, n);
    const after = { pr: E.projectShipment(S, sh), dd: E.ddCalc(S, sh), rk: E.shipRisk(S, sh), route: E.route(S, sh) };
    const anchors = before.pr.anchors.map((a) => { const b = after.pr.anchors.find((x) => x.k === a.k) || a; return { k: a.k, label: a.label, done: a.done, before: a.slack, after: b.slack, broke: !a.done && a.slack >= 0 && b.slack < 0, cut: b.cut }; });
    const broke = anchors.filter((a) => a.broke);
    const lossA = anchors.filter((a) => !a.done).sort((a, b) => (b.before - b.after) - (a.before - a.after))[0];
    let loss = lossA ? Math.max(0, lossA.before - lossA.after) : 0, lossAtL = lossA ? lossA.label : '';
    if (before.route.eta && after.route.eta && after.route.eta - before.route.eta > loss) { loss = after.route.eta - before.route.eta; lossAtL = 'ETA cảng đến'; }
    const lateBefore = anchors.filter((a) => !a.done && a.before < 0).map((a) => a.label);
    const acts = [];
    if (broke.length) acts.push('Báo ngay trưởng nhóm: lô sẽ trễ ' + broke.map((a) => a.label).join(', '));
    if (kind === 'docs_late') acts.push('Sales gọi khách ngay, gửi mẫu invoice và packing list điền sẵn; Chứng từ soạn SI nháp từ booking trước');
    if (kind === 'truck_late' || kind === 'cont_damage') acts.push('OPS đặt xe dự phòng, kiểm cont kỹ trên EIR và đổi cont ngay tại depot');
    if (kind === 'red_lane') acts.push('Chuẩn bị hồ sơ kiểm hoá, xin hạ bãi sớm và báo khách khả năng dời chuyến');
    if (kind === 'cutoff_early') acts.push('Dời toàn bộ hạn việc theo cut-off mới (nhắn bot "dời cut-off SI lô ' + sh.code + ' sang ...")');
    if (kind === 'rollover') acts.push('Xin chỗ chuyến gần nhất bằng văn bản, kiểm tra hạn giao hàng trên L/C và xin thêm free time');
    if (kind === 'storm') acts.push('Sales báo khách ETA có thể lùi, theo dõi thời tiết trên Hồ sơ lô 360');
    if (kind === 'staff_away') acts.push('Duyệt bàn giao trên Nhịp; người nhận việc xác nhận "nhận" trong 30 phút');
    after.dd.items.filter((x) => !before.dd.items.some((y) => y.text === x.text)).forEach((x) => acts.push(x.text));
    const kb = def.kb ? (E.kbSearch(def.kb, 1)[0] || null) : null;
    return { kind, label: def.label, amount: n, unit: def.unit, anchors, broke: broke.length, loss, lossAt: lossAtL, lateBefore, riskBefore: before.rk.score, riskAfter: after.rk.score, tlBefore: E.timeline(B, sh0), tlAfter: E.timeline(S, sh), ddBefore: before.dd, ddAfter: after.dd, etaBefore: before.route.eta, etaAfter: after.route.eta, notes, who: [...new Set(who)].map((id) => pname(S0, id)), acts, kb };
  };
  // Điểm yếu của từng lô: thử mọi kịch bản với mức mặc định, kịch bản nào làm vỡ mốc thì báo trước
  E.weakSpots = (S, sh) => Object.keys(E.SIMS).map((k) => { try { const r = E.simulate(S, sh.id, k); return r.error ? null : { k, label: r.label, amount: r.amount, unit: r.unit, broke: r.broke, loss: r.loss, lossAt: r.lossAt, worst: r.anchors.filter((a) => !a.done).sort((a, b) => a.after - b.after)[0], dRisk: r.riskAfter - r.riskBefore }; } catch (e) { return null; } }).filter(Boolean).sort((a, b) => b.broke - a.broke || b.loss - a.loss);


  // ---------- 12. Mô hình tiến độ cả quy trình: đường găng (CPM) và Monte Carlo ----------
  // Thời lượng mỗi bước lấy phân phối tam giác quanh công ước tính; sự cố hay gặp xảy ra theo xác suất.
  // Đây là tham số giả định để minh hoạ cách tính, đội nên chỉnh theo số liệu lô thật của mình.
  E.MC_SPREAD = { confirm: [0.8, 1.6], collect: [0.8, 3.2], si: [0.8, 1.8], si_check: [0.8, 1.5], si_submit: [0.8, 1.6], truck: [0.8, 2.6], vgm: [0.8, 1.8], gatein: [0.8, 2.4], bl: [0.8, 1.8], invoice: [0.8, 1.6] };
  E.MC_EVENTS = [
    { guide: 'collect', p: 0.22, h: [4, 24], label: 'Khách gửi chứng từ trễ' },
    { guide: 'truck', p: 0.12, h: [3, 10], label: 'Xe kéo hoặc đóng hàng trễ' },
    { guide: 'truck', p: 0.05, h: [4, 12], label: 'Cont rỗng hỏng, phải đổi' },
    { guide: 'gatein', p: 0.08, h: [6, 24], label: 'Tờ khai luồng đỏ, kiểm hoá' },
    { guide: 'si_submit', p: 0.06, h: [2, 8], label: 'Hãng tàu trả SI để sửa' }
  ];
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const q = (arr, p) => { if (!arr.length) return null; const a = arr.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(p * a.length))]; };
  E.timeline = (S, sh) => {
    const pr = E.projectShipment(S, sh), now = E.clock(S);
    const ts = S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled');
    const rows = ts.map((t) => {
      const done = t.status === 'done';
      const start = done ? (t.readyAt || t.acceptedAt || t.createdAt) : pr.taskStart[t.code];
      const end = done ? (t.doneAt || start) : pr.taskFinish[t.code];
      return { code: t.code, title: t.title, person: pname(S, t.personId), role: t.role, status: t.status, guide: t.guide, deps: t.deps || [], anchor: t.anchor, due: t.due, start: Math.min(start || now, end || now), end: end || now, done };
    }).sort((a, b) => a.start - b.start || a.end - b.end);
    const open = pr.anchors.filter((a) => !a.done).sort((a, b) => a.slack - b.slack);
    const target = open[0] || null, crit = new Set();
    if (target) {
      const by = Object.fromEntries(rows.map((r) => [r.code, r]));
      let cur = rows.filter((r) => r.anchor === target.k && !r.done).sort((a, b) => b.end - a.end)[0], guard = 0;
      while (cur && guard++ < 40) {
        crit.add(cur.code);
        const prevDep = cur.deps.map((c) => by[c]).filter((d) => d && !d.done).sort((a, b) => b.end - a.end)[0];
        const prevSame = rows.filter((r) => !r.done && r.person === cur.person && r.code !== cur.code && Math.abs(r.end - cur.start) < 60e3)[0];
        cur = prevDep && prevDep.end >= cur.start - 60e3 ? prevDep : prevSame || prevDep || null;
        if (cur && crit.has(cur.code)) break;
      }
    }
    return { rows, anchors: pr.anchors, now, target: target ? target.k : null, crit: [...crit], eta: E.route(S, sh).eta || null };
  };
  E.monteCarlo = (S0, shId, opt = {}) => {
    const runs = Math.max(50, Math.min(2000, opt.runs || 300));
    const S = JSON.parse(JSON.stringify(S0)); S.outbox = [];
    const sh = S.shipments.find((x) => x.id === shId); if (!sh) return { error: 'Không thấy lô' };
    if (opt.kind && E.SIMS[opt.kind]) applyScenario(S, S0, sh, opt.kind, Math.max(0, Math.min(E.SIMS[opt.kind].max, +opt.amount || E.SIMS[opt.kind].def)));
    const open = S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'done' && t.status !== 'cancelled');
    const base = open.map((t) => [t.effort || 30, t.simDelay || 0]);
    const rnd = rng(U.hash(sh.id + '|' + (opt.kind || '') + '|' + (opt.amount || '')));
    const tri = (a, m, b) => { const u = rnd(), c = (m - a) / (b - a); return u < c ? a + Math.sqrt(u * (b - a) * (m - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - m)); };
    const AN = {}, samp = open.map(() => []), tfin = open.map(() => []), evHit = E.MC_EVENTS.map(() => 0);
    for (let r = 0; r < runs; r++) {
      open.forEach((t, i) => {
        const sp = E.MC_SPREAD[t.guide] || [0.8, 1.8], m = tri(sp[0], 1, sp[1]);
        t.effort = base[i][0] * m; let d = base[i][1];
        E.MC_EVENTS.forEach((ev, j) => { if (ev.guide === t.guide && rnd() < ev.p) { d += (ev.h[0] + rnd() * (ev.h[1] - ev.h[0])) * H; evHit[j]++; } });
        t.simDelay = d; samp[i].push((m - 1) * base[i][0] * 1.3 * MIN + (d - base[i][1]));
      });
      const pr = E.projectShipment(S, sh);
      pr.anchors.forEach((a) => { (AN[a.k] = AN[a.k] || { k: a.k, label: a.label, cut: a.cut, done: a.done, fin: [] }).fin.push(a.proj); });
      open.forEach((t, i) => tfin[i].push(pr.taskFinish[t.code]));
    }
    open.forEach((t, i) => { t.effort = base[i][0]; t.simDelay = base[i][1]; });
    const anchors = Object.values(AN).map((a) => ({ k: a.k, label: a.label, cut: a.cut, done: a.done, p: a.done ? 1 : a.fin.filter((f) => f <= a.cut).length / a.fin.length, p50: q(a.fin, 0.5), p80: q(a.fin, 0.8), p95: q(a.fin, 0.95), fin: a.fin }));
    const tgt = anchors.filter((a) => !a.done).sort((a, b) => a.p - b.p || (a.cut - a.p50) - (b.cut - b.p50))[0] || null;
    let hist = null, drivers = [];
    if (tgt) {
      const rel = tgt.fin.map((f) => (f - tgt.cut) / H), lo = Math.floor(Math.min(...rel, -1)), hi = Math.ceil(Math.max(...rel, 1)), nb = 16, w = Math.max(1, (hi - lo) / nb);
      const bins = Array.from({ length: nb }, (_, i) => ({ from: lo + i * w, to: lo + (i + 1) * w, n: 0 }));
      rel.forEach((x) => { const b = bins[Math.min(nb - 1, Math.max(0, Math.floor((x - lo) / w)))]; b.n++; });
      bins.forEach((b) => { b.late = b.from >= 0 || (b.to > 0 && (b.from + b.to) / 2 > 0); });
      hist = { k: tgt.k, label: tgt.label, bins, runs };
      const corr = (x, y) => { const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n; let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; } return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0; };
      drivers = open.map((t, i) => ({ code: t.code, title: t.title, person: pname(S0, t.personId), corr: corr(samp[i], tgt.fin) })).filter((d) => d.corr > 0.05).sort((a, b) => b.corr - a.corr).slice(0, 5);
    }
    const taskP80 = {}; open.forEach((t, i) => { taskP80[t.code] = q(tfin[i], 0.8); });
    return { runs, kind: opt.kind || null, anchors: anchors.map(({ fin, ...a }) => a), target: tgt ? tgt.k : null, hist, drivers, taskP80, events: E.MC_EVENTS.map((ev, j) => ({ label: ev.label, p: ev.p, hit: evHit[j] / runs })) };
  };

  // ---------- 13. Soạn tin nâng cao: theo bên nhận, mục đích, giọng, ngôn ngữ, dữ kiện chọn được ----------
  // Nhịp chỉ soạn, người gửi tự đọc lại và tự gửi. Tin gửi khách không bao giờ có giá hay số tiền.
  E.COMPOSE = {
    customer: { label: 'Khách hàng', purposes: { update: 'Cập nhật tiến độ', docs: 'Nhắc gửi chứng từ còn thiếu', si: 'Xin xác nhận SI, draft B/L', delay: 'Báo sớm nguy cơ trễ', rollover: 'Báo rớt tàu, lịch mới', dd: 'Nhắc free time và hạn L/C' } },
    carrier: { label: 'Hãng tàu', purposes: { confirm: 'Xác nhận booking và lịch', extend: 'Xin gia hạn cut-off', freetime: 'Xin thêm free time DEM/DET', incident: 'Thông báo sự cố', space: 'Xin chỗ chuyến gần nhất' } },
    truck: { label: 'Nhà xe, hải quan', purposes: { book: 'Đặt xe kéo cont và đóng hàng', change: 'Đổi cont hoặc đổi giờ', customs: 'Phối hợp tờ khai, kiểm hoá' } },
    internal: { label: 'Kế toán, ban giám đốc', purposes: { summary: 'Tóm tắt rủi ro và chi phí', cost: 'Xin duyệt chi phí phát sinh', incident: 'Báo cáo sự cố' } }
  };
  E.COMPOSE_FACTS = { sched: 'Tàu, ETD, ETA', cut: 'Các mốc cut-off', cont: 'Số container', docs: 'Chứng từ còn thiếu', forecast: 'Dự báo kịp hay trễ', dd: 'Free time và L/C', inc: 'Sự cố đang mở', cost: 'Chi phí phát sinh' };
  const DEF_FACTS = { update: ['sched', 'cut', 'cont', 'forecast'], docs: ['cut', 'docs'], si: ['cut', 'sched'], delay: ['forecast', 'inc', 'sched'], rollover: ['sched', 'dd'], dd: ['dd', 'sched'], confirm: ['sched', 'cut', 'cont'], extend: ['cut', 'forecast'], freetime: ['dd', 'cont'], incident: ['inc', 'cont'], space: ['sched', 'cont'], book: ['cut', 'cont'], change: ['cont', 'inc'], customs: ['cut', 'cont'], summary: ['forecast', 'inc', 'dd', 'cost'], cost: ['cost'] };
  E.composeDefaults = (party, purpose) => (DEF_FACTS[purpose] || ['sched', 'cut']).filter((f) => party !== 'customer' || f !== 'cost');
  E.compose = (S, sh, o = {}) => {
    const party = E.COMPOSE[o.party] ? o.party : 'customer', P = E.COMPOSE[party];
    const purpose = P.purposes[o.purpose] ? o.purpose : Object.keys(P.purposes)[0];
    const en = o.lang === 'en', formal = o.tone !== 'friendly', zalo = o.channel === 'zalo';
    const facts = (o.facts || E.composeDefaults(party, purpose)).filter((f) => E.COMPOSE_FACTS[f] && !(party === 'customer' && f === 'cost'));
    const c = sh.cutoffs || {}, W = (ms) => (ms ? U.when(ms) : (en ? 'TBC' : 'chưa có'));
    let pr = null; try { pr = E.projectShipment(S, sh); } catch (e) { /* bỏ qua */ }
    const late = pr && pr.anchors.filter((a) => !a.done && a.slack < 0).sort((a, b) => a.slack - b.slack)[0];
    const r = E.route(S, sh), dd = E.ddCalc(S, sh), m = E.shipMoney(S, sh);
    const inc = (S.incidents || []).filter((i) => i.shipmentId === sh.id && i.status !== 'closed');
    const missing = (sh.docs || []).filter((d) => !d.done).map((d) => d.name);
    const cont = (sh.containers || [sh.container]).filter(Boolean).join(', ');
    const mgr = (E.manager(S) || {}).name || (en ? 'Operations team' : 'Đội điều phối');
    const who = { customer: sh.contact || (en ? 'Sir/Madam' : 'anh/chị'), carrier: en ? 'Documentation and Operations team' : 'bộ phận chứng từ và khai thác', truck: en ? 'team' : 'anh', internal: en ? 'team' : 'anh/chị' }[party];
    const prob = o.prob && typeof o.prob === 'object' ? o.prob : null;
    const F = {
      sched: en ? 'Vessel ' + (sh.vessel || 'TBC') + ', ETD ' + W(c.etd) + ', ETA ' + W(r.eta) + (r.etaEstimated ? ' (estimated)' : '') : 'Tàu ' + (sh.vessel || 'chưa có') + ', ETD ' + W(c.etd) + ', ETA ' + W(r.eta) + (r.etaEstimated ? ' (ước tính)' : ''),
      cut: (en ? 'Cut-off: ' : 'Cut-off: ') + [c.si && 'SI ' + W(c.si), c.vgm && 'VGM ' + W(c.vgm), c.cy && 'CY ' + W(c.cy)].filter(Boolean).join(', '),
      cont: cont ? (en ? 'Container: ' : 'Container: ') + cont : '',
      docs: missing.length ? (en ? 'Documents still needed: ' : 'Chứng từ còn thiếu: ') + missing.join(', ') : (en ? 'All required documents received' : 'Đã đủ chứng từ'),
      forecast: late ? (en ? 'Forecast: at risk of missing ' + late.label + ' (' + W(late.cut) + ')' : 'Dự báo: có nguy cơ trễ ' + late.label + ' (' + W(late.cut) + ')') : (en ? 'Forecast: on schedule' : 'Dự báo: kịp các mốc') + (prob && prob.etd != null ? (en ? ', on-time chance for ETD about ' : ', xác suất kịp tàu khoảng ') + Math.round(prob.etd * 100) + '%' : ''),
      dd: (en ? 'Free time: DET ' + dd.freeDet + ' days (planned ' + dd.detPlan + '), DEM ' + dd.freeDem + ' days (planned ' + dd.demPlan + ')' : 'Free time: DET ' + dd.freeDet + ' ngày (dự kiến dùng ' + dd.detPlan + '), DEM ' + dd.freeDem + ' ngày (dự kiến dùng ' + dd.demPlan + ')') + (dd.lc && dd.lc.shipBy ? (en ? '; L/C latest shipment ' : '; L/C hạn giao hàng ') + W(dd.lc.shipBy) : ''),
      inc: inc.length ? inc.map((i) => i.code + ' ' + i.label + (en ? ' (' + i.status + ')' : ' (' + ({ open: 'đang mở', handling: 'đang xử lý' }[i.status] || i.status) + ')')).join('; ') : (en ? 'No open incidents' : 'Không có sự cố đang mở'),
      cost: (en ? 'Extra costs: approved ' : 'Chi phí phát sinh: đã duyệt ') + U.money(m.approved) + (en ? ', pending ' : ', chờ duyệt ') + U.money(m.pending) + (m.list.filter((x) => x.status === 'pending').length ? ' (' + m.list.filter((x) => x.status === 'pending').map((x) => (x.desc || '') + ' ' + U.money(x.amount)).slice(0, 3).join('; ') + ')' : '')
    };
    const T = {
      update: [en ? 'Update on shipment ' + sh.code : 'Cập nhật lô ' + sh.code, en ? 'Please find the latest status of shipment ' + sh.code + (sh.booking ? ' (booking ' + sh.booking + ')' : '') + ':' : 'Bên em cập nhật tình hình lô ' + sh.code + (sh.booking ? ' (booking ' + sh.booking + ')' : '') + ':', en ? 'Please let us know if you need anything else.' : 'Anh/chị cần thêm thông tin gì cứ phản hồi giúp em.'],
      docs: [en ? 'Documents needed for ' + sh.code : 'Chứng từ cần bổ sung lô ' + sh.code, en ? 'To meet the SI cut-off ' + W(c.si) + ', we still need the following from you:' : 'Để kịp cut-off SI ' + W(c.si) + ', bên em cần anh/chị gửi giúp:', en ? 'Draft copies are fine for now so we can prepare the SI in advance.' : 'Nếu chưa có bản chính thức, bản nháp cũng được để bên em soạn SI trước. Anh/chị gửi trước ' + W(c.si ? c.si - 8 * H : null) + ' giúp em nhé.'],
      si: [en ? 'SI / draft B/L for confirmation · ' + sh.code : 'Xác nhận SI, draft B/L lô ' + sh.code, en ? 'Attached is the draft SI / B/L for shipment ' + sh.code + '. Please check shipper, consignee, notify party, cargo description, packages and weight.' : 'Bên em gửi SI nháp, draft B/L lô ' + sh.code + '. Anh/chị kiểm tra giúp shipper, consignee, notify party, mô tả hàng, số kiện và trọng lượng.', en ? 'Please confirm or mark corrections before ' + W(c.si) + '.' : 'Anh/chị xác nhận hoặc ghi chỗ cần sửa trước ' + W(c.si) + ' giúp em.'],
      delay: [en ? 'Early notice: possible delay · ' + sh.code : 'Báo sớm nguy cơ trễ lô ' + sh.code, en ? 'We would like to inform you early that shipment ' + sh.code + ' is at risk' + (late ? ' of missing ' + late.label : '') + '. Reason: ' + (inc[0] ? inc[0].label : '[reason]') + '.' : 'Bên em báo sớm: lô ' + sh.code + ' có nguy cơ trễ' + (late ? ' mốc ' + late.label : '') + '. Nguyên nhân: ' + (inc[0] ? inc[0].label.toLowerCase() : '[ghi nguyên nhân]') + '.', en ? 'We are working on [action] and will update you again by [time].' : 'Bên em đang [ghi phương án] và sẽ cập nhật lại trước [giờ cập nhật].'],
      rollover: [en ? 'Rollover notice · ' + sh.code : 'Thông báo đổi chuyến lô ' + sh.code, en ? 'The carrier has informed that shipment ' + sh.code + ' cannot be loaded on ' + (sh.vessel || 'the planned vessel') + '. We are requesting space on the next available vessel and will confirm the new schedule in writing.' : 'Hãng tàu báo lô ' + sh.code + ' không xếp được lên chuyến ' + (sh.vessel || 'dự kiến') + '. Bên em đang xin chỗ chuyến gần nhất và sẽ báo lịch mới ngay khi có xác nhận bằng văn bản.', en ? (dd.lc && dd.lc.shipBy ? 'Please check whether the L/C (latest shipment ' + W(dd.lc.shipBy) + ') may need an amendment.' : 'We will keep you updated.') : (dd.lc && dd.lc.shipBy ? 'L/C có hạn giao hàng ' + W(dd.lc.shipBy) + ', anh/chị kiểm tra giúp khả năng tu chỉnh L/C.' : 'Bên em sẽ cập nhật liên tục.')],
      dd: [en ? 'Free time and L/C reminder · ' + sh.code : 'Nhắc free time và hạn L/C lô ' + sh.code, en ? 'A quick reminder on the free time and L/C dates for shipment ' + sh.code + ':' : 'Bên em nhắc các mốc free time và L/C của lô ' + sh.code + ':', en ? 'Please plan accordingly to avoid extra port charges.' : 'Anh/chị sắp xếp giúp để tránh phát sinh phí lưu cont, lưu bãi.'],
      confirm: [en ? 'Booking ' + (sh.booking || '') + ' · schedule confirmation' : 'Booking ' + (sh.booking || '') + ' · xác nhận lịch', en ? 'Regarding booking ' + (sh.booking || '') + ' (our ref ' + sh.code + '), please confirm the following:' : 'Về booking ' + (sh.booking || '') + ' (mã nội bộ ' + sh.code + '), nhờ anh/chị xác nhận giúp:', en ? 'Please confirm space and cut-off times.' : 'Nhờ anh/chị xác nhận chỗ trên tàu và giờ cut-off.'],
      extend: [en ? 'Request for cut-off extension · ' + (sh.booking || sh.code) : 'Xin gia hạn cut-off booking ' + (sh.booking || sh.code), en ? 'We kindly request an extension of the ' + (late ? late.label : '[cut-off]') + ' for booking ' + (sh.booking || '') + ' by [hours] because ' + (inc[0] ? inc[0].label.toLowerCase() : '[reason]') + '.' : 'Bên em xin gia hạn ' + (late ? late.label : '[mốc cut-off]') + ' cho booking ' + (sh.booking || '') + ' thêm [số giờ] vì ' + (inc[0] ? inc[0].label.toLowerCase() : '[ghi lý do]') + '.', en ? 'Thank you for your support.' : 'Mong anh/chị hỗ trợ, bên em cảm ơn.'],
      freetime: [en ? 'Request for additional free time · ' + (sh.booking || sh.code) : 'Xin thêm free time booking ' + (sh.booking || sh.code), en ? 'For booking ' + (sh.booking || '') + ' we would like to request additional free time:' : 'Với booking ' + (sh.booking || '') + ', bên em xin thêm free time:', en ? 'Please advise the possible extension.' : 'Nhờ anh/chị báo giúp số ngày có thể gia hạn.'],
      incident: [en ? 'Incident notice · ' + sh.code : (party === 'internal' ? 'Báo cáo sự cố lô ' : 'Thông báo sự cố lô ') + sh.code, en ? 'We would like to report the following incident on shipment ' + sh.code + ':' : 'Bên em báo sự cố của lô ' + sh.code + ':', en ? 'Evidence (EIR, photos) attached. Please advise next steps.' : (party === 'internal' ? 'Người phụ trách đang xử lý theo quy trình, Nhịp theo dõi đến khi đóng.' : 'Bên em gửi kèm EIR và ảnh. Nhờ anh/chị hướng dẫn bước tiếp theo.')],
      space: [en ? 'Request for next available vessel · ' + (sh.booking || sh.code) : 'Xin chỗ chuyến gần nhất booking ' + (sh.booking || sh.code), en ? 'Booking ' + (sh.booking || '') + ' was not loaded as planned. Please arrange space on the next available vessel.' : 'Booking ' + (sh.booking || '') + ' không xếp được như kế hoạch. Nhờ anh/chị xếp giúp chỗ chuyến gần nhất.', en ? 'Please confirm the new vessel and cut-off in writing.' : 'Nhờ anh/chị xác nhận tàu mới và cut-off bằng văn bản.'],
      book: [en ? 'Trucking request · ' + sh.code : 'Đặt xe lô ' + sh.code, en ? 'Please arrange: pick up empty container at depot, stuffing at ' + (sh.customer || 'shipper') + ', gate in before CY cut-off ' + W(c.cy) + '.' : 'Nhờ anh xếp xe: lấy cont rỗng ở depot, đóng hàng tại kho ' + (sh.customer || 'khách') + ', hạ bãi trước CY cut-off ' + W(c.cy) + '.', en ? 'Please send the truck plate and driver phone.' : 'Anh gửi giúp biển số xe và số tài xế.'],
      change: [en ? 'Change of container / schedule · ' + sh.code : 'Đổi cont hoặc đổi giờ lô ' + sh.code, en ? 'We need to change the plan for shipment ' + sh.code + ': [details].' : 'Lô ' + sh.code + ' cần đổi: [ghi cont hoặc giờ mới].', en ? 'Please confirm the new arrangement.' : 'Anh xác nhận giúp phương án mới.'],
      customs: [en ? 'Customs coordination · ' + sh.code : 'Phối hợp tờ khai lô ' + sh.code, en ? 'For shipment ' + sh.code + ', please coordinate customs clearance before the CY cut-off ' + W(c.cy) + '.' : 'Lô ' + sh.code + ' cần hoàn tất tờ khai trước CY cut-off ' + W(c.cy) + '. Nếu luồng đỏ, báo ngay để bên em chuẩn bị hồ sơ kiểm hoá.', en ? 'Thank you.' : 'Cảm ơn anh.'],
      summary: [en ? 'Shipment summary · ' + sh.code : 'Tóm tắt lô ' + sh.code + ' · rủi ro và chi phí', en ? 'Summary of shipment ' + sh.code + (sh.customer ? ' (' + sh.customer + ')' : '') + ':' : 'Tóm tắt lô ' + sh.code + (sh.customer ? ' (' + sh.customer + ')' : '') + ':', en ? 'Details are on Nhịp.' : 'Chi tiết xem trên Nhịp.'],
      cost: [en ? 'Approval needed: extra costs · ' + sh.code : 'Xin duyệt chi phí phát sinh lô ' + sh.code, en ? 'The following extra costs on shipment ' + sh.code + ' need approval:' : 'Lô ' + sh.code + ' có chi phí ngoài báo giá cần duyệt:', en ? 'Please approve on Nhịp or reply to this message.' : 'Anh/chị duyệt trên Nhịp hoặc trả lời tin này giúp em.']
    }[purpose];
    const lines = facts.map((f) => F[f]).filter(Boolean);
    const hello = en ? (formal ? 'Dear ' : 'Hi ') + who + ',' : (formal ? 'Kính gửi ' : 'Chào ') + who + (party === 'customer' && sh.customer && formal ? ' (' + sh.customer + ')' : '') + ',';
    const bye = en ? (formal ? 'Best regards,' : 'Thanks,') + '\n' + mgr : (formal ? 'Trân trọng,' : 'Cảm ơn ' + (party === 'truck' ? 'anh' : 'anh/chị') + ',') + '\n' + mgr + (formal ? ' · Nhịp Logistics' : '');
    const bodyLines = purpose === 'docs' && missing.length ? missing.map((d) => '- ' + d).concat(lines.filter((l) => l !== F.docs).map((l) => '- ' + l)) : lines.map((l) => '- ' + l);
    const body = hello + '\n\n' + T[1] + '\n' + bodyLines.join('\n') + '\n\n' + T[2] + '\n\n' + bye;
    const short = (en ? (formal ? 'Dear ' : 'Hi ') : (formal ? 'Kính gửi ' : 'Chào ')) + who + '. ' + T[1] + '\n' + bodyLines.slice(0, 4).join('\n') + '\n' + T[2];
    return { party, purpose, facts, subject: T[0], body: zalo ? short : body, channel: zalo ? 'zalo' : 'email', to: party === 'customer' ? (sh.contactEmail || '') : '', warnings: E.lintDraft(zalo ? short : body, party, sh) };
  };
  E.lintDraft = (text, party, sh) => {
    const w = [], t = String(text || '');
    const ph = t.match(/\[[^\]\n]{2,40}\]/g); if (ph) w.push({ lv: 'warn', text: 'Còn chỗ cần tự điền: ' + [...new Set(ph)].join(', ') });
    if (party === 'customer' && /\d[\d.,]*\s?(đ|vnd|vnđ|usd|\$)/i.test(t)) w.push({ lv: 'bad', text: 'Tin gửi khách đang có số tiền. Nhịp không báo giá, kiểm tra lại trước khi gửi.' });
    if (/undefined|NaN|null/.test(t)) w.push({ lv: 'bad', text: 'Có dữ liệu trống bị lọt vào tin' });
    if (sh && !t.includes(sh.code) && !(sh.booking && t.includes(sh.booking))) w.push({ lv: 'warn', text: 'Tin chưa nhắc mã lô hoặc số booking' });
    if (party === 'customer' && sh && !sh.contact) w.push({ lv: 'info', text: 'Lô chưa có tên người liên hệ, đang dùng "anh/chị"' });
    if (t.length > 1800) w.push({ lv: 'info', text: 'Tin khá dài (' + t.length + ' ký tự), cân nhắc rút gọn' });
    return w;
  };

  // ---------- 14. Container, đóng hàng, chặng nội địa, lưu ý trên tuyến, cửa sổ khởi hành ----------
  // Thông số tham khảo theo loại cont (lòng cont, mét; tải trọng, kg). Số thật xem trên biển CSC ở cửa cont.
  E.CT = {
    '20GP': { name: "20' khô", L: 5.898, W: 2.352, H: 2.393, cbm: 33.2, tare: 2230, maxGross: 30480 },
    '40GP': { name: "40' khô", L: 12.032, W: 2.352, H: 2.393, cbm: 67.7, tare: 3750, maxGross: 30480 },
    '40HC': { name: "40' cao", L: 12.032, W: 2.352, H: 2.698, cbm: 76.3, tare: 3900, maxGross: 30480 },
    '20RF': { name: "20' lạnh", L: 5.444, W: 2.294, H: 2.276, cbm: 28.4, tare: 3080, maxGross: 30480 },
    '40RH': { name: "40' lạnh cao", L: 11.585, W: 2.294, H: 2.557, cbm: 67.9, tare: 4800, maxGross: 34000 }
  };
  const rawOf = (S, sh) => { const p = (S.plans || []).find((x) => x.shipment && ((x.shipment.code && x.shipment.code === sh.code) || (x.shipment.booking && x.shipment.booking === sh.booking))); return (p && p.rawText) || ''; };
  E.ctypeOf = (S, sh) => {
    if (sh.load && sh.load.ctype && E.CT[sh.load.ctype]) return { t: sh.load.ctype, src: 'bạn chọn' };
    const m = (rawOf(S, sh) + ' ' + (sh.cargo || '')).match(/(\d+)\s*[x×]\s*(20|40|45)\s*'?\s*(GP|DC|DV|HC|HQ|RF|RH|RE)/i);
    if (m) { const sz = m[2], k = m[3].toUpperCase(); const t = /RF|RE/.test(k) ? (sz === '20' ? '20RF' : '40RH') : /RH/.test(k) ? '40RH' : /HC|HQ/.test(k) ? '40HC' : sz === '20' ? '20GP' : '40GP'; return { t, src: 'đọc từ booking', n: +m[1] }; }
    return { t: '40HC', src: 'giả định, chưa thấy loại cont trong booking' };
  };
  E.loadDefaults = (S, sh) => {
    const c = String(sh.cargo || '') + ' ' + rawOf(S, sh);
    const pk = (c.match(/(\d[\d.,]*)\s*(kiện|kien|pkgs?|packages|cartons?|thùng|pallets?)/i) || [])[1];
    const kg = (c.match(/(\d[\d.,]*)\s*(kg|kgs)/i) || [])[1], cbm = (c.match(/(\d+(?:[.,]\d+)?)\s*(cbm|m3|m³)/i) || [])[1];
    const num = (x) => (x ? +String(x).replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.') : null);
    return { pkgs: num(pk), kg: num(kg), cbm: num(cbm) };
  };
  E.loadPlan = (S, sh) => {
    const ct = E.ctypeOf(S, sh), d = E.loadDefaults(S, sh), L = Object.assign({}, sh.load || {});
    const spec = E.CT[ct.t], conts = Math.max(1, (sh.containers || [sh.container]).filter(Boolean).length || ct.n || 1);
    const pkgs = L.pkgs != null ? +L.pkgs : d.pkgs, kg = L.kg != null ? +L.kg : d.kg;
    const assumed = [];
    let l = +L.l || 0, w = +L.w || 0, hh = +L.h || 0;
    if (!(l && w && hh)) { const cbm = d.cbm; if (pkgs && cbm) { const v = cbm / pkgs, side = Math.cbrt(v); l = Math.round(side * 125); w = Math.round(side * 95); hh = Math.round(v / (l / 100 * w / 100) * 100); } else { l = 120; w = 80; hh = 100; } assumed.push('kích thước kiện ' + l + ' x ' + w + ' x ' + hh + ' cm (chưa có, nhập để tính đúng)'); }
    if (!pkgs) assumed.push('số kiện');
    if (!kg) assumed.push('tổng trọng lượng');
    const stack = L.stack !== false && L.stack !== 'false';
    const n = pkgs || 0, kgEach = n && kg ? kg / n : 0;
    // xếp lưới đơn giản: thử 2 chiều đặt kiện, chọn cách xếp được nhiều nhất; không xếp chồng thì chỉ 1 tầng
    const fit = (a, b) => { const nl = Math.floor(spec.L * 100 / a), nw = Math.floor(spec.W * 100 / b), nh = stack ? Math.floor(spec.H * 100 / hh) : 1; return { nl, nw, nh, per: nl * nw * Math.max(1, nh), a, b }; };
    const o1 = fit(l, w), o2 = fit(w, l), o = o2.per > o1.per ? o2 : o1;
    const capacity = o.per * conts, fits = !n || n <= capacity;
    const perCont = Math.ceil(n / conts), boxes = [];
    // xếp đầy từng tầng; tầng trên cùng chưa đầy thì rải đều theo chiều dài để trọng tâm không lệch
    const slots = o.nl * o.nw, cnt = Math.min(perCont, o.per), full = Math.floor(cnt / slots), rest = cnt - full * slots;
    const put = (slot, layer) => { const ix = Math.floor(slot / o.nw), iw = slot % o.nw; boxes.push({ x: ix * o.a / 100, z: iw * o.b / 100, y: layer * hh / 100, l: o.a / 100, w: o.b / 100, h: hh / 100, layer }); };
    for (let layer = 0; layer < full; layer++) for (let k = 0; k < slots; k++) put(k, layer);
    for (let k = 0; k < rest; k++) put(Math.min(slots - 1, Math.floor((k + 0.5) * slots / rest)), full);
    // trọng tâm theo chiều dài: tất cả kiện nặng như nhau
    const cogX = boxes.length ? boxes.reduce((a, b) => a + b.x + b.l / 2, 0) / boxes.length : spec.L / 2;
    const frontHalf = boxes.filter((b) => b.x + b.l / 2 < spec.L / 2).length, frontPct = boxes.length ? Math.round(frontHalf / boxes.length * 100) : 50;
    const usedLen = boxes.length ? Math.max(...boxes.map((b) => b.x + b.l)) : 0, gap = Math.max(0, spec.L - usedLen);
    const vol = n * l * w * hh / 1e6, fillPct = Math.round(vol / (spec.cbm * conts) * 100);
    const payload = spec.maxGross - spec.tare, wPct = kg ? Math.round(kg / (payload * conts) * 100) : null;
    const vgmEach = kg ? Math.round(spec.tare + kg / conts) : null;
    const warn = [];
    if (!fits) warn.push({ lv: 'bad', text: 'Không đủ chỗ: ' + n + ' kiện nhưng ' + conts + ' cont chỉ xếp được ' + capacity + ' kiện theo kích thước này. Cần thêm cont hoặc đổi sang cont cao (40HC).' });
    if (wPct != null && wPct > 100) warn.push({ lv: 'bad', text: 'Quá tải: hàng ' + Math.round(kg).toLocaleString('vi-VN') + ' kg vượt tải trọng cho phép của ' + conts + ' cont (' + (payload * conts).toLocaleString('vi-VN') + ' kg).' });
    else if (wPct != null && wPct > 90) warn.push({ lv: 'warn', text: 'Gần chạm tải trọng (' + wPct + '%). Kiểm tra giới hạn tải trọng xe và cầu đường trên tuyến kéo cont.' });
    if (frontPct > 60 && boxes.length > 4) warn.push({ lv: 'warn', text: 'Hàng dồn ' + frontPct + '% về nửa phía trong cont, trọng tâm lệch. Nên rải đều theo chiều dài.' });
    if (gap > 0.6 && boxes.length) warn.push({ lv: 'warn', text: 'Còn trống ' + gap.toFixed(1) + ' m phía cửa. Cần chèn lót hoặc chằng buộc để hàng không xô khi tàu lắc.' });
    if (fillPct < 55 && n) warn.push({ lv: 'info', text: 'Cont mới dùng khoảng ' + fillPct + '% thể tích. Có thể ghép hàng hoặc đổi cont nhỏ hơn nếu khách đồng ý.' });
    if (!stack) warn.push({ lv: 'info', text: 'Hàng không xếp chồng nên chỉ một tầng.' });
    if (/RF|RH/.test(ct.t)) warn.push({ lv: 'info', text: 'Cont lạnh: kiểm tra nhiệt độ cài đặt, cắm điện ở bãi và phiếu PTI trước khi đóng hàng.' });
    return { ctype: ct.t, ctSrc: ct.src, spec, conts, pkgs: n, kg, dims: [l, w, hh], stack, orient: o, capacity, fits, perCont, boxes, cogX, frontPct, gap, vol: Math.round(vol * 10) / 10, fillPct, wPct, payload, vgmEach, warn, assumed };
  };
  E.setLoad = (S, shId, vals) => { const sh = S.shipments.find((x) => x.id === shId); if (!sh) return { error: 'Không thấy lô' }; const v = {}; ['pkgs', 'kg', 'l', 'w', 'h'].forEach((k) => { const n = +String(vals[k]).replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.'); if (vals[k] !== '' && vals[k] != null && isFinite(n) && n >= 0) v[k] = n; }); if (vals.ctype && E.CT[vals.ctype]) v.ctype = vals.ctype; if (vals.stack != null) v.stack = vals.stack !== false && vals.stack !== 'false'; sh.load = Object.assign({}, sh.load || {}, v); sh.timeline.push({ at: E.clock(S), text: 'Cập nhật thông tin đóng hàng (' + Object.keys(v).join(', ') + ')' }); return { ok: true }; };
  // Chặng của từng container: giờ thật (đã xong) và giờ dự kiến (từ mô hình tiến độ)
  E.lotContainers = (S, sh) => {
    let tl = null; try { tl = E.timeline(S, sh); } catch (e) { /* bỏ qua */ }
    const row = (g) => (tl ? tl.rows.filter((r) => r.guide === g).sort((a, b) => b.end - a.end)[0] : null);
    const ev = (label, g, actual, fallback) => { const r = row(g); const at = actual || (r && r.done ? r.end : null); return { label, at: at || (r ? r.end : fallback || null), done: !!at, who: r ? r.person : '' }; };
    const c = sh.cutoffs || {}, now = E.clock(S), ct = E.ctypeOf(S, sh);
    return (sh.containers || [sh.container]).filter(Boolean).map((no) => {
      const steps = [ev('Lấy cont rỗng ở depot', 'truck', sh.emptyOut), ev('Đóng hàng tại kho khách', 'truck', null), ev('Cân và khai VGM', 'vgm', null), ev('Hạ bãi cảng (gate-in)', 'gatein', sh.gateIn, c.cy), { label: 'Xếp lên tàu', at: c.etd || null, done: !!(c.etd && now > c.etd && sh.gateIn), who: '' }];
      const cur = steps.findIndex((x) => !x.done);
      return { no, ctype: ct.t, ctSrc: ct.src, steps, cur: cur < 0 ? steps.length : cur, iso: E.isoCheck ? E.isoCheck(no) : null };
    });
  };
  // Kiểm tra số cont theo ISO 6346 (chữ số kiểm tra cuối)
  E.isoCheck = (no) => {
    const s = String(no || '').toUpperCase().replace(/\s/g, ''); if (!/^[A-Z]{4}\d{7}$/.test(s)) return { ok: false, why: 'Không đúng dạng 4 chữ cái và 7 chữ số' };
    const val = (ch) => { if (/\d/.test(ch)) return +ch; let v = ch.charCodeAt(0) - 55; return v + Math.floor((v - 1) / 10); };
    let sum = 0; for (let i = 0; i < 10; i++) sum += val(s[i]) * Math.pow(2, i);
    const chk = sum % 11 % 10; return { ok: chk === +s[10], expect: chk, why: chk === +s[10] ? 'Số kiểm tra đúng' : 'Số kiểm tra phải là ' + chk + ', có thể gõ nhầm' };
  };
  // Chặng xe kéo: depot, kho khách, cảng. Toạ độ tham khảo; kho khách đặt trên bản đồ.
  E.TERMINALS = { VNCLI: { name: 'Cảng Cát Lái (Tân Cảng)', lat: 10.7585, lon: 106.7880 }, VNSGN: { name: 'Cảng Cát Lái (Tân Cảng)', lat: 10.7585, lon: 106.7880 }, VNCMT: { name: 'Cụm cảng Cái Mép', lat: 10.5450, lon: 107.0270 }, VNHPH: { name: 'Cảng Hải Phòng', lat: 20.8650, lon: 106.6950 } };
  E.DEPOTS = [{ name: 'Depot khu Phước Long (tham khảo)', lat: 10.8150, lon: 106.7700 }, { name: 'ICD Sóng Thần (tham khảo)', lat: 10.9000, lon: 106.7500 }, { name: 'Depot khu Cái Mép (tham khảo)', lat: 10.5600, lon: 107.0400 }, { name: 'Depot khu Đình Vũ (tham khảo)', lat: 20.8450, lon: 106.7600 }];
  const km = (a, b) => hav([a.lat, a.lon], [b.lat, b.lon]) * 1.852;
  E.inlandPlan = (S, sh) => {
    const pc = E.portCode(sh.pol) || '', port = E.TERMINALS[pc] || E.TERMINALS.VNCLI, g = sh.geo || {};
    const depot = g.depot || E.DEPOTS.slice().sort((a, b) => km(a, port) - km(b, port))[0];
    const ware = g.ware || null, inner = !!g.inner, c = sh.cutoffs || {};
    const speed = 22; // km/h trung bình của xe container trong đô thị, có kẹt xe
    const leg = (a, b) => { if (!a || !b) return null; const d = km(a, b) * 1.35; return { km: Math.round(d), h: Math.round(d / speed * 10) / 10 }; };
    const l1 = leg(depot, ware || port), l2 = ware ? leg(ware, port) : null;
    const stuffH = (sh.load && sh.load.stuffH) || 3;
    const notes = [];
    // giờ phải xuất phát từ kho để kịp CY cut-off, có dự phòng 4 giờ chờ cổng và thủ tục
    let latest = null, latestOk = null;
    if (c.cy && l2) { latest = c.cy - (l2.h + 4) * H; latestOk = latest; if (inner) { const d0 = new Date(latest); const hr = d0.getHours() + d0.getMinutes() / 60; if (hr >= 6 && hr < 22) { const back = new Date(latest); back.setHours(5, 30, 0, 0); if (back.getTime() > latest) back.setDate(back.getDate() - 1); latestOk = back.getTime(); notes.push('Kho nằm trong nội đô: xe container chỉ được chạy từ 22:00 tới 06:00 (QĐ 23/2018/QĐ-UBND TP.HCM, trừ tuyến hành lang). Nhịp lùi giờ xuất phát về trước 06:00.'); } } }
    if (!ware) notes.push('Chưa có vị trí kho khách. Bấm "Đặt vị trí kho khách" rồi chạm lên bản đồ để Nhịp tính quãng đường và giờ xe phải chạy.');
    notes.push('Quãng đường ước tính theo đường chim bay nhân 1,35 và tốc độ trung bình ' + speed + ' km/h, chưa tính kẹt xe giờ cao điểm. Hỏi nhà xe để chốt giờ thật.');
    return { port, depot, ware, inner, legs: { depotToWare: ware ? l1 : null, wareToPort: l2, depotToPort: ware ? null : l1 }, stuffH, latestLeave: latestOk, latestRaw: latest, notes };
  };
  E.setGeo = (S, shId, vals) => { const sh = S.shipments.find((x) => x.id === shId); if (!sh) return { error: 'Không thấy lô' }; sh.geo = sh.geo || {}; ['ware', 'depot'].forEach((k) => { const v = vals[k]; if (v && isFinite(+v.lat) && isFinite(+v.lon)) sh.geo[k] = { name: String(v.name || (k === 'ware' ? 'Kho khách' : 'Depot')).slice(0, 80), lat: +(+v.lat).toFixed(5), lon: +(+v.lon).toFixed(5) }; }); if (vals.inner != null) sh.geo.inner = !!vals.inner; return { ok: true }; };
  // Điểm cần lưu ý trên tuyến: theo vị trí, mùa và tình hình mới nhất Nhịp biết (cập nhật 12/2026)
  E.routeAlerts = (S, sh, r) => {
    r = r || E.route(S, sh); if (r.error) return [];
    const out = [], c = sh.cutoffs || {};
    const at = (re) => r.pts.find((p) => re.test(p.name));
    const mon = (p) => (p && p.eta ? new Date(p.eta).getMonth() + 1 : null);
    const add = (p, lv, title, text, act, src) => out.push({ where: p ? p.name : 'Cả tuyến', eta: p ? p.eta : null, lv, title, text, act, src });
    const tet = Date.UTC(2027, 1, 6); // Tết Nguyên đán 2027
    if (c.etd && c.etd < tet && tet - c.etd < 35 * DAY) add(r.pts[0], 'warn', 'Cao điểm trước Tết', 'Tàu chạy ' + Math.round((tet - c.etd) / DAY) + ' ngày trước Tết Nguyên đán: cảng và depot đông, thiếu cont rỗng, xe kéo khan.', 'Đặt xe và lấy cont rỗng sớm, chốt chứng từ trước hạn ít nhất 1 ngày.');
    const scs = at(/Vũng Tàu|Biển Đông/); if (scs && [11, 12, 1, 2, 3].includes(mon(scs))) add(scs, 'watch', 'Gió mùa Đông Bắc trên Biển Đông', 'Từ tháng 11 tới tháng 3, gió mùa Đông Bắc thường làm biển động ở giữa Biển Đông, tàu có thể giảm tốc vài giờ.', 'Theo dõi bảng thời tiết bên trên trước ETD.');
    const sin = at(/Singapore|Malacca/); if (sin) add(sin, 'watch', 'Eo Singapore và Malacca', 'Tuyến hàng hải đông nhất thế giới; cảng chuyển tải Singapore hay Tanjung Pelepas có lúc chờ cầu bến; vẫn có báo cáo trộm cướp nhỏ trên tàu ở Eo Singapore.', 'Nếu đi chuyển tải, hỏi hãng tàu tên tàu nối chuyến và rủi ro rớt tàu ở cảng chuyển tải.');
    const arab = at(/Ả Rập|Ấn Độ Dương/); if (arab && [6, 7, 8, 9].includes(mon(arab))) add(arab, 'watch', 'Gió mùa Tây Nam', 'Tháng 6 tới tháng 9 biển Ả Rập và Ấn Độ Dương thường sóng lớn.', 'Cộng thêm dự phòng vào ETA.');
    const red = at(/Biển Đỏ|Aden/); if (red) add(red, 'alert', 'Biển Đỏ và eo Bab el-Mandeb', 'Tình hình 12/2026: nhiều hãng đã quay lại tuyến Suez, số tàu đi vòng châu Phi giảm mạnh và dự kiến trở lại đầy đủ vào cuối quý 1/2027, nhưng an ninh khu vực vẫn mong manh. Một số dịch vụ chỉ đi Suez chiều sang châu Âu.', 'Hỏi hãng tàu dịch vụ này đi Suez hay vòng Mũi Hảo Vọng, phụ phí rủi ro và bảo hiểm hàng; so sánh với tuyến thay thế bên dưới.', 'Seatrade Maritime, Linerlytica, IFS Transit (12/2026)');
    const suez = at(/Suez/); if (suez) add(suez, 'watch', 'Kênh Suez', 'Tàu đi theo đoàn, có thể chờ vài giờ tới một ngày ở đầu kênh khi lưu lượng tăng trở lại.', 'Không cần làm gì thêm, Nhịp đã cộng dự phòng 2 ngày vào ETA.');
    const bis = at(/Biscay|Finisterre/); if (bis && [10, 11, 12, 1, 2, 3].includes(mon(bis))) add(bis, 'watch', 'Bão mùa đông Bắc Đại Tây Dương', 'Tháng 10 tới tháng 3 Vịnh Biscay hay có áp thấp mạnh, sóng lớn.', 'Hàng xếp chồng cao cần chằng buộc kỹ; theo dõi ETA cập nhật.');
    if (/^(NL|DE|BE|FR|ES|IT|GR)/.test(r.dc || '')) add(r.pts[0], 'info', 'Khai ICS2 cho hàng vào EU', 'Hàng đi EU phải khai thông tin an ninh trước (ICS2, ENS) trước khi xếp hàng ở cảng đi. Mô tả hàng chung chung như "general cargo" sẽ bị từ chối.', 'Chứng từ ghi mô tả hàng cụ thể và mã HS 6 số trong SI.');
    if (r.pts.length) { const pod = r.pts[r.pts.length - 1]; add(pod, 'info', 'Cảng đến ' + pod.name.replace(/ \(.*/, ''), 'ETA chỉ là ước tính theo quãng đường và tốc độ 16 hải lý/giờ, cộng 2 ngày chuyển tải.', 'Cập nhật ETA theo lịch tàu của hãng khi có.'); }
    return out;
  };
  E.compareRoutes = (S, sh) => {
    const a = E.route(S, sh), b = E.route(S, sh, { via: 'cape' });
    if (a.error || !a.pts.some((p) => /Suez/.test(p.name))) return null;
    const dd = E.ddCalc(S, sh), lc = dd.lc && dd.lc.shipBy;
    return { suez: { nm: a.nm, eta: a.eta }, cape: { nm: b.nm, eta: b.eta, pts: b.pts }, extraNm: b.nm - a.nm, extraDays: Math.round((b.eta - a.eta) / DAY * 10) / 10, lc, note: 'Tuyến vòng Mũi Hảo Vọng dài hơn khoảng ' + (b.nm - a.nm).toLocaleString('vi-VN') + ' hải lý, thêm khoảng ' + Math.round((b.eta - a.eta) / DAY) + ' ngày, nhưng tránh được Biển Đỏ.' };
  };
  // Cửa sổ khởi hành: so ETD +0, +24, +48 giờ theo sóng dự báo theo giờ ở từng điểm (chỉ trong tầm dự báo)
  E.departWindow = (S, sh, hourly) => {
    const r = E.route(S, sh); if (r.error || !hourly) return null;
    const shifts = [0, 24, 48].map((sh0) => {
      let max = null, maxAt = null, watchH = 0, alertH = 0, covered = 0;
      r.pts.forEach((p, i) => { const hs = hourly[i]; if (!hs || !hs.t || !p.eta) return; const t = p.eta + sh0 * H; const k = hs.t.findIndex((x) => Math.abs(x - t) <= 30 * 60e3); if (k < 0) return; covered++;
        const win = hs.v.slice(Math.max(0, k - 6), k + 7).filter((x) => x != null); const m = Math.max(...win); if (max == null || m > max) { max = m; maxAt = p.name; }
        win.forEach((x) => { if (x >= S.settings.waveAlert || x >= 3) alertH++; else if (x >= 2) watchH++; }); });
      return { shift: sh0, max, maxAt, watchH, alertH, covered };
    });
    const ok = shifts.filter((x) => x.covered);
    const best = ok.length ? ok.slice().sort((a, b) => a.alertH - b.alertH || a.watchH - b.watchH || (a.max || 0) - (b.max || 0) || a.shift - b.shift)[0] : null;
    return { shifts, best, total: r.pts.length };
  };
  // ---------- 10. Đọc hợp đồng, booking hoặc L/C để tự điền free time, phí lưu cont, hạn L/C ----------
  const dateIn = (s, now) => { const m = s.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/); if (m) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; const d = new Date(y, +m[2] - 1, +m[1], 17, 0, 0); return d.getTime(); } const m2 = s.match(/(\d{4})-(\d{2})-(\d{2})/); if (m2) return new Date(+m2[1], +m2[2] - 1, +m2[3], 17).getTime(); const m3 = s.match(/(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*(\d{4})/i); if (m3) return new Date(+m3[3], 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m3[2].toLowerCase().slice(0, 3)) / 3, +m3[1], 17).getTime(); return null; };
  E.ddExtract = (S, text) => {
    const lines = String(text || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean), out = {}, src = {};
    const now = E.clock(S);
    const put = (k, v, line) => { if (v != null && out[k] == null) { out[k] = v; src[k] = line.slice(0, 160); } };
    lines.forEach((l) => {
      const n = U.norm(l);
      const days = (n.match(/(\d{1,2})\s*(ngay|days?|d\b)/) || [])[1];
      if (/(det|detention|luu cont|giu cont)/.test(n) && days) put('freeDet', +days, l);
      if (/(dem\b|demurrage|luu bai|luu cang)/.test(n) && days) put('freeDem', +days, l);
      if (/(free time|mien phi|combined)/.test(n) && days && !/(det|dem)/.test(n)) { put('freeDet', +days, l); put('freeDem', +days, l); }
      const mv = l.match(/(\d{1,3}(?:[.,]\d{3})+|\d{4,})\s*(?:vnd|vnđ|đ|dong|đồng)/i), money = mv ? +mv[1].replace(/[.,]/g, '') : 0, usd = (l.match(/(?:usd|\$)\s?(\d[\d.,]*)|(\d[\d.,]*)\s?(?:usd|\$)/i) || []);
      const perDay = /(\/\s*ngay|\/\s*day|per day|moi ngay|\/ngay|\/day)/.test(n);
      if (perDay && /(det|detention)/.test(n)) put('rateDet', usd[1] || usd[2] ? Math.round(parseFloat(String(usd[1] || usd[2]).replace(/,/g, '')) * 25000) : money, l);
      if (perDay && /(dem\b|demurrage)/.test(n)) put('rateDem', usd[1] || usd[2] ? Math.round(parseFloat(String(usd[1] || usd[2]).replace(/,/g, '')) * 25000) : money, l);
      if (/(latest (date of )?shipment|latest shipment|ngay giao hang muon nhat|han giao hang|shipment date|44c)/.test(n)) put('lcShipBy', dateIn(l, now), l);
      if (/(expiry|expire|het han l\/?c|het hieu luc|31d|date and place of expiry)/.test(n)) put('lcExpiry', dateIn(l, now), l);
    });
    return { vals: out, src, found: Object.keys(out).length };
  };
  // Booking có ghi free time hoặc L/C thì tự điền ngay khi mở lô
  const origApprove = E.approvePlan;
  E.approvePlan = (S, planId, by, edits) => {
    const plan = (S.plans || []).find((p) => p.id === planId);
    const r = origApprove(S, planId, by, edits);
    try { if (plan && plan.shipment && plan.rawText) { const sh = S.shipments.find((x) => (plan.shipment.code && x.code === plan.shipment.code) || (plan.shipment.booking && x.booking === plan.shipment.booking)); if (sh && !sh.dd) { const x = E.ddExtract(S, plan.rawText); if (x.found) { sh.dd = Object.assign({ auto: true, src: x.src }, x.vals); sh.timeline.push({ at: E.clock(S), text: 'Nhịp tự điền ' + x.found + ' thông tin free time và L/C từ booking' }); } } } } catch (e) { /* bỏ qua */ }
    return r;
  };
  const origBuild = E.buildPlan;
  E.buildPlan = (S, inp, ai) => { const p = origBuild(S, inp, ai); try { p.rawText = String(inp.text || '').slice(0, 8000); } catch (e) { /* bỏ qua */ } return p; };

  // ---------- 11. Tin đăng ký thân thiện, ngôn ngữ trả lời theo từng người ----------
  const LANGN = { vi: 'tiếng Việt', en: 'English', zh: '中文', ko: '한국어' };
  E.LANGN = LANGN;
  const origText2 = E.handleText;
  E.handleText = (S, args) => {
    const raw = String(args.text || '').trim();
    const lm = raw.match(/^(?:ngôn ngữ|ngon ngu|language|语言|언어)\s*[:]?\s*(.+)$/i);
    if (lm) {
      const actor = args.chatId ? S.people.find((p) => p.chatId === args.chatId) : E.findPerson(S, args.fromName);
      const v = U.norm(lm[1]); const code = /^(en|anh|english)/.test(v) ? 'en' : /^(zh|trung|chinese|中)/.test(lm[1].toLowerCase()) || /trung/.test(v) ? 'zh' : /^(ko|han|korean|한)/.test(v) || /^한/.test(lm[1]) ? 'ko' : 'vi';
      if (actor) { actor.lang = code; return { reply: { vi: 'Từ giờ Nhịp trả lời bạn bằng tiếng Việt.', en: 'Nhịp will reply to you in English from now on.', zh: '从现在起，Nhịp 将用中文回复您。', ko: '이제부터 Nhịp가 한국어로 답변합니다.' }[code] }; }
    }
    const out = origText2(S, args) || {};
    if (out.reply && /^Đã đăng ký: /.test(out.reply)) {
      const p = args.chatId && S.people.find((x) => x.chatId === args.chatId);
      if (p) {
        const l = E.bySlack(S, S.tasks.filter((t) => t.personId === p.id && OPEN.includes(t.status)));
        const ln = l.slice(0, 4).map((t) => { const sh = shipOf(S, t); return '- ' + t.code + ' · ' + t.title + (sh ? ' (lô ' + sh.code + ')' : '') + (t.status === 'waiting' ? ', mở khi ' + (t.deps || []).join(', ') + ' xong' : ', hạn ' + U.when(t.due)); });
        out.reply = 'Chào ' + p.name + ', Nhịp đã nhận ra bạn là ' + ((SOP.ROLES[p.role] || {}).label || p.role) + '.\n' + (l.length ? 'Bạn đang có ' + l.length + ' việc' + (l.length > 4 ? ', 4 việc gấp nhất' : '') + ':\n' + ln.join('\n') : 'Hiện chưa có việc nào giao cho bạn. Khi trưởng nhóm gửi booking, Nhịp tự chia việc và nhắn riêng cho bạn.') + '\n\nCứ nhắn tự nhiên như với đồng nghiệp, ví dụ "lô HCM-0412 sao rồi", "em xong VGM rồi nha", "khách chưa gửi invoice thì làm sao". Muốn đổi ngôn ngữ, nhắn "ngôn ngữ English".';
      }
    }
    return out;
  };

  // ---------- 15. Phụ thuộc giữa các việc: huỷ, bỏ điều kiện, mở lại (logic ở máy chủ) ----------
  const depOk = (S, t, d) => { if ((t.waived || []).includes(d)) return true; const x = S.tasks.find((y) => y.code === d); return !x || x.status === 'done' || x.status === 'cancelled'; };
  E.depsLeft = (S, t) => (t.deps || []).filter((d) => !depOk(S, t, d));
  const linkLine = (S, pid) => { const p = S.people.find((x) => x.id === pid); const l = E.__meLink && p ? E.__meLink(S, p) : ''; return l ? '\nTrang việc của bạn: ' + l : ''; };
  // Mở mọi việc đang chờ mà nay đủ điều kiện; trả về danh sách việc vừa mở
  E.unlockReady = (S, why, by) => {
    const out = [];
    S.tasks.filter((t) => t.status === 'waiting' && E.depsLeft(S, t).length === 0).forEach((t) => {
      t.status = 'todo'; t.readyAt = E.clock(S);
      t.history.push({ at: E.clock(S), text: 'Sẵn sàng làm: ' + why + (by ? ' (' + by + ')' : '') });
      E.dm(S, t.personId, 'Đến lượt bạn: ' + t.code + ' · ' + t.title + ' (hạn ' + U.when(t.due) + '). ' + why + '.', 'ready:' + t.id);
      E.log(S, 'handoff', 'Mở ' + t.code + ' cho ' + pname(S, t.personId) + ': ' + why);
      out.push(t);
    });
    return out;
  };
  E.cancelTask = (S, t, by, reason) => {
    if (!t) return { error: 'Không thấy việc' };
    if (t.status === 'done') return { error: t.code + ' đã xong, không huỷ được. Nếu cần làm lại, dùng Mở lại.' };
    if (t.status === 'cancelled') return { error: t.code + ' đã huỷ trước đó' };
    t.status = 'cancelled'; t.cancelledAt = E.clock(S);
    t.history.push({ at: E.clock(S), text: 'Huỷ' + (reason ? ': ' + reason : '') + ' (' + by + ')' });
    E.log(S, 'assign', by + ' huỷ ' + t.code + (reason ? ': ' + reason : ''));
    S.approvals.forEach((a) => { if (a.taskId === t.id && a.status === 'pending') { a.status = 'done'; a.doneBy = 'tự đóng vì việc đã huỷ'; } });
    const down = S.tasks.filter((x) => (x.deps || []).includes(t.code) && x.status === 'waiting');
    const opened = E.unlockReady(S, t.code + ' đã bị huỷ, bước này không cần chờ nữa', by);
    const still = down.filter((x) => x.status === 'waiting').map((x) => ({ code: x.code, left: E.depsLeft(S, x) }));
    still.forEach((x) => { const tk = S.tasks.find((y) => y.code === x.code); tk.history.push({ at: E.clock(S), text: t.code + ' đã huỷ; vẫn chờ ' + x.left.join(', ') }); });
    if (down.length) E.dm(S, E.manager(S).id, 'Đã huỷ ' + t.code + '. ' + (opened.length ? 'Mở ngay: ' + opened.map((x) => x.code).join(', ') + '. ' : '') + (still.length ? 'Vẫn chờ: ' + still.map((x) => x.code + ' (chờ ' + x.left.join(', ') + ')').join('; ') + '.' : ''), 'cancel-sum:' + t.id);
    return { ok: true, opened: opened.map((x) => x.code), still };
  };
  E.waiveDep = (S, t, dep, by, reason) => {
    if (!t || t.status !== 'waiting') return { error: 'Chỉ bỏ điều kiện cho việc đang chờ' };
    if (!(t.deps || []).includes(dep)) return { error: t.code + ' không chờ ' + dep };
    t.waived = [...new Set((t.waived || []).concat(dep))];
    t.history.push({ at: E.clock(S), text: 'Bỏ điều kiện chờ ' + dep + (reason ? ': ' + reason : '') + ' (' + by + ')' });
    E.log(S, 'assign', by + ' cho ' + t.code + ' làm không cần chờ ' + dep);
    const opened = E.unlockReady(S, 'trưởng nhóm cho làm không cần chờ ' + dep, by);
    return { ok: true, opened: opened.map((x) => x.code), left: E.depsLeft(S, t) };
  };
  E.reopenTask = (S, t, by, reason) => {
    if (!t || t.status !== 'done') return { error: 'Chỉ mở lại việc đã xong' };
    t.status = 'todo'; t.reopenedAt = E.clock(S); t.progress = 0;
    t.history.push({ at: E.clock(S), text: 'Mở lại để làm lại' + (reason ? ': ' + reason : '') + ' (' + by + '). Lần xong trước: ' + U.when(t.doneAt) });
    const after = S.tasks.filter((x) => (x.deps || []).includes(t.code) && x.status !== 'done' && x.status !== 'cancelled' && x.status !== 'waiting');
    E.dm(S, t.personId, by + ' mở lại ' + t.code + ' · ' + t.title + (reason ? ': ' + reason : '') + '. Làm lại rồi báo xong như bình thường.', 'reopen:' + t.id + ':' + E.clock(S));
    E.log(S, 'assign', by + ' mở lại ' + t.code + (reason ? ': ' + reason : ''));
    S.approvals.forEach((a) => { if (a.kind === 'issue' && a.taskId === t.id && a.status === 'pending') { a.status = 'done'; a.doneBy = 'đã mở lại việc'; } });
    return { ok: true, warn: after.length ? 'Các việc sau đã bắt đầu, Nhịp không tự dừng: ' + after.map((x) => x.code).join(', ') : '' };
  };
  // Tin "đến lượt", "giao việc" luôn kèm link trang việc riêng
  const origDm2 = E.dm;
  E.dm = (S, pid, text, opKey, mail) => { if (/^(Đến lượt bạn|Nhịp giao việc|Bạn được giao thêm|.+ vắng, Nhịp bàn giao)/.test(String(text || '')) && !/\/me\.html/.test(text)) text = text + linkLine(S, pid); return origDm2(S, pid, text, opKey, mail); };
  // Dọn đề xuất trùng (giữ bản mới nhất, không xoá dữ liệu)
  E.dedupeApprovals = (S) => { const seen = new Map(); let n = 0; S.approvals.slice().reverse().forEach((a) => { if (a.status !== 'pending') return; const k = a.kind + '|' + a.taskId + '|' + (a.title || ''); if (seen.has(k)) { a.status = 'dup'; a.doneBy = 'trùng với đề xuất mới hơn'; n++; } else seen.set(k, a); }); return n; };
  const origTick3 = E.tick;
  if (origTick3) E.tick = (S, ...rest) => { try { E.dedupeApprovals(S); } catch (e) { /* bỏ qua */ } return origTick3(S, ...rest); };

  // ---------- 16. Một tin Zalo, nhiều ý: tách câu, mỗi ý kiểm tra và thực hiện riêng ----------
  const KW = [[/kiem cheo/, 'si_check'], [/nop si/, 'si_submit'], [/\bvgm\b|can cont/, 'vgm'], [/\bsi\b|shipping instruction/, 'si'], [/invoice|packing/, 'collect'], [/booking/, 'confirm'], [/cont rong|keo cont|dieu xe|xe keo|dong hang/, 'truck'], [/ha bai|ha cont|gate ?in/, 'gatein'], [/draft b\/?l|\bb\/?l\b|van don/, 'bl'], [/hoa don|debit/, 'invoice']];
  const intentOf = (n) => /(vuong|\bket\b|bi chan|chua (gui|co|nhan|duoc|tra)|khong (duoc|the|co)|loi|sai)/.test(n) ? 'blocked' : /(xong|hoan thanh|da nop|da gui|da can|da ha|da khai|da xac nhan|da lay|\bdone\b)/.test(n) && !/chua xong/.test(n) ? 'done' : /^(em |minh |toi )?(nhan|ok nhan|da nhan)\b/.test(n) ? 'accept' : null;
  E.multiIntent = (S, actor, raw) => {
    const parts = String(raw).split(/[,;\n]|\.(?!\d)|\s(?:nhưng|nhung|còn|con|và|va|mà)\s/i).map((x) => x.trim()).filter((x) => x.length > 2);
    if (parts.length < 2) return null;
    const lot = (U.norm(raw).match(/\b([a-z]{3}-\d{3,5})\b/) || [])[1];
    const mine = S.tasks.filter((t) => t.personId === actor.id && t.status !== 'cancelled');
    const acts = [];
    parts.forEach((p) => {
      const n = U.norm(p), it = intentOf(n); if (!it) return;
      const code = (p.match(/\bNH-?\d{1,4}\b/i) || [])[0];
      let cands = [];
      if (code) cands = mine.filter((t) => t.code.toUpperCase() === code.toUpperCase().replace(/^NH(\d)/, 'NH-$1'));
      else { const hit = KW.map(([re, g]) => { const m = n.match(re); return m ? [m.index, g] : null; }).filter(Boolean).sort((a, b) => a[0] - b[0])[0]; if (hit) cands = mine.filter((t) => t.guide === hit[1] || (hit[1] === 'si' && /^si/.test(t.guide) && t.guide === 'si')); }
      if (lot) cands = cands.filter((t) => { const sh = S.shipments.find((s) => s.id === t.shipmentId); return sh && U.norm(sh.code) === lot; });
      if (it === 'done' || it === 'accept') cands = cands.filter((t) => t.status !== 'done');
      const byShip = [...new Set(cands.map((t) => t.shipmentId))];
      acts.push({ part: p, it, cands, ambiguous: byShip.length > 1 });
    });
    if (acts.length < 2) return null;
    const lines = [];
    acts.forEach((a) => {
      try {
        if (!a.cands.length) { lines.push('- "' + a.part + '": Nhịp chưa tìm thấy việc của bạn khớp ý này. Nhắn kèm mã việc, ví dụ NH-012.'); return; }
        if (a.ambiguous) { lines.push('- "' + a.part + '": bạn có việc này ở ' + [...new Set(a.cands.map((t) => (S.shipments.find((s) => s.id === t.shipmentId) || {}).code))].join(' và ') + '. Nhắn lại kèm mã lô để Nhịp ghi đúng.'); return; }
        const t = a.cands.sort((x, y) => x.due - y.due)[0];
        if (a.it === 'accept') { if (t.status === 'waiting') { lines.push('- ' + t.code + ': chưa tới lượt, đang chờ ' + E.depsLeft(S, t).join(', ') + '.'); return; } t.acceptedAt = t.acceptedAt || E.clock(S); if (t.status === 'todo') t.status = 'accepted'; t.history.push({ at: E.clock(S), text: 'Nhận việc (' + actor.name + ', Zalo)' }); lines.push('- ' + t.code + ' · ' + t.title + ': đã ghi nhận việc.'); return; }
        if (a.it === 'done') {
          if (t.status === 'waiting') { lines.push('- ' + t.code + ': chưa tới lượt (chờ ' + E.depsLeft(S, t).join(', ') + '), Nhịp chưa ghi xong.'); return; }
          const r = E.setDone(S, t, actor.name, 'Zalo');
          lines.push(r === 'need-file' ? '- ' + t.code + ' · ' + t.title + ': cần gửi kèm ' + E.outputName(t).toLowerCase() + ' (tệp hoặc link) để trưởng nhóm duyệt, Nhịp chưa ghi xong.' : r === 'submitted' ? '- ' + t.code + ': đã nhận bản nộp, chờ trưởng nhóm duyệt.' : '- ' + t.code + ' · ' + t.title + ': đã ghi xong.');
          return;
        }
        const k = E.setBlocked(S, t, a.part, actor.name);
        lines.push(k === 'kept' ? '- ' + t.code + ' đã xong nên giữ nguyên trạng thái; đã báo trưởng nhóm vấn đề.' : '- ' + t.code + ' · ' + t.title + ': đã báo vướng cho trưởng nhóm (' + a.part + ').');
      } catch (e) { lines.push('- "' + a.part + '": lỗi khi xử lý (' + String(e.message || e).slice(0, 60) + '), các ý khác vẫn được ghi.'); }
    });
    E.log(S, 'reply', actor.name + ' gửi một tin ' + acts.length + ' ý, Nhịp xử lý từng ý');
    return 'Nhịp đã xử lý ' + acts.length + ' ý trong tin của bạn:\n' + lines.join('\n');
  };
  const origText3 = E.handleText;
  E.handleText = (S, args) => {
    const raw = String(args.text || '').trim();
    const actor = args.chatId ? S.people.find((p) => p.chatId === args.chatId) : (args.fromId && S.people.find((p) => p.groupUid === args.fromId));
    if (actor) {
      const isMgr = E.manager(S) && E.manager(S).id === actor.id, n = U.norm(raw);
      const ro = n.match(/^mo lai (nh-?\d{1,4})\s*(.*)$/);
      if (ro) { if (!isMgr) return { reply: 'Chỉ trưởng nhóm mở lại được việc đã xong. Nhịp đã ghi nhận nếu bạn báo vấn đề.' }; const t = S.tasks.find((x) => x.code.toLowerCase() === ro[1].replace(/^nh(\d)/, 'nh-$1')); const r = E.reopenTask(S, t, actor.name, raw.replace(/^\s*(mở lại|mo lai)\s+NH-?\d+\s*/i, '')); return { reply: r.error || ('Đã mở lại ' + t.code + ', báo ' + pname(S, t.personId) + '.' + (r.warn ? ' ' + r.warn + '.' : '')) }; }
      if (!/^(su co|sự cố)/i.test(raw) && raw.length < 600) { const m = E.multiIntent(S, actor, raw); if (m) return { reply: m }; }
    }
    return origText3(S, args);
  };
})();

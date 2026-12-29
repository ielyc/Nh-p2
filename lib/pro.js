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
    sicily: ['Eo Sicily', 37.2, 11.5], gib: ['Eo Gibraltar', 35.95, -5.6], fin: ['Mũi Finisterre', 43.2, -10.0], biscay: ['Vịnh Biscay', 46.5, -6.5], dover: ['Eo Dover', 51.0, 1.5],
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
  E.route = (S, sh) => {
    const pc = E.portCode(sh.pol), dc = E.portCode(sh.pod);
    if (!pc || !dc) return { error: 'Chưa nhận ra cảng ' + (!pc ? 'đi (' + (sh.pol || 'trống') + ')' : 'đến (' + (sh.pod || 'trống') + ')') + '. Ghi mã cảng UN/LOCODE, ví dụ VNCLI, NLRTM.', pc, dc };
    let lane = (LANES[REGION(dc)] || []).slice();
    if (!pc.startsWith('VN')) lane = lane.filter((k) => k !== 'vt');
    if (REGION(pc) === REGION(dc)) lane = [];
    const pts = [{ name: PORTS[pc][0] + ' (' + pc + ')', lat: PORTS[pc][1], lon: PORTS[pc][2], kind: 'pol' }]
      .concat(lane.map((k) => ({ name: W[k][0], lat: W[k][1], lon: W[k][2], kind: 'wp' })))
      .concat([{ name: PORTS[dc][0] + ' (' + dc + ')', lat: PORTS[dc][1], lon: PORTS[dc][2], kind: 'pod' }]);
    const legs = []; let nm = 0;
    for (let i = 1; i < pts.length; i++) { const d = hav([pts[i - 1].lat, pts[i - 1].lon], [pts[i].lat, pts[i].lon]); legs.push(d); nm += d; }
    const etd = sh.cutoffs && sh.cutoffs.etd, speed = 16; // hải lý mỗi giờ, tốc độ khai thác hay gặp của tàu container
    const sail = nm / speed * H;
    const eta = sh.eta || (etd ? etd + sail + 2 * DAY : null); // cộng 2 ngày cho trung chuyển và chờ cầu bến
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
  E.simulate = (S0, shId, kind, amount) => {
    const def = E.SIMS[kind]; if (!def) return { error: 'Không có kịch bản ' + kind };
    const S = JSON.parse(JSON.stringify(S0)); S.outbox = [];
    const sh = S.shipments.find((x) => x.id === shId); if (!sh) return { error: 'Không thấy lô' };
    const B = JSON.parse(JSON.stringify(S0)); B.outbox = []; const sh0 = B.shipments.find((x) => x.id === shId);
    const n = Math.max(0, Math.min(def.max, +amount || def.def));
    const before = { pr: E.projectShipment(B, sh0), dd: E.ddCalc(B, sh0), rk: E.shipRisk(B, sh0), route: E.route(B, sh0) };
    const notes = []; let who = [];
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
    return { kind, label: def.label, amount: n, unit: def.unit, anchors, broke: broke.length, loss, lossAt: lossAtL, lateBefore, riskBefore: before.rk.score, riskAfter: after.rk.score, ddBefore: before.dd, ddAfter: after.dd, etaBefore: before.route.eta, etaAfter: after.route.eta, notes, who: [...new Set(who)].map((id) => pname(S0, id)), acts, kb };
  };
  // Điểm yếu của từng lô: thử mọi kịch bản với mức mặc định, kịch bản nào làm vỡ mốc thì báo trước
  E.weakSpots = (S, sh) => Object.keys(E.SIMS).map((k) => { try { const r = E.simulate(S, sh.id, k); return r.error ? null : { k, label: r.label, amount: r.amount, unit: r.unit, broke: r.broke, loss: r.loss, lossAt: r.lossAt, worst: r.anchors.filter((a) => !a.done).sort((a, b) => a.after - b.after)[0], dRisk: r.riskAfter - r.riskBefore }; } catch (e) { return null; } }).filter(Boolean).sort((a, b) => b.broke - a.broke || b.loss - a.loss);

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
})();

// Nhịp nâng cấp trên trang quản lý: giao diện sáng/tối, Trung tâm điều phối, Hồ sơ lô 360 (hải trình, thời tiết,
// mô hình 3D, giải trình, phát lại agent, DEM/DET và L/C, soạn tin 4 bên), Kiểm chứng và kiểm thử, ứng phó sự cố, Demo 3 màn.
(() => {
  const E = N.E;
  const lsGet = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* bỏ qua */ } };

  // ---------- giao diện sáng / tối ----------
  const applyTheme = (t) => { document.documentElement.dataset.theme = t; lsSet('nhipTheme', t); };
  applyTheme(lsGet('nhipTheme', 'dark'));

  // ---------- trang mới trên thanh bên ----------
  const at = PAGES.findIndex((p) => p[0] === 'agent');
  PAGES.splice(at + 1, 0, ['voyage', 'Hồ sơ lô 360'], ['trust', 'Kiểm chứng và kiểm thử']);
  LOBAR_PAGES.push('voyage');

  // ---------- phần tử giữ nguyên khi trang vẽ lại (bản đồ, mô hình 3D) ----------
  const KEEP = {};
  const keepSlot = (key, sig) => '<div class="keep" data-keep="' + key + '" data-sig="' + h(sig) + '"></div>';
  function restoreKeeps() {
    document.querySelectorAll('[data-keep]').forEach((slot) => {
      const k = slot.dataset.keep, kept = KEEP[k];
      if (kept && kept.sig === slot.dataset.sig && kept.el) { slot.replaceWith(kept.el); if (kept.onShow) kept.onShow(); }
      else { if (kept && kept.destroy) kept.destroy(); delete KEEP[k]; if (MOUNT[k]) MOUNT[k](slot); }
    });
    Object.keys(KEEP).forEach((k) => { if (KEEP[k].el && !document.body.contains(KEEP[k].el)) { /* giữ trong bộ nhớ để gắn lại */ } });
  }
  const MOUNT = {};

  // ---------- thanh trên cùng: chế độ dữ liệu, Demo 3 màn, giao diện ----------
  function paintTopbar() {
    const top = document.querySelector('header.top'); if (!top || !S) return;
    let el = $('proBar'); if (!el) { el = document.createElement('div'); el.id = 'proBar'; el.className = 'probar'; top.insertBefore(el, top.firstChild); }
    const sim = S.offsetMs ? '<span class="mode sim" title="Đồng hồ demo đang tua ' + h(U.dur(S.offsetMs).replace(/^(còn|quá) /, '')) + '">Mô phỏng · giờ đã tua</span>' : '<span class="mode live">Dữ liệu thật</span>';
    const inc = (S.incidents || []).filter((i) => i.status !== 'closed').length, esc = (S.incidents || []).filter((i) => i.status !== 'closed' && i.escalated && !i.ack).length;
    el.innerHTML = sim + '<span class="pb-clock">' + h(U.when(now())) + '</span>' + (inc ? '<a class="pb-alert' + (esc ? ' esc' : '') + '" href="#incidents">' + inc + ' sự cố mở' + (esc ? ', ' + esc + ' leo thang' : '') + '</a>' : '') + '<span class="pb-sp"></span><button class="sm" data-act="demo3">Demo 3 màn</button><button class="sm ghost" data-act="theme" aria-label="Đổi giao diện sáng tối">' + (document.documentElement.dataset.theme === 'dark' ? 'Giao diện ngày' : 'Giao diện đêm') + '</button>';
  }

  // ---------- biểu đồ nhỏ ----------
  const spark = (vals, cls) => { const max = Math.max(1, ...vals), w = 92, hh = 28; const pts = vals.map((v, i) => (i * w / Math.max(1, vals.length - 1)).toFixed(1) + ',' + (hh - 3 - (v / max) * (hh - 6)).toFixed(1)).join(' '); return '<svg class="spark ' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + hh + '" aria-hidden="true"><polyline points="' + pts + '" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; };
  const perDay = (pred, days = 7) => { const out = Array(days).fill(0), t0 = new Date(now()); t0.setHours(0, 0, 0, 0); const base = t0.getTime() - (days - 1) * 864e5; (S.log || []).forEach((l) => { if (pred(l)) { const i = Math.floor((l.at - base) / 864e5); if (i >= 0 && i < days) out[i]++; } }); return out; };

  // ---------- Trung tâm điều phối: phần đầu trang Tổng quan ----------
  function heroHtml() {
    const act = S.shipments.filter((s) => s.status !== 'cancelled' && S.tasks.some((t) => t.shipmentId === s.id && OPEN.includes(t.status)));
    const open = S.tasks.filter((t) => OPEN.includes(t.status)), late = open.filter(isLate).length;
    const day = 864e5, auto = (S.log || []).filter((l) => now() - l.at < day && ['assign', 'handoff', 'remind', 'forecast', 'incident', 'escalate', 'agent', 'send'].includes(l.kind)).length;
    const pend = S.approvals.filter((a) => a.status === 'pending').length, inc = (S.incidents || []).filter((i) => i.status !== 'closed').length;
    const k = (lab, val, sub, tone, sp) => '<div class="kc ' + tone + '"><div class="kc-top"><span>' + lab + '</span>' + (sp || '') + '</div><b>' + val + '</b><small>' + sub + '</small></div>';
    const worst = act.map((s) => [s, riskOf(s)]).sort((a, b) => b[1].score - a[1].score)[0];
    return '<section class="cmdc"><div class="cmdc-h"><div><span class="hero-tag">Trung tâm điều phối · ' + (S.offsetMs ? 'mô phỏng' : 'dữ liệu thật') + '</span><h2>' + act.length + ' lô đang chạy' + (worst ? ', cần chú ý nhất: ' + h(worst[0].code) : '') + '</h2><p class="meta">' + (worst ? h(nextCut(worst[0])) + '. ' : '') + 'Nhịp tự giao việc, nhắc hạn, dự báo trễ và mở sự cố; người chỉ duyệt phần dính tới khách, tiền và trách nhiệm.</p></div><div class="row"><button class="pri" data-act="goVoyage">Mở hồ sơ lô 360</button><button data-act="demo3">Demo 3 màn</button><button class="ghost" data-go="trust">Kiểm chứng dữ liệu</button></div></div>' +
      '<div class="kgrid">' + k('Việc đang mở', open.length, late ? late + ' việc trễ' : 'không có việc trễ', late ? 'bad' : 'ok', spark(perDay((l) => l.kind === 'done'), 'ok')) + k('Nhịp tự làm 24 giờ', auto, 'giao việc, nhắc, dự báo, sự cố', 'info', spark(perDay((l) => ['assign', 'handoff', 'remind', 'forecast', 'send'].includes(l.kind)), 'info')) + k('Chờ bạn quyết', pend, pend ? 'duyệt ở mục Cần bạn quyết' : 'không có gì chờ', pend ? 'warn' : 'ok', spark(perDay((l) => l.kind === 'approve'), 'warn')) + k('Sự cố đang mở', inc, inc ? 'xem Ứng phó sự cố' : 'mọi thứ ổn', inc ? 'bad' : 'ok', spark(perDay((l) => l.kind === 'incident'), 'bad')) + '</div></section>';
  }

  // ---------- Ứng phó sự cố: thanh 6 bước, xác nhận, leo thang ----------
  function incPanel() {
    const list = (S.incidents || []).slice().sort((a, b) => (a.status === 'closed') - (b.status === 'closed') || b.at - a.at).slice(0, 6);
    if (!list.length) return '';
    return '<section class="card" data-tone="wine"><h2>Ứng phó sự cố · xác nhận trong ' + E.ackSlaMin(S) + ' phút</h2><p class="hint">Mỗi sự cố cần người được giao xác nhận tiếp nhận. Quá ' + E.ackSlaMin(S) + ' phút chưa ai xác nhận, Nhịp tự leo thang: báo trưởng nhóm và nhắc lại người được giao. Trên Zalo nhắn "nhận SC-001 đang làm gì".</p>' +
      list.map((inc) => { const ph = E.incPhase(S, inc), sh = S.shipments.find((x) => x.id === inc.shipmentId); return '<div class="incx' + (inc.status === 'closed' ? ' closed' : '') + '"><div class="row" style="justify-content:space-between"><div><b>' + h(inc.code) + ' · ' + h(inc.label) + '</b><span class="meta"> · ' + (sh ? 'lô ' + h(sh.code) + ' · ' : '') + 'mức ' + h(inc.sev) + ' · báo ' + U.stamp(inc.at) + (inc.by ? ' bởi ' + h(inc.by) : '') + '</span></div><div class="row">' + (inc.escalated && !inc.ack ? '<span class="pill late">Đã leo thang</span>' : '') + (inc.ack ? '<span class="pill done">Xác nhận: ' + h(inc.ack.by) + ' ' + U.hm(inc.ack.at) + '</span>' : inc.status !== 'closed' ? '<span class="pill soon">Chờ xác nhận · ' + h(U.dur(now() - inc.at).replace(/^(còn|quá) /, '')) + '</span>' : '') + '</div></div>' +
        '<ol class="fsm">' + E.INC_STEPS.map((s, i) => '<li class="' + (i < ph ? 'done' : i === ph ? 'cur' : '') + '"><span>' + String(i + 1).padStart(2, '0') + '</span>' + s + '</li>').join('') + '</ol>' +
        (!inc.ack && inc.status !== 'closed' ? '<div class="row"><input id="ack-' + inc.id + '" placeholder="Ghi chú xác nhận, ví dụ: đã gọi depot đổi cont" style="flex:1;min-width:200px" aria-label="Ghi chú xác nhận"><button class="pri sm" data-act="ackInc" data-id="' + inc.id + '">Xác nhận tiếp nhận</button></div>' : '') +
        '<details><summary>Dòng thời gian (' + inc.timeline.length + ')</summary><div class="tl">' + inc.timeline.slice().reverse().map((e) => '<div><time>' + U.stamp(e.at) + '</time>' + h(e.text) + '</div>').join('') + '</div></details></div>'; }).join('') + '</section>';
  }

  // ---------- Hồ sơ lô 360 ----------
  let vTab = 'voyage';
  const WX = {}; // thời tiết theo lô: { at, pts: [{hs, gust, err}] }
  const pickShip = () => S.shipments.find((s) => s.id === taskShip) || (typeof focusedShip === 'function' ? focusedShip() : S.shipments[0]);
  const LV = { SAFE: ['An toàn', 'ok'], WATCH: ['Theo dõi', 'warn'], ALERT: ['Cảnh báo', 'bad'], NO_DATA: ['Ngoài lưới biển', 'muted'], ERR: ['Lỗi nguồn', 'muted'], WAIT: ['Chưa quét', 'muted'] };
  VIEWS.voyage = () => {
    const sh = pickShip();
    if (!sh) return '<div><h1>Hồ sơ lô 360</h1></div><section class="card"><div class="empty">Chưa có lô nào. Vào Giao việc hoặc Tài liệu demo để nạp booking.</div></section>';
    const r = E.route(S, sh), tabs = [['voyage', 'Hải trình và thời tiết'], ['3d', 'Mô hình 3D'], ['explain', 'Giải trình và phát lại'], ['dd', 'DEM/DET và L/C'], ['mail', 'Soạn tin 4 bên']];
    const head = '<section class="card lohead" data-tone="navy"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="margin:0">Lô ' + h(sh.code) + (sh.customer ? ' · ' + h(sh.customer) : '') + '</h2><div class="meta">' + [sh.booking && 'booking ' + sh.booking, sh.vessel && 'tàu ' + sh.vessel, (sh.containers || [sh.container]).filter(Boolean).join(', ')].filter(Boolean).map(h).join(' · ') + '</div></div><div class="row">' + riskChip(riskOf(sh)) + (r.error ? '' : '<span class="pill ' + (r.stage === 'đang trên biển' ? 'soon' : r.stage === 'đã tới cảng đến' ? 'done' : 'todo') + '">' + h(r.stage) + '</span>') + '</div></div>' +
      (r.error ? '<p class="bad">' + h(r.error) + '</p>' : '<div class="vsum"><div><span>Cảng đi</span><b>' + h(r.pts[0].name) + '</b></div><div><span>Cảng đến</span><b>' + h(r.pts[r.pts.length - 1].name) + '</b></div><div><span>Quãng đường</span><b>' + r.nm.toLocaleString('vi-VN') + ' hải lý</b></div><div><span>ETD</span><b>' + U.when(sh.cutoffs.etd) + '</b></div><div><span>ETA' + (r.etaEstimated ? ' ước tính' : '') + '</span><b>' + (r.eta ? U.when(r.eta) : 'chưa có') + '</b></div><div><span>Hành trình</span><b>' + Math.round(r.frac * 100) + '%</b></div></div>') + '</section>';
    const nav = '<div class="tabs vtabs" role="tablist">' + tabs.map(([k, l]) => '<button role="tab" aria-selected="' + (vTab === k) + '" class="' + (vTab === k ? 'on' : '') + '" data-act="vTab" data-k="' + k + '">' + l + '</button>').join('') + '</div>';
    let body = '';
    if (vTab === 'voyage') body = voyageTab(sh, r);
    if (vTab === '3d') body = '<section class="card"><h2>Mô hình 3D của lô ' + h(sh.code) + '</h2><p class="hint">Container của lô đứng ở đúng chặng theo tiến độ việc thật: depot, kho khách, bãi cảng, trên tàu. Kéo để xoay, cuộn để phóng to, bấm cảnh có sẵn để đổi góc nhìn. Mô hình minh hoạ, không phải bản đồ cảng thật.</p>' + keepSlot('scene', sh.id + '|' + stageOf(sh) + '|' + (document.documentElement.dataset.theme)) + '</section>';
    if (vTab === 'explain') body = explainTab(sh);
    if (vTab === 'dd') body = ddTab(sh);
    if (vTab === 'mail') body = mailTab(sh);
    return '<div><h1>Hồ sơ lô 360</h1><p class="sub">Toàn bộ một lô trên một trang: hải trình, thời tiết thật trên tuyến, mô hình 3D, vì sao Nhịp quyết định như vậy, chuỗi hành động của agent, chi phí lưu cont, hạn L/C và tin soạn sẵn cho 4 bên. Chọn lô ở thanh trên cùng.</p></div>' + head + nav + body;
  };
  function voyageTab(sh, r) {
    if (r.error) return '<section class="card"><div class="empty">' + h(r.error) + '</div></section>';
    const w = WX[sh.id], stale = w && now() - w.at > 3 * 3600e3;
    const rows = r.pts.map((p, i) => { const x = w && w.pts[i]; const lv = !w ? 'WAIT' : x.err ? 'ERR' : E.seaLevel(S, x.hs, x.gust); const [lab, cls] = LV[lv]; return '<tr><td><b>' + (i + 1) + '. ' + h(p.name) + '</b><div class="meta">' + (p.kind === 'pol' ? 'cảng đi' : p.kind === 'pod' ? 'cảng đến' : 'điểm trên tuyến') + ' · ' + p.nm.toLocaleString('vi-VN') + ' hải lý</div></td><td>' + (p.eta ? U.when(p.eta) : '') + '</td><td class="num">' + (x && x.hs != null ? x.hs.toFixed(1) + ' m' : '') + '</td><td class="num">' + (x && x.gust != null ? Math.round(x.gust) + ' km/h' : '') + '</td><td><span class="lvl ' + cls + '">' + lab + '</span></td></tr>'; }).join('');
    const worst = w ? r.pts.map((p, i) => [p, w.pts[i]]).filter(([, x]) => !x.err).sort((a, b) => ((b[1].hs || 0) - (a[1].hs || 0)))[0] : null;
    return '<div class="vstack"><section class="card mapcard"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Hải trình tham khảo</h2><div class="row"><button class="sm" data-act="mapFit">Căn khung</button><button class="sm" data-act="mapLayer">Đổi nền bản đồ</button></div></div>' + keepSlot('map', sh.id + '|' + r.pts.length) + '<p class="hint">Tuyến đi qua các điểm hành lang hàng hải quen thuộc, chỉ để theo dõi thời tiết và tiến độ, không thay hải đồ dẫn đường. Vị trí tàu tính theo thời gian giữa ETD và ETA.</p></section>' +
      '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Thời tiết biển 48 giờ tới</h2><button class="pri sm" data-act="wxScan" data-id="' + sh.id + '">' + (w ? 'Quét lại' : 'Quét thời tiết') + '</button></div><p class="hint">Độ cao sóng có ý nghĩa (Hs) lấy từ Open-Meteo Marine, gió giật từ Open-Meteo Forecast, giá trị lớn nhất trong 48 giờ tới. Theo dõi từ ' + (S.settings.waveWatch || 2) + ' m hoặc gió giật ' + (S.settings.gustWatch || 50) + ' km/h, cảnh báo từ ' + (S.settings.waveAlert || 3) + ' m hoặc ' + (S.settings.gustAlert || 75) + ' km/h. Nguồn lỗi thì Nhịp ghi Lỗi nguồn, không bao giờ báo an toàn giả.' + (w ? ' Quét lúc ' + U.stamp(w.at) + (stale ? ', <b>đã cũ hơn 3 giờ</b>' : '') + '.' : '') + '</p>' +
      (worst && worst[1].hs != null ? '<div class="wxbrief ' + LV[E.seaLevel(S, worst[1].hs, worst[1].gust)][1] + '">Sóng lớn nhất trên tuyến: <b>' + worst[1].hs.toFixed(1) + ' m</b> tại ' + h(worst[0].name) + '. ' + (E.seaLevel(S, worst[1].hs, worst[1].gust) === 'SAFE' ? 'Tuyến êm, không ảnh hưởng ETA.' : 'Tàu có thể giảm tốc, Sales nên báo khách khả năng ETA lùi.') + '</div>' : '') +
      '<div style="overflow:auto"><table class="wxt"><thead><tr><th>Điểm</th><th>Dự kiến qua</th><th>Hs lớn nhất</th><th>Gió giật</th><th>Mức</th></tr></thead><tbody>' + rows + '</tbody></table></div><p class="meta">Nguồn: Open-Meteo (CC BY 4.0). Bản đồ: OpenStreetMap, Esri.</p></section></div>';
  }
  async function wxScan(sh) {
    const r = E.route(S, sh); if (r.error) return;
    const lat = r.pts.map((p) => p.lat.toFixed(3)).join(','), lon = r.pts.map((p) => p.lon.toFixed(3)).join(',');
    const get = async (u) => { const res = await fetch(u, { signal: AbortSignal.timeout(15000) }); if (!res.ok) throw new Error('HTTP ' + res.status); const j = await res.json(); return Array.isArray(j) ? j : [j]; };
    const max48 = (arr) => { const v = (arr || []).slice(0, 48).filter((x) => x != null); return v.length ? Math.max(...v) : null; };
    let marine = null, wind = null, errM = null, errW = null;
    try { marine = await get('https://marine-api.open-meteo.com/v1/marine?latitude=' + lat + '&longitude=' + lon + '&hourly=wave_height&forecast_days=3&timezone=auto'); } catch (e) { errM = e.message; }
    try { wind = await get('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon + '&hourly=wind_gusts_10m&forecast_days=3&timezone=auto'); } catch (e) { errW = e.message; }
    WX[sh.id] = { at: now(), pts: r.pts.map((p, i) => { const hs = marine && marine[i] && marine[i].hourly ? max48(marine[i].hourly.wave_height) : null; const gust = wind && wind[i] && wind[i].hourly ? max48(wind[i].hourly.wind_gusts_10m) : null; return { hs, gust, err: errM && errW ? errM : null }; }), err: errM || errW };
    if (errM && errW) banner('Chưa lấy được thời tiết (' + errM + '). Nhịp ghi Lỗi nguồn cho từng điểm, không báo an toàn giả.', 'err');
    else banner('Đã quét thời tiết ' + r.pts.length + ' điểm trên tuyến lô ' + sh.code, 'ok');
  }
  // bản đồ Leaflet
  let mapRef = null, mapLayerIx = 0;
  MOUNT.map = (slot) => {
    const sh = pickShip(), r = sh && E.route(S, sh); if (!r || r.error) return;
    const el = document.createElement('div'); el.className = 'vmap'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Bản đồ hải trình lô ' + sh.code);
    slot.replaceWith(el);
    if (!window.L) { el.innerHTML = '<div class="empty">Chưa tải được thư viện bản đồ.</div>'; return; }
    const map = L.map(el, { worldCopyJump: true, zoomControl: true, attributionControl: true, scrollWheelZoom: false });
    const layers = [L.tileLayer('https://{s}.basemaps.cartocdn.com/' + (document.documentElement.dataset.theme === 'dark' ? 'dark_all' : 'light_all') + '/{z}/{x}/{y}{r}.png', { attribution: '© OpenStreetMap, © CARTO', maxZoom: 9 }), L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { attribution: 'Tiles © Esri', maxZoom: 9 })];
    layers[mapLayerIx % 2].addTo(map);
    // tuyến qua kinh tuyến 180: nối điểm sao cho không vòng ngược quả đất
    let prev = null; const ll = r.pts.map((p) => { let lon = p.lon; if (prev != null) { while (lon - prev > 180) lon -= 360; while (lon - prev < -180) lon += 360; } prev = lon; return [p.lat, lon]; });
    const css = getComputedStyle(document.documentElement);
    const done = Math.max(1, Math.round(r.frac * (ll.length - 1)));
    L.polyline(ll, { color: css.getPropertyValue('--route').trim() || '#e0a63a', weight: 3, dashArray: '6 8', opacity: .9 }).addTo(map);
    if (r.frac > 0) L.polyline(ll.slice(0, done + 1), { color: css.getPropertyValue('--route-done').trim() || '#3ecf9a', weight: 4 }).addTo(map);
    r.pts.forEach((p, i) => L.circleMarker(ll[i], { radius: p.kind === 'wp' ? 4 : 7, color: p.kind === 'wp' ? '#8aa0c8' : '#ffffff', weight: 2, fillColor: p.kind === 'pol' ? '#3ecf9a' : p.kind === 'pod' ? '#e0a63a' : '#22396a', fillOpacity: 1 }).addTo(map).bindTooltip(h(p.name) + (p.eta ? '<br>dự kiến ' + U.when(p.eta) : ''), { direction: 'top' }));
    let plon = r.pos.lon; while (plon - ll[0][1] > 180) plon -= 360; while (plon - ll[0][1] < -180) plon += 360;
    const ship = L.marker([r.pos.lat, plon], { icon: L.divIcon({ className: 'shipico', html: '<span></span>', iconSize: [22, 22] }), keyboard: false }).addTo(map).bindTooltip('Tàu ' + h(sh.vessel || '') + ': ' + h(r.pos.name || 'tại cảng đi'), { direction: 'right' });
    map.fitBounds(L.latLngBounds(ll).pad(0.12));
    mapRef = { map, ll, layers };
    KEEP.map = { el, sig: slot.dataset.sig, onShow: () => setTimeout(() => map.invalidateSize(), 30), destroy: () => { map.remove(); mapRef = null; } };
    setTimeout(() => map.invalidateSize(), 60);
    void ship;
  };
  // mô hình 3D
  const stageOf = (sh) => { const ts = S.tasks.filter((t) => t.shipmentId === sh.id); const g = (k) => (ts.find((t) => t.guide === k) || {}).status === 'done'; if (sh.cutoffs.etd && now() > sh.cutoffs.etd) return 3; if (g('gatein')) return 2; if (g('truck')) return 1; return 0; };
  MOUNT.scene = (slot) => {
    const sh = pickShip(); if (!sh) return;
    const el = document.createElement('div'); el.className = 'v3d';
    slot.replaceWith(el);
    const go = () => { const ctl = window.NhipScene.mount(el, { stage: stageOf(sh), conts: (sh.containers || [sh.container]).filter(Boolean), code: sh.code, vessel: sh.vessel || 'TÀU', dark: document.documentElement.dataset.theme === 'dark', risk: riskOf(sh).level }); KEEP.scene = { el, sig: slot.dataset.sig, destroy: () => ctl && ctl.destroy(), onShow: () => ctl && ctl.resize() }; };
    if (window.NhipScene && window.THREE) go();
    else { el.innerHTML = '<div class="empty">Đang dựng mô hình 3D</div>'; const s1 = document.createElement('script'); s1.src = '/vendor/three.min.js'; s1.onload = () => { const s2 = document.createElement('script'); s2.src = '/scene3d.js'; s2.onload = () => { el.innerHTML = ''; go(); }; s2.onerror = () => { el.innerHTML = '<div class="empty">Chưa tải được mô hình 3D.</div>'; }; document.head.appendChild(s2); }; s1.onerror = () => { el.innerHTML = '<div class="empty">Chưa tải được thư viện 3D.</div>'; }; document.head.appendChild(s1); }
  };
  function explainTab(sh) {
    const x = E.explain(S, sh), steps = E.replay(S, sh);
    const VC = { OK: 'ok', KỊP: 'ok', SÁT: 'warn', TRỄ: 'bad', 'XẾP THEO DƯ ÍT NHẤT': 'info', 'QUY TẮC': 'info' };
    replayN = Math.min(replayN, steps.length);
    return '<div class="vgrid"><section class="card"><h2>Vì sao Nhịp quyết định như vậy</h2><h3 class="sub3">Quy tắc tính bằng code, không để AI tự tính</h3><div class="rules">' + x.rules.map((r) => '<div class="rule"><div class="row" style="justify-content:space-between"><b>' + h(r.name) + '</b><span class="lvl ' + (VC[r.verdict] || (r.verdict === 'CAO' ? 'bad' : r.verdict === 'TRUNG BÌNH' ? 'warn' : 'ok')) + '">' + h(r.verdict) + '</span></div><code>' + h(r.formula) + '</code><div class="meta">Kết quả: ' + h(r.value) + '</div></div>').join('') + '</div><h3 class="sub3">Phần AI làm</h3><ul>' + x.ai.map((a) => '<li><b>' + h(a.name) + ':</b> ' + h(a.text) + '</li>').join('') + '</ul><h3 class="sub3">Giới hạn cần biết</h3><ul class="meta">' + x.caveats.map((c) => '<li>' + h(c) + '</li>').join('') + '</ul></section>' +
      '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Phát lại chuỗi hành động</h2><div class="row"><button class="pri sm" data-act="replayPlay">' + (replayTimer ? 'Dừng' : 'Tự chạy') + '</button><button class="sm" data-act="replayStep">Bước tiếp</button><button class="sm ghost" data-act="replayReset">Từ đầu</button></div></div><p class="hint">Mọi việc Nhịp tự làm cho lô này, theo đúng thứ tự thời gian, lấy từ nhật ký thật. Màu: xanh là đọc dữ liệu, vàng là quy tắc và dự báo, tím là gọi công cụ (nhắn, giao, bàn giao), đỏ rượu là chỗ con người duyệt.</p><div class="replay">' + (steps.length ? steps.map((s, i) => '<div class="rp ' + s.cls + (i < replayN ? ' on' : '') + (i === replayN - 1 ? ' cur' : '') + '"><span class="rp-n">' + String(i + 1).padStart(2, '0') + '</span><div><div class="rp-h"><b>' + h(s.tag) + '</b><time>' + U.stamp(s.at) + '</time></div><div>' + h(s.text) + '</div></div></div>').join('') : '<div class="empty">Chưa có hành động nào cho lô này.</div>') + '</div><p class="meta">' + replayN + '/' + steps.length + ' bước</p></section></div>';
  }
  let replayN = 9999, replayTimer = null;
  function ddTab(sh) {
    const d = sh.dd || {}, r = E.ddCalc(S, sh), val = (x) => (x == null ? '' : x), dt = (ms) => (ms ? toLocal(ms) : '');
    const meter = (used, free, lab, started) => { const pct = free ? Math.min(100, Math.round(used / free * 100)) : 0; return '<div class="meter ' + (used > free ? 'bad' : free - used <= 1 ? 'warn' : 'ok') + '"><div class="row" style="justify-content:space-between"><b>' + lab + '</b><span>' + (started ? used + '/' + free + ' ngày miễn phí' : 'chưa bắt đầu tính') + '</span></div><div class="mbar"><i style="transform:scaleX(' + (pct / 100) + ')"></i></div></div>'; };
    return '<div class="vgrid"><section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Lá chắn phí lưu cont</h2><span class="lvl ' + LV[r.lv][1] + '">' + LV[r.lv][0] + '</span></div><p class="hint">Hàng xuất: DET tính từ lúc lấy cont rỗng (' + (sh.emptyOut ? U.when(sh.emptyOut) : 'chưa lấy') + ') tới khi hạ bãi cảng; DEM tính từ lúc hạ bãi (' + (sh.gateIn ? U.when(sh.gateIn) : 'chưa hạ') + ') tới khi tàu chạy. Chưa hạ bãi thì Nhịp tính tới CY cut-off.</p>' +
      meter(r.detPlan, r.freeDet, 'DET (cont ngoài cảng)', r.started) + meter(r.demPlan, r.freeDem, 'DEM (cont trong cảng)', !!(sh.gateIn || sh.cutoffs.cy)) +
      (r.rateSet ? '<p>Phí lưu cont ước tính: <b>' + U.money(r.cost) + '</b> <span class="meta">(theo đơn giá bạn nhập, không phải báo giá)</span></p>' : '<p class="meta">Nhập đơn giá mỗi ngày theo hợp đồng với hãng tàu để Nhịp ước tính phí khi quá hạn.</p>') +
      (r.items.length ? '<ul class="alerts">' + r.items.map((it) => '<li class="' + (it.lv === 'ALERT' ? 'bad' : 'warn') + '">' + h(it.text) + '</li>').join('') + '</ul>' : '<p class="ok">Chưa có rủi ro lưu cont hay L/C.</p>') + '</section>' +
      '<section class="card"><h2>Số liệu theo hợp đồng</h2><div class="form ddf"><label>DET miễn phí (ngày)<input id="ddFreeDet" inputmode="numeric" value="' + val(d.freeDet != null ? d.freeDet : r.freeDet) + '"></label><label>DEM miễn phí (ngày)<input id="ddFreeDem" inputmode="numeric" value="' + val(d.freeDem != null ? d.freeDem : r.freeDem) + '"></label><label>Đơn giá DET mỗi ngày (đ)<input id="ddRateDet" inputmode="numeric" value="' + val(d.rateDet) + '" placeholder="theo hợp đồng"></label><label>Đơn giá DEM mỗi ngày (đ)<input id="ddRateDem" inputmode="numeric" value="' + val(d.rateDem) + '" placeholder="theo hợp đồng"></label><label>Hạn giao hàng muộn nhất trên L/C<input id="ddShipBy" type="datetime-local" value="' + dt(d.lcShipBy) + '"></label><label>Ngày L/C hết hiệu lực<input id="ddExpiry" type="datetime-local" value="' + dt(d.lcExpiry) + '"></label></div><div class="row"><button class="pri" data-act="ddSave" data-id="' + sh.id + '">Lưu và tính lại</button></div><p class="hint">Có rủi ro, Nhịp tự nhắn trưởng nhóm và Kế toán một lần cho mỗi cảnh báo.</p></section></div>';
  }
  let mailTo = 0;
  function mailTab(sh) {
    const ds = E.drafts(S, sh), d = ds[mailTo] || ds[0];
    return '<section class="card"><h2>Soạn tin 4 bên</h2><p class="hint">Nhịp soạn sẵn bằng dữ liệu thật của lô. Bạn đọc lại, chép và gửi. Nhịp không tự gửi tin ra ngoài công ty.</p><div class="tabs">' + ds.map((x, i) => '<button class="' + (i === mailTo ? 'on' : '') + '" data-act="mailTo" data-i="' + i + '">' + h(x.to) + '</button>').join('') + '</div>' +
      '<div class="mail"><div class="mail-h"><span>Tiêu đề</span><b id="mailSub">' + h(d.subject) + '</b></div><pre id="mailBody">' + h(d.body) + '</pre><div class="row"><button class="pri" data-act="copyText" data-text="' + h(d.subject + '\n\n' + d.body) + '">Chép tiêu đề và nội dung</button><a class="btn" href="mailto:?subject=' + encodeURIComponent(d.subject) + '&body=' + encodeURIComponent(d.body) + '">Mở trong ứng dụng email</a></div></div></section>';
  }

  // ---------- Kiểm chứng và kiểm thử ----------
  let TESTS = null;
  VIEWS.trust = () => {
    const st = (k) => ST[k] || {}, w = VINFO || {};
    const ob = S.outbox || [], q = ob.filter((o) => o.status === 'queued').length, f = ob.filter((o) => o.status === 'failed').length;
    const tick = w.lastTick ? Math.round((Date.now() - w.lastTick) / 60000) : null;
    const anyWx = Object.values(WX)[0];
    const src = [
      ['Máy chủ và lưu dữ liệu', 'Vercel + Upstash Redis', w.store === 'redis' ? 'ok' : VINFO ? 'bad' : 'muted', w.store === 'redis' ? 'Đang lưu trên Upstash' : VINFO ? 'Chưa gắn Upstash' : 'Đang kiểm tra', 'Dữ liệu của đội', 'Gói miễn phí: 250 MB, 500 nghìn lệnh mỗi tháng'],
      ['Zalo Bot', 'bot-api.zaloplatforms.com', st('zalo').ok ? 'ok' : 'bad', st('zalo').ok ? 'Kết nối ổn' + (w.webhook ? ', đã nối webhook' : '') : 'Lỗi hoặc chưa có token', 'Điều khoản Zalo Bot', q + ' tin chờ gửi, ' + f + ' tin lỗi'],
      ['Gemini', 'generativelanguage.googleapis.com', st('gemini').ok ? 'ok' : 'warn', st('gemini').ok ? 'Đang dùng ' + (st('gemini').model || '') : 'Tạm dùng quy tắc', 'Google AI Studio', 'Hết lượt thì Nhịp trả lời bằng dữ liệu, không im lặng'],
      ['Email', 'Google Apps Script', st('email').ok ? 'ok' : 'warn', st('email').ok ? 'Gửi được' : 'Chưa cài hoặc lỗi', 'Gmail của bạn', 'Khoảng 100 email mỗi ngày với Gmail thường'],
      ['Lịch chạy', 'cron-job.org gọi /api/tick', tick != null && tick <= 3 ? 'ok' : 'warn', tick == null ? 'Chưa chạy lần nào' : 'Chạy ' + tick + ' phút trước', 'Không cần tài khoản trả phí', 'Mỗi phút một lần'],
      ['Thời tiết biển', 'Open-Meteo Marine + Forecast', anyWx ? (anyWx.err ? 'warn' : 'ok') : 'muted', anyWx ? (anyWx.err ? 'Một phần lỗi: ' + anyWx.err : 'Quét lúc ' + U.stamp(anyWx.at)) : 'Chưa quét', 'CC BY 4.0, dùng phi thương mại', 'Không cần key'],
      ['Bản đồ', 'OpenStreetMap, CARTO, Esri', window.L ? 'ok' : 'warn', window.L ? 'Thư viện bản đồ sẵn sàng' : 'Chưa tải', 'Ghi nguồn trên bản đồ', 'Chỉ để tham khảo']
    ];
    const LVc = { ok: 'An toàn', warn: 'Theo dõi', bad: 'Lỗi', muted: 'Chưa có' };
    return '<div><h1>Kiểm chứng và kiểm thử</h1><p class="sub">Nguồn dữ liệu nào đang chạy, kịch bản thử ngoại lệ, và bộ kiểm thử logic chạy ngay trên web bằng bản sao dữ liệu (không gửi tin thật).</p></div>' +
      '<section class="card"><h2>Sức khoẻ nguồn dữ liệu</h2><div style="overflow:auto"><table><thead><tr><th>Nguồn</th><th>Địa chỉ</th><th>Trạng thái</th><th>Giấy phép</th><th>Giới hạn</th></tr></thead><tbody>' + src.map((r) => '<tr><td><b>' + h(r[0]) + '</b></td><td><code>' + h(r[1]) + '</code></td><td><span class="lvl ' + r[2] + '">' + LVc[r[2]] + '</span><div class="meta">' + h(r[3]) + '</div></td><td>' + h(r[4]) + '</td><td class="meta">' + h(r[5]) + '</td></tr>').join('') + '</tbody></table></div></section>' +
      '<section class="card" data-tone="amber"><h2>Kịch bản thử ngoại lệ</h2><p class="hint">Mỗi nút đi qua đúng đường xử lý như tin Zalo thật, nhật ký ghi là mô phỏng.</p><div class="scen">' + scen('incident', 'OPS báo cont móp', 'Nhịp mở sự cố, phân công 3 bước, chờ xác nhận') + scen('nofile', 'Báo xong VGM mà không kèm file', 'Nhịp chưa ghi bản nộp, gửi link tải file') + scen('sla', 'Tua giờ quá hạn xác nhận', 'Sự cố chưa ai nhận sẽ tự leo thang lên trưởng nhóm') + scen('agent', 'Hỏi Nhịp một câu tự do', 'Gemini chọn công cụ; hết lượt thì trả lời bằng dữ liệu') + '</div></section>' +
      '<section class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Kiểm thử logic T01 tới T12</h2><button class="pri" data-act="runTests">Chạy 12 kiểm thử</button></div>' + (TESTS ? '<p class="' + (TESTS.every((t) => t.pass) ? 'ok' : 'bad') + '"><b>' + TESTS.filter((t) => t.pass).length + '/' + TESTS.length + ' đạt</b> · chạy lúc ' + U.hm(TESTS.at) + '</p><div style="overflow:auto"><table class="tt"><thead><tr><th>Mã</th><th>Nội dung kiểm thử</th><th>Đầu vào</th><th>Kỳ vọng</th><th>Thực tế</th><th>Kết quả</th></tr></thead><tbody>' + TESTS.map((t) => '<tr><td class="code">' + t.id + '</td><td><b>' + h(t.name) + '</b><div class="meta">' + h(t.group) + '</div></td><td class="meta">' + h(t.input) + '</td><td>' + h(t.expected) + '</td><td>' + h(t.actual) + '</td><td><span class="lvl ' + (t.pass ? 'ok' : 'bad') + '">' + (t.pass ? 'ĐẠT' : 'CHƯA ĐẠT') + '</span></td></tr>').join('') + '</tbody></table></div>' : '<p class="meta">Bấm để chạy. Mỗi kiểm thử dùng bản sao dữ liệu hiện tại nên không ảnh hưởng việc thật.</p>') + '</section>';
  };
  const scen = (k, t, d) => '<button class="scenb" data-act="scen" data-k="' + k + '"><b>' + t + '</b><span>' + d + '</span></button>';

  // ---------- Demo 3 màn ----------
  function demoHtml() {
    const step = (k, t, d) => '<button class="scenb" data-act="demoStep" data-k="' + k + '"><b>' + t + '</b><span>' + d + '</span></button>';
    return '<div class="demo3"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Demo 3 màn</h2><button data-act="closeModal" class="sm">Đóng</button></div><p class="hint">Ba kịch bản bấm một lần để trình bày. Mỗi bước chạy thật trên dữ liệu của Nhịp.</p>' +
      '<h3 class="sub3">Màn 1 · Agent tự chạy từ một booking</h3><div class="scen">' + step('m1load', 'Nạp booking mẫu', 'Nhịp đọc booking, lập 10 bước, chia việc theo vai trò') + step('m1voy', 'Mở hồ sơ lô 360', 'Hải trình, thời tiết thật, mô hình 3D') + step('m1trust', 'Kiểm chứng nguồn dữ liệu', 'Bảng nguồn và 12 kiểm thử đạt') + '</div>' +
      '<h3 class="sub3">Màn 2 · Sự cố và Zalo</h3><div class="scen">' + step('incident', 'OPS báo cont móp', 'Nhịp mở sự cố, phân công, nhắn từng người') + step('m2inc', 'Xem ứng phó sự cố', 'Thanh 6 bước, xác nhận tiếp nhận') + step('m2replay', 'Phát lại chuỗi hành động', 'Tua lại từng bước agent đã làm') + '</div>' +
      '<h3 class="sub3">Màn 3 · Ngoại lệ và phục hồi</h3><div class="scen">' + step('nofile', 'Nộp VGM thiếu file', 'Nhịp từ chối ghi bản nộp, gửi link tải file') + step('sla', 'Quá hạn xác nhận', 'Tua 45 phút, sự cố tự leo thang') + step('m3tests', 'Chạy 12 kiểm thử', 'Kỳ vọng và thực tế ngay trên web') + '</div></div>';
  }
  async function scenario(k) {
    const sh = pickShip(), ops = E.pickForRole(S, 'ops') || E.manager(S);
    if (k === 'incident') { if (!sh) { banner('Nạp booking trước (Màn 1)', 'err'); return; } const c = (sh.containers || [sh.container]).filter(Boolean)[0] || ''; const r = await run({ cmd: 'simulate', person: ops.id, text: 'anh ơi cont ' + c + ' bị móp góc phải, em đang ở depot' }, 'Đã mô phỏng ' + ops.name + ' báo cont móp'); if (r.ok) { location.hash = 'incidents'; } return; }
    if (k === 'nofile') { const t = sh && S.tasks.find((x) => x.shipmentId === sh.id && x.guide === 'vgm' && !['done', 'cancelled'].includes(x.status)); if (!t) { banner('Lô đang chọn không còn việc VGM mở', 'err'); return; } const p = S.people.find((x) => x.id === t.personId); const r = await run({ cmd: 'simulate', person: p.id, text: 'xong ' + t.code }); if (r.ok) banner('Nhịp trả lời ' + p.name + ': ' + String(r.reply || '').split('\n')[0], 'ok'); return; }
    if (k === 'sla') { await run({ cmd: 'clock', addMs: (E.ackSlaMin(S) + 15) * 60000 }, 'Đã tua ' + (E.ackSlaMin(S) + 15) + ' phút. Sự cố chưa ai xác nhận đã leo thang.'); location.hash = 'incidents'; return; }
    if (k === 'agent') { if (window.NhipBot && NhipBot.open) NhipBot.open('Lô nào đang rủi ro nhất và tôi nên làm gì trước?'); return; }
  }
  const toLocal = (ms) => { const d = new Date(ms); return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate()) + 'T' + U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); };

  Object.assign(ACT, {
    theme() { applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); Object.keys(KEEP).forEach((k) => { if (KEEP[k].destroy) KEEP[k].destroy(); delete KEEP[k]; }); render(); },
    demo3() { openModal(demoHtml()); },
    closeModal() { closeModal(); },
    goVoyage() { location.hash = 'voyage'; },
    vTab(d) { vTab = d.k; if (replayTimer) { clearInterval(replayTimer); replayTimer = null; } render(); },
    mailTo(d) { mailTo = +d.i; render(); },
    async wxScan(d) { const sh = S.shipments.find((x) => x.id === d.id); if (sh) { await wxScan(sh); render(); } },
    mapFit() { if (mapRef) mapRef.map.fitBounds(L.latLngBounds(mapRef.ll).pad(0.12)); },
    mapLayer() { if (!mapRef) return; mapRef.layers[mapLayerIx % 2].remove(); mapLayerIx++; mapRef.layers[mapLayerIx % 2].addTo(mapRef.map); },
    replayPlay() { if (replayTimer) { clearInterval(replayTimer); replayTimer = null; render(); return; } replayN = 0; replayTimer = setInterval(() => { const n = E.replay(S, pickShip()).length; replayN++; if (replayN >= n) { clearInterval(replayTimer); replayTimer = null; } render(); const c = document.querySelector('.rp.cur'); if (c) c.scrollIntoView({ block: 'nearest' }); }, 900); render(); },
    replayStep() { if (replayN >= 9999) replayN = 0; replayN++; render(); const c = document.querySelector('.rp.cur'); if (c) c.scrollIntoView({ block: 'nearest' }); },
    replayReset() { if (replayTimer) { clearInterval(replayTimer); replayTimer = null; } replayN = 0; render(); },
    async ddSave(d) { const v = (id) => ($(id) || {}).value || ''; await run({ cmd: 'setDD', shipmentId: d.id, vals: { freeDet: v('ddFreeDet'), freeDem: v('ddFreeDem'), rateDet: v('ddRateDet'), rateDem: v('ddRateDem'), lcShipBy: v('ddShipBy') ? new Date(v('ddShipBy')).getTime() : null, lcExpiry: v('ddExpiry') ? new Date(v('ddExpiry')).getTime() : null } }, 'Đã lưu, Nhịp tính lại DEM/DET và hạn L/C'); },
    async ackInc(d) { const note = (($('ack-' + d.id) || {}).value || '').trim(); await run({ cmd: 'ackIncident', id: d.id, note }, 'Đã xác nhận tiếp nhận sự cố'); },
    runTests() { const t0 = performance.now(); TESTS = E.selfTest(S); TESTS.at = now(); TESTS.ms = Math.round(performance.now() - t0); render(); },
    async scen(d) { await scenario(d.k); },
    async demoStep(d) {
      const k = d.k; closeModal();
      if (k === 'm1load') { location.hash = 'materials'; setTimeout(() => { const b = document.querySelector('[data-act=useSample][data-f^="booking"]'); if (b) b.click(); }, 400); return; }
      if (k === 'm1voy') { vTab = 'voyage'; location.hash = 'voyage'; return; }
      if (k === 'm1trust' || k === 'm3tests') { location.hash = 'trust'; setTimeout(() => ACT.runTests(), 300); return; }
      if (k === 'm2inc') { location.hash = 'incidents'; return; }
      if (k === 'm2replay') { vTab = 'explain'; location.hash = 'voyage'; setTimeout(() => ACT.replayPlay(), 400); return; }
      await scenario(k);
    }
  });

  // ---------- vẽ thêm sau mỗi lần trang vẽ lại ----------
  const _r2 = render;
  render = function () {
    _r2();
    if (!S) return;
    paintTopbar();
    const v = $('view');
    if (page === 'overview' && v && !v.querySelector('.cmdc')) { const hero = v.querySelector('.hero'); if (hero) hero.insertAdjacentHTML('afterend', heroHtml()); else v.insertAdjacentHTML('afterbegin', heroHtml()); }
    if (page === 'incidents' && v && !v.querySelector('.incx')) { const h1 = v.querySelector('h1'); const box = h1 && h1.parentElement && h1.parentElement.parentElement === v ? h1.parentElement : null; (box || v.firstElementChild || v).insertAdjacentHTML(box ? 'afterend' : 'afterbegin', incPanel()); }
    restoreKeeps();
  };
  // lệnh mở màn hình bằng lời cho trợ lý (gõ hoặc nói)
  window.NhipUI = (q) => {
    const n = U.norm(q);
    const go = (hash, ans, after) => { location.hash = hash; if (after) setTimeout(after, 350); return { answer: ans, by: 'data' }; };
    if (/^(mo|xem|chuyen|di toi|mo trang)\b/.test(n) || /^(demo|chay kiem thu|kiem thu)/.test(n)) {
      if (/ban do|hai trinh|thoi tiet/.test(n)) { vTab = 'voyage'; return go('voyage', 'Đã mở Hải trình và thời tiết của lô đang chọn.'); }
      if (/3d|ba chieu|mo hinh/.test(n)) { vTab = '3d'; return go('voyage', 'Đã mở mô hình 3D của lô.'); }
      if (/giai trinh|phat lai|replay/.test(n)) { vTab = 'explain'; return go('voyage', 'Đã mở Giải trình và phát lại.'); }
      if (/dem|det|l\/?c|luu cont/.test(n)) { vTab = 'dd'; return go('voyage', 'Đã mở DEM/DET và L/C.'); }
      if (/soan|email|4 ben/.test(n)) { vTab = 'mail'; return go('voyage', 'Đã mở Soạn tin 4 bên.'); }
      if (/kiem thu|kiem chung|test/.test(n)) return go('trust', 'Đã mở Kiểm chứng và chạy 12 kiểm thử.', () => ACT.runTests());
      if (/su co/.test(n)) return go('incidents', 'Đã mở Ứng phó sự cố.');
      if (/ban nop/.test(n)) return go('outputs', 'Đã mở Bản nộp.');
      if (/cong viec|viec/.test(n)) return go('tasks', 'Đã mở Công việc.');
      if (/demo/.test(n)) { ACT.demo3(); return { answer: 'Đã mở Demo 3 màn.', by: 'data' }; }
    }
    return null;
  };
  if (window.nhipReady) window.nhipReady.then(() => setTimeout(() => { if (S) render(); }, 50));
})();

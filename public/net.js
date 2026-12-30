/* Nhịp 4.1 · Bản đồ mạng lưới lô hàng (2D và 3D)
   Dựng lại theo hai bản mẫu của nhóm:
   - 2D theo "NHỊP · Mạng lưới vận tải": nền ảnh đêm, tuyến cong ba lớp nét, cảng có quầng và sóng, tàu trên tuyến, bảng lô bên trái, thanh thời gian.
   - 3D theo "Nhịp, bản đồ mạng lưới lô hàng": địa cầu vector, thềm lục địa phát sáng, sao và khí quyển, xung sáng nhịp tim (deck.gl TripsLayer).
   Dữ liệu vào lấy từ lô, việc, sự cố thật của Nhịp qua bộ chuyển dữ liệu trong pro.js. Bản đồ không tự bịa số liệu.
   Tuyến là tuyến dự kiến theo lịch tàu; vị trí tàu là ước tính theo ETD và ETA, không phải AIS.
   API: NhipNet.create(host, opts) -> { update(model), setCompact(bool), show(), hide(), select(id), destroy() } */
(function () {
  'use strict';
  const ST = {
    crit: { label: 'Nghiêm trọng', color: '#ff5d55', beat: 1.3 },
    risk: { label: 'Có rủi ro', color: '#ffb429', beat: 2.4 },
    proc: { label: 'Đang xử lý', color: '#4b9dff', beat: 4.0 },
    ok: { label: 'Đúng tiến độ', color: '#2fd694', beat: 5.2 },
    done: { label: 'Đã xong', color: '#93a1ba', beat: 0 }
  };
  const ORDER = ['crit', 'risk', 'proc', 'ok', 'done'];
  const H = 36e5, D = 24 * H;
  const CALM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const P2 = (n) => String(n).padStart(2, '0');
  const vd = (t) => new Date(t + 7 * H);
  const hm = (t) => P2(vd(t).getUTCHours()) + ':' + P2(vd(t).getUTCMinutes());
  const dm = (t) => P2(vd(t).getUTCDate()) + '/' + P2(vd(t).getUTCMonth() + 1);
  const wd = (t) => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][vd(t).getUTCDay()];
  const full = (t) => t ? hm(t) + ' ' + wd(t) + ' ' + dm(t) : 'chưa có';
  const dur = (ms) => { if (ms == null) return 'chưa có'; if (ms < 0) return 'đã qua'; const m = Math.ceil(ms / 6e4), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return d ? d + ' ngày ' + h + ' giờ' : h ? P2(h) + ' giờ ' + P2(m % 60) + ' phút' : m + ' phút'; };
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const ICON = {
    ship: 'M3 17l2 4h14l2-4-9-3-9 3zM5 15V9h14v6M9 9V5h6v4M12 3v2', arrow: 'M5 12h14M13 6l6 6-6 6', find: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
    left: 'M15 18l-6-6 6-6', x: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
    home: 'M3 11l9-7 9 7M5 10v10h14V10', layers: 'M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5', full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
    play: 'M7 4l13 8-13 8z', pause: 'M7 4h4v16H7zM13 4h4v16h-4z', tour: 'M4 6h16M4 12h10M4 18h7', pulse: 'M3 12h4l3-7 4 14 3-7h4',
    alert: 'M12 3l10 18H2L12 3zM12 10v4M12 17v.5', target: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', open: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z'
  };
  const icon = (k, s) => '<svg width="' + (s || 18) + '" height="' + (s || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ICON[k] + '"/></svg>';
  const COUNTRY = { VN: 'Việt Nam', SG: 'Singapore', MY: 'Malaysia', TH: 'Thái Lan', ID: 'Indonesia', PH: 'Philippines', CN: 'Trung Quốc', HK: 'Hồng Kông, Trung Quốc', TW: 'Đài Loan', KR: 'Hàn Quốc', JP: 'Nhật Bản', LK: 'Sri Lanka', IN: 'Ấn Độ', AE: 'UAE', OM: 'Oman', EG: 'Ai Cập', NL: 'Hà Lan', DE: 'Đức', BE: 'Bỉ', GB: 'Anh', FR: 'Pháp', ES: 'Tây Ban Nha', IT: 'Ý', GR: 'Hy Lạp', US: 'Hoa Kỳ', AU: 'Úc' };
  // Nhãn địa lý: toạ độ điểm đặt nhãn của nước, vùng biển và thành phố lớn (z: mức zoom bắt đầu hiện)
  const COUNTRIES = [['Việt Nam', 105.6, 16.2, 3.2], ['Trung Quốc', 101, 33, 1.4], ['Thái Lan', 101.2, 15.6, 2.6], ['Lào', 102.6, 19.9, 3.6], ['Campuchia', 104.9, 12.7, 3.6], ['Myanmar', 96, 21.5, 3], ['Malaysia', 102.3, 4.4, 3], ['Indonesia', 114, -2, 2.2], ['Philippines', 123.9, 11.3, 2.6], ['Hàn Quốc', 127.9, 36.3, 3.4], ['Nhật Bản', 138, 37.6, 2.4], ['Đài Loan', 121, 23.7, 3.8], ['Ấn Độ', 79, 22, 1.6], ['Úc', 134, -24, 1.4], ['Hoa Kỳ', 260, 40, 1.4], ['Canada', 255, 58, 1.6], ['Mexico', 258, 23.5, 2.2], ['Nga', 100, 61, 1.2], ['Mông Cổ', 103, 46.8, 2.4], ['Sri Lanka', 80.7, 7.7, 3.6], ['Ả Rập Xê Út', 45, 24, 2.2], ['Iran', 54, 32.5, 2.4], ['Ai Cập', 30, 26.5, 2.4], ['Thổ Nhĩ Kỳ', 35, 39, 2.6], ['Đức', 10.4, 51.1, 3.4], ['Pháp', 2.5, 46.6, 3.2], ['Tây Ban Nha', -3.7, 40.3, 3.2], ['Ý', 12.6, 42.8, 3.6], ['Anh', -1.8, 52.6, 3.6], ['Hà Lan', 5.6, 52.3, 4.4], ['Nam Phi', 24, -29, 2.4], ['Brazil', 307, -10, 1.6]];
  const SEAS = [['Biển Đông', 113.2, 13.4, 1.8], ['Quần đảo Hoàng Sa', 112, 16.35, 3], ['Quần đảo Trường Sa', 114, 9.6, 3], ['Thái Bình Dương', 163, 22, 0.6], ['Ấn Độ Dương', 80, -8, 0.6], ['Đại Tây Dương', -28, 6, 0.6], ['Eo Malacca', 98.2, 3.1, 3], ['Vịnh Thái Lan', 101.6, 10.2, 3.6], ['Vịnh Bắc Bộ', 107.9, 20.1, 4.4], ['Biển Hoa Đông', 125.5, 29.5, 2.8], ['Biển Nhật Bản', 135, 40.5, 2.8], ['Biển Philippines', 131, 18, 2.6], ['Vịnh Bengal', 88.5, 15, 2.4], ['Biển Ả Rập', 64, 16, 2.2], ['Biển Đỏ', 39.4, 19.2, 2.6], ['Kênh Suez', 33.4, 30.4, 3.2], ['Địa Trung Hải', 18, 35, 2.2], ['Biển Bắc', 3, 56, 3.4], ['Biển Java', 111, -5, 3.4], ['Mũi Hảo Vọng', 18.8, -37.6, 2.4]];
  const CITIES = [['Hà Nội', 105.85, 21.03, 3.6], ['Bangkok', 100.5, 13.75, 3.6], ['Kuala Lumpur', 101.69, 3.14, 4], ['Seoul', 126.98, 37.57, 4], ['Bắc Kinh', 116.4, 39.9, 3.4], ['Đài Bắc', 121.56, 25.03, 4.4], ['Phnôm Pênh', 104.92, 11.56, 4.2], ['Viêng Chăn', 102.6, 17.97, 4.4], ['Yangon', 96.16, 16.87, 4], ['Dubai', 55.27, 25.2, 3.8]];

  // ---------- tải thư viện và dữ liệu nền một lần ----------
  let LIB = null, GEO = null, loading = null;
  const packs = {};
  function pack(url) {
    return packs[url] || (packs[url] = fetch(url).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url); return r.arrayBuffer(); }).then((ab) => { const n = new DataView(ab).getUint32(0, true); return { idx: JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))), ab, base: 4 + n }; }).catch((e) => { delete packs[url]; throw e; }));
  }
  const slice = (k, key) => { const e = k.idx[key]; return e ? k.ab.slice(k.base + e[0], k.base + e[0] + e[1]) : null; };
  function load() {
    if (LIB) return Promise.resolve(true);
    if (loading) return loading;
    loading = Promise.all([
      new Promise((res, rej) => { if (window.NhipLib) return res(); const s = document.createElement('script'); s.src = '/vendor/nhipmap.js'; s.async = true; s.onload = res; s.onerror = () => rej(new Error('không tải được thư viện bản đồ')); document.head.appendChild(s); }),
      fetch('/vendor/netgeo.json').then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status + ' netgeo'); return r.json(); })
    ]).then(([, geo]) => {
      LIB = window.NhipLib; GEO = geo;
      const ml = LIB.maplibregl;
      ml.addProtocol('nhiptile', async (p) => { const m = /nhiptile:\/\/(\d+)\/(\d+)\/(\d+)/.exec(p.url); const k = await pack('/vendor/tiles/z' + m[1] + '.pack'); const d = slice(k, m[2] + '/' + m[3]); if (!d) throw new Error('thiếu ô nền ' + p.url); return { data: d }; });
      ml.addProtocol('nhipglyph', async (p) => { const m = /nhipglyph:\/\/([^/]+)\/(\d+-\d+)/.exec(p.url); const k = await pack('/vendor/glyphs.pack'); const d = slice(k, decodeURIComponent(m[1]).split(',')[0] + '/' + m[2]); return { data: d || new ArrayBuffer(0) }; });
      GEO.coast = { type: 'FeatureCollection', features: GEO.land.features[0].geometry.coordinates.flat().flatMap((r) => { const o = []; for (let i = 0; i < r.length - 1; i += 220) o.push(r.slice(i, i + 221)); return o; }).filter((c) => c.length > 1 && !c.every((p) => Math.abs(p[0]) > 179.9)).map((coordinates) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } })) };
      return true;
    }).catch((e) => { console.warn('[Nhịp] bản đồ:', e.message); loading = null; throw e; });
    return loading;
  }
  const hasGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };

  // ---------- hình học tuyến ----------
  const unwrap = (pts) => { let prev = null; return pts.map(([x, y]) => { if (prev != null) { while (x - prev > 180) x -= 360; while (x - prev < -180) x += 360; } prev = x; return [x, y]; }); };
  function spline(p) { // Catmull-Rom như bản mẫu 2D, lấy mẫu dày để tuyến mượt cả trên địa cầu
    if (p.length < 3) return densify(p);
    const out = [p[0]];
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 2] || p[0], b = p[i - 1], c = p[i], e = p[i + 1] || c;
      const c1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], c2 = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
      const n = Math.max(4, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.2));
      for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; out.push([u * u * u * b[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * c[0], u * u * u * b[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * c[1]]); }
    }
    return out;
  }
  function densify(p) { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; }
  const near = (a, b, tol) => Math.abs(a[1] - b[1]) < tol && Math.abs((((a[0] - b[0]) % 360) + 540) % 360 - 180) < tol;
  function pathOf(lot) {
    const raw = lot.pts.map((p) => [p.lon, p.lat]);
    const pol = raw[0], pod = raw[raw.length - 1];
    // tuyến biển dày điểm của bản mẫu 3D khi cảng đầu và cuối trùng khớp
    for (const k of ['suez', 'busan', 'la']) { const L = GEO.lanes[k]; if (L && near(L[0], pol, 1.2) && near(L[L.length - 1], pod, 1.6)) return { path: unwrap(L), nm: GEO.laneNm[k], lane: k }; }
    const u = unwrap(raw), sp = spline(u);
    let nm = 0; for (let i = 1; i < sp.length; i++) { const a = sp[i - 1], b = sp[i], c = Math.cos((a[1] + b[1]) / 2 * Math.PI / 180); nm += Math.hypot((b[0] - a[0]) * c, b[1] - a[1]) * 60; }
    return { path: sp, nm, lane: null };
  }
  function measure(path) { const cum = [0]; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], c = Math.cos((a[1] + b[1]) / 2 * Math.PI / 180); cum.push(cum[i - 1] + Math.hypot((b[0] - a[0]) * c, b[1] - a[1])); } return cum; }
  function at(path, cum, f) {
    const L = cum[cum.length - 1] * Math.max(0, Math.min(1, f)); let i = 1; while (i < cum.length - 1 && cum[i] < L) i++;
    const a = path[i - 1], b = path[i], k = cum[i] > cum[i - 1] ? (L - cum[i - 1]) / (cum[i] - cum[i - 1]) : 0;
    return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], i };
  }
  const lead = (path, cum, f) => { const r = at(path, cum, f); return path.slice(0, r.i).concat([r.p]); };

  // ---------- thành phần bản đồ ----------
  function create(host, opts) {
    opts = opts || {};
    const S = { compact: !!opts.compact, mode: opts.mode === '3d' ? '3d' : '2d', sel: null, hover: null, filter: 'all', q: '', port: '', laneF: '', t: null, playing: null, motion: !CALM(), layers: { grid: false, country: true, labels: true, codes: true, borders: true }, sim: null, tour: -1, pane: true };
    let LABEL_IDS = { country: [], city: [] };
    let M = { lots: [], ports: [], now: Date.now(), sims: {} }, V = [], map = null, overlay = null, ready = false, alive = true, raf = 0, visible = true, camDirty = true, marks = [], tags = {}, ships = {}, ends = {}, alarm = null, trips = [], clipRuns = {}, quality = 1, ft = [], intro = false, lastSig = '', tourTimer = 0, chart = null;
    host.classList.add('nm2'); host.innerHTML =
      '<canvas class="nm-sky" aria-hidden="true"></canvas><div class="nm-map" role="application" aria-label="Bản đồ mạng lưới lô hàng. Dùng danh sách lô để chọn bằng bàn phím."></div><canvas class="nm-shade" aria-hidden="true"></canvas><div class="nm-vign" aria-hidden="true"></div><div class="nm-flat" hidden></div>' +
      '<aside class="nm-pane glass" aria-label="Danh sách lô"></aside><button class="nm-openpane glass" hidden>' + icon('layers', 16) + 'Danh sách lô</button>' +
      '<div class="nm-tools"><div class="tool glass nm-seg" role="group" aria-label="Kiểu bản đồ"><button data-m="2d" title="Bản đồ phẳng">' + icon('map') + '<span>2D</span></button><button data-m="3d" title="Địa cầu 3D">' + icon('globe') + '<span>3D</span></button></div>' +
      '<div class="tool glass"><button data-a="zin" title="Phóng to" aria-label="Phóng to">' + icon('plus') + '</button><button data-a="zout" title="Thu nhỏ" aria-label="Thu nhỏ">' + icon('minus') + '</button><button data-a="fit" title="Vừa mọi lô" aria-label="Vừa mọi lô">' + icon('fit') + '</button><button data-a="home" title="Về vị trí đầu" aria-label="Về vị trí đầu">' + icon('home') + '</button></div>' +
      '<div class="tool glass"><button data-a="motion" title="Bật hoặc tắt hiệu ứng" aria-label="Hiệu ứng">' + icon('pulse') + '</button><button data-a="layers" title="Lớp bản đồ" aria-label="Lớp bản đồ">' + icon('layers') + '</button><button data-a="tour" class="nm-full" title="Xem nhanh các lô" aria-label="Xem nhanh">' + icon('tour') + '</button><button data-a="sim" class="nm-full" title="Mô phỏng sự cố" aria-label="Mô phỏng sự cố">' + icon('alert') + '</button><button data-a="fs" title="Toàn màn hình" aria-label="Toàn màn hình">' + icon('full') + '</button><button data-a="page" class="nm-only-compact" title="Mở trang Mạng lưới vận chuyển" aria-label="Mở trang mạng lưới">' + icon('open') + '</button></div>' +
      '<div class="nm-layers glass" hidden>' + [['country', 'Tên nước và vùng biển'], ['labels', 'Tên cảng và thành phố'], ['codes', 'Mã lô trên tuyến'], ['borders', 'Biên giới'], ['grid', 'Lưới kinh vĩ tuyến']].map(([k, l]) => '<label><input type="checkbox" data-l="' + k + '"> ' + l + '</label>').join('') + '</div></div>' +
      '<div class="nm-dock"><div class="play glass"><button class="mainbtn" data-a="play" aria-label="Phát">' + icon('play', 17) + '</button><div class="nm-time"><b class="time"></b><small></small></div><div class="track"><input type="range" aria-label="Thời điểm xem trên bản đồ" min="0" max="100" step="1"><div class="nm-ticks"></div></div><button class="nm-now" data-a="now">Bây giờ</button></div></div>' +
      '<div class="nm-edges"></div><div class="nm-legend"></div><div class="nm-src">Nền: Natural Earth · MapLibre GL · deck.gl · Tuyến dự kiến, không phải vị trí tàu thật</div><div class="nm-tip glass" hidden></div><div class="nm-tour glass" hidden></div><div class="nm-toast" hidden></div>' +
      '<dialog class="nm-sim glass"></dialog><div class="nm-state">Đang tải bản đồ</div>';
    const $ = (s) => host.querySelector(s), pane = $('.nm-pane'), tip = $('.nm-tip'), stateEl = $('.nm-state'), slider = $('.track input');
    const api = { update, setCompact, show, hide, select, destroy, get state() { return S; }, get info() { return { lots: V.length, model: (M.lots || []).length, ready, visible, compact: S.compact }; } };

    // ---------- trạng thái từng lô (dữ liệu thật + mô phỏng đang xem) ----------
    const now = () => M.now;
    const tView = () => S.t == null ? now() : S.t;
    function view(l) {
      const g = l._g; let st = l.status, eta = l.eta, sim = null;
      if (S.sim && S.sim.id === l.id) { sim = S.sim; eta = sim.etaAfter || eta; if (sim.broke > 0 || (sim.etaAfter && l.eta && sim.etaAfter - l.eta >= 3 * D)) st = 'crit'; else if (sim.riskAfter >= 20 || (sim.etaAfter && l.eta && sim.etaAfter - l.eta >= D)) st = st === 'crit' ? st : 'risk'; }
      const t = tView(), f = l.etd && eta && eta > l.etd ? (t - l.etd) / (eta - l.etd) : 0;
      return Object.assign({}, l, ST[st], { st, eta, sim, f: Math.max(0, Math.min(1, f)), sailing: f > 0 && f < 1, g });
    }
    function list() {
      const q = norm(S.q.trim());
      return V.filter((v) => (S.filter === 'all' || v.st === S.filter) && (!S.port || v.pc === S.port || v.dc === S.port) && (!S.laneF || v.pc + '>' + v.dc === S.laneF) && (!q || norm([v.code, v.polName, v.podName, v.pc, v.dc, v.customer, v.vessel, v.polCountry, v.podCountry].join(' ')).includes(q)));
    }
    const statusHtml = (v) => '<span class="status" style="--c:' + v.color + '"><i class="dot"></i>' + v.label + (v.sim ? ' · mô phỏng' : '') + '</span>';
    const pair = (v) => '<span class="pair">' + esc(v.polName) + icon('arrow', 13) + esc(v.podName) + '</span>';
    function say(msg) { const t = $('.nm-toast'); t.textContent = msg; t.hidden = false; clearTimeout(t._t); t._t = setTimeout(() => { t.hidden = true; }, 2800); }

    // ---------- bảng bên trái: danh sách và hồ sơ lô (theo bản mẫu 2D) ----------
    function paintPane() {
      if (S.compact) return;
      if (S.sel && V.some((v) => v.id === S.sel)) return paintDetail();
      const rows = list(), cnt = V.reduce((a, v) => { a[v.st] = (a[v.st] || 0) + 1; return a; }, {});
      const ports = [...new Map(V.flatMap((v) => [[v.pc, v.polName], [v.dc, v.podName]])).entries()];
      const lanes = [...new Map(V.map((v) => [v.pc + '>' + v.dc, v.polName + ' → ' + v.podName])).entries()];
      pane.innerHTML = '<div class="nm-head"><div class="between"><h2>Mạng lưới vận chuyển</h2><button class="ico" data-a="hidepane" title="Ẩn danh sách" aria-label="Ẩn danh sách">' + icon('left') + '</button></div>' +
        '<div class="nm-stats">' + [['all', 'Tất cả', V.length, '#ffffff']].concat(ORDER.map((k) => [k, ST[k].label, cnt[k] || 0, ST[k].color])).map(([k, l, n, c]) => '<button data-f="' + k + '" class="' + (S.filter === k ? 'active' : '') + '" style="--c:' + c + '" aria-pressed="' + (S.filter === k) + '"><strong>' + n + '</strong><span>' + l + '</span></button>').join('') + '</div>' +
        '<label class="search">' + icon('find', 16) + '<input type="search" class="nm-q" aria-label="Tìm lô, cảng, khách hoặc tàu" placeholder="Tìm mã lô, cảng, khách, tàu" autocomplete="off" value="' + esc(S.q) + '"><kbd>/</kbd></label>' +
        '<div class="nm-filters"><select class="nm-port" aria-label="Lọc theo cảng"><option value="">Mọi cảng</option>' + ports.map(([c, n]) => '<option value="' + esc(c) + '"' + (S.port === c ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select><select class="nm-lane" aria-label="Lọc theo tuyến"><option value="">Mọi tuyến</option>' + lanes.map(([c, n]) => '<option value="' + esc(c) + '"' + (S.laneF === c ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></div></div>' +
        '<div class="scroll">' + (rows.length ? rows.map((v) => '<button class="row' + (S.hover === v.id ? ' lit' : '') + '" data-lot="' + esc(v.id) + '" style="--c:' + v.color + '"><span class="sq">' + icon('ship', 21) + '</span><span class="col"><span class="between"><b>' + esc(v.code) + '</b>' + statusHtml(v) + '</span>' + pair(v) + '<small>' + (v.next ? esc(v.next.label) + ', còn ' + dur(v.next.at - now()) : esc(v.stage || '')) + ' · ' + v.done + '/' + v.total + ' việc</small></span></button>').join('') : '<div class="empty">' + (V.length ? 'Không có lô khớp bộ lọc. <button class="cyan" data-a="clear">Xoá bộ lọc</button>' : 'Chưa có lô nào. Đưa booking vào Giao việc để Nhịp lập lô.') + '</div>') + '</div>' +
        '<div class="between foot"><span>Hiển thị ' + rows.length + ' / ' + V.length + ' lô</span><button data-a="fit">Xem tất cả ' + icon('arrow', 14) + '</button></div>';
    }
    function track(v) { // dãy việc của lô, chấm sáng chạy tới việc đang chờ (bản mẫu 3D)
      const ts = v.tasks, n = ts.length; if (n < 2) return '';
      const X = (i) => 12 + i * (312 / (n - 1)), Y = (i) => 26 + Math.sin(i * 1.25) * 9;
      const seg = (i) => { const a = X(i - 1), b = X(i), m = (a + b) / 2; return 'C' + m + ' ' + Y(i - 1) + ' ' + m + ' ' + Y(i) + ' ' + b + ' ' + Y(i); };
      let d = 'M' + X(0) + ' ' + Y(0); for (let i = 1; i < n; i++) d += seg(i);
      const stop = Math.max(0, ts.findIndex((t) => t.st !== 'done' && t.st !== 'cancelled')); let dd = 'M' + X(0) + ' ' + Y(0); for (let i = 1; i <= stop; i++) dd += seg(i);
      const dots = ts.map((t, i) => { const ok = t.st === 'done' || t.st === 'cancelled'; return '<circle cx="' + X(i) + '" cy="' + Y(i) + '" r="' + (i === stop ? 6.5 : 4.5) + '" fill="' + (ok ? v.color : '#0e1932') + '" stroke="' + (ok || i === stop ? v.color : '#4a5d87') + '" stroke-width="2"><title>' + esc(t.code + ' ' + t.title + ': ' + (t.st === 'done' ? 'xong' : t.st === 'cancelled' ? 'đã huỷ' : t.st === 'blocked' ? 'đang vướng' : i === stop ? 'đang chờ' : 'chưa tới lượt')) + '</title></circle>'; }).join('');
      const run = CALM() || !S.motion || !stop ? '' : '<circle r="4" fill="#fff"><animateMotion dur="2.6s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;.7;1" calcMode="spline" keySplines=".4 0 .2 1;0 0 1 1" path="' + dd + '"/></circle>';
      return '<svg class="nm-track" viewBox="0 0 336 50" role="img" aria-label="Đã xong ' + v.done + ' trên ' + v.total + ' việc"><path d="' + d + '" fill="none" stroke="#33466e" stroke-width="2"/><path d="' + dd + '" fill="none" stroke="' + v.color + '" stroke-width="2.5"/>' + dots + run + '</svg>';
    }
    function paintDetail() {
      const v = V.find((x) => x.id === S.sel); if (!v) return;
      const b = v.blocker, c = v.color;
      pane.innerHTML = '<div class="between nm-head"><button class="back" data-a="back">' + icon('left', 16) + ' Danh sách lô</button><button class="ico" data-a="back" title="Đóng" aria-label="Đóng">' + icon('x') + '</button></div>' +
        '<div class="detail scroll"><div class="between"><h1>' + esc(v.code) + '</h1>' + statusHtml(v) + '</div><div class="route">' + esc(v.polName) + icon('arrow', 17) + esc(v.podName) + '</div><div class="sub">' + esc([v.vessel && 'Tàu ' + v.vessel, v.customer].filter(Boolean).join(' · ') || 'Chưa có tên tàu và khách') + '</div>' +
        (v.sim ? '<div class="note" style="--c:' + c + '"><b>Mô phỏng: ' + esc(v.sim.label) + ' ' + v.sim.amount + ' ' + esc(v.sim.unit) + '</b><span>ETA ' + full(v.sim.etaBefore) + ' thành ' + full(v.sim.etaAfter) + '. Rủi ro ' + v.sim.riskBefore + ' thành ' + v.sim.riskAfter + ' điểm' + (v.sim.broke ? ', vỡ ' + v.sim.broke + ' mốc' : '') + '. Chỉ xem trên bản đồ, dữ liệu thật không đổi.</span><button class="cyan" data-a="unsim">Gỡ mô phỏng</button></div>' : '') +
        '<div class="box" style="--c:' + c + '"><div class="between"><small>Tiến độ việc</small><b style="color:' + c + '">' + v.done + '/' + v.total + ' việc</b></div><div class="meter"><div style="width:' + (v.total ? Math.round(v.done / v.total * 100) : 0) + '%"></div></div>' + track(v) +
        (b ? '<div class="nm-now-task"><b>' + esc(b.code) + ' ' + esc(b.title) + '</b><span>' + esc(b.who) + (b.team ? ', ' + esc(b.team) : '') + (b.st === 'blocked' ? ' · đang vướng: ' + esc(b.reason || 'chưa ghi lý do') : '') + '</span></div>' : '<p class="small">Mọi việc của lô đã xong.</p>') + '</div>' +
        (v.incident ? '<div class="note" style="--c:' + ST.crit.color + '"><b>Sự cố đang mở</b><span>' + esc(v.incident) + '</span></div>' : '') +
        (v.risks && v.risks.length ? '<div class="eyebrow">Cần để ý</div><ul class="risks">' + v.risks.slice(0, 4).map((r) => '<li>' + esc(r) + '</li>').join('') + '</ul>' : '') +
        '<div class="eyebrow">Các mốc của lô</div><table class="cuts">' + v.cuts.map((k) => '<tr class="' + (v.next && k.k === v.next.k ? 'cur' : '') + '"><td>' + esc(k.label) + '</td><td>' + full(k.at) + '</td><td class="' + (k.done ? 'ok' : '') + '">' + (k.done ? 'xong việc' : k.at ? dur(k.at - now()) : '') + '</td></tr>').join('') + '<tr><td>ETA ' + esc(v.podName) + '</td><td>' + full(v.eta) + '</td><td>' + (v.etaEstimated ? 'Nhịp ước tính' : 'hãng tàu báo') + '</td></tr></table>' +
        '<p class="small">Tuyến dự kiến theo lịch tàu. Vị trí tàu là ước tính theo ETD và ETA, không phải AIS. Giờ Việt Nam.</p></div>' +
        '<div class="actions flex"><button class="jump" data-a="locate">' + icon('target', 16) + ' Định vị</button><button class="jump" data-a="sim">' + icon('alert', 16) + ' Mô phỏng</button><button class="primary" data-a="open">Mở hồ sơ lô</button></div>';
    }
    function paintLegend() {
      $('.nm-legend').innerHTML = ORDER.map((k) => '<span style="--c:' + ST[k].color + '"><i></i>' + ST[k].label + '</span>').join('') + '<em>Nét đứt: tuyến dự kiến. Nét liền: chặng đã đi theo lịch.</em>';
    }
    function paintTools() {
      host.querySelectorAll('.nm-seg button').forEach((b) => { const on = b.dataset.m === S.mode; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
      const mb = host.querySelector('[data-a=motion]'); mb.classList.toggle('active', S.motion); mb.setAttribute('aria-pressed', S.motion);
      host.querySelectorAll('.nm-layers input').forEach((i) => { i.checked = !!S.layers[i.dataset.l]; });
      $('.nm-openpane').hidden = S.compact || S.pane;
      host.classList.toggle('nopane', !S.pane || S.compact);
    }
    function paintDock() {
      if (S.compact) return;
      const r = range(), t = tView();
      slider.min = 0; slider.max = Math.max(1, Math.round((r[1] - r[0]) / H)); slider.value = Math.round((t - r[0]) / H);
      slider.style.setProperty('--pct', (slider.value / slider.max * 100) + '%');
      $('.nm-time .time').textContent = hm(t); $('.nm-time small').textContent = wd(t) + ' ' + dm(t) + (S.t == null ? ' · bây giờ' : ' · xem theo lịch');
      $('.nm-now').hidden = S.t == null;
      $('[data-a=play]').innerHTML = icon(S.playing ? 'pause' : 'play', 17); $('[data-a=play]').setAttribute('aria-label', S.playing ? 'Tạm dừng' : 'Phát hành trình theo lịch');
      const ticks = V.filter((v) => v.etd).map((v) => '<i style="left:' + ((v.etd - r[0]) / (r[1] - r[0]) * 100) + '%;--c:' + v.color + '" title="' + esc(v.code) + ' chạy ' + full(v.etd) + '"></i>').join('');
      const tk = $('.nm-ticks'); if (tk._k !== ticks) { tk.innerHTML = ticks; tk._k = ticks; }
    }
    function range() { const ts = V.flatMap((v) => [v.etd, v.eta]).filter(Boolean); const lo = Math.min(now() - D, ...ts) , hi = Math.max(now() + 3 * D, ...ts); return [Math.floor(lo / H) * H, Math.ceil((hi + D) / H) * H]; }

    // ---------- thẻ khi rê chuột ----------
    function tipLot(v, x, y) {
      const b = v.blocker;
      const row = (k, val) => '<dt>' + k + '</dt><dd>' + (val == null || val === '' ? '<span class="na">chưa có</span>' : val) + '</dd>';
      tip.style.setProperty('--c', v.color);
      tip.innerHTML = '<header><b>' + esc(v.code) + '</b>' + statusHtml(v) + '</header><div class="nm-tr">' + esc(v.polCity) + ', ' + esc(v.polCountry) + ' → ' + esc(v.podCity) + ', ' + esc(v.podCountry) + '</div><dl>' +
        row('Cảng đi', esc(v.polName) + ' <code>' + esc(v.pc) + '</code>') + row('Cảng đến', esc(v.podName) + ' <code>' + esc(v.dc) + '</code>') + row('Tiến độ', v.done + ' / ' + v.total + ' việc') +
        row('Mốc kế tiếp', v.next ? esc(v.next.label) + ' <time>' + full(v.next.at) + '</time>' : 'không còn mốc') + row('Còn lại', v.next ? '<b style="color:' + (v.st === 'risk' || v.st === 'crit' ? v.color : 'inherit') + '">' + dur(v.next.at - now()) + '</b>' : '') +
        row('Việc đang chờ', b ? esc(b.code + ' ' + b.title) : 'mọi việc đã xong') + row('Bộ phận', b ? esc(b.team) : '') + row('Phụ trách', b ? esc(b.who) : '') +
        row('ETA', v.eta ? '<time>' + full(v.eta) + '</time> ' + (v.etaEstimated ? '(ước tính)' : '(hãng tàu)') : '') + (v.incident ? row('Sự cố', esc(v.incident)) : '') + '</dl><p class="hint">' + (S.compact ? 'Bấm để mở hồ sơ lô' : 'Bấm để chọn lô') + '</p>';
      place(x, y);
    }
    function tipPort(p, x, y) {
      const ls = V.filter((v) => v.pc === p.code || v.dc === p.code), act = ls.filter((v) => v.st !== 'done'), rk = ls.filter((v) => v.st === 'risk' || v.st === 'crit');
      tip.style.setProperty('--c', '#45ebd4');
      tip.innerHTML = '<header><b>' + esc(p.name) + '</b><code>' + esc(p.code || 'chưa có mã') + '</code></header><div class="nm-tr">' + esc(p.city || p.name) + ', ' + esc(p.country || 'chưa rõ nước') + '</div><dl><dt>Lô đang chạy</dt><dd>' + act.length + '</dd><dt>Lô có rủi ro</dt><dd>' + rk.length + '</dd></dl>' + (ls.length ? ls.map((v) => '<div class="between small">' + esc(v.code) + ' · ' + (v.pc === p.code ? 'đi' : 'đến') + statusHtml(v) + '</div>').join('') : '<p class="small">Chưa có lô nào của Nhịp qua cảng này.</p>');
      place(x, y);
    }
    function place(x, y) { tip.hidden = false; const W = host.clientWidth, Hh = host.clientHeight, w = tip.offsetWidth, h = tip.offsetHeight; let L = x + 18; if (L + w > W - 8) L = x - w - 18; tip.style.transform = 'translate(' + Math.max(8, L) + 'px,' + Math.min(Math.max(8, y - h / 2), Hh - h - 8) + 'px)'; }
    const hideTip = () => { tip.hidden = true; };

    // ---------- bản đồ MapLibre ----------
    const gj = (f) => ({ type: 'FeatureCollection', features: f });
    const pt = (c, p) => ({ type: 'Feature', properties: p || {}, geometry: { type: 'Point', coordinates: c } });
    function initMap() {
      const ml = LIB.maplibregl;
      const grat = []; for (let x = -180; x < 180; x += 15) { const c = []; for (let y = -75; y <= 75; y += 3) c.push([x, y]); grat.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: c } }); }
      for (let y = -60; y <= 75; y += 15) { const c = []; for (let x = -180; x <= 180; x += 3) c.push([x, y]); grat.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: c } }); }
      const band = (id, src, arr, layout, paint) => [...new Set(arr.map((x) => x[3]))].sort((a, b) => a - b).map((z) => ({ id: id + '-' + z, type: 'symbol', source: src, minzoom: z, filter: ['==', ['get', 'z'], z], layout: Object.assign({ 'text-field': ['get', 'n'] }, layout), paint }));
      LABEL_IDS = { country: [...new Set(COUNTRIES.map((x) => 'country-l-' + x[3])), ...new Set(SEAS.map((x) => 'sea-l-' + x[3]))], city: [...new Set(CITIES.map((x) => 'city-l-' + x[3])), 'hub-l'] };
      const labels = (arr, kind) => gj(arr.map(([n, x, y, z]) => pt([x > 180 ? x - 360 : x, y], { n: kind === 'country' ? n.toUpperCase() : n, z })));
      map = new ml.Map({
        container: $('.nm-map'), attributionControl: false, dragRotate: false, pitchWithRotate: false, maxZoom: 7, minZoom: 0.4, renderWorldCopies: true, fadeDuration: 0,
        pixelRatio: Math.min(devicePixelRatio || 1, 2), canvasContextAttributes: { antialias: false }, center: [118, 16], zoom: 2.4,
        style: { version: 8, glyphs: 'nhipglyph://{fontstack}/{range}', projection: { type: S.mode === '3d' ? 'globe' : 'mercator' },
          sources: { relief: { type: 'raster', tiles: ['nhiptile://{z}/{x}/{y}'], tileSize: 512, minzoom: 0, maxzoom: 4 }, land: { type: 'geojson', data: GEO.land, tolerance: .3 }, coast: { type: 'geojson', data: GEO.coast, tolerance: .3 }, borders: { type: 'geojson', data: GEO.borders, tolerance: .3 }, grat: { type: 'geojson', data: gj(grat) },
            countries: { type: 'geojson', data: labels(COUNTRIES, 'country') }, seas: { type: 'geojson', data: labels(SEAS, 'sea') }, cities: { type: 'geojson', data: labels(CITIES, 'city') }, hubs: { type: 'geojson', data: gj([]) },
            routes: { type: 'geojson', data: gj([]), tolerance: 0, promoteId: 'id' }, sailed: { type: 'geojson', data: gj([]), tolerance: 0 } },
          layers: [
            { id: 'bg', type: 'background', paint: { 'background-color': '#041223' } },
            { id: 'relief', type: 'raster', source: 'relief', paint: { 'raster-fade-duration': 100 } },
            { id: 'shelf3', type: 'line', source: 'coast', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#2a62ad', 'line-opacity': .2, 'line-width': ['interpolate', ['linear'], ['zoom'], 0, 14, 5, 60], 'line-blur': ['interpolate', ['linear'], ['zoom'], 0, 12, 5, 50] } },
            { id: 'shelf1', type: 'line', source: 'coast', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#3f86d8', 'line-opacity': .28, 'line-width': ['interpolate', ['linear'], ['zoom'], 0, 5, 5, 20], 'line-blur': ['interpolate', ['linear'], ['zoom'], 0, 4, 5, 16] } },
            { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#203664', 'fill-antialias': false } },
            { id: 'coast', type: 'line', source: 'coast', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#7ba6e6', 'line-opacity': .62, 'line-width': ['interpolate', ['linear'], ['zoom'], 0, .6, 5, 1.3] } },
            { id: 'grat', type: 'line', source: 'grat', paint: { 'line-color': '#89d2ff', 'line-opacity': .12, 'line-width': .7 } },
            { id: 'borders', type: 'line', source: 'borders', paint: { 'line-color': '#9fc3e8', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 1, .16, 4, .34], 'line-width': ['interpolate', ['linear'], ['zoom'], 1, .4, 5, 1], 'line-dasharray': [3, 2] } },
            ...band('country-l', 'countries', COUNTRIES, { 'text-font': ['Nhip SemiBold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 1, 9.5, 5, 12], 'text-letter-spacing': .16, 'text-max-width': 14, 'text-padding': 6 }, { 'text-color': '#9eb3c6', 'text-opacity': .8, 'text-halo-color': '#0c1d30', 'text-halo-width': 1.2 }),
            ...band('sea-l', 'seas', SEAS, { 'text-font': ['Nhip Medium'], 'text-size': ['interpolate', ['linear'], ['zoom'], 1, 10.5, 5, 13], 'text-max-width': 9, 'text-padding': 4 }, { 'text-color': '#8ea6d2', 'text-halo-color': '#071026', 'text-halo-width': 1.4 }),
            { id: 'hubg', type: 'circle', source: 'hubs', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 4, 6, 9], 'circle-color': '#8fc0ff', 'circle-opacity': .26, 'circle-blur': 1 } },
            { id: 'hub', type: 'circle', source: 'hubs', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 1.5, 6, 3], 'circle-color': '#cfe3ff', 'circle-opacity': .9 } },
            { id: 'hub-l', type: 'symbol', source: 'hubs', minzoom: 3.3, layout: { 'text-field': ['get', 'n'], 'text-font': ['Nhip Medium'], 'text-size': 11.5, 'text-anchor': 'left', 'text-offset': [.7, 0], 'text-optional': true, 'text-padding': 3 }, paint: { 'text-color': '#cfe3ff', 'text-halo-color': '#051629', 'text-halo-width': 1.6 } },
            ...band('city-l', 'cities', CITIES, { 'text-font': ['Nhip Medium'], 'text-size': 11.5, 'text-padding': 3 }, { 'text-color': '#dbe8f7', 'text-opacity': .85, 'text-halo-color': '#051629', 'text-halo-width': 1.6 }),
            { id: 'r-halo', type: 'line', source: 'routes', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': ['case', ['boolean', ['feature-state', 'hot'], false], 18, 13], 'line-blur': 12, 'line-opacity': .3 } },
            { id: 'r-glow', type: 'line', source: 'routes', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': ['case', ['boolean', ['feature-state', 'hot'], false], 6, 4], 'line-opacity': .16 } },
            { id: 'r-line', type: 'line', source: 'routes', layout: { 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': ['case', ['boolean', ['feature-state', 'hot'], false], 2.6, 1.7], 'line-opacity': .9, 'line-dasharray': [3, 2.4] } },
            { id: 'r-sail', type: 'line', source: 'sailed', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 2.6 } },
            { id: 'r-hit', type: 'line', source: 'routes', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#000', 'line-width': 22, 'line-opacity': .001 } }
          ] }
      });
      map.touchZoomRotate.disableRotation(); map.keyboard.disable();
      map.on('error', (e) => console.warn('[Nhịp] bản đồ:', e && e.error && e.error.message));
      host.__nmap = map;
      const fail = setTimeout(() => { if (!ready) toFlat('Máy này không dựng được bản đồ WebGL, đã chuyển sang bản đồ phẳng đơn giản.'); }, 12000);
      map.once('load', () => {
        clearTimeout(fail); if (!alive) return;
        overlay = new LIB.MapboxOverlay({ interleaved: false, layers: [], useDevicePixels: Math.min(2, devicePixelRatio || 1) }); map.addControl(overlay);
        map.on('mousemove', 'r-hit', (e) => { const id = topLot(e.point); if (!id) return; map.getCanvas().style.cursor = 'pointer'; setHover(id); const v = V.find((x) => x.id === id); if (v) tipLot(v, e.point.x, e.point.y); });
        map.on('mouseleave', 'r-hit', () => { map.getCanvas().style.cursor = ''; setHover(null); hideTip(); });
        map.on('click', 'r-hit', (e) => { const id = topLot(e.point); if (id) choose(id); });
        map.on('mousemove', 'hub', (e) => { const f = e.features && e.features[0]; if (!f) return; map.getCanvas().style.cursor = 'pointer'; tipPort(f.properties, e.point.x, e.point.y); });
        map.on('mouseleave', 'hub', () => { map.getCanvas().style.cursor = ''; hideTip(); });
        map.on('movestart', hideTip);
        map.on('move', () => { camDirty = true; kick(); });
        ready = true; stateEl.hidden = true;
        applyMode(false); applyLayers(); sync(true);
        if (S.mode === '3d' && !CALM()) { intro = true; map.jumpTo({ center: [18, 22], zoom: zoomFor(.33) }); }
        home(!intro ? 0 : 4200);
        kick();
      });
    }
    const span = () => { const P = pad(); return Math.min(host.clientWidth - P.left - P.right, (host.clientHeight - P.top - P.bottom) * 1.25); };
    const zoomFor = (f, lat) => Math.log2(2 * Math.PI * f * span() * Math.cos((lat || 0) * Math.PI / 180) / 512);
    function topLot(p) { const f = map.queryRenderedFeatures([[p.x - 4, p.y - 4], [p.x + 4, p.y + 4]], { layers: ['r-hit'] }); const ids = [...new Set(f.map((x) => x.properties.id))]; return ids.includes(S.sel) ? S.sel : ids[0] || null; }
    function pad() {
      const w = host.clientWidth, side = !S.compact && S.pane && w > 820 ? pane.offsetWidth + 30 : 0, bottom = !S.compact && w > 820 ? 110 : S.compact ? 46 : 20;
      return { left: side + 40, right: S.compact ? 64 : 80, top: 50, bottom };
    }
    function bounds(vs) {
      let w = 999, e = -999, s = 90, n = -90;
      vs.forEach((v) => v.g.path.forEach(([x, y]) => { w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y); }));
      return w > e ? null : [[w, s], [e, n]];
    }
    function fitTo(vs, ms) {
      if (!map) return;
      const b = bounds(vs.length ? vs : V); if (!b) return;
      const P = pad(), Wd = host.clientWidth - P.left - P.right, Hd = host.clientHeight - P.top - P.bottom;
      if (Wd < 60 || Hd < 60) return;
      if (S.mode === '3d') { // như bản mẫu 3D: bán kính quả cầu theo độ rộng tuyến (lô Busan 1,25; Suez 0,5; Los Angeles 0,47)
        const cx = (b[0][0] + b[1][0]) / 2, cy = Math.max(-50, Math.min(50, (b[0][1] + b[1][1]) / 2)), sd = Math.max(b[1][0] - b[0][0], (b[1][1] - b[0][1]) * 1.4);
        const f = sd < 30 ? 1.25 : sd < 60 ? .95 : sd < 100 ? .62 : .48;
        map.easeTo({ center: [((cx + 540) % 360) - 180, cy], zoom: zoomFor(f, cy), padding: P, bearing: 0, pitch: 0, duration: CALM() ? 0 : ms, easing: (t) => 1 - Math.pow(1 - t, 3.2) }); return; }
      map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); // khung đệm của địa cầu còn giữ lại sẽ cộng dồn, nên xoá trước
      try { map.fitBounds(b, { padding: P, duration: CALM() ? 0 : ms, maxZoom: 5.2, linear: false }); } catch (e) { /* khung quá nhỏ */ }
    }
    function home(ms) { // như bản mẫu: mở ở khung châu Á nơi các lô xuất phát, cảng ở xa hiện thành nhãn ở mép bản đồ
      const vs = list().length ? list() : V; if (!map || !vs.length) return;
      if (S.mode === '3d') { const P = pad(); map.easeTo({ center: [119, 17], zoom: zoomFor(.6, 17), padding: P, bearing: 0, pitch: 0, duration: CALM() ? 0 : (ms == null ? 900 : ms), easing: (t) => 1 - Math.pow(1 - t, 3.2) }); return; }
      const pts = vs.flatMap((v) => v.g.path.filter(([x, y]) => x > 92 && x < 150 && y > -12 && y < 46));
      if (!pts.length) return fitTo(vs, ms == null ? 900 : ms);
      let w = Math.min(...pts.map((p) => p[0])), e = Math.max(...pts.map((p) => p[0])), so = Math.min(...pts.map((p) => p[1])), n = Math.max(...pts.map((p) => p[1]));
      w = Math.min(w, 100); e = Math.max(e, 132); so = Math.min(so, -2); n = Math.max(n, 30);
      map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
      try { map.fitBounds([[w, so], [e, n]], { padding: pad(), duration: CALM() ? 0 : (ms == null ? 900 : ms), maxZoom: 5 }); } catch (x) { /* khung nhỏ */ }
    }

    // ---------- dữ liệu lên bản đồ: chỉ khi đổi ----------
    function sync(force) {
      if (!ready) return;
      const vis = list(), ids = new Set(vis.map((v) => v.id));
      const sig = vis.map((v) => v.id + v.st + v.color + Math.round(v.f * 200) + (v.sim ? 's' : '')).join('|') + S.mode;
      if (!force && sig === lastSig) { paintMarkers(vis); return; }
      lastSig = sig;
      map.getSource('routes').setData(gj(vis.map((v, i) => ({ type: 'Feature', id: i + 1, properties: { id: v.id, color: v.color, st: v.st }, geometry: { type: 'LineString', coordinates: v.g.path } }))));
      map.getSource('sailed').setData(gj(vis.filter((v) => v.f > 0).map((v) => ({ type: 'Feature', properties: { color: v.color }, geometry: { type: 'LineString', coordinates: lead(v.g.path, v.g.cum, v.f) } }))));
      const used = new Set(V.flatMap((v) => [v.pc, v.dc]));
      map.getSource('hubs').setData(gj((M.ports || []).filter((p) => !used.has(p.code)).map((p) => pt([p.lon, p.lat], { n: p.name, code: p.code, name: p.name, city: p.city, country: p.country }))));
      buildTrips(vis); clipRuns = {}; camDirty = true;
      paintMarkers(vis); focusPaint();
      void ids;
    }
    // cảng đầu cuối, tàu, nhãn mã lô và vòng cảnh báo: phần tử HTML nhẹ, chỉ tạo lại khi danh sách đổi
    function paintMarkers(vis) {
      const ml = LIB.maplibregl, key = vis.map((v) => v.id + v.st + (v.incident ? 'i' : '') + (v.sim ? 's' : '')).join('|') + S.layers.codes + S.layers.labels + S.mode;
      if (paintMarkers._k !== key) {
        paintMarkers._k = key;
        marks.forEach((m) => m.remove()); marks = []; tags = {}; ships = {}; ends = {};
        const P = {};
        vis.forEach((v) => [[v.pc, v.g.path[0], 'o', v.polName], [v.dc, v.g.path[v.g.path.length - 1], 'd', v.podName]].forEach(([code, c, k, name]) => { const e = P[code] || (P[code] = { code, c, name, lots: [], o: false }); e.lots.push(v); if (k === 'o') e.o = true; }));
        Object.values(P).forEach((p) => {
          const crit = p.lots.some((v) => v.st === 'crit'), c = p.lots.length > 1 ? '#a4e8ff' : p.lots[0].color;
          const el = document.createElement('button'); el.type = 'button'; el.className = 'nmp' + (p.o ? ' origin' : '') + (crit ? ' crit' : ''); el.style.setProperty('--c', crit ? ST.crit.color : c);
          el.setAttribute('aria-label', 'Cảng ' + p.name + ', ' + p.lots.length + ' lô');
          el.innerHTML = '<i class="wave"></i><i class="halo"></i><i class="core"></i>' + (S.layers.labels ? '<span>' + esc(p.name) + '</span>' : '');
          const info = (M.ports || []).find((x) => x.code === p.code) || { code: p.code, name: p.name };
          el.onmouseenter = () => { const r = el.getBoundingClientRect(), o = host.getBoundingClientRect(); tipPort(info, r.right - o.left, r.top - o.top + 8); setHover(p.lots.length === 1 ? p.lots[0].id : null); };
          el.onmouseleave = () => { hideTip(); setHover(null); };
          el.onclick = (e) => { e.stopPropagation(); if (p.lots.length === 1) choose(p.lots[0].id); else { S.port = p.code; S.sel = null; repaint(); fitTo(list(), 800); say(p.lots.length + ' lô qua ' + p.name); } };
          ends[p.code] = el;
          marks.push(new ml.Marker({ element: el, anchor: 'center', opacityWhenCovered: '0' }).setLngLat(p.c).addTo(map));
        });
        vis.forEach((v) => {
          const s = document.createElement('button'); s.type = 'button'; s.className = 'nms' + (v.sim || v.st === 'crit' ? ' warn' : ''); s.style.setProperty('--c', v.color); s.setAttribute('aria-label', 'Tàu lô ' + v.code + ', vị trí ước tính');
          s.title = 'Lô ' + v.code + ': vị trí ước tính theo lịch, không phải AIS';
          s.innerHTML = '<i class="wave"></i>' + icon('ship', 15);
          s.onclick = (e) => { e.stopPropagation(); choose(v.id); };
          s.onmouseenter = () => { const r = s.getBoundingClientRect(), o = host.getBoundingClientRect(); tipLot(v, r.right - o.left, r.top - o.top + 10); setHover(v.id); };
          s.onmouseleave = () => { hideTip(); setHover(null); };
          ships[v.id] = new ml.Marker({ element: s, opacityWhenCovered: '0' }).setLngLat(v.g.path[0]).addTo(map); marks.push(ships[v.id]);
          if (S.layers.codes) { const t = document.createElement('button'); t.type = 'button'; t.className = 'nmt'; t.style.setProperty('--c', v.color); t.textContent = v.code; t.tabIndex = -1; t.onclick = (e) => { e.stopPropagation(); choose(v.id); }; t.onmouseenter = s.onmouseenter; t.onmouseleave = s.onmouseleave; tags[v.id] = new ml.Marker({ element: t, anchor: 'bottom', offset: [0, -10], opacityWhenCovered: '0' }).setLngLat(at(v.g.path, v.g.cum, .45).p).addTo(map); marks.push(tags[v.id]); }
          if (v.incident || v.sim) { const a = document.createElement('div'); a.className = 'nma'; a.style.setProperty('--c', v.sim ? v.color : ST.crit.color); a.innerHTML = '<i></i><i></i><i></i><em></em>'; a.title = v.incident || ('Mô phỏng: ' + v.sim.label); marks.push(new ml.Marker({ element: a, opacityWhenCovered: '0' }).setLngLat(v.sailing ? at(v.g.path, v.g.cum, v.f).p : v.g.path[0]).addTo(map)); }
        });
      }
      vis.forEach((v) => { const s = ships[v.id]; if (!s) return; const e = s.getElement(); e.hidden = !v.sailing; if (v.sailing) s.setLngLat(at(v.g.path, v.g.cum, v.f).p); if (tags[v.id]) tags[v.id].setLngLat(v.sailing ? at(v.g.path, v.g.cum, Math.min(.94, v.f + .06)).p : at(v.g.path, v.g.cum, .45).p); });
      focusPaint();
    }
    function focusPaint() { // tuyến đang rê hoặc đang chọn sáng lên, tuyến khác mờ đi, cảng liên quan nổi lên
      if (!ready) return;
      const f = S.hover || S.sel, src = map.getSource('routes'); if (!src) return;
      list().forEach((v, i) => map.setFeatureState({ source: 'routes', id: i + 1 }, { hot: v.id === f }));
      map.setPaintProperty('r-line', 'line-opacity', f ? ['case', ['boolean', ['feature-state', 'hot'], false], 1, .28] : .9);
      map.setPaintProperty('r-halo', 'line-opacity', f ? ['case', ['boolean', ['feature-state', 'hot'], false], .55, .08] : .3);
      map.setPaintProperty('r-glow', 'line-opacity', f ? ['case', ['boolean', ['feature-state', 'hot'], false], .3, .05] : .16);
      const lot = f && V.find((v) => v.id === f);
      Object.entries(ends).forEach(([code, el]) => { el.classList.toggle('dim', !!lot && code !== lot.pc && code !== lot.dc); el.classList.toggle('hot', !!lot && (code === lot.pc || code === lot.dc)); el.classList.toggle('sel', !!S.sel && V.some((v) => v.id === S.sel && (v.pc === code || v.dc === code))); });
      Object.entries(ships).forEach(([id, m]) => m.getElement().classList.toggle('dim', !!f && id !== f));
      Object.entries(tags).forEach(([id, m]) => m.getElement().classList.toggle('dim', !!f && id !== f));
      buildTripsAlpha();
    }
    function setHover(id) { if (S.hover === id) return; S.hover = id; host.querySelectorAll('.row[data-lot]').forEach((r) => r.classList.toggle('lit', r.dataset.lot === id)); focusPaint(); }

    // ---------- xung sáng nhịp tim chạy dọc tuyến (deck.gl TripsLayer) ----------
    // Mỗi khung chỉ cắt đoạn ngắn quanh đầu xung (tối đa 28 điểm) thay vì vẽ lại cả tuyến nhiều lần: ít điểm ảnh, ít tính toán.
    // Nhịp theo trạng thái như bản mẫu 3D: nghiêm trọng 1,3 giây, rủi ro 2,4 giây, đang xử lý 4 giây, đúng tiến độ 5,2 giây. Mỗi nhịp hai xung liền nhau.
    let pulseV = [], occ = {};
    function buildTrips(vis) { pulseV = vis.filter((v) => v.beat); occ = {}; clipAt = 0; trips = pulseV.length ? [1] : []; }
    function buildTripsAlpha() { kick(); }
    const alphaOf = (id) => { const f = S.hover || S.sel; return f && f !== id ? 60 : 255; };
    const phase = (id) => { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 997; return h / 997; };
    let clipAt = 0;
    function clip(t) { // trên địa cầu: đánh dấu điểm nào của tuyến đang ở mặt khuất, tính lại tối đa 7 lần mỗi giây khi xoay
      if (S.mode !== '3d' || !map.transform.isLocationOccluded) { occ = {}; return; }
      if (t - clipAt < 150) { camDirty = true; return; } clipAt = t;
      const tr = map.transform, ml = LIB.maplibregl;
      pulseV.forEach((v) => { const p = v.g.path, o = new Uint8Array(p.length); for (let i = 0; i < p.length; i++) o[i] = tr.isLocationOccluded(new ml.LngLat(((p[i][0] + 540) % 360) - 180, p[i][1])) ? 1 : 0; occ[v.id] = o; });
    }
    function seg(v, f0, f1) { // đoạn tuyến từ phần f0 tới f1, kèm mốc thời gian chuẩn hoá (đầu xung = 0, cuối vệt = -1)
      const cum = v.g.cum, L = cum[cum.length - 1], path = v.g.path, o = occ[v.id];
      const a = Math.max(0, f0) * L, b = Math.min(1, f1) * L; if (b <= a) return [];
      let i = 1; while (i < cum.length - 1 && cum[i] < a) i++;
      const lerp = (d) => { let j = Math.max(1, i); while (j < cum.length - 1 && cum[j] < d) j++; const k = cum[j] > cum[j - 1] ? (d - cum[j - 1]) / (cum[j] - cum[j - 1]) : 0; return { p: [path[j - 1][0] + (path[j][0] - path[j - 1][0]) * k, path[j - 1][1] + (path[j][1] - path[j - 1][1]) * k], j }; };
      const pts = [lerp(a)]; for (let j = i; j < cum.length - 1 && cum[j] < b; j++) pts.push({ p: path[j], j }); pts.push(lerp(b));
      const step = Math.max(1, Math.ceil(pts.length / 28)), out = [], span = (f1 - f0) * L || 1; let cur = null;
      pts.forEach((q, n) => { if (n % step && n !== pts.length - 1) return; if (o && o[Math.min(o.length - 1, q.j)]) { cur = null; return; } if (!cur) out.push(cur = { path: [], ts: [] }); cur.path.push(q.p); const d = n === 0 ? a : n === pts.length - 1 ? b : cum[q.j]; cur.ts.push((d - b) / span); });
      return out.filter((r) => r.path.length > 1);
    }
    function pulses(sec) {
      const glow = [], core = [];
      pulseV.forEach((v) => {
        const P = v.beat, C = (v.st === 'crit' ? Math.min(6.4, 2.6 + v.g.nm / 1500) : 2.6 + v.g.nm / 1500), tail = Math.min(.2, 420 / v.g.nm + .05), ph = phase(v.id) * P;
        const c = rgb(v.color), white = c.map((x) => Math.round(x + (255 - x) * .72)), al = alphaOf(v.id);
        const last = Math.floor((sec - ph) / P);
        for (let n = last; n > last - Math.ceil(C * 1.25 / P) - 1; n--) {
          [0, .34].forEach((lag, j) => {
            const f = (sec - ph - n * P - lag) / C; if (f < 0 || f - tail * (j ? .6 : 1) > 1) return;
            seg(v, f - tail * (j ? .6 : 1), f).forEach((r) => { if (!j) glow.push({ path: r.path, ts: r.ts, c: [...c, al * .28], w: 9 }); core.push({ path: r.path, ts: r.ts, c: [...white, al * (j ? .9 : 1)], w: j ? 2.4 : 3.8 }); });
          });
        }
      });
      const base = { getPath: (d) => d.path, getTimestamps: (d) => d.ts, getColor: (d) => d.c, getWidth: (d) => d.w, widthUnits: 'pixels', capRounded: true, jointRounded: true, fadeTrail: true, trailLength: 1, currentTime: 0, parameters: { depthCompare: 'always', cullMode: 'none' } };
      return (quality < 1 ? [] : [new LIB.TripsLayer(Object.assign({ id: 'pulse-glow', data: glow }, base))]).concat([new LIB.TripsLayer(Object.assign({ id: 'pulse-core', data: core }, base))]);
    }
    let drawnAt = 0;
    function frame(t) {
      raf = 0; if (!alive || !ready || !visible || document.visibilityState !== 'visible') return;
      const dt = t - (frame.last || t); frame.last = t;
      if (dt > 0 && dt < 500) { ft.push(dt); if (ft.length > 90) ft.shift(); if (ft.length === 90 && quality === 1) { const avg = ft.reduce((a, b) => a + b, 0) / ft.length; if (avg > 34) { quality = .6; S.quality = 'nhẹ'; map.setPixelRatio(1); overlay.setProps({ useDevicePixels: 1 }); console.info('[Nhịp] bản đồ chuyển sang chế độ nhẹ, trung bình ' + Math.round(avg) + ' ms mỗi khung'); } } }
      if (camDirty) { camDirty = false; if (S.mode === '3d') { sky(); clip(t); } declutter(); }
      if (S.motion && !CALM() && trips.length && !S.flat) {
        if (quality === 1 || t - drawnAt > 40) { drawnAt = t; overlay.setProps({ layers: pulses(t / 1000) }); } // máy yếu: tối đa 25 khung mỗi giây cho xung sáng
        raf = requestAnimationFrame(frame);
      } else { overlay.setProps({ layers: [] }); if (camDirty) raf = requestAnimationFrame(frame); }
    }
    function kick() { if (!raf && alive && ready && visible) raf = requestAnimationFrame(frame); }

    // ---------- bầu trời, khí quyển, bóng khối cầu (bản mẫu 3D), chỉ vẽ lại khi camera đổi ----------
    const STARS = Array.from({ length: 240 }, (_, i) => { const r = (n) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5; return x - Math.floor(x); }; return [r(1), r(2), r(3) * 1.1 + .3, r(4) * .55 + .12]; });
    function sky() {
      const a = $('.nm-sky'), b = $('.nm-shade'), w = host.clientWidth, h = host.clientHeight, dpr = Math.min(2, devicePixelRatio || 1) * quality;
      for (const c of [a, b]) if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      const tr = map.transform; let g = a.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      const off = tr.center.lng * 1.6; STARS.forEach(([sx, sy, s, o]) => { g.fillStyle = 'rgba(200,220,255,' + o + ')'; g.beginPath(); g.arc((((sx * w - off) % w) + w) % w, sy * h, s, 0, 7); g.fill(); });
      const R = tr.worldSize / (2 * Math.PI) / Math.cos(tr.center.lat * Math.PI / 180), f = tr.cameraToCenterDistance, d = f + R, rad = f * R / Math.sqrt(d * d - R * R), x = tr.centerPoint.x, y = tr.centerPoint.y;
      if (!isFinite(rad)) return;
      let gr = g.createRadialGradient(x, y, rad * .96, x, y, rad * 1.22); gr.addColorStop(0, 'rgba(96,160,255,.62)'); gr.addColorStop(.18, 'rgba(60,120,235,.30)'); gr.addColorStop(.5, 'rgba(40,86,190,.10)'); gr.addColorStop(1, 'rgba(20,50,120,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad * 1.22, 0, 7); g.fill();
      g = b.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.save(); g.beginPath(); g.arc(x, y, rad, 0, 7); g.clip();
      gr = g.createRadialGradient(x - rad * .3, y - rad * .38, rad * .25, x, y, rad); gr.addColorStop(0, 'rgba(120,170,255,.07)'); gr.addColorStop(.6, 'rgba(6,11,24,0)'); gr.addColorStop(.92, 'rgba(6,11,24,.42)'); gr.addColorStop(1, 'rgba(70,130,235,.38)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); g.restore();
    }
    // nhãn HTML không được chui dưới bảng lô, thanh công cụ, thanh thời gian
    let decAt = 0;
    function declutter() {
      const t = performance.now(); if (t - decAt < 160) { setTimeout(() => { camDirty = true; kick(); }, 170); return; } decAt = t;
      const R = ['.nm-pane', '.nm-tools', '.nm-dock .play', '.nm-legend'].map((s) => $(s)).filter((e) => e && e.offsetParent && getComputedStyle(e).visibility !== 'hidden').map((e) => e.getBoundingClientRect());
      marks.forEach((m) => { const e = m.getElement(); if (!e.getBoundingClientRect) return; const b = e.getBoundingClientRect(); const u = R.some((q) => b.left < q.right + 4 && b.right > q.left - 4 && b.top < q.bottom + 4 && b.bottom > q.top - 4); if (e.classList.contains('under') !== u) e.classList.toggle('under', u); });
      // nhãn mã lô: thử vài vị trí dọc tuyến, chỗ nào không đè nhãn cảng hay nhãn khác thì đặt
      edges();
      const taken = Object.values(ends).map((e) => (e.querySelector('span') || e).getBoundingClientRect()).concat(R, [...host.querySelectorAll('.nme')].map((e) => e.getBoundingClientRect()));
      const o = host.getBoundingClientRect();
      Object.entries(tags).forEach(([id, m]) => {
        const v = V.find((x) => x.id === id); if (!v) return; const e = m.getElement(); let ok = false;
        const tries = v.sailing ? [v.f + .06, v.f + .14, v.f - .1, .5] : [.45, .32, .58, .22, .7, .82];
        for (const f of tries) { if (f <= .02 || f >= .98) continue; const p = at(v.g.path, v.g.cum, f).p, q = map.project(p), w = e.offsetWidth || 70, h = e.offsetHeight || 22; const r = { left: o.left + q.x - w / 2, right: o.left + q.x + w / 2, top: o.top + q.y - h - 10, bottom: o.top + q.y - 10 };
          if (q.x < 0 || q.y < 0 || q.x > o.width || q.y > o.height) continue;
          if (!taken.some((t) => r.left < t.right + 3 && r.right > t.left - 3 && r.top < t.bottom + 3 && r.bottom > t.top - 3)) { m.setLngLat(p); taken.push(r); ok = true; break; } }
        e.classList.toggle('under', !ok);
      });
    }
    function edges() { // cảng nằm ngoài khung nhìn (bản 2D): hiện nhãn ở mép, bấm để bay tới
      const box = $('.nm-edges'); if (S.mode === '3d' || !map) { box.innerHTML = ''; return; }
      const W = host.clientWidth, Hh = host.clientHeight, P = pad(), out = [];
      Object.entries(ends).forEach(([code, el]) => { const m = marks.find((x) => x.getElement() === el); if (!m) return; const ll = m.getLngLat(); const q = map.project(ll); if (q.x >= 0 && q.x <= W && q.y >= 0 && q.y <= Hh) return;
        const x = Math.max(P.left, Math.min(W - P.right - 130, q.x)), y = Math.max(P.top + 10, Math.min(Hh - P.bottom - 20, q.y)), lot = V.find((v) => v.pc === code || v.dc === code);
        out.push('<button class="nme glass" data-edge="' + esc(code) + '" style="left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px;--c:' + (lot ? lot.color : '#4fe5e2') + '"><i></i>' + esc((lot && lot.pc === code ? lot.polName : lot ? lot.podName : code)) + icon('open', 13) + '</button>'); });
      const html = out.join(''); if (box._h !== html) { box.innerHTML = html; box._h = html; }
    }

    function applyMode(fly) {
      if (!map) return;
      const g = S.mode === '3d';
      try { map.setProjection({ type: g ? 'globe' : 'mercator' }); } catch (e) { console.warn('[Nhịp] không đổi được kiểu chiếu', e.message); }
      map.setPaintProperty('bg', 'background-color', g ? '#0c1c3e' : '#041223');
      ['relief'].forEach((l) => map.setLayoutProperty(l, 'visibility', g ? 'none' : 'visible'));
      ['shelf3', 'shelf1', 'land', 'coast'].forEach((l) => map.setLayoutProperty(l, 'visibility', g ? 'visible' : 'none'));
      host.classList.toggle('globe', g);
      if (!g) { const a = $('.nm-sky').getContext('2d'); a.clearRect(0, 0, 9999, 9999); $('.nm-shade').getContext('2d').clearRect(0, 0, 9999, 9999); }
      paintTools(); lastSig = ''; sync(true); camDirty = true; kick();
      if (fly) { S.sel ? fitTo(V.filter((v) => v.id === S.sel), 900) : home(900); }
    }
    function applyLayers() {
      if (!ready) return;
      const vis = (on) => (on ? 'visible' : 'none');
      map.setLayoutProperty('grat', 'visibility', vis(S.layers.grid || S.mode === '3d'));
      map.setLayoutProperty('borders', 'visibility', vis(S.layers.borders));
      LABEL_IDS.country.forEach((l) => map.setLayoutProperty(l, 'visibility', vis(S.layers.country)));
      LABEL_IDS.city.forEach((l) => map.setLayoutProperty(l, 'visibility', vis(S.layers.labels)));
      paintMarkers._k = ''; paintMarkers(list());
    }

    // ---------- bản đồ phẳng dự phòng khi máy không có WebGL (ECharts, như bản mẫu 3D) ----------
    function toFlat(msg) {
      S.flat = true; host.classList.add('isflat'); stateEl.hidden = true; if (msg) say(msg);
      const el = $('.nm-flat'); el.hidden = false;
      const go = () => {
        if (!LIB || !LIB.echarts) return;
        const ec = LIB.echarts; if (!ec.getMap('nhipflat')) ec.registerMap('nhipflat', GEO.landFlat);
        if (!chart) { chart = ec.init(el, null, { renderer: 'canvas' }); chart.on('click', { seriesType: 'lines' }, (e) => choose(e.data.id)); chart.on('mousemove', { seriesType: 'lines' }, (e) => { const v = V.find((x) => x.id === e.data.id); if (v) tipLot(v, e.event.offsetX, e.event.offsetY); }); chart.on('mouseout', hideTip); }
        const vis = list(), fl = (c) => c.map(([x, y]) => [x < -30 ? x + 360 : x, y]);
        chart.setOption({ backgroundColor: 'transparent', geo: { map: 'nhipflat', roam: true, silent: true, boundingCoords: [[-24, 68], [262, -46]], itemStyle: { areaColor: '#1c2f59', borderColor: '#5f8bd0', borderWidth: .7 } },
          series: vis.map((v) => ({ id: 'f-' + v.id, type: 'lines', coordinateSystem: 'geo', polyline: true, data: [{ id: v.id, coords: fl(v.g.path) }], lineStyle: { color: v.color, width: 2.6, type: [7, 4], shadowBlur: 12, shadowColor: v.color }, effect: { show: S.motion && !CALM() && v.beat > 0, period: 2.6 + v.g.nm / 1500, trailLength: .35, symbol: 'circle', symbolSize: 5, color: '#fff' } })).concat([
            { id: 'ports', type: 'effectScatter', coordinateSystem: 'geo', silent: true, symbolSize: 8, rippleEffect: { scale: 2.6, period: 5, brushType: 'stroke' }, itemStyle: { color: '#fff' }, label: { show: true, formatter: (p) => p.name, color: '#fff', fontWeight: 600, fontSize: 12, textBorderColor: '#0a1430', textBorderWidth: 3, position: 'right' }, data: [...new Map(vis.flatMap((v) => [[v.polName, fl([v.g.path[0]])[0]], [v.podName, fl([v.g.path[v.g.path.length - 1]])[0]]])).entries()].map(([n, c]) => ({ name: n, value: c })) },
            { id: 'seas', type: 'scatter', coordinateSystem: 'geo', silent: true, symbolSize: .1, label: { show: true, formatter: (p) => p.name, color: '#8ea6d2', fontSize: 11 }, data: SEAS.slice(0, 6).map(([n, x, y]) => ({ name: n, value: [x < -30 ? x + 360 : x, y] })) }]) }, { replaceMerge: ['series'] });
      };
      if (LIB) go(); else load().then(go).catch(() => { el.innerHTML = '<div class="empty">Không tải được bản đồ. Danh sách lô vẫn dùng được.</div>'; });
    }

    // ---------- điều khiển ----------
    function choose(id) { if (S.compact) { if (opts.onOpen) opts.onOpen(id); return; } select(id); }
    function select(id, quiet) {
      if (S.tour >= 0 && !quiet) endTour();
      S.sel = id; hideTip(); if (id && !list().some((v) => v.id === id)) { S.filter = 'all'; S.q = ''; S.port = ''; S.laneF = ''; }
      repaint(); if (id) { S.pane = true; paintTools(); fitTo(V.filter((v) => v.id === id), 1100); } else home(900);
      if (opts.onSelect) opts.onSelect(id);
    }
    function repaint() { paintPane(); paintDock(); paintLegend(); if (S.flat) toFlat(); else sync(); }
    function update(model) {
      if (model && model === M && V.length) return; // dữ liệu chưa đổi: không vẽ lại gì
      M = model || M;
      const prev = new Map(V.map((v) => [v.id, v.g]));
      V = (M.lots || []).filter((l) => l.pts && l.pts.length > 1).map((l) => { let g = prev.get(l.id); const k = l.pts.map((p) => p.lat.toFixed(2) + p.lon.toFixed(2)).join(); if (!g || g.k !== k) { const r = pathOf(l); g = { k, path: r.path, nm: r.nm, cum: measure(r.path) }; } return view(Object.assign({}, l, { _g: g })); });
      if (S.sim && !V.some((v) => v.id === S.sim.id)) S.sim = null;
      if (S.sel && !V.some((v) => v.id === S.sel)) S.sel = null;
      const active = document.activeElement; if (!(active && pane.contains(active) && /INPUT|SELECT/.test(active.tagName))) paintPane();
      paintDock(); paintLegend(); if (S.flat) toFlat(); else sync();
    }
    const revive = () => { V = V.map((v) => view(v)); };
    function setCompact(c) { if (S.compact === !!c && map) { map.resize(); return; } S.compact = !!c; host.classList.toggle('compact', S.compact); paintTools(); paintPane(); paintDock(); if (map) { map.resize(); camDirty = true; home(0); } if (chart) chart.resize(); }
    function show() { visible = true; if (map) { map.resize(); camDirty = true; kick(); } }
    function hide() { visible = false; hideTip(); if (S.playing) togglePlay(); }
    function destroy() { alive = false; if (raf) cancelAnimationFrame(raf); clearInterval(S.playing); clearTimeout(tourTimer); marks.forEach((m) => m.remove()); if (map) map.remove(); if (chart) chart.dispose(); io && io.disconnect(); ro && ro.disconnect(); }
    function togglePlay() { // phát hành trình theo lịch: mỗi nhịp tua thêm 3 giờ, chỉ đổi cách xem
      if (S.playing) { clearInterval(S.playing); S.playing = null; paintDock(); return; }
      const r = range(); if (S.t == null || S.t >= r[1]) S.t = Math.max(r[0], Math.min(...V.map((v) => v.etd || Infinity), now()) - D);
      S.playing = setInterval(() => { S.t = Math.min(S.t + 3 * H, r[1]); if (S.t >= r[1]) { clearInterval(S.playing); S.playing = null; } revive(); paintDock(); sync(); }, 140);
      paintDock();
    }
    // ---------- xem nhanh: dựng các cảnh từ chính các lô hiện có ----------
    function chapters() {
      const vs = V.slice().sort((a, b) => ORDER.indexOf(a.st) - ORDER.indexOf(b.st) || (a.next ? a.next.at : 9e15) - (b.next ? b.next.at : 9e15));
      const live = vs.filter((v) => v.st !== 'done'), pol = new Set(V.map((v) => v.pc)), pod = new Set(V.map((v) => v.dc));
      const ch = [{ sel: null, a: 'Toàn cảnh', b: V.length + ' lô, ' + pol.size + ' cảng đi, ' + pod.size + ' cảng đến', c: (live.length ? live.length + ' lô đang chạy. ' : 'Mọi lô đã xong việc. ') + 'Nét đứt là tuyến dự kiến, nét liền là chặng đã đi theo lịch.' }];
      live.slice(0, 4).forEach((v) => ch.push({ sel: v.id, a: v.code, b: v.polName + ' → ' + v.podName + ' · ' + v.label, c: (v.next ? v.next.label + ' lúc ' + full(v.next.at) + ', còn ' + dur(v.next.at - now()) + '. ' : '') + (v.blocker ? 'Đang chờ ' + v.blocker.code + ' ' + v.blocker.title + ' (' + v.blocker.who + '). ' : '') + (v.incident ? 'Sự cố: ' + v.incident + '.' : v.risks && v.risks[0] ? v.risks[0] + '.' : '') }));
      const far = V.slice().sort((a, b) => b.g.nm - a.g.nm)[0];
      if (far && V.length > 1) ch.push({ sel: far.id, a: 'Tuyến dài nhất', b: far.code + ' · khoảng ' + Math.round(far.g.nm).toLocaleString('vi-VN') + ' hải lý', c: 'ETA ' + full(far.eta) + (far.etaEstimated ? ' (Nhịp ước tính theo tốc độ khai thác).' : ' (hãng tàu báo).') + ' Chọn lô bất kỳ để xem chi tiết.' });
      return ch;
    }
    let tourCh = [];
    function beginTour() { if (!V.length) return say('Chưa có lô để xem nhanh'); tourCh = chapters(); S.pane = false; paintTools(); host.classList.add('touring'); step(0); }
    function step(i) {
      clearTimeout(tourTimer); if (i < 0) i = 0; if (i >= tourCh.length) return endTour(); S.tour = i; const c = tourCh[i];
      const el = $('.nm-tour'); el.hidden = false;
      el.innerHTML = '<div class="between"><span class="eyebrow cyan">' + P2(i + 1) + ' / ' + P2(tourCh.length) + ' · ' + esc(c.a) + '</span><div class="flex">' + (i ? '<button class="ico" data-a="tprev" aria-label="Cảnh trước">' + icon('left') + '</button>' : '') + '<button class="jump" data-a="tnext">' + (i === tourCh.length - 1 ? 'Kết thúc' : 'Tiếp') + ' ' + icon('arrow', 14) + '</button><button class="ico" data-a="tend" aria-label="Dừng xem nhanh">' + icon('x') + '</button></div></div><h2>' + esc(c.b) + '</h2><p>' + esc(c.c) + '</p><div class="meter"><div></div></div>';
      S.sel = c.sel; paintPane(); sync(); c.sel ? fitTo(V.filter((v) => v.id === c.sel), 1350) : home(1350);
      tourTimer = setTimeout(() => step(i + 1), 7000);
    }
    function endTour() { clearTimeout(tourTimer); S.tour = -1; $('.nm-tour').hidden = true; host.classList.remove('touring'); S.pane = true; paintTools(); repaint(); }
    // ---------- mô phỏng sự cố: chạy mô hình của Nhịp trên bản sao, chỉ đổi cách xem trên bản đồ ----------
    function simOpen() {
      const d = $('.nm-sim'), sims = M.sims || {}, keys = Object.keys(sims);
      if (!V.length || !keys.length || !opts.simulate) return say('Chưa có lô để mô phỏng');
      const cur = S.sel || (V.find((v) => v.st !== 'done') || V[0]).id; let kind = keys[0], amount = sims[kind].def;
      const paint = () => {
        const v = V.find((x) => x.id === $('.nm-which').value) || V[0], def = sims[kind]; amount = Math.max(def.unit === 'người' ? 1 : 1, Math.min(def.max, amount));
        let r; try { r = opts.simulate(v.id, kind, amount); } catch (e) { r = { error: e.message }; }
        d._r = r; d._v = v;
        $('.nm-chips').innerHTML = keys.map((k) => '<button class="' + (k === kind ? 'active' : '') + '" data-k="' + k + '">' + esc(sims[k].label) + '</button>').join('');
        const rg = $('.nm-amt'); rg.max = def.max; rg.min = 1; rg.value = amount; rg.disabled = def.max <= 1; $('.nm-amount').textContent = amount + ' ' + def.unit;
        $('.nm-prev').innerHTML = r.error ? '<p class="err">' + esc(r.error) + '</p>' : '<div class="between"><small>ETA hiện tại</small><b>' + full(r.etaBefore) + '</b></div><div class="between"><small>ETA sau mô phỏng</small><b>' + full(r.etaAfter) + '</b></div><div class="between"><small>Điểm rủi ro</small><b>' + r.riskBefore + ' thành ' + r.riskAfter + '</b></div><div class="between"><small>Mốc bị vỡ</small><b style="color:' + (r.broke ? ST.crit.color : ST.ok.color) + '">' + (r.broke ? r.anchors.filter((a) => a.broke).map((a) => a.label).join(', ') : 'không có') + '</b></div>' + (r.acts && r.acts.length ? '<div class="eyebrow">Nên làm</div><ul class="risks">' + r.acts.slice(0, 3).map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + '<p class="small">Chạy trên bản sao dữ liệu, không nhắn ai, không đổi lô thật.</p>';
      };
      d.innerHTML = '<div class="between"><h2>Mô phỏng sự cố</h2><button class="ico" data-s="close" aria-label="Đóng">' + icon('x') + '</button></div><label class="nm-fl">Lô<select class="nm-which">' + V.map((v) => '<option value="' + esc(v.id) + '"' + (v.id === cur ? ' selected' : '') + '>' + esc(v.code + ' · ' + v.polName + ' → ' + v.podName) + '</option>').join('') + '</select></label><div class="nm-chips"></div><label class="nm-fl">Mức độ <b class="nm-amount"></b><input type="range" class="nm-amt"></label><div class="box nm-prev"></div><div class="actions flex"><button class="jump" data-s="real">Mở công cụ sự cố của Nhịp</button><button class="primary" data-s="apply">Xem trên bản đồ</button></div>';
      d.onclick = (e) => { const b = e.target.closest('[data-k],[data-s]'); if (e.target === d) return d.close(); if (!b) return; if (b.dataset.k) { kind = b.dataset.k; amount = sims[kind].def; paint(); return; }
        if (b.dataset.s === 'close') d.close(); if (b.dataset.s === 'real') { d.close(); if (opts.onSimReal) opts.onSimReal($('.nm-which').value); }
        if (b.dataset.s === 'apply' && d._r && !d._r.error) { const r = d._r; S.sim = { id: d._v.id, label: r.label, amount: r.amount, unit: r.unit, etaBefore: r.etaBefore, etaAfter: r.etaAfter, riskBefore: r.riskBefore, riskAfter: r.riskAfter, broke: r.broke }; d.close(); revive(); select(d._v.id); say(d._v.code + ' · mô phỏng ' + r.label.toLowerCase()); } };
      $('.nm-which').onchange = paint; $('.nm-amt').oninput = (e) => { amount = +e.target.value; paint(); };
      paint(); d.showModal();
    }

    // sự kiện giao diện
    host.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || !host.contains(b)) return;
      if (b.dataset.m) { if (S.mode !== b.dataset.m) { S.mode = b.dataset.m; if (opts.onMode) opts.onMode(S.mode); applyMode(true); } return; }
      if (b.dataset.f) { S.filter = b.dataset.f; S.hover = null; repaint(); fitTo(list(), 700); return; }
      if (b.dataset.lot) { select(b.dataset.lot); return; }
      if (b.dataset.edge && map) { const el = ends[b.dataset.edge], m = marks.find((x) => x.getElement() === el); if (m) map.easeTo({ center: m.getLngLat(), zoom: Math.max(map.getZoom(), 3), duration: CALM() ? 0 : 900 }); return; }
      const a = b.dataset.a; if (!a) { if (b.classList.contains('nm-openpane')) { S.pane = true; paintTools(); paintPane(); } return; }
      if (a === 'zin' && map) map.zoomIn({ duration: 300 }); if (a === 'zout' && map) map.zoomOut({ duration: 300 });
      if (a === 'fit') fitTo(list(), 800); if (a === 'home') { S.sel = null; S.filter = 'all'; S.q = ''; S.port = ''; S.laneF = ''; S.t = null; revive(); repaint(); home(900); }
      if (a === 'motion') { S.motion = !S.motion; paintTools(); paintPane(); if (S.flat) toFlat(); else kick(); say(S.motion ? 'Đã bật hiệu ứng' : 'Đã tắt hiệu ứng'); }
      if (a === 'layers') { const l = $('.nm-layers'); l.hidden = !l.hidden; }
      if (a === 'fs') { if (document.fullscreenElement) document.exitFullscreen(); else if (host.requestFullscreen) host.requestFullscreen().catch(() => say('Trình duyệt không cho mở toàn màn hình')); }
      if (a === 'page' && opts.onPage) opts.onPage();
      if (a === 'tour') beginTour(); if (a === 'tnext') step(S.tour + 1); if (a === 'tprev') step(S.tour - 1); if (a === 'tend') endTour();
      if (a === 'sim') simOpen(); if (a === 'unsim') { S.sim = null; revive(); repaint(); say('Đã gỡ mô phỏng'); }
      if (a === 'play') togglePlay(); if (a === 'now') { if (S.playing) togglePlay(); S.t = null; revive(); paintDock(); sync(); }
      if (a === 'back') select(null); if (a === 'hidepane') { S.pane = false; paintTools(); fitTo(list(), 600); }
      if (a === 'locate') fitTo(V.filter((v) => v.id === S.sel), 900); if (a === 'open' && opts.onOpen) opts.onOpen(S.sel);
      if (a === 'clear') { S.filter = 'all'; S.q = ''; S.port = ''; S.laneF = ''; repaint(); }
    });
    host.addEventListener('change', (e) => {
      if (e.target.dataset.l) { S.layers[e.target.dataset.l] = e.target.checked; applyLayers(); return; }
      if (e.target.classList.contains('nm-port')) { S.port = e.target.value; repaint(); fitTo(list(), 700); }
      if (e.target.classList.contains('nm-lane')) { S.laneF = e.target.value; repaint(); fitTo(list(), 700); }
    });
    let qT = 0;
    host.addEventListener('input', (e) => {
      if (e.target.classList.contains('nm-q')) { S.q = e.target.value; clearTimeout(qT); qT = setTimeout(() => { const rows = list(); pane.querySelectorAll('.row[data-lot]').forEach((r) => { r.hidden = !rows.some((v) => v.id === r.dataset.lot); }); sync(); }, 140); }
      if (e.target === slider) { if (S.playing) togglePlay(); const r = range(); S.t = r[0] + (+slider.value) * H; if (Math.abs(S.t - now()) < H) S.t = null; revive(); paintDock(); sync(); }
    });
    host.addEventListener('mouseover', (e) => { const r = e.target.closest && e.target.closest('.row[data-lot]'); if (r) setHover(r.dataset.lot); });
    pane.addEventListener('mouseleave', () => setHover(null));
    host.addEventListener('keydown', (e) => {
      if (S.tour >= 0) { if (e.key === 'Escape') endTour(); else if (e.key === 'ArrowRight') step(S.tour + 1); else if (e.key === 'ArrowLeft') step(S.tour - 1); return; }
      if (e.target.type === 'search' && e.key === 'Escape') { e.target.blur(); return; }
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === 'Escape') { if (!$('.nm-layers').hidden) $('.nm-layers').hidden = true; else if (S.sel) select(null); }
      if (e.key === '/' && !S.compact) { e.preventDefault(); S.pane = true; paintTools(); S.sel = null; paintPane(); const q = $('.nm-q'); if (q) q.focus(); }
      if (e.key === '0') { S.sel = null; repaint(); home(900); }
    });
    // dừng vẽ khi bản đồ khuất hoặc tab ẩn; vẽ lại khi đổi kích thước
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((en) => { const v = en[0] && en[0].isIntersecting; if (v !== visible) { visible = v; if (v) { camDirty = true; kick(); } } }) : null; if (io) io.observe(host);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { frame.last = 0; kick(); } });
    let rz = 0; const ro = 'ResizeObserver' in window ? new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => { if (map) { map.resize(); camDirty = true; kick(); } if (chart) chart.resize(); }, 120); }) : null; if (ro) ro.observe(host);

    setCompact(S.compact); paintLegend(); paintTools();
    if (!hasGL()) { toFlat('Trình duyệt không bật WebGL, Nhịp hiện bản đồ phẳng đơn giản.'); }
    else load().then(() => { if (!alive) return; try { initMap(); } catch (e) { console.warn('[Nhịp] không dựng được bản đồ', e); toFlat('Không dựng được bản đồ WebGL, đã chuyển sang bản đồ phẳng.'); } }).catch((e) => { stateEl.textContent = 'Không tải được bản đồ (' + e.message + '). Danh sách lô vẫn dùng được.'; stateEl.classList.add('err'); });
    return api;
  }
  window.NhipNet = { create, ST, ORDER, COUNTRY };
})();

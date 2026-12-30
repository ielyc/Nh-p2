/* Nhịp 4.0: bản đồ mạng lưới lô hàng (2D phẳng và 3D địa cầu) dùng chung cho Tổng quan và trang Mạng lưới vận chuyển.
   Chỉ vẽ dữ liệu nhận vào. Tuyến là tuyến dự kiến theo lịch tàu; vị trí tàu chỉ là ước tính theo ETD và ETA, không phải AIS.
   API: NhipNet.load() -> Promise; NhipNet.mount(el, { mode, compact, onOpen, onSelect, onPort }) -> { update(lots, opt), setMode, focus, highlight, resize, destroy } */
(function () {
  'use strict';
  const STATUS = {
    ok: ['Đúng tiến độ', '--st-ok'], proc: ['Đang xử lý', '--st-proc'], risk: ['Có rủi ro', '--st-risk'], crit: ['Nghiêm trọng', '--st-crit'], done: ['Đã xong', '--st-done']
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduceMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGL = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } };
  const color = (st) => { const v = getComputedStyle(document.documentElement).getPropertyValue(STATUS[st] ? STATUS[st][1] : '--st-ok').trim(); return v || '#3ecf9a'; };

  // tải thư viện bản đồ một lần, chỉ khi có bản đồ trên trang
  let loading = null;
  function load() {
    if (window.maplibregl) return Promise.resolve(true);
    if (loading) return loading;
    loading = new Promise((res) => {
      if (!document.querySelector('link[data-nhipmap]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/vendor/maplibre/maplibre-gl.css'; l.dataset.nhipmap = '1'; document.head.appendChild(l); }
      const s = document.createElement('script'); s.src = '/vendor/maplibre/maplibre-gl.js'; s.async = true;
      s.onload = () => res(!!window.maplibregl);
      s.onerror = () => { console.warn('[Nhịp] không tải được thư viện bản đồ'); loading = null; res(false); };
      document.head.appendChild(s);
    });
    return loading;
  }

  // nối kinh độ liên tục để tuyến qua kinh tuyến 180 không vòng ngược quả đất, rồi chia nhỏ để đường cong mượt trên địa cầu
  function line(pts) {
    let prev = null; const ll = pts.map((p) => { let lon = p.lon; if (prev != null) { while (lon - prev > 180) lon -= 360; while (lon - prev < -180) lon += 360; } prev = lon; return [lon, p.lat]; });
    const out = [];
    for (let i = 0; i < ll.length; i++) {
      if (i) { const a = ll[i - 1], b = ll[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = 1; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
      out.push(ll[i]);
    }
    return out;
  }
  const near = (lon, ref) => { while (lon - ref > 180) lon -= 360; while (lon - ref < -180) lon += 360; return lon; };

  function tipHtml(l) {
    const st = STATUS[l.status] || STATUS.ok;
    const row = (k, v) => v ? '<div><span>' + k + '</span><b>' + v + '</b></div>' : '';
    return '<div class="nt-h"><b class="code">' + esc(l.code) + '</b><span class="nt-st" style="--c:' + color(l.status) + '">' + st[0] + '</span></div>' +
      '<div class="nt-r">' + esc(l.polName) + ' → ' + esc(l.podName) + '</div>' +
      '<div class="nt-g">' + row('Tiến độ việc', l.progress ? l.progress.done + '/' + l.progress.total + ' việc xong' : '') +
      row('Mốc kế tiếp', l.next ? esc(l.next.label) + ' <time>' + esc(l.next.when) + '</time>' : 'không còn mốc') +
      row('Còn lại', l.next ? esc(l.next.left) : '') +
      row('Đang chặn', l.block ? esc(l.block) : '') +
      row('Phụ trách', l.pic ? esc(l.pic) : '') +
      row('Hải trình', esc(l.stage) + (l.eta ? ', ETA <time>' + esc(l.eta) + '</time>' + (l.etaEstimated ? ' (ước tính)' : ' (hãng tàu báo)') : '')) +
      (l.incident ? row('Sự cố', esc(l.incident)) : '') + '</div>' +
      '<div class="nt-f">Bấm để mở hồ sơ lô</div>';
  }

  // bản vẽ dự phòng khi trình duyệt không có WebGL: sơ đồ phẳng bằng SVG, vẫn hover và bấm được
  function svgFallback(el, lots, cb) {
    const W = 1000, H = 500, X = (lon) => (lon + 180) / 360 * W, Y = (lat) => (90 - lat) / 180 * H;
    let g = ''; for (let lon = -150; lon <= 150; lon += 30) g += '<line x1="' + X(lon) + '" y1="0" x2="' + X(lon) + '" y2="' + H + '"/>'; for (let lat = -60; lat <= 60; lat += 30) g += '<line x1="0" y1="' + Y(lat) + '" x2="' + W + '" y2="' + Y(lat) + '"/>';
    const routes = lots.map((l) => { const ll = line(l.pts).map(([lon, lat]) => X(((lon + 540) % 360) - 180).toFixed(1) + ',' + Y(lat).toFixed(1)); return '<g class="nf-r" data-id="' + esc(l.id) + '" tabindex="0" role="button" aria-label="Lô ' + esc(l.code) + '"><polyline points="' + ll.join(' ') + '" style="stroke:' + color(l.status) + '"/><circle cx="' + X(l.pts[0].lon) + '" cy="' + Y(l.pts[0].lat) + '" r="5"/><circle cx="' + X(l.pts[l.pts.length - 1].lon) + '" cy="' + Y(l.pts[l.pts.length - 1].lat) + '" r="5"/></g>'; }).join('');
    el.innerHTML = '<svg class="nf" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet"><g class="nf-g">' + g + '</g>' + routes + '</svg><p class="nf-note">Trình duyệt không bật WebGL nên Nhịp vẽ sơ đồ đơn giản. Tuyến dự kiến, không phải vị trí tàu thật.</p>';
    el.querySelectorAll('.nf-r').forEach((r) => { const go = () => cb.onOpen && cb.onOpen(r.dataset.id); r.addEventListener('click', go); r.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });
  }

  // nền bản đồ gộp theo mức zoom: tải một tệp z{n}.pack rồi cắt từng ô, mỗi tệp chỉ tải một lần
  const PACKS = {};
  function pack(z) {
    if (!PACKS[z]) PACKS[z] = fetch('/vendor/tiles/z' + z + '.pack').then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then((ab) => { const n = new DataView(ab).getUint32(0, true); return { idx: JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))), ab, base: 4 + n }; }).catch((e) => { delete PACKS[z]; throw e; });
    return PACKS[z];
  }
  let proto = false;
  function addProto() {
    if (proto || !window.maplibregl || !maplibregl.addProtocol) return; proto = true;
    maplibregl.addProtocol('nhiptile', async (p) => {
      const m = /nhiptile:\/\/(\d+)\/(\d+)\/(\d+)/.exec(p.url); if (!m) throw new Error('ô bản đồ sai địa chỉ');
      const k = await pack(m[1]), e = k.idx[m[2] + '/' + m[3]];
      if (!e) throw new Error('thiếu ô ' + m[1] + '/' + m[2] + '/' + m[3]);
      return { data: k.ab.slice(k.base + e[0], k.base + e[0] + e[1]) };
    });
  }
  function mount(el, opt) {
    opt = opt || {};
    let mode = opt.mode === '3d' ? '3d' : '2d', lots = [], map = null, ready = false, raf = 0, step = 0, last = 0, hoverId = null, alive = true, fitted = false, markers = [];
    el.classList.add('nmap');
    el.innerHTML = '<div class="nmap-c" role="application" aria-label="Bản đồ mạng lưới lô hàng. Dùng danh sách lô bên cạnh để chọn bằng bàn phím."></div><div class="nmap-tip" hidden></div><div class="nmap-state">Đang tải bản đồ</div>';
    const box = el.querySelector('.nmap-c'), tip = el.querySelector('.nmap-tip'), state = el.querySelector('.nmap-state');
    const api = { update, setMode, focus, highlight, resize: () => map && map.resize(), destroy, get mode() { return mode; } };

    function fc() {
      const routes = { type: 'FeatureCollection', features: lots.map((l, i) => ({ type: 'Feature', id: i + 1, properties: { id: l.id, color: color(l.status), st: l.status, sel: l.id === opt.selected ? 1 : 0 }, geometry: { type: 'LineString', coordinates: line(l.pts) } })) };
      const done = { type: 'FeatureCollection', features: lots.filter((l) => l.sailed > 0).map((l) => { const c = line(l.pts), n = Math.max(2, Math.round(c.length * Math.min(1, l.sailed))); return { type: 'Feature', properties: { color: color(l.status) }, geometry: { type: 'LineString', coordinates: c.slice(0, n) } }; }) };
      return { routes, done };
    }
    function paintMarkers() {
      markers.forEach((m) => m.remove()); markers = [];
      if (!map) return;
      const ports = {};
      lots.forEach((l) => { [[l.pts[0], 'pol'], [l.pts[l.pts.length - 1], 'pod']].forEach(([p, k]) => { const key = p.code || p.name; (ports[key] = ports[key] || { p, lots: [], k }).lots.push(l); }); });
      Object.values(ports).forEach(({ p, lots: ls }) => {
        const d = document.createElement('button'); d.type = 'button'; d.className = 'nport' + (opt.compact ? ' sm' : ''); d.setAttribute('aria-label', 'Cảng ' + p.name + ', ' + ls.length + ' lô');
        d.innerHTML = '<i></i><span>' + esc(p.short || p.name) + '</span>';
        d.addEventListener('click', (e) => { e.stopPropagation(); if (opt.onPort) opt.onPort(p, ls); else if (ls.length === 1 && opt.onOpen) opt.onOpen(ls[0].id); });
        markers.push(new maplibregl.Marker({ element: d, anchor: 'left', offset: [-6, 0] }).setLngLat([near(p.lon, 105), p.lat]).addTo(map));
      });
      lots.forEach((l) => {
        if (l.pos) { // chỉ hiện khi lô đang trên biển theo lịch; ghi rõ là ước tính
          const d = document.createElement('div'); d.className = 'nves'; d.style.setProperty('--c', color(l.status)); d.title = 'Lô ' + l.code + ': vị trí ước tính theo ETD và ETA, không phải AIS';
          markers.push(new maplibregl.Marker({ element: d }).setLngLat([near(l.pos.lon, 105), l.pos.lat]).addTo(map));
        }
        if (l.incident && l.incAt) { // vòng cảnh báo chỉ cho sự cố thật đang mở
          const d = document.createElement('div'); d.className = 'ninc'; d.title = 'Sự cố đang mở: ' + l.incident;
          markers.push(new maplibregl.Marker({ element: d }).setLngLat([near(l.incAt.lon, 105), l.incAt.lat]).addTo(map));
        }
      });
    }
    function fit() {
      if (!map || !lots.length) return;
      let w = 999, e = -999, s = 90, n = -90; lots.forEach((l) => line(l.pts).forEach(([lon, lat]) => { lon = near(lon, 105); w = Math.min(w, lon); e = Math.max(e, lon); s = Math.min(s, lat); n = Math.max(n, lat); }));
      try { map.fitBounds([[w, s], [e, n]], { padding: opt.compact ? 36 : 70, duration: fitted ? 600 : 0, maxZoom: 4 }); } catch (x) { /* khung quá hẹp */ }
      fitted = true;
    }
    function update(next, o) {
      lots = (next || []).filter((l) => l.pts && l.pts.length > 1);
      if (o) Object.assign(opt, o);
      if (!ready) return;
      const d = fc(); map.getSource('routes').setData(d.routes); map.getSource('done').setData(d.done);
      paintMarkers(); if (!fitted || (o && o.refit)) fit();
      state.hidden = !!lots.length; if (!lots.length) state.textContent = 'Không có lô nào khớp bộ lọc';
    }
    function setMode(m) {
      mode = m === '3d' ? '3d' : '2d';
      if (map && ready) { try { map.setProjection({ type: mode === '3d' ? 'globe' : 'mercator' }); } catch (e) { console.warn('[Nhịp] không đổi được kiểu chiếu', e && e.message); } el.classList.toggle('globe', mode === '3d'); if (mode === '3d') map.easeTo({ center: [100, 18], zoom: Math.max(map.getZoom(), opt.compact ? 1.5 : 1.9), duration: reduceMotion() ? 0 : 600 }); else { fitted = false; fit(); } }
    }
    function focus(id) { const l = lots.find((x) => x.id === id); if (!l || !map) return; const c = line(l.pts); let w = 999, e = -999, s = 90, n = -90; c.forEach(([lon, lat]) => { lon = near(lon, 105); w = Math.min(w, lon); e = Math.max(e, lon); s = Math.min(s, lat); n = Math.max(n, lat); }); map.fitBounds([[w, s], [e, n]], { padding: 80, duration: reduceMotion() ? 0 : 700, maxZoom: 4.5 }); }
    function highlight(id) {
      if (!map || !ready) return;
      lots.forEach((l, i) => map.setFeatureState({ source: 'routes', id: i + 1 }, { hover: l.id === id }));
      hoverId = id;
    }
    function tick(t) {
      raf = 0; if (!alive || !ready) return;
      if (document.visibilityState === 'visible' && !reduceMotion() && t - last > 70) {
        last = t; step = (step + 1) % DASH.length;
        try { map.setPaintProperty('flow', 'line-dasharray', DASH[step]); } catch (e) { /* lớp chưa có */ }
      }
      raf = requestAnimationFrame(tick);
    }
    const DASH = [[0, 4, 3], [0.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, 0.5], [3, 4, 0], [0, 0.5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5], [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, 0.5]];
    function destroy() { alive = false; if (raf) cancelAnimationFrame(raf); markers.forEach((m) => m.remove()); if (map) map.remove(); map = null; if (io) io.disconnect(); }
    let io = null;

    if (!hasGL()) { state.hidden = true; return Object.assign(api, { update: (n) => { lots = (n || []).filter((l) => l.pts && l.pts.length > 1); svgFallback(box, lots, opt); } }); }

    load().then((ok) => {
      if (!alive) return;
      if (!ok) { state.textContent = 'Không tải được thư viện bản đồ. Danh sách lô bên cạnh vẫn dùng được.'; state.classList.add('err'); return; }
      addProto();
      try {
        map = new maplibregl.Map({
          container: box, attributionControl: false, renderWorldCopies: true, minZoom: 0.6, maxZoom: 6, center: [105, 15], zoom: 1.3, dragRotate: false, pitchWithRotate: false, cooperativeGestures: !!opt.compact,
          style: { version: 8, projection: { type: mode === '3d' ? 'globe' : 'mercator' }, sources: { base: { type: 'raster', tiles: ['nhiptile://{z}/{x}/{y}'], tileSize: 256, maxzoom: 4 } }, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#061428' } }, { id: 'base', type: 'raster', source: 'base', paint: { 'raster-fade-duration': 0, 'raster-saturation': -0.25, 'raster-opacity': 0.92 } }] }
        });
      } catch (e) { console.warn('[Nhịp] không dựng được bản đồ', e && e.message); state.hidden = true; svgFallback(box, lots, opt); return; }
      el.classList.toggle('globe', mode === '3d'); el.__nmap = map;
      map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: 'Nền: Natural Earth · MapLibre' }), 'bottom-right');
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      map.on('error', (e) => console.warn('[Nhịp] bản đồ báo lỗi', e && e.error && e.error.message));
      map.on('load', () => {
        if (!alive) return;
        map.addSource('routes', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        map.addSource('done', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        map.addLayer({ id: 'casing', type: 'line', source: 'routes', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#020a16', 'line-width': ['case', ['boolean', ['feature-state', 'hover'], false], 9, 6], 'line-opacity': 0.55 } });
        map.addLayer({ id: 'plan', type: 'line', source: 'routes', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': ['case', ['boolean', ['feature-state', 'hover'], false], 4, 2.2], 'line-opacity': ['case', ['==', ['get', 'st'], 'done'], 0.5, 0.8], 'line-dasharray': [2, 1.6] } });
        map.addLayer({ id: 'flow', type: 'line', source: 'routes', filter: ['!=', ['get', 'st'], 'done'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 1.6, 'line-opacity': 0.5, 'line-dasharray': DASH[0] } });
        map.addLayer({ id: 'done', type: 'line', source: 'done', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 3.4 } });
        map.addLayer({ id: 'hit', type: 'line', source: 'routes', paint: { 'line-color': '#000', 'line-width': 18, 'line-opacity': 0.001 } });
        ready = true; state.hidden = true;
        update(lots);
        map.on('mousemove', 'hit', (e) => {
          const f = e.features && e.features[0]; if (!f) return; const l = lots.find((x) => x.id === f.properties.id); if (!l) return;
          map.getCanvas().style.cursor = 'pointer'; if (hoverId !== l.id) { highlight(l.id); if (opt.onHover) opt.onHover(l.id); }
          tip.innerHTML = tipHtml(l); tip.hidden = false;
          const r = el.getBoundingClientRect(), x = e.point.x, y = e.point.y, tw = tip.offsetWidth, th = tip.offsetHeight;
          tip.style.left = Math.min(r.width - tw - 8, Math.max(8, x + 16)) + 'px'; tip.style.top = Math.min(r.height - th - 8, Math.max(8, y - th / 2)) + 'px';
        });
        map.on('mouseleave', 'hit', () => { map.getCanvas().style.cursor = ''; tip.hidden = true; highlight(null); if (opt.onHover) opt.onHover(null); });
        map.on('click', 'hit', (e) => { const f = e.features && e.features[0]; if (f && opt.onOpen) opt.onOpen(f.properties.id); });
        raf = requestAnimationFrame(tick);
      });
      // dừng hoạt ảnh khi bản đồ khuất khỏi màn hình
      if ('IntersectionObserver' in window) { io = new IntersectionObserver((en) => { const vis = en[0] && en[0].isIntersecting; if (!vis && raf) { cancelAnimationFrame(raf); raf = 0; } else if (vis && !raf && ready) raf = requestAnimationFrame(tick); }); io.observe(el); }
    });
    return api;
  }

  window.NhipNet = { load, mount, STATUS, color };
})();

// Mô hình 3D minh hoạ hành trình của một lô: depot, kho khách, bãi cảng, cầu tàu và tàu.
// Container của lô đứng ở đúng chặng theo tiến độ việc. Cần THREE (vendor/three.min.js) đã tải trước.
(function () {
  var T = window.THREE;
  var STAGES = ['Depot lấy cont rỗng', 'Kho khách đóng hàng', 'Bãi cảng chờ xếp', 'Trên tàu'];
  var ZX = [-34, -13, 8, 31];
  function mount(el, o) {
    o = o || {};
    var dark = !!o.dark, reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var C = dark ? { bg: 0x0b1324, ground: 0x1c2a4a, road: 0x26365a, line: 0x3b4d75, sea: 0x0f3a5a, depot: 0x46546f, ware: 0x34466e, roof: 0x7d1d2c, crane: 0xc9a227, hull: 0x7d1d2c, deck: 0x22396a, edge: 0x0b1324, label: '#e7ecf5' }
      : { bg: 0xeef1f6, ground: 0xdfe5ee, road: 0xc5cdd9, line: 0xffffff, sea: 0x6fa8cf, depot: 0x9aa5b8, ware: 0xcfd6e2, roof: 0x7d1d2c, crane: 0xd9a21b, hull: 0x7d1d2c, deck: 0x22396a, edge: 0x2b3447, label: '#14213d' };
    var W = el.clientWidth || 800, Hh = Math.max(360, Math.min(560, Math.round(W * 0.56)));
    el.style.position = 'relative'; el.style.height = Hh + 'px';
    var renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true }); } catch (e) { el.innerHTML = '<div class="empty">Trình duyệt này không hỗ trợ WebGL nên chưa hiện được mô hình 3D.</div>'; return { destroy: function () {}, resize: function () {} }; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(W, Hh); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.domElement.setAttribute('aria-label', 'Mô hình 3D lô ' + (o.code || '')); renderer.domElement.setAttribute('role', 'img');
    el.appendChild(renderer.domElement);
    var scene = new T.Scene(); scene.background = new T.Color(C.bg); scene.fog = new T.Fog(C.bg, 70, 150);
    var cam = new T.PerspectiveCamera(42, W / Hh, 0.5, 400);
    scene.add(new T.HemisphereLight(dark ? 0x8fb0ff : 0xffffff, dark ? 0x101a30 : 0x9aa6b8, dark ? 1.05 : 0.9));
    var sun = new T.DirectionalLight(0xffffff, dark ? 1.1 : 1.3); sun.position.set(-30, 50, 30); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    var sc = sun.shadow.camera; sc.left = -60; sc.right = 60; sc.top = 40; sc.bottom = -40; sc.far = 160; scene.add(sun);
    var mats = {};
    function mat(c, extra) { var k = c + JSON.stringify(extra || {}); if (!mats[k]) mats[k] = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, metalness: 0.08 }, extra || {})); return mats[k]; }
    function box(w, h, d, c, x, y, z, edges, extra) { var g = new T.BoxGeometry(w, h, d), m = new T.Mesh(g, mat(c, extra)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (edges) { var l = new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({ color: C.edge, transparent: true, opacity: dark ? 0.55 : 0.35 })); m.add(l); } scene.add(m); return m; }
    // nền, đường, biển
    var ground = new T.Mesh(new T.PlaneGeometry(90, 50), mat(C.ground)); ground.rotation.x = -Math.PI / 2; ground.position.set(-12, 0, 0); ground.receiveShadow = true; scene.add(ground);
    var road = new T.Mesh(new T.PlaneGeometry(64, 4), mat(C.road)); road.rotation.x = -Math.PI / 2; road.position.set(-12, 0.02, 9); road.receiveShadow = true; scene.add(road);
    for (var i = -42; i < 18; i += 4) { var dsh = new T.Mesh(new T.PlaneGeometry(1.8, 0.18), new T.MeshBasicMaterial({ color: C.line })); dsh.rotation.x = -Math.PI / 2; dsh.position.set(i, 0.03, 9); scene.add(dsh); }
    var seaG = new T.PlaneGeometry(60, 70, 36, 30), sea = new T.Mesh(seaG, new T.MeshStandardMaterial({ color: C.sea, roughness: 0.35, metalness: 0.15, flatShading: true }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(52, -0.4, 0); sea.receiveShadow = true; scene.add(sea);
    var quay = box(4, 1.2, 46, dark ? 0x2a3858 : 0xb8c2d1, 21, 0.6, 0, false);
    var base = seaG.attributes.position.array.slice();
    // depot: cont rỗng xếp tầng
    var DEPOT = [0x46546f, 0x5a6a88, 0x3b4d75, 0x6b7a96];
    for (var a = 0; a < 3; a++) for (var b = 0; b < 2; b++) for (var c2 = 0; c2 < 1 + ((a + b) % 3); c2++) box(6, 1.3, 1.3, DEPOT[(a + b + c2) % 4], ZX[0] - 4 + a * 0.2, 0.65 + c2 * 1.32, -6 + b * 1.45 + a * 3.2, true);
    // kho khách
    box(11, 5, 8, C.ware, ZX[1], 2.5, -3.5, true); box(11.6, 0.5, 8.6, C.roof, ZX[1], 5.25, -3.5, false); box(3, 3.2, 0.2, dark ? 0x101a30 : 0x7c8798, ZX[1] + 2.5, 1.6, 0.6, false);
    // bãi cảng
    var YARD = [0x7d1d2c, 0x22396a, 0x0f6b5a, 0xa85a0c, 0x2c5aa0, 0x5b3aa8];
    for (var r = 0; r < 4; r++) for (var q = 0; q < 3; q++) { var hgt = 1 + ((r * 3 + q) % 3); for (var k = 0; k < hgt; k++) box(6, 1.3, 1.3, YARD[(r + q + k) % 6], ZX[2] - 4 + q * 6.4, 0.65 + k * 1.32, -8 + r * 1.5, true); }
    // cẩu bờ
    var cr = new T.Group(); scene.add(cr);
    [[-3, -2], [-3, 2], [3, -2], [3, 2]].forEach(function (p) { var leg = new T.Mesh(new T.BoxGeometry(0.6, 14, 0.6), mat(C.crane)); leg.position.set(22 + p[0] * 0.5, 7, -2 + p[1]); leg.castShadow = true; cr.add(leg); });
    var boom = new T.Mesh(new T.BoxGeometry(26, 0.8, 1.2), mat(C.crane)); boom.position.set(27, 14, -2); boom.castShadow = true; cr.add(boom);
    var trolley = new T.Mesh(new T.BoxGeometry(1.6, 0.8, 1.6), mat(dark ? 0xe7ecf5 : 0x14213d)); trolley.position.set(30, 13.2, -2); cr.add(trolley);
    // tàu
    var ship = new T.Group(); ship.position.set(ZX[3], 0, -2); scene.add(ship);
    var hull = new T.Mesh(new T.BoxGeometry(24, 3, 7), mat(C.hull)); hull.position.y = 0.9; hull.castShadow = true; ship.add(hull);
    var bow = new T.Mesh(new T.CylinderGeometry(3.5, 3.5, 3, 3, 1, false, 0, Math.PI), mat(C.hull)); bow.rotation.set(0, Math.PI / 2, 0); bow.position.set(12, 0.9, 0); bow.scale.set(1, 1, 1.4); ship.add(bow);
    var tower = new T.Mesh(new T.BoxGeometry(3, 5, 6), mat(dark ? 0xdfe5ee : 0xffffff)); tower.position.set(-9, 4.9, 0); tower.castShadow = true; ship.add(tower);
    for (var sx = 0; sx < 5; sx++) for (var sz = 0; sz < 4; sz++) for (var sy = 0; sy < 1 + ((sx + sz) % 3); sy++) { var m3 = new T.Mesh(new T.BoxGeometry(3.2, 1.3, 1.5), mat(YARD[(sx * 2 + sz + sy) % 6])); m3.position.set(-4.5 + sx * 3.4, 3.05 + sy * 1.32, -2.4 + sz * 1.6); m3.castShadow = true; ship.add(m3); }
    // xe đầu kéo chạy trên đường
    var truck = new T.Group(); scene.add(truck);
    var cab = new T.Mesh(new T.BoxGeometry(2, 1.8, 1.8), mat(0xe0a63a)); cab.position.set(3.6, 1.2, 0); cab.castShadow = true; truck.add(cab);
    var chas = new T.Mesh(new T.BoxGeometry(6.4, 0.4, 1.6), mat(0x2b3447)); chas.position.set(0, 0.5, 0); truck.add(chas);
    var tbox = new T.Mesh(new T.BoxGeometry(6, 1.3, 1.3), mat(0x9aa5b8)); tbox.position.set(-0.2, 1.35, 0); tbox.castShadow = true; truck.add(tbox);
    truck.position.set(-30, 0, 9);
    // container của lô: nổi bật, có vòng sáng
    var stage = Math.max(0, Math.min(3, o.stage | 0)), hot = o.risk === 'Cao' ? 0xe5484d : o.risk === 'Trung bình' ? 0xe0a63a : 0x3ecf9a;
    var conts = (o.conts && o.conts.length ? o.conts : ['CONT']).slice(0, 4), mine = [];
    conts.forEach(function (cn, i2) {
      var pos = [[ZX[0] + 4, 0.65, 2.2 + i2 * 1.5], [ZX[1] + 1, 0.65, 2.6 + i2 * 1.5], [ZX[2] + 5, 0.65 + 0, 1.4 + i2 * 1.5], [ZX[3] + 2 + i2 * 3.4, 6.95, -2]][stage];
      var mc = box(stage === 3 ? 3.2 : 6, 1.3, stage === 3 ? 1.5 : 1.3, hot, pos[0], pos[1], pos[2], true, { emissive: hot, emissiveIntensity: dark ? 0.55 : 0.25 });
      mine.push(mc);
    });
    var ring = new T.Mesh(new T.RingGeometry(3.6, 4.2, 48), new T.MeshBasicMaterial({ color: hot, transparent: true, opacity: 0.6, side: T.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(mine[0].position.x, stage === 3 ? 6.3 : 0.05, mine[0].position.z); scene.add(ring);
    // nhãn HTML
    var tags = [];
    function tag(text, v3, cls) { var d = document.createElement('div'); d.className = 'v3tag ' + (cls || ''); d.textContent = text; el.appendChild(d); tags.push({ d: d, v: v3 }); }
    tag('Depot', new T.Vector3(ZX[0], 5, -3)); tag('Kho khách', new T.Vector3(ZX[1], 7, -3.5)); tag('Bãi cảng', new T.Vector3(ZX[2], 6, -5)); tag('Cầu tàu', new T.Vector3(22, 16, -2)); tag('Tàu ' + (o.vessel || ''), new T.Vector3(ZX[3] - 4, 9.5, -2));
    tag((o.code || 'Lô') + ' · ' + conts.join(', '), mine[0].position.clone().add(new T.Vector3(0, 2.4, 0)), 'hot');
    var bar = document.createElement('ol'); bar.className = 'v3stages'; bar.innerHTML = STAGES.map(function (s, i3) { return '<li class="' + (i3 < stage ? 'done' : i3 === stage ? 'cur' : '') + '">' + s + '</li>'; }).join(''); el.appendChild(bar);
    var views = document.createElement('div'); views.className = 'v3views';
    views.innerHTML = '<button type="button" data-v="0" class="on">Toàn cảnh</button><button type="button" data-v="1">Cận cảnh lô</button><button type="button" data-v="2">Từ trên xuống</button>';
    el.appendChild(views);
    // điều khiển xoay quanh điểm nhìn
    var tgt = new T.Vector3(-1, 2, -1), th = -0.5, ph = 0.98, rad = 56, want = null;
    var PRESET = [function () { return { t: new T.Vector3(-1, 2, -1), th: -0.5, ph: 0.98, r: 56 }; }, function () { return { t: mine[0].position.clone(), th: -0.9, ph: 1.12, r: 22 }; }, function () { return { t: new T.Vector3(-2, 0, 0), th: 0, ph: 0.12, r: 82 }; }];
    function place() { cam.position.set(tgt.x + rad * Math.sin(ph) * Math.sin(th), tgt.y + rad * Math.cos(ph), tgt.z + rad * Math.sin(ph) * Math.cos(th)); cam.lookAt(tgt); }
    views.addEventListener('click', function (e) { var b2 = e.target.closest('button'); if (!b2) return; views.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b2); }); want = PRESET[+b2.dataset.v](); if (reduce) { tgt.copy(want.t); th = want.th; ph = want.ph; rad = want.r; want = null; draw(); } });
    var drag = null, cv = renderer.domElement;
    cv.style.touchAction = 'none'; cv.style.cursor = 'grab';
    cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; want = null; });
    cv.addEventListener('pointermove', function (e) { if (!drag) return; th -= (e.clientX - drag.x) * 0.006; ph = Math.max(0.1, Math.min(1.45, ph - (e.clientY - drag.y) * 0.005)); drag = { x: e.clientX, y: e.clientY }; if (reduce) draw(); });
    cv.addEventListener('pointerup', function () { drag = null; cv.style.cursor = 'grab'; });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); rad = Math.max(14, Math.min(120, rad * (e.deltaY > 0 ? 1.08 : 0.92))); want = null; if (reduce) draw(); }, { passive: false });
    var v3 = new T.Vector3();
    function labels() { var w = el.clientWidth, hh = el.clientHeight; tags.forEach(function (t2) { v3.copy(t2.v).project(cam); var vis = v3.z < 1; t2.d.style.transform = 'translate(-50%,-100%) translate(' + ((v3.x + 1) / 2 * w).toFixed(1) + 'px,' + ((1 - v3.y) / 2 * hh).toFixed(1) + 'px)'; t2.d.style.opacity = vis ? '1' : '0'; }); }
    function draw() { place(); renderer.render(scene, cam); labels(); }
    var t0 = performance.now(), raf = 0, alive = true, visible = true;
    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }) : null; if (io) io.observe(el);
    function loop(now) {
      if (!alive) return; raf = requestAnimationFrame(loop);
      if (!visible || !document.body.contains(el)) return;
      var t = (now - t0) / 1000;
      if (want) { tgt.lerp(want.t, 0.08); th += (want.th - th) * 0.08; ph += (want.ph - ph) * 0.08; rad += (want.r - rad) * 0.08; if (Math.abs(want.r - rad) < 0.05) want = null; }
      var p = seaG.attributes.position; for (var j = 0; j < p.count; j++) { var x = base[j * 3], y = base[j * 3 + 1]; p.array[j * 3 + 2] = Math.sin(x * 0.35 + t * 1.3) * 0.35 + Math.cos(y * 0.28 + t * 0.9) * 0.3; } p.needsUpdate = true; seaG.computeVertexNormals();
      ship.position.y = Math.sin(t * 1.1) * 0.18; ship.rotation.x = Math.sin(t * 0.8) * 0.012;
      var lap = (t * 4) % 52; truck.position.x = -32 + lap; truck.visible = stage < 2;
      trolley.position.x = 26 + Math.sin(t * 0.5) * 6;
      ring.material.opacity = 0.35 + Math.sin(t * 3) * 0.25; ring.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
      draw();
    }
    if (reduce) draw(); else raf = requestAnimationFrame(loop);
    function resize() { var w = el.clientWidth || W, hh = Math.max(360, Math.min(560, Math.round(w * 0.56))); el.style.height = hh + 'px'; renderer.setSize(w, hh); cam.aspect = w / hh; cam.updateProjectionMatrix(); draw(); }
    var ro = 'ResizeObserver' in window ? new ResizeObserver(function () { resize(); }) : null; if (ro) ro.observe(el);
    draw();
    return { resize: resize, destroy: function () { alive = false; cancelAnimationFrame(raf); if (io) io.disconnect(); if (ro) ro.disconnect(); scene.traverse(function (n) { if (n.geometry) n.geometry.dispose(); }); Object.keys(mats).forEach(function (k) { mats[k].dispose(); }); renderer.dispose(); } };
  }

  // Sơ đồ đóng hàng 3D: lòng cont theo kích thước thật, từng kiện theo kế hoạch xếp, trọng tâm, phía cửa
  function loadPlan(el, o) {
    o = o || {};
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var W = el.clientWidth || 800, Hh = Math.max(320, Math.min(480, Math.round(W * 0.48)));
    el.style.position = 'relative'; el.style.height = Hh + 'px';
    var renderer; try { renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); } catch (e) { el.innerHTML = '<div class="empty">Trình duyệt không hỗ trợ WebGL nên chưa hiện được sơ đồ 3D. Các con số bên cạnh vẫn đúng.</div>'; return { resize: function () {}, destroy: function () {} }; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(W, Hh);
    renderer.domElement.setAttribute('role', 'img'); renderer.domElement.setAttribute('aria-label', 'Sơ đồ đóng hàng 3D trong container');
    el.appendChild(renderer.domElement);
    var scene = new T.Scene(); scene.background = new T.Color(0x0b1324);
    var cam = new T.PerspectiveCamera(38, W / Hh, 0.1, 200);
    scene.add(new T.HemisphereLight(0x9fb8ff, 0x101a30, 1.1)); var sun = new T.DirectionalLight(0xffffff, 1.0); sun.position.set(-6, 10, 6); scene.add(sun);
    var L = o.L || 12, Wd = o.W || 2.35, H = o.H || 2.7, cx = -L / 2, cz = -Wd / 2;
    var floor = new T.Mesh(new T.BoxGeometry(L, 0.06, Wd), new T.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.9 })); floor.position.set(0, -0.03, 0); scene.add(floor);
    var shell = new T.Mesh(new T.BoxGeometry(L, H, Wd), new T.MeshStandardMaterial({ color: 0x7d1d2c, transparent: true, opacity: 0.12, side: T.BackSide, depthWrite: false })); shell.position.set(0, H / 2, 0); scene.add(shell);
    var edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(L, H, Wd)), new T.LineBasicMaterial({ color: 0xd2556a })); edges.position.copy(shell.position); scene.add(edges);
    var door = new T.Mesh(new T.PlaneGeometry(Wd, H), new T.MeshBasicMaterial({ color: 0xe0a63a, transparent: true, opacity: 0.18, side: T.DoubleSide })); door.rotation.y = Math.PI / 2; door.position.set(L / 2, H / 2, 0); scene.add(door);
    var cols = [0x5b7fc4, 0x3ecf9a, 0xe0a63a, 0xb9a6ff, 0x6fdcc8, 0xf5a964];
    var g = new T.BoxGeometry(1, 1, 1), grp = new T.Group(); scene.add(grp);
    (o.boxes || []).forEach(function (b) { var m = new T.Mesh(g, new T.MeshStandardMaterial({ color: cols[b.layer % cols.length], roughness: 0.7 })); m.scale.set(b.l * 0.97, b.h * 0.97, b.w * 0.97); m.position.set(cx + b.x + b.l / 2, b.y + b.h / 2, cz + b.z + b.w / 2); grp.add(m); var e = new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({ color: 0x0b1324 })); e.scale.copy(m.scale); e.position.copy(m.position); grp.add(e); });
    if (o.cogX != null) { var cg = new T.Mesh(new T.SphereGeometry(0.16, 20, 14), new T.MeshBasicMaterial({ color: 0xff8a96 })); cg.position.set(cx + o.cogX, H + 0.35, 0); scene.add(cg); var ln = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(cx + o.cogX, 0, 0), new T.Vector3(cx + o.cogX, H + 0.35, 0)]), new T.LineDashedMaterial({ color: 0xff8a96, dashSize: 0.15, gapSize: 0.1 })); ln.computeLineDistances(); scene.add(ln); var mid = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0.01, -Wd / 2 - 0.3), new T.Vector3(0, 0.01, Wd / 2 + 0.3)]), new T.LineBasicMaterial({ color: 0xffffff })); scene.add(mid); }
    var tags = []; function tag(txt, v, cls) { var d = document.createElement('div'); d.className = 'v3tag' + (cls ? ' ' + cls : ''); d.textContent = txt; el.appendChild(d); tags.push({ d: d, v: v }); }
    tag('Phía cửa', new T.Vector3(L / 2 + 0.2, H + 0.2, 0)); tag('Vách trong', new T.Vector3(-L / 2, H + 0.2, 0)); if (o.cogX != null) tag('Trọng tâm', new T.Vector3(cx + o.cogX, H + 0.7, 0), 'mine');
    var tgt = new T.Vector3(0, H / 2, 0), th = -0.75, ph = 1.05, rad = Math.max(10, L * 1.15);
    function place() { cam.position.set(tgt.x + rad * Math.sin(ph) * Math.sin(th), tgt.y + rad * Math.cos(ph), tgt.z + rad * Math.sin(ph) * Math.cos(th)); cam.lookAt(tgt); }
    var v3 = new T.Vector3();
    function labels() { var w = el.clientWidth, hh = el.clientHeight; tags.forEach(function (t2) { v3.copy(t2.v).project(cam); t2.d.style.display = v3.z < 1 ? '' : 'none'; t2.d.style.transform = 'translate(-50%,-100%) translate(' + ((v3.x + 1) / 2 * w) + 'px,' + ((1 - v3.y) / 2 * hh) + 'px)'; }); }
    function draw() { place(); renderer.render(scene, cam); labels(); }
    var cv = renderer.domElement, drag = null; cv.style.touchAction = 'none'; cv.style.cursor = 'grab';
    cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', function (e) { if (!drag) return; th -= (e.clientX - drag.x) * 0.007; ph = Math.max(0.15, Math.min(1.5, ph - (e.clientY - drag.y) * 0.006)); drag = { x: e.clientX, y: e.clientY }; draw(); });
    cv.addEventListener('pointerup', function () { drag = null; });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); rad = Math.max(4, Math.min(40, rad * (e.deltaY > 0 ? 1.08 : 0.92))); draw(); }, { passive: false });
    var views = document.createElement('div'); views.className = 'v3views'; views.innerHTML = '<button class="on" data-v="0">Nghiêng</button><button data-v="1">Từ cửa nhìn vào</button><button data-v="2">Từ trên xuống</button><button data-v="3">Cạnh bên</button>'; el.appendChild(views);
    var P = [[-0.75, 1.05, L * 1.15], [Math.PI / 2, 1.35, L * 0.6], [0.001, 0.16, L * 1.05], [0.001, 1.5, L * 1.05]];
    views.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; views.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); var q = P[+b.dataset.v]; th = q[0]; ph = q[1]; rad = q[2]; draw(); });
    function resize() { var w = el.clientWidth || W, hh = Math.max(320, Math.min(480, Math.round(w * 0.48))); el.style.height = hh + 'px'; renderer.setSize(w, hh); cam.aspect = w / hh; cam.updateProjectionMatrix(); draw(); }
    var ro = 'ResizeObserver' in window ? new ResizeObserver(resize) : null; if (ro) ro.observe(el);
    draw();
    return { resize: resize, destroy: function () { if (ro) ro.disconnect(); scene.traverse(function (n) { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); renderer.dispose(); } };
  }
  window.NhipScene = { mount: mount, loadPlan: loadPlan, STAGES: STAGES };
})();

// Lớp nối trang Nhịp với máy chủ Nhịp trên Vercel (/api/rpc). Trang Nhịp vốn viết cho extension (chrome.runtime, chrome.storage);
// lớp này giữ nguyên cách gọi đó nhưng chuyển mọi lệnh sang /api/rpc, nên giao diện không phải viết lại.
(function () {
  var PWK = 'nhipPw';
  var store = { nhipState: null, nhipStatus: {}, cfg: {}, manual: {} }, listeners = [], rev = -1, pw = '';
  try { pw = localStorage.getItem(PWK) || sessionStorage.getItem(PWK) || ''; } catch (e) { /* trình duyệt chặn lưu trữ */ }
  function call(msg) {
    return fetch('/api/rpc', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pw: pw, msg: msg, rev: rev }) }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function apply(r) {
    var ch = {};
    if (r.state) { rev = r.rev; store.nhipState = r.state; ch.nhipState = { newValue: r.state }; }
    if (r.status) { store.nhipStatus = r.status; ch.nhipStatus = { newValue: r.status }; }
    if (r.manual) { store.manual = r.manual; ch.manual = { newValue: r.manual }; }
    if (r.mode) window.NHIP_MODE = r.mode;
    if (Object.keys(ch).length) listeners.forEach(function (f) { try { f(ch); } catch (e) { console.error(e); } });
  }
  var busy = 0;
  function spin(d) { busy += d; var b = document.getElementById('netbusy'); if (b) b.hidden = busy <= 0; }
  function send(msg) {
    spin(1);
    return call(msg).then(function (r) {
      spin(-1);
      if (!r || r.auth === false) { window.nhipAuthed = false; showLogin(r && r.setup, r && r.res && r.res.error); return (r && r.res) || { ok: false, error: 'Cần đăng nhập' }; }
      apply(r); return r.res;
    }, function (e) { spin(-1); return { ok: false, error: 'Chưa kết nối được máy chủ Nhịp (' + (e && e.message || e) + '). Kiểm tra mạng rồi thử lại.' }; });
  }
  window.nhipSend = send;
  window.chrome = {
    runtime: { lastError: null, sendMessage: function (msg, cb) { send(msg).then(cb); }, getURL: function (p) { return '/' + String(p).replace(/^\//, ''); } },
    storage: { local: { get: function () { return Promise.resolve(Object.assign({}, store)); }, set: function () { return Promise.resolve(); } }, onChanged: { addListener: function (f) { listeners.push(f); } } }
  };
  // ---------- đăng nhập ----------
  var readyRes; window.nhipReady = new Promise(function (r) { readyRes = r; });
  function el(id) { return document.getElementById(id); }
  function showLogin(setup, err) {
    var box = el('login');
    if (!box) {
      box = document.createElement('div'); box.id = 'login'; box.className = 'loginwrap';
      document.body.appendChild(box);
    }
    if (box.dataset.mode !== (setup ? 'setup' : 'login')) {
      box.dataset.mode = setup ? 'setup' : 'login';
      box.innerHTML = '<form class="loginbox" id="loginForm"><div class="lbrand"><b>Nhịp</b><small>Trang quản lý của trưởng nhóm</small></div>' +
        (setup ? '<p>Lần đầu mở Nhịp: đặt mật khẩu cho trang quản lý. Ai có link mà không có mật khẩu thì không xem được dữ liệu.</p>' : '<p>Nhập mật khẩu trang quản lý.</p>') +
        '<label>Mật khẩu<input type="password" id="loginPw" autocomplete="' + (setup ? 'new-password' : 'current-password') + '" minlength="6" required></label>' +
        (setup ? '<label>Nhập lại mật khẩu<input type="password" id="loginPw2" autocomplete="new-password" required></label>' : '') +
        '<label class="chk"><input type="checkbox" id="loginKeep" checked> Ghi nhớ trên máy này</label>' +
        '<div id="loginErr" class="loginerr" aria-live="polite"></div><button class="pri" type="submit">' + (setup ? 'Đặt mật khẩu và vào Nhịp' : 'Vào Nhịp') + '</button></form>';
      el('loginForm').addEventListener('submit', function (e) { e.preventDefault(); submit(setup); });
    }
    box.hidden = false;
    el('loginErr').textContent = err && err !== 'Cần đăng nhập' ? err : '';
    var f = el('loginPw'); if (f && document.activeElement !== f && !f.value) f.focus();
  }
  function submit(setup) {
    var v = el('loginPw').value, er = el('loginErr');
    if (v.length < 6) { er.textContent = 'Mật khẩu cần ít nhất 6 ký tự'; return; }
    if (setup && v !== el('loginPw2').value) { er.textContent = 'Hai lần nhập chưa giống nhau'; return; }
    er.textContent = 'Đang kiểm tra';
    var go = function () {
      pw = v;
      send({ cmd: 'login' }).then(function (r) {
        if (!r || !r.ok) { er.textContent = (r && r.error) || 'Sai mật khẩu'; return; }
        try { (el('loginKeep').checked ? localStorage : sessionStorage).setItem(PWK, v); } catch (e) { /* không lưu được thì nhập lại lần sau */ }
        done();
      });
    };
    if (setup) call({ cmd: 'setPassword', pw: v }).then(function (r) { if (r && r.res && r.res.ok === false) er.textContent = r.res.error; else go(); }, function (e) { er.textContent = String(e && e.message || e); });
    else go();
  }
  function done() { var b = el('login'); if (b) b.hidden = true; if (!window.nhipAuthed) { window.nhipAuthed = true; readyRes(); } }
  window.nhipLogout = function () { try { localStorage.removeItem(PWK); sessionStorage.removeItem(PWK); } catch (e) { /* bỏ qua */ } pw = ''; window.nhipAuthed = false; showLogin(false); };
  function fail(msg, store) {
    var box = el('login') || document.createElement('div');
    if (!box.id) { box.id = 'login'; box.className = 'loginwrap'; document.body.appendChild(box); }
    box.dataset.mode = 'error'; box.hidden = false;
    box.innerHTML = '<div class="loginbox"><div class="lbrand"><b>Nhịp</b><small>' + (store ? 'Cần gắn chỗ lưu dữ liệu' : 'Chưa kết nối được máy chủ') + '</small></div><p>' + msg + '</p><p>Mở thử link <a href="/api/zalo" target="_blank">/api/zalo</a>: phải thấy dòng {"ok":true,"app":"Nhịp"}. Không thấy là thư mục api chưa được tải lên GitHub, hoặc Vercel chưa triển khai xong.</p><button class="pri" onclick="location.reload()">Thử lại</button></div>';
  }
  call({ cmd: 'login' }).then(function (r) {
    if (r && r.needStore) { fail('Nhịp chưa có chỗ lưu dữ liệu nên chưa mở được. Trên Vercel: mở project, tab <b>Storage</b> > <b>Create Database</b> > <b>Upstash</b> (Redis) > gói <b>Free</b> > <b>Connect</b> vào project này. Sau đó tab <b>Deployments</b> > nút <b>⋯</b> ở dòng trên cùng > <b>Redeploy</b>, chờ Ready rồi tải lại trang.', true); return; }
    if (!r || r.auth === false) { showLogin(r && r.setup, r && r.res && r.res.error); return; }
    apply(r); done();
  }, function (e) { fail('Máy chủ Nhịp không trả lời (' + String(e && e.message || e) + ').'); });
})();

// Khối đính kèm bản nộp: chọn hoặc kéo nhiều tệp, thêm nhiều link, ghi chú; nút Nộp chỉ bật khi đã có tệp hoặc link.
// Tệp được tải lên ngay khi chọn, nên trang có vẽ lại cũng không mất. Dùng chung cho trang quản lý và trang việc riêng.
(function () {
  var css = [
    ':root{--na-ink:#14213d;--na-mute:#5f6b80;--na-line:#d9dee7;--na-bg:#f7f8fb;--na-card:#fff;--na-ok:#0f6b46;--na-ok-bg:#e3f3ea;--na-bad:#a3192b;--na-bad-bg:#fbe8ea;--na-acc:#7d1d2c;--na-acc-bg:#f8e9eb;--na-focus:#2c5aa0}',
    '.na{display:grid;gap:10px;margin-top:10px}',
    '.na-drop{display:flex;align-items:center;gap:12px;border:1.5px dashed var(--na-line);border-radius:12px;padding:12px 14px;background:var(--na-bg);cursor:pointer;color:var(--na-ink)}',
    '.na-drop:hover,.na-drop.over{border-color:var(--na-acc);background:var(--na-acc-bg)}',
    '.na-drop:focus-within{outline:2px solid var(--na-focus);outline-offset:2px}',
    '.na-drop input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}',
    '.na-drop b{display:block}.na-drop small{color:var(--na-mute);font-size:12.5px}',
    '.na-ico{flex:none;width:34px;height:34px;border-radius:10px;background:var(--na-card);border:1px solid var(--na-line);display:grid;place-items:center;color:var(--na-acc)}',
    '.na-list{display:grid;gap:6px;margin:0;padding:0;list-style:none}',
    '.na-item{display:flex;align-items:center;gap:8px;border:1px solid var(--na-line);border-radius:10px;padding:6px 8px 6px 10px;background:var(--na-card);min-width:0}',
    '.na-item .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.na-item .sz{color:var(--na-mute);font-size:12px;flex:none}',
    '.na-item.ok .st{color:var(--na-ok)}.na-item.err{border-color:var(--na-bad);background:var(--na-bad-bg)}.na-item.err .st{color:var(--na-bad)}',
    '.na-item .st{font-size:12px;font-weight:600;flex:none}',
    '.na-x{border:0;background:transparent;color:var(--na-mute);font-size:18px;line-height:1;padding:2px 6px;min-height:0;cursor:pointer;border-radius:6px}',
    '.na-x:hover{color:var(--na-bad);background:var(--na-bad-bg)}.na-x:focus-visible{outline:2px solid var(--na-focus)}',
    '.na-link{display:flex;gap:8px}.na-link input{flex:1;min-width:0}',
    '.na-foot{display:flex;flex-wrap:wrap;align-items:center;gap:10px}',
    '.na-hint{color:var(--na-mute);font-size:12.5px}',
    '.na-spin{display:inline-block;width:12px;height:12px;border:2px solid var(--na-line);border-top-color:var(--na-acc);border-radius:50%;animation:naSpin .8s linear infinite;vertical-align:-2px}',
    '@keyframes naSpin{to{transform:rotate(360deg)}}',
    '@media (prefers-reduced-motion:reduce){.na-spin{animation:none}}'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var MAX = 3 * 1024 * 1024, MAXN = 8, MAXL = 5;
  var OK = /\.(pdf|png|jpe?g|webp|heic|gif|xlsx?|csv|docx?|txt|zip|eml|msg)$/i;
  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function size(n) { return n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  var NA = window.NA = { stage: {}, uploader: null, onSubmit: null };
  NA.get = function (k) { return NA.stage[k] || (NA.stage[k] = { files: [], links: [], note: '' }); };
  NA.clear = function (k) { delete NA.stage[k]; };
  NA.ready = function (k) { var s = NA.get(k); return s.files.filter(function (f) { return f.status === 'ok'; }).length + s.links.length; };
  NA.busy = function (k) { return NA.get(k).files.some(function (f) { return f.status === 'up'; }); };
  NA.payload = function (k) { var s = NA.get(k); return { files: s.files.filter(function (f) { return f.status === 'ok'; }).map(function (f) { return f.meta; }), links: s.links.slice(), note: s.note }; };

  // opt: { label: 'Nộp bản 2', need: true (bắt buộc có tệp hoặc link), noteLabel, extra: html thêm cạnh nút }
  NA.html = function (k, opt) {
    opt = opt || {}; var s = NA.get(k), id = 'na-' + k.replace(/[^a-z0-9_-]/gi, '');
    var n = NA.ready(k), busy = NA.busy(k), can = (!opt.need || n > 0) && !busy;
    return '<div class="na" id="' + id + '" data-na="' + h(k) + '">' +
      '<label class="na-drop" data-na-drop="' + h(k) + '"><span class="na-ico" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M6 10l6-6 6 6M4 20h16"/></svg></span><span><b>Chọn tệp hoặc kéo thả vào đây</b><small>Nhiều tệp một lần: PDF, ảnh, Excel, Word. Tối đa ' + MAXN + ' tệp, mỗi tệp 3 MB; ảnh lớn được tự nén.</small></span><input type="file" multiple data-na-file="' + h(k) + '" accept=".pdf,.png,.jpg,.jpeg,.webp,.heic,.gif,.xls,.xlsx,.csv,.doc,.docx,.txt,.zip,.eml,.msg,image/*"></label>' +
      (s.files.length ? '<ul class="na-list">' + s.files.map(function (f, i) { return '<li class="na-item ' + f.status + '"><span class="nm" title="' + h(f.name) + '">' + h(f.name) + '</span><span class="sz">' + size(f.size) + '</span><span class="st">' + (f.status === 'up' ? '<span class="na-spin" aria-hidden="true"></span> đang tải' : f.status === 'ok' ? 'đã tải lên' : h(f.err || 'lỗi')) + '</span><button type="button" class="na-x" data-na-rm="' + h(k) + '" data-i="' + i + '" aria-label="Bỏ tệp ' + h(f.name) + '">×</button></li>'; }).join('') + '</ul>' : '') +
      (s.links.length ? '<ul class="na-list">' + s.links.map(function (l, i) { return '<li class="na-item ok"><span class="nm"><a href="' + h(l) + '" target="_blank" rel="noopener">' + h(l) + '</a></span><span class="st">link</span><button type="button" class="na-x" data-na-rml="' + h(k) + '" data-i="' + i + '" aria-label="Bỏ link">×</button></li>'; }).join('') + '</ul>' : '') +
      '<div class="na-link"><input id="' + id + '-l" data-na-lin="' + h(k) + '" inputmode="url" autocomplete="off" placeholder="Hoặc dán link Google Drive, OneDrive (https://)" aria-label="Link file"><button type="button" data-na-addl="' + h(k) + '">Thêm link</button></div>' +
      '<textarea id="' + id + '-n" data-na-note="' + h(k) + '" placeholder="' + h(opt.noteLabel || 'Ghi chú cho người duyệt: bản này gồm gì, đã sửa chỗ nào') + '" aria-label="Ghi chú">' + h(s.note) + '</textarea>' +
      '<div class="na-foot"><button type="button" class="pri" data-na-submit="' + h(k) + '"' + (can ? '' : ' disabled') + '>' + h(opt.label || 'Nộp') + '</button>' + (opt.extra || '') +
      '<span class="na-hint" aria-live="polite">' + (busy ? 'Đang tải tệp lên, chờ xong rồi bấm nộp' : opt.need && !n ? 'Thêm ít nhất một tệp hoặc một link thì nút nộp mới bật' : n ? n + ' mục đính kèm sẵn sàng' : '') + '</span></div></div>';
  };
  NA.opts = {};
  NA.refresh = function (k) {
    var el = document.querySelector('[data-na="' + (window.CSS && CSS.escape ? CSS.escape(k) : k) + '"]'); if (!el) return;
    var foc = document.activeElement && el.contains(document.activeElement) ? document.activeElement.id : null;
    el.outerHTML = NA.html(k, NA.opts[k]);
    if (foc && document.getElementById(foc)) document.getElementById(foc).focus();
  };

  function toB64(blob) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1] || ''); }; r.onerror = function () { rej(new Error('Không đọc được tệp')); }; r.readAsDataURL(blob); }); }
  function shrink(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 1.2 * 1048576) return Promise.resolve(file);
    return new Promise(function (res) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 2200 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob(function (b) { if (!b) return res(file); b.name = file.name.replace(/\.(png|webp|jpeg)$/i, '.jpg'); res(b); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); res(file); };
      img.src = url;
    });
  }
  NA.add = function (k, list) {
    var s = NA.get(k), arr = Array.prototype.slice.call(list || []);
    arr.forEach(function (f) {
      if (s.files.length >= MAXN) return;
      var it = { name: f.name, size: f.size, status: 'up' };
      s.files.push(it);
      if (!OK.test(f.name)) { it.status = 'err'; it.err = 'loại tệp không nhận'; return; }
      shrink(f).then(function (b) {
        it.size = b.size;
        if (b.size > MAX) throw new Error('quá 3 MB, gửi link Drive');
        return toB64(b).then(function (data) { return NA.uploader({ name: b.name || f.name, data: data }); });
      }).then(function (r) {
        if (!r || !r.ok) throw new Error((r && r.error) || 'tải lên chưa được');
        it.status = 'ok'; it.meta = r.file; NA.refresh(k);
      }).catch(function (e) { it.status = 'err'; it.err = String(e.message || e).slice(0, 80); NA.refresh(k); });
    });
    NA.refresh(k);
  };
  function addLink(k) {
    var inp = document.querySelector('[data-na-lin="' + k + '"]'); if (!inp) return;
    var s = NA.get(k), raw = inp.value.trim(); if (!raw) return;
    var urls = raw.split(/\s+/).filter(Boolean), bad = urls.filter(function (u) { return !/^https:\/\/\S+$/.test(u); });
    if (bad.length) { inp.setCustomValidity('Link phải bắt đầu bằng https://'); inp.reportValidity(); setTimeout(function () { inp.setCustomValidity(''); }, 2500); return; }
    urls.forEach(function (u) { if (s.links.length < MAXL && s.links.indexOf(u) < 0) s.links.push(u); });
    NA.refresh(k);
    var again = document.querySelector('[data-na-lin="' + k + '"]'); if (again) { again.value = ''; again.focus(); }
  }
  document.addEventListener('change', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-na-file'); if (k && e.target.files.length) { NA.add(k, e.target.files); } });
  document.addEventListener('input', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-na-note'); if (k) NA.get(k).note = e.target.value.slice(0, 300); });
  document.addEventListener('keydown', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-na-lin'); if (k && e.key === 'Enter') { e.preventDefault(); addLink(k); } });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-na-rm],[data-na-rml],[data-na-addl],[data-na-submit]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var k;
    if ((k = b.getAttribute('data-na-rm'))) { NA.get(k).files.splice(+b.dataset.i, 1); NA.refresh(k); }
    else if ((k = b.getAttribute('data-na-rml'))) { NA.get(k).links.splice(+b.dataset.i, 1); NA.refresh(k); }
    else if ((k = b.getAttribute('data-na-addl'))) addLink(k);
    else if ((k = b.getAttribute('data-na-submit')) && !b.disabled && NA.onSubmit) {
      var pend = document.querySelector('[data-na-lin="' + k + '"]'); if (pend && pend.value.trim()) addLink(k);
      b.disabled = true; NA.onSubmit(k, NA.payload(k), function () { var x = document.querySelector('[data-na-submit="' + k + '"]'); if (x) x.disabled = false; });
    }
  }, true);
  document.addEventListener('dragover', function (e) { var z = e.target.closest && e.target.closest('[data-na-drop]'); if (z) { e.preventDefault(); z.classList.add('over'); } });
  document.addEventListener('dragleave', function (e) { var z = e.target.closest && e.target.closest('[data-na-drop]'); if (z) z.classList.remove('over'); });
  document.addEventListener('drop', function (e) { var z = e.target.closest && e.target.closest('[data-na-drop]'); if (!z) return; e.preventDefault(); e.stopPropagation(); z.classList.remove('over'); NA.add(z.getAttribute('data-na-drop'), e.dataTransfer.files); }, true);
})();

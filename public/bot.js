// Trợ lý Nhịp ở góc phải mọi trang: hỏi tình hình lô, việc, bản nộp và kiến thức nghiệp vụ.
// Trang chủ gọi NhipBot.init({ scope, name, ask(q, history) -> Promise<{answer, suggest, by}>, onCode(code) }).
(function () {
  var css = [
    ':root{--nb-navy:#0e1d3a;--nb-navy2:#22396a;--nb-screen:#16294f;--nb-wine:#7d1d2c;--nb-wine2:#9b2738;--nb-pink:#ff8fa3;--nb-ink:#14213d;--nb-mute:#5f6b80;--nb-line:#e3e6ec;--nb-bg:#f5f3f0;--nb-card:#fff;--nb-me:#0e1d3a;--nb-me-ink:#fff;--nb-focus:#2c5aa0;--nb-ok:#0f6b46}',
    '.nb-fab{position:fixed;right:20px;bottom:20px;z-index:40;width:64px;height:64px;border-radius:22px;border:0;padding:0;background:var(--nb-card);box-shadow:0 10px 30px rgba(14,29,58,.28);cursor:pointer;display:grid;place-items:center;transition:transform .18s ease,box-shadow .18s ease}',
    '.nb-fab:hover{transform:translateY(-2px);box-shadow:0 14px 36px rgba(14,29,58,.32)}',
    '.nb-fab:focus-visible,.nb-panel button:focus-visible,.nb-panel textarea:focus-visible{outline:3px solid var(--nb-focus);outline-offset:2px}',
    '.nb-fab svg{width:52px;height:52px}',
    '.nb-fab[aria-expanded="true"]{transform:scale(.92)}',
    '.nb-tip{position:fixed;right:94px;bottom:34px;z-index:40;background:var(--nb-navy);color:#fff;border-radius:12px 12px 4px 12px;padding:8px 12px;font-size:13px;max-width:220px;box-shadow:0 8px 24px rgba(14,29,58,.25)}',
    '.nb-tip button{all:unset;cursor:pointer;margin-left:8px;opacity:.7}',
    '.nb-panel{position:fixed;right:20px;bottom:96px;z-index:41;width:min(400px,calc(100vw - 24px));height:min(600px,calc(100vh - 120px));background:var(--nb-card);border-radius:20px;box-shadow:0 24px 60px rgba(14,29,58,.3);display:flex;flex-direction:column;overflow:hidden;color:var(--nb-ink);font:14px/1.5 "Segoe UI",system-ui,-apple-system,sans-serif;opacity:0;transform:translateY(10px) scale(.98);transform-origin:bottom right;pointer-events:none;transition:opacity .18s ease,transform .18s ease}',
    '.nb-panel.on{opacity:1;transform:none;pointer-events:auto}',
    '.nb-head{display:flex;align-items:center;gap:10px;padding:12px 12px 12px 14px;background:var(--nb-navy);color:#fff}',
    '.nb-head svg{width:40px;height:40px;flex:none}',
    '.nb-head b{display:block;font-size:15px}.nb-head small{display:block;color:#c3cde0;font-size:12px}',
    '.nb-head .sp{flex:1;min-width:0}',
    '.nb-head button{background:transparent;border:1px solid rgba(255,255,255,.25);color:#fff;border-radius:9px;padding:5px 9px;font-size:12px;min-height:0;cursor:pointer}',
    '.nb-head button:hover{background:rgba(255,255,255,.1)}',
    '.nb-log{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:var(--nb-bg)}',
    '.nb-msg{max-width:88%;padding:9px 12px;border-radius:14px;white-space:normal;overflow-wrap:anywhere}',
    '.nb-msg p{margin:0 0 6px}.nb-msg p:last-child{margin:0}.nb-msg ul,.nb-msg ol{margin:2px 0 6px 18px;padding:0}.nb-msg li{margin:1px 0}',
    '.nb-bot{align-self:flex-start;background:var(--nb-card);border:1px solid var(--nb-line);border-bottom-left-radius:4px}',
    '.nb-me{align-self:flex-end;background:var(--nb-me);color:var(--nb-me-ink);border-bottom-right-radius:4px}',
    '.nb-src{display:block;margin-top:6px;color:var(--nb-mute);font-size:11.5px}',
    '.nb-code{all:unset;cursor:pointer;font-weight:700;color:var(--nb-wine);border-bottom:1px dotted currentColor}',
    '.nb-code:focus-visible{outline:2px solid var(--nb-focus)}',
    '.nb-msg a{color:var(--nb-wine2)}',
    '.nb-typing{align-self:flex-start;display:flex;align-items:center;gap:8px;color:var(--nb-mute);font-size:13px}',
    '.nb-typing svg{width:30px;height:30px}',
    '.nb-sug{display:flex;gap:6px;flex-wrap:wrap;padding:8px 12px 0;background:var(--nb-card)}',
    '.nb-sug button{border:1px solid var(--nb-line);background:var(--nb-card);color:var(--nb-ink);border-radius:999px;padding:5px 11px;font-size:12.5px;font-weight:600;cursor:pointer;min-height:0}',
    '.nb-sug button:hover{border-color:var(--nb-wine);color:var(--nb-wine)}',
    '.nb-form{display:flex;gap:8px;padding:10px 12px 12px;background:var(--nb-card);border-top:1px solid var(--nb-line);align-items:flex-end}',
    '.nb-form textarea{flex:1;min-width:0;resize:none;border:1px solid var(--nb-line);border-radius:12px;padding:9px 11px;font:inherit;max-height:110px;min-height:42px;background:var(--nb-card);color:var(--nb-ink)}',
    '.nb-form button{flex:none;width:42px;height:42px;border-radius:12px;border:0;background:var(--nb-wine);color:#fff;display:grid;place-items:center;cursor:pointer;padding:0}',
    '.nb-form button:disabled{opacity:.45;cursor:default}',
    '.nb-form .nb-mic{background:var(--nb-card);color:var(--nb-ink);border:1px solid var(--nb-line)}.nb-form .nb-mic.on{background:var(--nb-wine2);color:#fff;border-color:var(--nb-wine2)}',
    '.nb-head button[aria-pressed="true"]{background:rgba(255,255,255,.16)}',
    '.m-ant{fill:var(--nb-wine2)}.m-stem{stroke:var(--nb-navy2)}.m-head{fill:var(--nb-navy)}.m-screen{fill:var(--nb-screen)}.m-eye{fill:#fff}.m-pulse{stroke:var(--nb-pink)}.m-ear,.m-mic{fill:var(--nb-wine2)}.m-arm{stroke:var(--nb-wine2)}.m-neck{fill:var(--nb-navy2)}',
    '.m-eyes{transform-origin:32px 29px;animation:nbBlink 5.5s infinite}',
    '.m-ant{animation:nbGlow 2.4s ease-in-out infinite}',
    '.nb-think .m-pulse{stroke-dasharray:6 4;animation:nbDash .9s linear infinite}',
    '@keyframes nbBlink{0%,94%,100%{transform:scaleY(1)}96%{transform:scaleY(.12)}}',
    '@keyframes nbGlow{0%,100%{opacity:1}50%{opacity:.45}}',
    '@keyframes nbDash{to{stroke-dashoffset:-20}}',
    '.alarm{bottom:100px!important}',
    '.netbusy{right:auto!important;left:14px}',
    '@media (max-width:560px){.nb-panel{right:0;bottom:0;width:100vw;height:100dvh;border-radius:0}.nb-fab{right:14px;bottom:14px;width:58px;height:58px}.nb-tip{right:82px;bottom:24px}}',
    '@media (prefers-reduced-motion:reduce){.nb-fab,.nb-panel{transition:none}.m-eyes,.m-ant,.nb-think .m-pulse{animation:none}}'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // Con Nhịp: đầu robot nhỏ đeo tai nghe tư vấn, miệng là nhịp tim (logo của Nhịp)
  function face(cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
      '<line class="m-stem" x1="32" y1="7" x2="32" y2="14" stroke-width="3" stroke-linecap="round"/><circle class="m-ant" cx="32" cy="6.5" r="4"/>' +
      '<rect class="m-ear" x="3" y="25" width="8" height="15" rx="4"/><rect class="m-ear" x="53" y="25" width="8" height="15" rx="4"/>' +
      '<rect class="m-head" x="8" y="13" width="48" height="40" rx="14"/><rect class="m-screen" x="14" y="19" width="36" height="25" rx="9"/>' +
      '<g class="m-eyes"><rect class="m-eye" x="21" y="24.5" width="6" height="8.5" rx="3"/><rect class="m-eye" x="37" y="24.5" width="6" height="8.5" rx="3"/></g>' +
      '<polyline class="m-pulse" points="19,38.5 25,38.5 28.5,34.5 32,41.5 35.5,36 38.5,38.5 45,38.5" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path class="m-arm" d="M7 40c1 8 7 12 15 11.5" fill="none" stroke-width="2.4" stroke-linecap="round"/><circle class="m-mic" cx="23.5" cy="51.3" r="2.8"/>' +
      '<rect class="m-neck" x="23" y="53" width="18" height="7" rx="3.5"/></svg>';
  }
  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function inline(t) {
    return h(t).replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">mở link</a>')
      .replace(/\b(NH-\d{3,4})\b/g, '<button type="button" class="nb-code" data-nb-code="$1">$1</button>')
      .replace(/\b(?:lô|Lô) ([A-Z]{2,4}-\d{3,5})\b/g, function (m, c) { return m.slice(0, 3) + '<button type="button" class="nb-code" data-nb-code="' + c + '">' + c + '</button>'; });
  }
  function fmt(text) {
    var out = [], list = null;
    String(text || '').replace(/\r/g, '').split('\n').forEach(function (ln) {
      var l = ln.trim(), ul = /^[-•*]\s+/.test(l), ol = /^\d+[.)]\s+/.test(l);
      if (ul || ol) { var tag = ul ? 'ul' : 'ol'; if (!list || list.tag !== tag) { if (list) out.push('</' + list.tag + '>'); list = { tag: tag }; out.push('<' + tag + '>'); } out.push('<li>' + inline(l.replace(/^([-•*]|\d+[.)])\s+/, '')) + '</li>'); return; }
      if (list) { out.push('</' + list.tag + '>'); list = null; }
      if (l) out.push('<p>' + inline(l) + '</p>');
    });
    if (list) out.push('</' + list.tag + '>');
    return out.join('');
  }

  var B = window.NhipBot = {};
  B.init = function (cfg) {
    var key = 'nhipBot:' + (cfg.scope || 'web');
    var log = []; try { log = JSON.parse(sessionStorage.getItem(key) || '[]'); } catch (e) { log = []; }
    var sug = cfg.suggest || [], waiting = false;
    var fab = document.createElement('button'); fab.className = 'nb-fab'; fab.type = 'button'; fab.setAttribute('aria-label', 'Mở trợ lý Nhịp'); fab.setAttribute('aria-expanded', 'false'); fab.setAttribute('aria-controls', 'nbPanel'); fab.innerHTML = face();
    var panel = document.createElement('section'); panel.className = 'nb-panel'; panel.id = 'nbPanel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Trợ lý Nhịp'); panel.setAttribute('aria-hidden', 'true');
    panel.innerHTML = '<div class="nb-head">' + face() + '<div class="sp"><b>Nhịp</b><small id="nbSub">Trợ lý điều phối, trả lời bằng dữ liệu của đội</small></div><button type="button" data-nb="speak" aria-pressed="false" title="Đọc to câu trả lời">Đọc to</button><button type="button" data-nb="clear">Xoá</button><button type="button" data-nb="close" aria-label="Đóng trợ lý">Đóng</button></div>' +
      '<div class="nb-log" id="nbLog" aria-live="polite"></div><div class="nb-sug" id="nbSug"></div>' +
      '<form class="nb-form" id="nbForm"><textarea id="nbIn" rows="1" maxlength="600" placeholder="Hỏi về lô, việc, bản nộp hoặc nghiệp vụ" aria-label="Câu hỏi cho Nhịp"></textarea><button type="button" class="nb-mic" id="nbMic" aria-label="Nói câu hỏi" hidden><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button><button type="submit" id="nbSend" aria-label="Gửi"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l16-8-6 16-2-7-8-1z"/></svg></button></form>';
    document.body.appendChild(fab); document.body.appendChild(panel);
    var $log = panel.querySelector('#nbLog'), $in = panel.querySelector('#nbIn'), $sug = panel.querySelector('#nbSug'), $send = panel.querySelector('#nbSend');
    var speakOn = false; try { speakOn = localStorage.getItem('nhipSpeak') === '1'; } catch (e) { /* bỏ qua */ }
    var $spk = panel.querySelector('[data-nb="speak"]'); function spkUi() { $spk.setAttribute('aria-pressed', speakOn ? 'true' : 'false'); $spk.textContent = speakOn ? 'Đang đọc to' : 'Đọc to'; } spkUi();
    if (!('speechSynthesis' in window)) $spk.hidden = true;
    function say(t) { if (!speakOn || !('speechSynthesis' in window)) return; try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(String(t).replace(/https?:\/\/\S+/g, 'đường link').replace(/^[-•]\s*/gm, '').slice(0, 900)); u.lang = 'vi-VN'; u.rate = 1.05; speechSynthesis.speak(u); } catch (e) { /* bỏ qua */ } }
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, $mic = panel.querySelector('#nbMic'), rec = null;
    if (SR) { $mic.hidden = false; $mic.addEventListener('click', function () { if (rec) { rec.stop(); return; } rec = new SR(); rec.lang = 'vi-VN'; rec.interimResults = true; rec.maxAlternatives = 1; $mic.classList.add('on'); $mic.setAttribute('aria-label', 'Đang nghe, bấm để dừng');
      rec.onresult = function (e) { var t = ''; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; $in.value = t; if (e.results[e.results.length - 1].isFinal) { rec.stop(); } };
      rec.onend = function () { $mic.classList.remove('on'); $mic.setAttribute('aria-label', 'Nói câu hỏi'); rec = null; if ($in.value.trim()) panel.querySelector('#nbForm').requestSubmit(); };
      rec.onerror = function () { $mic.classList.remove('on'); rec = null; };
      try { rec.start(); } catch (e) { rec = null; $mic.classList.remove('on'); } }); }
    var tipShown = false; try { tipShown = !!localStorage.getItem('nhipBotTip'); } catch (e) { tipShown = true; }
    if (!tipShown) { var tip = document.createElement('div'); tip.className = 'nb-tip'; tip.innerHTML = 'Hỏi Nhịp tình hình lô, việc hôm nay hoặc nghiệp vụ<button type="button" aria-label="Tắt gợi ý">×</button>'; document.body.appendChild(tip); setTimeout(function () { if (B._tip) { B._tip.remove(); B._tip = null; } }, 9000); tip.querySelector('button').onclick = function () { tip.remove(); try { localStorage.setItem('nhipBotTip', '1'); } catch (e) { /* bỏ qua */ } }; B._tip = tip; }
    function save() { try { sessionStorage.setItem(key, JSON.stringify(log.slice(-30))); } catch (e) { /* bỏ qua */ } }
    function draw() {
      var hello = log.length ? '' : '<div class="nb-msg nb-bot"><p>Chào ' + h(cfg.name || 'bạn') + ', Nhịp đây. Hỏi Nhịp tình hình một lô, việc nên làm trước, bản nộp đang chờ, hoặc bất kỳ thuật ngữ nghiệp vụ nào.</p></div>';
      $log.innerHTML = hello + log.map(function (m) { return '<div class="nb-msg ' + (m.role === 'me' ? 'nb-me' : 'nb-bot') + '">' + (m.role === 'me' ? '<p>' + h(m.text) + '</p>' : fmt(m.text) + (m.by ? '<span class="nb-src">' + (m.by === 'gemini' ? 'Gemini đọc dữ liệu của Nhịp' : m.by === 'data' ? 'Trả lời thẳng từ dữ liệu của Nhịp' : 'Trả lời bằng dữ liệu và kho kiến thức của Nhịp') + '</span>' : '')) + '</div>'; }).join('') +
        (waiting ? '<div class="nb-typing nb-think">' + face('nb-think') + 'Nhịp đang xem dữ liệu</div>' : '');
      $sug.innerHTML = (waiting ? [] : sug).map(function (s) { return '<button type="button" data-nb-q="' + h(s) + '">' + h(s) + '</button>'; }).join('');
      $sug.hidden = waiting || !sug.length;
      $send.disabled = waiting;
      $log.scrollTop = $log.scrollHeight;
    }
    function open(on) {
      panel.classList.toggle('on', on); panel.setAttribute('aria-hidden', on ? 'false' : 'true'); fab.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (on) { if (B._tip) { B._tip.remove(); B._tip = null; try { localStorage.setItem('nhipBotTip', '1'); } catch (e) { /* bỏ qua */ } } draw(); setTimeout(function () { $in.focus(); }, 60); } else fab.focus();
    }
    B.open = function (q) { open(true); if (q) ask(q); };
    B.close = function () { if (panel.classList.contains('on')) open(false); };
    function ask(q) {
      q = String(q || '').trim(); if (!q || waiting) return;
      var hist = log.slice(-8).map(function (m) { return { role: m.role === 'me' ? 'user' : 'bot', text: m.text }; });
      log.push({ role: 'me', text: q }); waiting = true; save(); draw();
      Promise.resolve().then(function () { return cfg.ask(q, hist); }).then(function (r) {
        waiting = false; r = r || {};
        log.push({ role: 'bot', text: r.answer || r.error || 'Nhịp chưa trả lời được, thử lại sau vài giây.', by: r.by || '' });
        say(r.answer || r.error || '');
        if (r.suggest && r.suggest.length) sug = r.suggest; save(); draw();
      }).catch(function () { waiting = false; log.push({ role: 'bot', text: 'Chưa kết nối được máy chủ Nhịp. Kiểm tra mạng rồi hỏi lại.' }); save(); draw(); });
    }
    fab.addEventListener('click', function () { open(!panel.classList.contains('on')); });
    panel.addEventListener('click', function (e) {
      var b = e.target.closest('[data-nb],[data-nb-q],[data-nb-code]'); if (!b) return;
      if (b.dataset.nb === 'close') open(false);
      else if (b.dataset.nb === 'speak') { speakOn = !speakOn; try { localStorage.setItem('nhipSpeak', speakOn ? '1' : '0'); } catch (e) { /* bỏ qua */ } if (!speakOn && 'speechSynthesis' in window) speechSynthesis.cancel(); spkUi(); }
      else if (b.dataset.nb === 'clear') { log = []; save(); sug = cfg.suggest || sug; draw(); $in.focus(); }
      else if (b.dataset.nbQ) ask(b.dataset.nbQ);
      else if (b.dataset.nbCode) { if (cfg.onCode && cfg.onCode(b.dataset.nbCode) === true) return; ask((/^NH-/.test(b.dataset.nbCode) ? 'Việc ' : 'Lô ') + b.dataset.nbCode + ' đến đâu rồi?'); }
    });
    panel.querySelector('#nbForm').addEventListener('submit', function (e) { e.preventDefault(); var q = $in.value; $in.value = ''; $in.style.height = ''; ask(q); });
    $in.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); panel.querySelector('#nbForm').requestSubmit(); } });
    $in.addEventListener('input', function () { $in.style.height = 'auto'; $in.style.height = Math.min(110, $in.scrollHeight) + 'px'; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('on')) { e.stopPropagation(); open(false); } }, true);
    B.setSuggest = function (l) { if (l && l.length && !log.length) { sug = l; if (panel.classList.contains('on')) draw(); } };
    draw();
  };
})();

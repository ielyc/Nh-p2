// Đọc file và tin nhắn bằng quy tắc: nhanh, không cần mạng, không tốn hạn mức Gemini.
// Gemini chỉ được gọi khi quy tắc không đọc đủ (xem engine.js).
self.N = self.N || {};
(() => {
  const U = N.U;

  // ---------- 1. Booking / thông tin lô ----------
  const after = (text, re, len = 60) => {
    const m = text.match(re); if (!m) return '';
    const rest = text.slice(m.index + m[0].length, m.index + m[0].length + len);
    return rest.split(/[\n;]/)[0].replace(/^[\s:=-]+/, '').trim();
  };
  const line = (text, re) => { const m = text.match(re); return m ? m[1].trim() : ''; };

  function extractShipment(text, base) {
    const T = String(text || '');
    const s = {
      code: line(T, /(?:m[ãa]\s*l[ôo](?:\s*n[ộo]i\s*b[ộo])?|job\s*(?:no\.?|number)?|file\s*no\.?|your\s*ref(?:erence)?|customer\s*ref(?:erence)?|shipper'?s?\s*ref(?:erence)?|s[ốo]\s*job)\s*[:#.]?\s*([A-Z]{2,4}-\d{3,5})/i) || line(T, /\b(?:l[ôo])\s+([A-Z]{2,4}-\d{3,5})\b/i) || line(T, /\b([A-Z]{3}-\d{4})\b/),
      booking: line(T, /(?:booking|bkg)\s*(?:no\.?|number|ref(?:erence)?|s[ốo]|#)?\s*[:#.]?\s*([A-Z]{2,6}\d{5,})/i),
      container: line(T, /\b([A-Z]{3}U\d{7})\b/) || line(T, /\b([A-Z]{4}\d{7})\b/),
      containers: [...new Set((T.toUpperCase().match(/\b[A-Z]{3}U\d{7}\b/g) || []))],
      customer: line(T, /(?:shipper|kh[áa]ch\s*h[àa]ng|customer|ng[ưu][ờo]i\s*g[ửu]i\s*h[àa]ng)\s*(?:name)?\s*[:.]\s*([^\n]+)/i).replace(/\s{2,}.*$/, '').replace(/\s*\(.*?\)\s*$/, ''),
      contact: line(T, /(?:ng[ưu][ờo]i\s*li[êe]n\s*h[ệe][^:\n]*|contact(?:\s*person)?|attn)\s*[:.]\s*([^\n]+)/i).replace(/\s{2,}.*$/, '') || line(T, /c[ủu]a\s+((?:anh|ch[ịi])\s+[A-ZÀ-Ỹ][\wÀ-ỹ]*)/i),
      vessel: line(T, /(?:vessel(?:\s*\/\s*voy(?:age)?)?|t[àa]u\s*\/\s*chuy[ếe]n|feeder\s*vessel)\s*[:.]\s*([^\n]+)/i).replace(/\s{2,}.*$/, ''),
      pol: line(T, /(?:\bPOL\b|port\s*of\s*loading|c[ảa]ng\s*x[ếe]p)\s*[:.]\s*([^\n]+?)(?:\s{2,}|\s+POD|$)/im),
      pod: line(T, /(?:\bPOD\b|port\s*of\s*discharge|c[ảa]ng\s*d[ỡo])\s*[:.]\s*([^\n]+?)(?:\s{2,}|$)/im),
      cargo: line(T, /(?:h[àa]ng\s*ho[áa]|commodity|description\s*of\s*goods|cargo)\s*[:.]\s*([^\n]+)/i).replace(/\s{2,}.*$/, ''),
      equipment: line(T, /(?:equipment|container\s*type|lo[ạa]i\s*cont)\s*[:.]\s*([^\n]+)/i).replace(/\s{2,}.*$/, ''),
      cutoffs: {}
    };
    const anchors = {
      si: /(?:cut[\s-]*off\s*SI|SI\s*(?:cut[\s-]*off|closing|deadline)|doc(?:ument(?:ation)?)?s?\s*(?:cut[\s-]*off|closing|deadline)|shipping\s*instruction\s*(?:cut[\s-]*off|closing|deadline)|h[ạa]n\s*(?:n[ộo]p\s*)?SI)\b/i,
      vgm: /(?:cut[\s-]*off\s*VGM|VGM\s*(?:cut[\s-]*off|closing|deadline|submission)|h[ạa]n\s*VGM)\b/i,
      cy: /(?:(?:CY|port|cargo|terminal|gate)\s*(?:cut[\s-]*off|closing)(?:\s*\([^)]*\))?|cut[\s-]*off\s*(?:CY|h[àa]ng)|h[àa]ng\s*v[àa]o\s*c[ảa]ng(?:\s*tr[ưu][ớo]c)?|gate[\s-]*in(?:\s*deadline)?)/i,
      etd: /(?:\bETD\b|estimated\s*(?:time\s*of\s*)?departure|ng[àa]y\s*t[àa]u\s*ch[ạa]y)/i
    };
    for (const [k, re] of Object.entries(anchors)) {
      const v = after(T, re, 60);
      const ms = v ? U.parseWhen(v, base) : null;
      if (ms) s.cutoffs[k] = ms;
    }
    if (s.cutoffs.etd) { const d = new Date(s.cutoffs.etd); if (d.getHours() === 17 && d.getMinutes() === 0) { d.setHours(8, 0); s.cutoffs.etd = d.getTime(); } }
    const signals = ['code', 'booking', 'container'].filter((k) => s[k]).length + Object.keys(s.cutoffs).length;
    s.isShipment = signals >= 2 && Object.keys(s.cutoffs).some((k) => k !== 'etd');
    s.missing = ['code', 'booking'].filter((k) => !s[k]).concat(['si', 'vgm', 'cy'].filter((k) => !s.cutoffs[k]));
    return s;
  }

  // ---------- 2. Danh sách việc dạng bảng (CSV) ----------
  function parseTable(text, base) {
    const rows = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (rows.length < 2) return null;
    const sep = [',', ';', '\t', '|'].map((c) => [c, rows[0].split(c).length]).sort((a, b) => b[1] - a[1])[0];
    if (sep[1] < 2) return null;
    const split = (l) => l.split(sep[0]).map((c) => c.trim().replace(/^"|"$/g, ''));
    const head = split(rows[0]).map(U.norm);
    const col = (...keys) => head.findIndex((h) => keys.some((k) => h.includes(k)));
    const ci = { title: col('viec', 'task', 'noi dung', 'cong viec'), who: col('nguoi', 'phu trach', 'assignee', 'nhan vien', 'vai tro', 'role'), due: col('han', 'deadline', 'due'), ship: col('lo', 'shipment', 'job') };
    if (ci.title < 0) return null;
    return rows.slice(1).map(split).filter((c) => c[ci.title]).map((c) => ({
      title: c[ci.title], who: ci.who >= 0 ? c[ci.who] : '', due: ci.due >= 0 ? U.parseWhen(c[ci.due], base) : null, shipment: ci.ship >= 0 ? c[ci.ship] : ''
    }));
  }

  // ---------- 3. Yêu cầu tự do: tách từng dòng thành việc (dự phòng khi không có Gemini) ----------
  function splitLines(text, base) {
    const all = String(text || '').split(/\r?\n/);
    const bullets = all.filter((l) => /^\s*(?:[-*+\u2022]|\d+[.)])\s+/.test(l));
    const src = bullets.length >= 2 ? bullets.join('\n') : all.filter((l) => !/^\s*(from|to|cc|subject|date|tiêu đề|chào|kính gửi|dear|cảm ơn|thanks|best|trân trọng)\b/i.test(l)).join('\n');
    return src.split(/\r?\n|;|\u2022/).map((l) => l.replace(/^\s*(?:[-*+]|\d+[.)])\s*/, '').trim()).filter((l) => l.length > 6 && l.length < 260 && !/:\s*$/.test(l)).slice(0, 15).map((l) => ({ title: l.replace(/\s*(?:trước|hạn|deadline)\s.*$/i, '').trim() || l, who: '', due: U.parseWhen(l, base) }));
  }

  // ---------- 4. Tin nhân viên trả lời ----------
  // Trả về ý định; không quyết định việc nào (engine làm việc đó).
  function parseReply(raw) {
    const text = String(raw || '').trim();
    const t = U.norm(text);
    const code = (text.match(/\b(NH-?\d{2,4})\b/i) || [])[1];
    const out = { text, t, code: code ? code.toUpperCase().replace(/^NH-?/, 'NH-') : null };
    const reg = text.match(/^\/?(?:đăng\s*ký|dang\s*ky|dangky|dk)\s+(.+)$/i);
    if (reg) return Object.assign(out, { intent: 'register', name: reg[1].trim() });
    if (/^\/?(help|huong dan|lenh|menu|\?)$/.test(t)) return Object.assign(out, { intent: 'help' });
    if (/^\d{1,2}$/.test(t)) return Object.assign(out, { intent: 'choice', num: +t });
    if (/^\/?(viec|viec cua (toi|em|minh)|ds viec|danh sach( viec)?|task)$/.test(t)) return Object.assign(out, { intent: 'list' });
    if (/^\/?(duyet|dong y|approve)\b/.test(t) || (/^(ok|oke|okela|dong y)$/.test(t))) out.approveWord = true;
    if (/\bchua (xong|hoan thanh|nop|co|kip|lam|duoc)\b/.test(t)) {
      if (/\b(vi|do|cho|thieu|vuong|ket|khach)\b/.test(t)) return Object.assign(out, { intent: 'blocked', reason: text });
      return Object.assign(out, { intent: 'progress', pct: null });
    }
    if (/^\/?xong\b|\b(da xong|xong roi|hoan thanh|hoan tat|done|da nop|da khai|da gui|da ha|da xuat|da gate|da can|da dieu)\b|\bxong\b/.test(t)) return Object.assign(out, { intent: 'done' });
    if (/^\/?vuong\b|\b(vuong|ket|bi chan|khong the|khong kip|tre vi|cho khach|thieu)\b/.test(t)) return Object.assign(out, { intent: 'blocked', reason: text.replace(/^\/?(v[ưu][ớo]ng|k[ẹe]t)\s*(NH-?\d+)?\s*[:,-]?\s*/i, '').trim() || text });
    if (/\b(gia han|xin them|doi han|lui han|cho em them|xin doi)\b/.test(t)) return Object.assign(out, { intent: 'extend' });
    const pct = t.match(/(?:\/tiendo\s*(?:nh-?\d+)?\s*|tien do\s*|duoc\s*)(\d{1,3})\s*%?|(\d{1,3})\s*%/);
    if (pct) return Object.assign(out, { intent: 'progress', pct: Math.min(100, +(pct[1] || pct[2])) });
    if (/^\/?(nhan|ok|oke|okela|da nhan|em nhan|nhan viec|nhan roi|ro|da ro)\b/.test(t)) return Object.assign(out, { intent: 'accept' });
    if (/\?$/.test(text) || /^(ai|lo|bao gio|con gi|tinh hinh|sao|the nao|hom nay)\b/.test(t)) return Object.assign(out, { intent: 'ask' });
    return Object.assign(out, { intent: 'unknown' });
  }

  // Trưởng nhóm báo đổi mốc: "dời cut-off SI lô HCM-0412 sang 14h mai"
  function parseCutoffChange(raw, base) {
    const t = U.norm(raw);
    const booking = (String(raw).match(/booking\s*(?:no\.?|number|s[ốo])?\s*[:#]?\s*([A-Z]{2,5}\d{5,})/i) || [])[1] || null;
    const anyCode = (String(raw).match(/\b([A-Z]{2,4}-\d{3,5})\b/) || [])[1] || null;
    // Tiếng Việt: "dời cut-off SI lô HCM-0412 sang 14h mai"
    let m = t.match(/(?:doi|lui|chuyen|thay doi|cap nhat|dieu chinh)\s*(?:gio\s*)?(?:cut[\s-]*off|han)\s*(si|vgm|cy|hang|etd)\b(?:.*?\b(?:lo\s*)?([a-z]{2,4}-\d{3,5}))?.*?\b(?:sang|thanh|den|toi|la|moi)\s*:?\s+(.+)$/);
    // Thông báo hãng tàu tiếng Anh: "SI cut-off ... revised to 14:00 28/12/2026" hoặc "New SI cut-off: ..."
    if (!m) { const e = t.match(/(si|vgm|cy|doc(?:ument)?)\s*cut[\s-]*off[^\n]*?(?:revised|changed|amended|moved|extended|postponed|updated)\s*(?:to|until|:)\s*([^\n]+)/) || t.match(/new\s*(si|vgm|cy|doc(?:ument)?)\s*cut[\s-]*off\s*[:=]?\s*([^\n]+)/); if (e) m = [e[0], e[1], null, e[2]]; }
    if (!m) return null;
    const when = U.parseWhen(m[3], base);
    if (!when) return null;
    const a = m[1] === 'hang' ? 'cy' : /^doc/.test(m[1]) ? 'si' : m[1];
    return { anchor: a, code: m[2] ? m[2].toUpperCase() : anyCode, booking, when };
  }

  const P = (N.P = { extractShipment, parseTable, splitLines, parseReply, parseCutoffChange });

  // Số kiểm tra container theo ISO 6346 (bắt lỗi gõ nhầm số cont)
  const L = {}; (() => { let n = 10; for (let c = 65; c <= 90; c++) { if (n % 11 === 0) n++; L[String.fromCharCode(c)] = n; n++; } })();
  P.checkDigit = (code) => { const s = String(code || '').toUpperCase(); if (!/^[A-Z]{4}\d{6,7}$/.test(s)) return null; let t = 0; for (let i = 0; i < 10; i++) t += (/\d/.test(s[i]) ? +s[i] : L[s[i]]) * 2 ** i; return t % 11 % 10; };
  P.dataChecks = (text, sh) => {
    const notes = [];
    const conts = [...new Set((String(text).toUpperCase().match(/\b[A-Z]{3}U\d{7}\b/g) || []))];
    conts.forEach((c) => { const d = P.checkDigit(c); if (d !== null && d !== +c[10]) notes.push('Số container ' + c + ' sai số kiểm tra (chữ số cuối đúng ra là ' + d + '). Có thể gõ nhầm, hỏi lại hãng tàu hoặc khách trước khi soạn SI.'); });
    const c = (sh && sh.cutoffs) || {};
    if (c.vgm && c.cy && c.vgm > c.cy) notes.push('Cut-off VGM sau CY cut-off, khác thông lệ. Kiểm lại booking.');
    if (c.etd && [c.si, c.vgm, c.cy].some((x) => x && x >= c.etd)) notes.push('Có mốc cut-off trùng hoặc sau ETD. Kiểm lại booking.');
    return notes;
  };
})();

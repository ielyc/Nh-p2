// Đọc danh sách nhân sự từ file danh bạ (.vcf), bảng (.csv) hoặc kết quả đọc thẻ. Đoán vai trò từ chức danh.
self.N = self.N || {};
(() => {
  const U = N.U;
  const ROLE_BY_TITLE = [
    ['manager', /(truong nhom|truong phong|quan ly|manager|lead|giam doc|dieu phoi)/],
    ['docs', /(chung tu|documentation|docs|document)/],
    ['acct', /(ke toan|accounting|accountant|tai chinh)/],
    ['ops', /(hien truong|dieu do|operation|ops|giao nhan|field|kho|van hanh)/],
    ['sales', /(sales|kinh doanh|cs\b|customer service|cham soc khach)/]
  ];
  const roleOf = (title) => { const t = U.norm(title); const hit = ROLE_BY_TITLE.find(([, re]) => re.test(t)); return hit ? hit[0] : 'ops'; };
  // Tên gọi trong nhóm: hai chữ cuối (Nguyễn Ngọc Trâm -> Ngọc Trâm)
  const shortName = (full) => { const w = String(full || '').trim().split(/\s+/); return w.length > 2 ? w.slice(-2).join(' ') : w.join(' '); };
  function fromVcf(text) {
    return String(text || '').split(/BEGIN:VCARD/i).slice(1).map((card) => {
      const get = (k) => { const m = card.match(new RegExp('^' + k + '(?:;[^:\\n]*)?:(.*)$', 'im')); return m ? m[1].trim() : ''; };
      const full = get('FN') || get('N').split(';').filter(Boolean).reverse().join(' ');
      const title = get('TITLE') || get('ROLE');
      return { name: shortName(full), full, title, email: get('EMAIL'), phone: get('TEL'), role: roleOf(title) };
    }).filter((p) => p.name);
  }
  function fromCsv(text) {
    const rows = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (rows.length < 2) return [];
    const sep = [',', ';', '\t'].map((c) => [c, rows[0].split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
    const head = rows[0].split(sep).map(U.norm);
    const col = (...k) => head.findIndex((h) => k.some((x) => h.includes(x)));
    const ci = { name: col('ho ten', 'ten', 'name'), title: col('chuc danh', 'vi tri', 'bo phan', 'title', 'position', 'role'), email: col('email', 'mail'), phone: col('dien thoai', 'sdt', 'phone') };
    if (ci.name < 0) return [];
    return rows.slice(1).map((l) => l.split(sep).map((c) => c.trim().replace(/^"|"$/g, ''))).filter((c) => c[ci.name]).map((c) => {
      const title = ci.title >= 0 ? c[ci.title] : '';
      return { name: shortName(c[ci.name]), full: c[ci.name], title, email: ci.email >= 0 ? c[ci.email] : '', phone: ci.phone >= 0 ? c[ci.phone] : '', role: roleOf(title) };
    });
  }
  N.PEOPLE = { fromVcf, fromCsv, roleOf, shortName };
})();

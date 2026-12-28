// Tiện ích dùng chung: chuẩn hoá chữ, định dạng giờ, đọc ngày giờ tiếng Việt.
// Không gọi mạng, không đụng storage. Chạy được trong service worker, trang web và Node (test).
self.N = self.N || {};
(() => {
  const U = (N.U = {});
  const pad = (U.pad = (n) => String(n).padStart(2, '0'));
  U.norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
  U.uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  U.hash = (s) => { let h = 5381; s = String(s); for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); };
  const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  U.hm = (ms) => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  U.dm = (ms) => { const d = new Date(ms); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1); };
  U.when = (ms) => (ms ? U.hm(ms) + ' ' + DOW[new Date(ms).getDay()] + ' ' + U.dm(ms) : 'chưa có hạn');
  U.stamp = (ms) => U.dm(ms) + ' ' + U.hm(ms);
  U.dur = (ms) => {
    const neg = ms < 0; ms = Math.abs(ms);
    const m = Math.round(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
    const s = d >= 1 ? d + ' ngày' + (h % 24 ? ' ' + (h % 24) + ' giờ' : '') : h >= 1 ? h + ' giờ' + (m % 60 ? ' ' + (m % 60) + ' phút' : '') : Math.max(m, 0) + ' phút';
    return neg ? 'quá ' + s : 'còn ' + s;
  };
  // Bỏ phần đầu email (.eml): giữ tiêu đề và nội dung chính, bỏ lời chào và chữ ký
  U.cleanMail = (text) => {
    const t = String(text || '').replace(/\r/g, '');
    if (!/^(from|to|subject|date|content-[a-z-]+|mime-version|message-id)\s*:/im.test(t.split('\n\n')[0] || '')) return { subject: '', body: t.trim() };
    const i = t.indexOf('\n\n'); const head = i < 0 ? t : t.slice(0, i), body = i < 0 ? '' : t.slice(i + 2);
    const subject = ((head.match(/^subject\s*:\s*(.+)$/im) || [])[1] || '').trim();
    const lines = body.split('\n').filter((l) => !/^\s*(chào|kính gửi|dear|hi)\b/i.test(l) && !/^\s*\(?mẫu demo/i.test(l) && !/^\s*--\s*$/.test(l));
    const sig = lines.findIndex((l) => /^\s*(trân trọng|thanks|best regards|regards)\b/i.test(l));
    return { subject, body: (sig > 0 ? lines.slice(0, sig) : lines).join('\n').replace(/\n{3,}/g, '\n\n').trim() };
  };
  U.esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Đọc thời điểm từ câu tiếng Việt hoặc định dạng booking. Trả về mili giây, hoặc null nếu không chắc.
  const WD = { 'chu nhat': 0, cn: 0, hai: 1, '2': 1, ba: 2, '3': 2, tu: 3, '4': 3, nam: 4, '5': 4, sau: 5, '6': 5, bay: 6, '7': 6 };
  function hourOf(h, mi, part) {
    h = +h; mi = +(mi || 0);
    const p = U.norm(part || '');
    if ((/chieu|toi|pm/.test(p)) && h < 12) h += 12;
    if (/\bam\b/.test(p) && h === 12) h = 0;
    if (/trua/.test(p) && h < 6) h += 12;
    if (h > 23 || mi > 59) return null;
    return [h, mi];
  }
  const yearOf = (y, base) => (!y ? new Date(base).getFullYear() : y.length === 2 ? 2000 + +y : +y);
  U.parseWhen = (raw, base) => {
    const t = U.norm(raw).replace(/(\d)\s*gio\b/g, '$1h');
    let m;
    if ((m = t.match(/(\d{4})-(\d{2})-(\d{2})[ t](\d{1,2}):(\d{2})/))) return new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).getTime();
    // Kiểu hãng tàu: 29-DEC-2026 10:00, 29 Dec 2026 10:00 AM, Dec 29, 2026 10:00
    const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
    if ((m = t.match(/(\d{1,2})[\s\-\/.]*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s\-\/.,]*(\d{2,4})[\s,]*(?:at\s*)?(\d{1,2})[:h.](\d{2})\s*(am|pm)?/))) {
      const hm = hourOf(m[4], m[5], m[6]); if (hm) return new Date(yearOf(m[3], base), MON[m[2]], +m[1], hm[0], hm[1]).getTime();
    }
    if ((m = t.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s\-.]*(\d{1,2})(?:st|nd|rd|th)?[\s,]+(\d{4})[\s,]*(?:at\s*)?(\d{1,2})[:h.](\d{2})\s*(am|pm)?/))) {
      const hm = hourOf(m[4], m[5], m[6]); if (hm) return new Date(+m[3], MON[m[1]], +m[2], hm[0], hm[1]).getTime();
    }
    if ((m = t.match(/(\d{1,2})[\s\-\/.]*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s\-\/.,]*(\d{4})/))) return new Date(+m[3], MON[m[2]], +m[1], 17, 0).getTime();
    // ngày rồi giờ: 28/12/2026 10:00, 28/12 luc 10h
    if ((m = t.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\s*(?:,|luc|-)?\s*(\d{1,2})\s*[h:]\s*(\d{2})?\s*(sang|chieu|toi|trua|am|pm)?/))) {
      const hm = hourOf(m[4], m[5], m[6]); if (hm) return new Date(yearOf(m[3], base), m[2] - 1, +m[1], hm[0], hm[1]).getTime();
    }
    // giờ rồi ngày: 10:00 28/12/2026, 14h ngay 28/12
    if ((m = t.match(/(\d{1,2})\s*[h:]\s*(\d{2})?\s*(sang|chieu|toi|trua|am|pm)?\s*(?:,|ngay|-)?\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/))) {
      const hm = hourOf(m[1], m[2], m[3]); if (hm) return new Date(yearOf(m[6], base), m[5] - 1, +m[4], hm[0], hm[1]).getTime();
    }
    // giờ + ngày tương đối: 10h sang mai, 2h chieu thu 3, 17h hom nay
    if ((m = t.match(/(\d{1,2})\s*[h:]\s*(\d{2})?\s*(sang|chieu|toi|trua)?\s*(hom nay|nay|ngay mai|mai|ngay mot|mot|ngay kia|thu\s*(?:[2-7]|hai|ba|tu|nam|sau|bay)|chu nhat)?/))) {
      const hm = hourOf(m[1], m[2], m[3]); if (!hm) return null;
      const d = new Date(base); d.setHours(hm[0], hm[1], 0, 0);
      const rel = m[4] || '';
      if (/mot|kia/.test(rel)) d.setDate(d.getDate() + 2);
      else if (/mai/.test(rel)) d.setDate(d.getDate() + 1);
      else if (/thu|chu nhat/.test(rel)) {
        const key = rel.replace(/^thu\s*/, '');
        const want = WD[key]; const diff = ((want - d.getDay()) + 7) % 7 || 7; d.setDate(d.getDate() + diff);
      } else if (!rel && d.getTime() < base) d.setDate(d.getDate() + 1);
      return d.getTime();
    }
    // chỉ có ngày: 30/12/2026 -> 17:00 ngày đó
    if ((m = t.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/))) return new Date(yearOf(m[3], base), m[2] - 1, +m[1], 17, 0).getTime();
    if (/\bmai\b/.test(t)) { const d = new Date(base); d.setDate(d.getDate() + 1); d.setHours(17, 0, 0, 0); return d.getTime(); }
    return null;
  };
})();

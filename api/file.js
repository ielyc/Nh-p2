// Mở tệp đính kèm bản nộp: GET /api/file?id=...&s=<chữ ký>
const files = require('../server/files');
module.exports = async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    const r = await files.get(u.searchParams.get('id'), u.searchParams.get('s'));
    if (r.status !== 200) { res.statusCode = r.status; res.setHeader('content-type', 'text/plain; charset=utf-8'); return res.end(r.status === 404 ? 'Tệp không còn (Nhịp giữ tệp 45 ngày).' : 'Link tệp không đúng.'); }
    const f = r.file, buf = Buffer.from(f.data, 'base64');
    const inline = /^(application\/pdf|image\/|text\/)/.test(f.type) && u.searchParams.get('dl') !== '1';
    res.statusCode = 200;
    res.setHeader('content-type', f.type || 'application/octet-stream');
    res.setHeader('content-length', buf.length);
    res.setHeader('cache-control', 'private, max-age=3600');
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader('content-disposition', (inline ? 'inline' : 'attachment') + "; filename*=UTF-8''" + encodeURIComponent(f.name));
    res.end(buf);
  } catch (e) { console.error('file', e); res.statusCode = 500; res.end('Lỗi đọc tệp'); }
};

// Tệp đính kèm bản nộp: lưu ngay trong Upstash (không cần thêm dịch vụ), mỗi tệp tối đa 3 MB, giữ 45 ngày.
// Link mở tệp có chữ ký riêng nên không đoán được; ai có link mới mở được, giống chia sẻ "có đường liên kết".
const crypto = require('crypto');
const store = require('./store');
const MAX = 3 * 1024 * 1024, TTL = 45 * 24 * 3600, QUOTA = 150 * 1024 * 1024;
const OK_EXT = /\.(pdf|png|jpe?g|webp|heic|gif|xlsx?|csv|docx?|txt|zip|eml|msg)$/i;
const MIME = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xls: 'application/vnd.ms-excel', csv: 'text/csv; charset=utf-8', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', doc: 'application/msword', txt: 'text/plain; charset=utf-8', zip: 'application/zip', eml: 'message/rfc822', msg: 'application/vnd.ms-outlook' };

async function fileKey() { let k = await store.get('fileKey'); if (!k) { k = crypto.randomBytes(16).toString('hex'); await store.set('fileKey', k); } return k; }
const sign = (key, id) => crypto.createHash('sha256').update('nhip-file|' + key + '|' + id).digest('hex').slice(0, 24);
const cleanName = (n) => String(n || 'tep').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').replace(/\s+/g, ' ').trim().slice(0, 120) || 'tep';

async function put({ name, data }, host) {
  name = cleanName(name);
  if (!OK_EXT.test(name)) return { error: 'Chỉ nhận PDF, ảnh, Excel, Word, CSV, TXT, ZIP hoặc email (.eml, .msg): ' + name };
  const b64 = String(data || '').replace(/^data:[^,]*,/, '');
  if (!b64) return { error: 'Tệp rỗng: ' + name };
  const size = Math.floor(b64.length * 3 / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0);
  if (size > MAX) return { error: name + ' nặng ' + (size / 1048576).toFixed(1).replace('.', ',') + ' MB, quá giới hạn 3 MB. Nén PDF hoặc gửi link Google Drive.' };
  const meta = (await store.get('filesMeta')) || { bytes: 0, n: 0, since: Date.now() };
  if (Date.now() - meta.since > TTL * 1000) { meta.bytes = 0; meta.n = 0; meta.since = Date.now(); }
  if (meta.bytes + size > QUOTA) return { error: 'Kho tệp của Nhịp đã gần đầy (150 MB). Gửi link Google Drive thay cho tệp.' };
  const id = crypto.randomBytes(9).toString('base64url');
  const ext = name.split('.').pop().toLowerCase();
  await store.setEx('file:' + id, { name, type: MIME[ext] || 'application/octet-stream', size, data: b64, at: Date.now() }, TTL);
  meta.bytes += size; meta.n++; await store.set('filesMeta', meta);
  const s = sign(await fileKey(), id);
  const path = '/api/file?id=' + id + '&s=' + s;
  return { file: { id, name, size, type: MIME[ext] || '', url: (host || '') + path } };
}
async function get(id, s) {
  if (!id || !s || s !== sign(await fileKey(), id)) return { status: 403 };
  const f = await store.get('file:' + id);
  if (!f) return { status: 404 };
  return { status: 200, file: f };
}
module.exports = { put, get, MAX };

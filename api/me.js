// Trang việc của từng nhân viên: GET ?t=<mã> xem việc; POST { t, action, taskId, note, link } nhận việc, nộp bản, báo vướng.
const core = require('../server/core');
const { body, send } = require('./_util');
module.exports = async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    const b = req.method === 'POST' ? await body(req) : null;
    const r = await core.me((b && b.t) || u.searchParams.get('t') || '', b);
    send(res, r.status, r.body);
  } catch (e) { console.error('me', e); send(res, 200, { ok: false, error: e.busy ? e.message : 'Máy chủ Nhịp lỗi, thử lại sau vài giây' }); }
};

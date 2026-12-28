// Zalo Bot đẩy tin vào đây (webhook). Kiểm tra mã bí mật ở header X-Bot-Api-Secret-Token.
const core = require('../server/core');
const { body, send } = require('./_util');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 200, { ok: true, app: 'Nhịp' });
  try { const r = await core.webhook(req.headers, await body(req)); send(res, r.status, r.body); }
  catch (e) { console.error('zalo', e); send(res, 200, { ok: false }); }
};

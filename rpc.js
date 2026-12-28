// Trang quản lý gọi vào đây: { pw, msg: { cmd, ... }, rev }
const core = require('../server/core');
const { body, send } = require('./_util');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { ok: false });
  try { send(res, 200, await core.rpc(await body(req), { host: req.headers['x-forwarded-host'] || req.headers.host || '' })); }
  catch (e) { console.error('rpc', e); send(res, 200, { auth: true, res: { ok: false, error: e.busy ? e.message : 'Máy chủ Nhịp lỗi: ' + (e.message || e) } }); }
};

// Gọi mỗi phút (cron-job.org) để nhắc hạn, dự báo trễ, gửi hàng đợi. Vercel cron gói Hobby chỉ chạy mỗi ngày một lần.
const core = require('../server/core');
const { send } = require('./_util');
module.exports = async (req, res) => {
  try { const u = new URL(req.url, 'http://x'); const r = await core.tick(u.searchParams.get('key') || '', req.headers.authorization || ''); send(res, r.status, r.body); }
  catch (e) { console.error('tick', e); send(res, 200, { ok: false, error: e.message }); }
};

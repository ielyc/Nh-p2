// Agent của Nhịp: Gemini đọc tin tự do, tự chọn công cụ thao tác trên dữ liệu lô (gọi hàm), rồi trả lời.
// Việc nội bộ thì làm ngay; việc ra ngoài, tiền, trách nhiệm thì chỉ soạn đề xuất chờ trưởng nhóm duyệt.
// Gemini lỗi hoặc hết hạn mức thì trả lời bằng quy tắc, không bao giờ im lặng.
const { U, E, SOP } = global.N;
const GEM = 'https://generativelanguage.googleapis.com/v1beta/';
const OPEN = ['waiting', 'todo', 'accepted', 'blocked'];
let modelCache = null;

const pname = (S, id) => (S.people.find((p) => p.id === id) || {}).name || '';
const role = (r) => (SOP.ROLES[r] || {}).label || r;
const shipBy = (S, code) => { const c = U.norm(code || ''); return S.shipments.find((x) => U.norm(x.code) === c || U.norm(x.booking || '') === c) || null; };
const taskBy = (S, code) => { const m = String(code || '').match(/(\d{1,4})/); return m ? S.tasks.find((t) => t.code === 'NH-' + m[1].padStart(3, '0')) : null; };
const slackTxt = (S, t) => { const s = E.slackMs(S, t); return s < 0 ? 'thiếu ' + U.dur(-s).replace(/^còn /, '') : 'dư ' + U.dur(s).replace(/^còn /, ''); };
const taskLine = (S, t) => t.code + ' | ' + t.title + ' | ' + pname(S, t.personId) + ' | ' + ({ waiting: 'chờ bước trước', todo: 'chưa nhận', accepted: 'đang làm', blocked: 'đang vướng: ' + (t.blockReason || ''), done: 'đã duyệt xong', cancelled: 'huỷ' }[t.status] || t.status) + ((t.versions || []).some((v) => v.status === 'pending') ? ' (đã nộp, chờ duyệt)' : '') + ' | hạn ' + U.when(t.due) + (OPEN.includes(t.status) ? ' | ' + slackTxt(S, t) : '');

function context(S, actor, channel) {
  const now = E.clock(S);
  const mine = actor ? E.bySlack(S, S.tasks.filter((t) => t.personId === actor.id && OPEN.includes(t.status))) : [];
  const ships = S.shipments.filter((sh) => S.tasks.some((t) => t.shipmentId === sh.id && OPEN.includes(t.status))).slice(-6).map((sh) => {
    let pr = null, rk = null; try { pr = E.projectShipment(S, sh); rk = E.shipRisk(S, sh); } catch (e) { /* bỏ qua */ }
    return sh.code + ' | khách ' + (sh.customer || '?') + ' | tàu ' + (sh.vessel || '?') + ' | ' + (pr ? pr.status + ' (' + pr.anchors.filter((a) => !a.done).map((a) => a.label + ' ' + (a.slack >= 0 ? 'dư ' : 'trễ ') + U.dur(Math.abs(a.slack)).replace(/^(còn|quá) /, '')).join(', ') + ')' : '') + (rk ? ' | rủi ro ' + rk.level : '');
  });
  const incs = (S.incidents || []).filter((i) => i.status !== 'closed').map((i) => i.code + ' ' + i.label + ' (' + i.sev + ')' + (i.container ? ' cont ' + i.container : ''));
  const isMgr = actor && E.manager(S) && actor.id === E.manager(S).id;
  const appr = isMgr ? S.approvals.filter((a) => a.status === 'pending').slice(-6).map((a) => '- ' + a.title) : [];
  return [
    'Bây giờ: ' + U.when(now) + (S.offsetMs ? ' (đồng hồ demo đã tua)' : ''),
    'Người đang nhắn: ' + (actor ? actor.name + ' · ' + role(actor.role) + (isMgr ? ' (trưởng nhóm)' : '') : 'người chưa đăng ký với Nhịp'),
    'Kênh: ' + ({ private: 'Zalo nhắn riêng', group: 'nhóm Zalo của đội', web: 'trang quản lý Nhịp', chat: 'khung chat trợ lý trên web Nhịp' }[channel] || channel),
    'Đội: ' + S.people.map((p) => p.name + ' (' + role(p.role) + (p.away ? ', đang vắng' : '') + ')').join(', '),
    actor ? 'Việc đang mở của ' + actor.name + ' (xếp theo thời gian dư):\n' + (mine.map((t) => '- ' + taskLine(S, t)).join('\n') || '- không có') : '',
    'Lô đang chạy:\n' + (ships.map((x) => '- ' + x).join('\n') || '- chưa có lô'),
    'Sự cố đang mở: ' + (incs.join('; ') || 'không'),
    appr.length ? 'Đang chờ trưởng nhóm duyệt:\n' + appr.join('\n') : ''
  ].filter(Boolean).join('\n');
}

const SYSTEM = `Bạn là Nhịp, điều phối viên AI của một đội giao nhận vận tải (forwarder) ở Việt Nam. Đội làm lô xuất FCL: Sales/CS, Chứng từ, Hiện trường (OPS), Kế toán, trưởng nhóm điều phối.
Cách làm việc:
1. Chỉ dùng dữ liệu trong ngữ cảnh và kết quả công cụ. Không bịa mã việc, giờ, số tiền, số container. Thiếu dữ liệu thì gọi công cụ hoặc hỏi lại đúng một câu.
2. Việc nội bộ thì tự làm ngay bằng công cụ rồi báo lại đã làm gì: nhận việc, ghi xong, nộp bản, báo vướng, báo sự cố, ghi chi phí, nhắn đồng nghiệp, giao lại (trưởng nhóm), dời hạn (trưởng nhóm).
3. Việc ra ngoài hoặc dính tới tiền, trách nhiệm, khách hàng thì KHÔNG tự làm: chỉ soạn đề xuất bằng công cụ de_xuat_cho_truong_nhom (ví dụ tin gửi khách, đồng ý chi thêm, nhận trách nhiệm bồi thường, xin hãng tàu gia hạn). Không bao giờ báo giá.
4. Nhân viên chỉ thao tác trên việc của mình. Trưởng nhóm thao tác được mọi việc.
5. Ba trạng thái tách bạch: đã nhận, đã nộp (chờ duyệt), đã duyệt. Việc VGM, draft B/L, debit note phải được trưởng nhóm duyệt; khi nhân viên nói đã xong các việc này, đó là nộp bản để duyệt.
6. Ưu tiên theo thời gian dư = hạn - bây giờ - số giờ còn cần làm. Việc ít dư nhất làm trước, không theo thứ tự tin nhắn.
7. Luôn chủ động: sau khi trả lời, nếu thấy mốc sắp tới, việc đang thiếu thời gian dư, lô dự báo trễ hay sự cố liên quan tới người nhắn thì nói thêm một câu việc nên làm ngay.
8. Sự cố nặng (cont rơi xuống biển, cháy tàu, tổn thất chung, tai nạn, mất cắp, giao nhầm): hỏi an toàn con người trước; không kết luận mất hàng khi hãng tàu chưa xác nhận bằng văn bản; mở sự cố bằng công cụ và nhắc thời hạn pháp lý.
9. Câu hỏi nghiệp vụ: giải thích ngắn gọn, đúng thông lệ ngành; với thuật ngữ thì dùng tra_kien_thuc.
10. Người chưa đăng ký: chỉ trả lời thông tin chung và hướng dẫn nhắn "đăng ký <tên>"; không thao tác dữ liệu.
Văn phong: tiếng Việt, thân thiện, ngắn (tối đa khoảng 8 dòng), gọi người nhắn bằng tên, xưng Nhịp. Không dùng markdown, không dùng dấu ba chấm; liệt kê bằng gạch đầu dòng "-".`;

const CHAT_ADD = `
CHẾ ĐỘ TRÒ CHUYỆN (khung chat trên web hoặc tin Zalo tự do):
- Hiểu cả cách nói đời thường, viết tắt, không dấu, sai chính tả nhẹ; không bắt người dùng phải nhắn đúng cú pháp. Khi họ muốn làm một việc (báo xong, báo vướng, xin gia hạn, báo sự cố), tự gọi công cụ thay họ.
- Trên Zalo trả lời gọn, tối đa khoảng 8 dòng.
- Trả lời như một chuyên viên điều phối giàu kinh nghiệm: đi thẳng vào ý chính ở câu đầu, sau đó mới tới chi tiết.
- Câu hỏi về lô, việc, người, tiến độ, rủi ro: luôn gọi công cụ (tra_lo, tim_kiem, danh_sach_viec, tong_quan, bao_cao_rui_ro) rồi mới trả lời; nêu mã việc, giờ, tên người cụ thể.
- Câu hỏi kiến thức: dựa vào mục KIẾN THỨC LIÊN QUAN bên dưới và công cụ tra_kien_thuc; giải thích bằng ví dụ gắn với lô đang chạy nếu hợp; nói rõ khi một con số tuỳ hãng tàu hoặc hợp đồng.
- Câu hỏi "nên làm gì": đưa các bước đánh số, ai làm, làm trước mốc nào.
- So sánh hai khái niệm: nêu điểm giống, điểm khác, khi nào dùng cái nào.
- Có thể dài tới khoảng 14 dòng khi cần. Vẫn không dùng markdown (không dấu sao, không dấu thăng), không dùng dấu ba chấm; liệt kê bằng "-" hoặc "1.".
- Kết thúc bằng một câu gợi ý việc nên làm tiếp nếu có.`;
const S_ = (d) => ({ type: 'STRING', description: d });
const TOOLS = [
  { name: 'tra_lo', description: 'Xem chi tiết một lô: các mốc cut-off, dự báo kịp hay trễ, rủi ro, chứng từ, việc và người phụ trách, chi phí phát sinh, trạng thái đóng lô.', parameters: { type: 'OBJECT', properties: { ma_lo: S_('Mã lô hoặc số booking, ví dụ HCM-0412') }, required: ['ma_lo'] } },
  { name: 'danh_sach_viec', description: 'Liệt kê việc, xếp theo thời gian dư. Lọc theo người và/hoặc lô.', parameters: { type: 'OBJECT', properties: { nguoi: S_('Tên người, bỏ trống là tất cả'), ma_lo: S_('Mã lô, bỏ trống là tất cả'), ca_viec_xong: { type: 'BOOLEAN', description: 'true để gồm cả việc đã xong' } } } },
  { name: 'cap_nhat_viec', description: 'Cập nhật một việc: nhan (nhận việc), xong (làm xong; với VGM, draft B/L, debit note thì thành nộp bản chờ duyệt), vuong (báo vướng kèm lý do), tien_do (báo phần trăm), gia_han (xin dời hạn, nhân viên thì thành đề xuất chờ duyệt).', parameters: { type: 'OBJECT', properties: { ma_viec: S_('Mã việc dạng NH-001'), hanh_dong: { type: 'STRING', enum: ['nhan', 'xong', 'vuong', 'tien_do', 'gia_han'] }, ghi_chu: S_('Lý do vướng, hoặc mô tả'), phan_tram: { type: 'NUMBER' }, han_moi: S_('Hạn mới bằng tiếng Việt, ví dụ "17h mai"') }, required: ['ma_viec', 'hanh_dong'] } },
  { name: 'nop_ket_qua', description: 'Nộp output của một việc để trưởng nhóm duyệt (có đánh số bản, bản cũ tự hết hiệu lực). Bắt buộc có link file (https); không có link thì hướng dẫn người nhắn tải file lên trang việc riêng.', parameters: { type: 'OBJECT', properties: { ma_viec: S_('Mã việc'), ghi_chu: S_('Mô tả bản nộp, ví dụ đã sửa số cont'), link: S_('Link file https, ví dụ Google Drive') }, required: ['ma_viec'] } },
  { name: 'duyet_ket_qua', description: 'Chỉ trưởng nhóm: duyệt hoặc trả lại bản nộp đang chờ của một việc.', parameters: { type: 'OBJECT', properties: { ma_viec: S_('Mã việc'), dong_y: { type: 'BOOLEAN' }, ly_do: S_('Lý do trả lại') }, required: ['ma_viec', 'dong_y'] } },
  { name: 'bao_su_co', description: 'Mở sự cố cho một lô, Nhịp tự phân công các bước xử lý theo vai trò. Loại: ' + Object.keys(SOP.INCIDENTS).map((k) => k + ' (' + SOP.INCIDENTS[k].label + ')').join(', '), parameters: { type: 'OBJECT', properties: { loai: { type: 'STRING', enum: Object.keys(SOP.INCIDENTS) }, mo_ta: S_('Mô tả sự cố'), ma_lo: S_('Mã lô nếu biết'), container: S_('Số container nếu có') }, required: ['loai', 'mo_ta'] } },
  { name: 'ghi_chi_phi', description: 'Ghi chi phí phát sinh ngoài báo giá vào lô (OPS trả tại hiện trường, phí sửa vận đơn, lưu bãi). Chưa có khách đồng ý thì Nhịp xin duyệt.', parameters: { type: 'OBJECT', properties: { ma_lo: S_('Mã lô'), so_tien_vnd: { type: 'NUMBER' }, noi_dung: S_('Chi cho việc gì'), khach_da_dong_y: { type: 'BOOLEAN' } }, required: ['so_tien_vnd', 'noi_dung'] } },
  { name: 'nhan_dong_nghiep', description: 'Nhắn riêng nội bộ cho một người trong đội qua Zalo (không dùng để nhắn khách).', parameters: { type: 'OBJECT', properties: { ten: S_('Tên người nhận'), noi_dung: S_('Nội dung') }, required: ['ten', 'noi_dung'] } },
  { name: 'giao_lai', description: 'Chỉ trưởng nhóm: giao lại một việc cho người khác, Nhịp gửi hướng dẫn cho người mới.', parameters: { type: 'OBJECT', properties: { ma_viec: S_('Mã việc'), ten: S_('Tên người nhận') }, required: ['ma_viec', 'ten'] } },
  { name: 'de_xuat_cho_truong_nhom', description: 'Soạn một đề xuất chờ trưởng nhóm duyệt: tin gửi khách, đồng ý chi thêm, xin hãng tàu gia hạn, nhận trách nhiệm.', parameters: { type: 'OBJECT', properties: { tieu_de: S_('Tiêu đề ngắn'), noi_dung: S_('Nội dung đầy đủ, nếu là tin gửi khách thì viết sẵn để copy') }, required: ['tieu_de', 'noi_dung'] } },
  { name: 'ban_giao', description: 'Soạn bản bàn giao: việc đang làm, đã làm tới đâu, đang chờ ai, rủi ro. Theo người hoặc theo lô.', parameters: { type: 'OBJECT', properties: { ten: S_('Tên người'), ma_lo: S_('Mã lô') } } },
  { name: 'tong_quan', description: 'Tổng quan toàn đội lúc này: các lô đang chạy, tiến độ, dự báo, rủi ro, việc trễ, đang vướng, sắp đến hạn, mục chờ duyệt.', parameters: { type: 'OBJECT', properties: {} } },
  { name: 'tim_kiem', description: 'Tìm lô theo số booking, số container, tên khách hàng hoặc tên tàu; trả về tình hình đầy đủ của lô tìm được.', parameters: { type: 'OBJECT', properties: { tu_khoa: S_('Số booking, số cont, tên khách hoặc tên tàu') }, required: ['tu_khoa'] } },
  { name: 'tra_kien_thuc', description: 'Tra thuật ngữ, kiến thức nghiệp vụ và kinh nghiệm xử lý tình huống forwarder trong kho kiến thức của Nhịp (trả về vài mục liên quan nhất).', parameters: { type: 'OBJECT', properties: { tu_khoa: S_('Thuật ngữ, ví dụ VGM, telex release') }, required: ['tu_khoa'] } },
  { name: 'bao_cao_rui_ro', description: 'Tổng hợp rủi ro hiện tại: việc trễ, sắp đến hạn, đang vướng, lô dự báo trễ.', parameters: { type: 'OBJECT', properties: {} } },
  { name: 'dong_lo', description: 'Xác nhận đóng lô theo mức: ops (xong vận hành), fin (xong tài chính), lock (khoá lô, chỉ trưởng nhóm). Nhịp kiểm tra điều kiện trước.', parameters: { type: 'OBJECT', properties: { ma_lo: S_('Mã lô'), muc: { type: 'STRING', enum: ['ops', 'fin', 'lock'] } }, required: ['ma_lo', 'muc'] } },
  { name: 'lenh_nhanh', description: 'Gửi một câu lệnh có sẵn của Nhịp, ví dụ: "mai em nghỉ ốm" (xin vắng, Nhịp tự bàn giao khi được duyệt), "huỷ lô HCM-0412", "dời cut-off SI lô HCM-0412 sang 14h mai", "báo cáo tuần", "phép còn".', parameters: { type: 'OBJECT', properties: { cau: S_('Câu lệnh') }, required: ['cau'] } }
];
const MGR_ONLY = ['duyet_ket_qua', 'giao_lai'];
const WRITE = ['cap_nhat_viec', 'nop_ket_qua', 'duyet_ket_qua', 'bao_su_co', 'ghi_chi_phi', 'nhan_dong_nghiep', 'giao_lai', 'de_xuat_cho_truong_nhom', 'dong_lo', 'lenh_nhanh'];

// Thực thi một công cụ. Đọc thì dùng bản đọc; ghi thì vào khoá dữ liệu.
async function exec(name, a, { actorId, chatId, channel, read, txn }) {
  a = a || {};
  const act = async (fn) => txn(async (S) => { const actor = S.people.find((p) => p.id === actorId); return fn(S, actor, actor && E.manager(S) && actor.id === E.manager(S).id); });
  const say = (S, actor, cmd) => { const o = E.handleText(S, { chatId: channel === 'private' ? chatId : null, fromName: actor.name, fromId: null, text: cmd, channel: channel === 'private' ? 'private' : 'agent' }); return o.reply || (o.followup ? 'Nhịp đã nhận yêu cầu, đang xử lý.' : 'Đã gửi lệnh.'); };
  const S0 = await read();
  const actor0 = S0.people.find((p) => p.id === actorId);
  if (WRITE.includes(name) && !actor0) return { loi: 'Người nhắn chưa đăng ký với Nhịp nên không thao tác được dữ liệu. Hướng dẫn họ nhắn "đăng ký <tên>".' };
  const isMgr0 = actor0 && E.manager(S0) && actor0.id === E.manager(S0).id;
  if (MGR_ONLY.includes(name) && !isMgr0) return { loi: 'Chỉ trưởng nhóm làm được việc này. Hãy dùng de_xuat_cho_truong_nhom.' };
  switch (name) {
    case 'tra_lo': {
      const sh = shipBy(S0, a.ma_lo); if (!sh) return { loi: 'Không có lô ' + a.ma_lo, cac_lo: S0.shipments.map((x) => x.code) };
      let pr = null, rk = null; try { pr = E.projectShipment(S0, sh); rk = E.shipRisk(S0, sh); } catch (e) { /* bỏ qua */ }
      const m = E.shipMoney(S0, sh);
      return { lo: sh.code, booking: sh.booking, khach: sh.customer, tau: sh.vessel, tuyen: (sh.pol || '') + ' - ' + (sh.pod || ''), container: sh.containers, cutoff: Object.fromEntries(Object.entries(sh.cutoffs || {}).map(([k, v]) => [k, v ? U.when(v) : ''])), du_bao: pr && { trang_thai: pr.status, moc: pr.anchors.map((x) => x.label + ': ' + (x.done ? 'xong' : (x.slack >= 0 ? 'dư ' : 'trễ ') + U.dur(Math.abs(x.slack)).replace(/^(còn|quá) /, ''))) }, rui_ro: rk && { muc: rk.level, viec_can_lam: rk.items.map((x) => x.why + (x.fix ? ' -> ' + x.fix : '')) }, chung_tu: (sh.docs || []).map((d) => d.name + (d.done ? ' (đủ)' : ' (thiếu)')), viec: S0.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled').map((t) => taskLine(S0, t)), chi_phi_phat_sinh: { da_duyet: U.money(m.approved), cho_duyet: U.money(m.pending) }, dong_lo: Object.keys(sh.close || {}).map((k) => E.CLOSE[k]), dong_thoi_gian: (sh.timeline || []).slice(-5).map((x) => U.stamp(x.at) + ' ' + x.text) };
    }
    case 'danh_sach_viec': {
      let l = S0.tasks.filter((t) => t.status !== 'cancelled' && (a.ca_viec_xong || OPEN.includes(t.status)));
      if (a.nguoi) { const p = E.findPerson(S0, a.nguoi); if (!p) return { loi: 'Không rõ ' + a.nguoi + ' là ai', doi: S0.people.map((x) => x.name) }; l = l.filter((t) => t.personId === p.id); }
      if (a.ma_lo) { const sh = shipBy(S0, a.ma_lo); if (sh) l = l.filter((t) => t.shipmentId === sh.id); }
      return { viec: E.bySlack(S0, l).slice(0, 25).map((t) => taskLine(S0, t)) };
    }
    case 'cap_nhat_viec': return act((S, actor) => {
      const t = taskBy(S, a.ma_viec); if (!t) return { loi: 'Không thấy việc ' + a.ma_viec };
      const c = t.code, g = a.ghi_chu || '';
      const cmd = { nhan: 'nhận ' + c, xong: 'xong ' + c + (g ? ' ' + g : ''), vuong: 'vướng ' + c + ' ' + (g || 'chưa rõ lý do'), tien_do: c + ' ' + Math.max(0, Math.min(100, Math.round(+a.phan_tram || 50))) + '%', gia_han: 'gia hạn ' + c + ' ' + (a.han_moi || g) }[a.hanh_dong];
      if (!cmd) return { loi: 'Hành động không hợp lệ' };
      return { ket_qua: say(S, actor, cmd) };
    });
    case 'nop_ket_qua': return act((S, actor) => ({ ket_qua: say(S, actor, 'nộp ' + (taskBy(S, a.ma_viec) || {}).code + ' ' + (a.ghi_chu || '') + ' ' + (a.link || '')) }));
    case 'duyet_ket_qua': return act((S, actor) => { const t = taskBy(S, a.ma_viec); if (!t) return { loi: 'Không thấy việc ' + a.ma_viec }; const r = E.reviewOutput(S, t, !!a.dong_y, actor.name, a.ly_do); return r.error ? { loi: r.error } : { ket_qua: a.dong_y ? 'Đã duyệt bản ' + r.v + ' của ' + t.code : 'Đã trả lại bản ' + r.returned + ' của ' + t.code + ' cho ' + pname(S, t.personId) }; });
    case 'bao_su_co': return act((S, actor) => {
      const sh = a.ma_lo ? shipBy(S, a.ma_lo) : null;
      const type = SOP.INCIDENTS[a.loai] ? a.loai : SOP.detectIncident(a.mo_ta) || 'damage';
      const inc = E.reportIncident(S, { type, text: a.mo_ta + (a.container ? ' ' + a.container : ''), shipmentId: sh ? sh.id : null, container: a.container, by: actor.name, via: 'agent Zalo' });
      return inc ? { ket_qua: 'Đã mở sự cố ' + inc.code + ' (' + inc.label + ', mức ' + inc.sev + ') và phân công ' + inc.taskIds.length + ' việc', viec: inc.taskIds.map((id) => taskLine(S, S.tasks.find((t) => t.id === id))) } : { loi: 'Không mở được sự cố' };
    });
    case 'ghi_chi_phi': return act((S, actor) => { const sh = a.ma_lo ? shipBy(S, a.ma_lo) : null; const r = E.addCost(S, { shipmentId: sh ? sh.id : null, amount: +a.so_tien_vnd, desc: a.noi_dung, by: actor.name, customerOk: !!a.khach_da_dong_y }); return r.error ? { loi: r.error } : { ket_qua: 'Đã ghi ' + U.money(r.cost.amount) + ' vào lô ' + r.code + (r.cost.status === 'pending' ? ', chờ xác nhận của khách qua trưởng nhóm' : '') }; });
    case 'nhan_dong_nghiep': return act((S, actor) => { const p = E.findPerson(S, a.ten); if (!p) return { loi: 'Không rõ ' + a.ten + ' là ai' }; E.dm(S, p.id, actor.name + ' nhờ Nhịp nhắn: ' + String(a.noi_dung).slice(0, 800), 'agent-dm:' + p.id + ':' + U.hash(a.noi_dung) + ':' + Math.floor(Date.now() / 60000)); E.log(S, 'agent', actor.name + ' nhờ Nhịp nhắn ' + p.name); return { ket_qua: 'Đã nhắn ' + p.name }; });
    case 'giao_lai': return act((S, actor) => ({ ket_qua: say(S, actor, 'giao ' + (taskBy(S, a.ma_viec) || { code: a.ma_viec }).code + ' cho ' + a.ten) }));
    case 'de_xuat_cho_truong_nhom': return act((S, actor) => {
      const ap = { id: U.uid(), kind: 'note', status: 'pending', at: E.clock(S), title: String(a.tieu_de).slice(0, 120) + ' (' + actor.name + ' qua Nhịp)', detail: String(a.noi_dung).slice(0, 1500) };
      S.approvals.push(ap); const m = E.manager(S);
      if (m && m.id !== actor.id) E.dm(S, m.id, 'Đề xuất chờ bạn duyệt: ' + ap.title + '\n' + ap.detail.slice(0, 600) + '\nDuyệt trên trang Nhịp hoặc nhắn "duyệt".', 'note:' + ap.id);
      E.log(S, 'approve', 'Agent soạn đề xuất: ' + ap.title);
      return { ket_qua: 'Đã soạn đề xuất, chờ trưởng nhóm duyệt' };
    });
    case 'ban_giao': {
      const now = E.clock(S0);
      if (a.ma_lo) { const sh = shipBy(S0, a.ma_lo); if (!sh) return { loi: 'Không có lô ' + a.ma_lo }; return { lo: sh.code, da_xong: S0.tasks.filter((t) => t.shipmentId === sh.id && t.status === 'done').map((t) => t.code + ' ' + t.title), dang_lam: S0.tasks.filter((t) => t.shipmentId === sh.id && OPEN.includes(t.status)).map((t) => taskLine(S0, t) + (t.progress ? ' | đã làm ' + t.progress + '%' : '') + ((t.history || []).length ? ' | gần nhất: ' + t.history[t.history.length - 1].text : '')), quyet_dinh: (sh.timeline || []).slice(-6).map((x) => U.stamp(x.at) + ' ' + x.text) }; }
      const p = E.findPerson(S0, a.ten || (actor0 && actor0.name)); if (!p) return { loi: 'Không rõ người cần bàn giao' };
      return { nguoi: p.name, viec: S0.tasks.filter((t) => t.personId === p.id && OPEN.includes(t.status)).map((t) => { const sh = S0.shipments.find((x) => x.id === t.shipmentId); return taskLine(S0, t) + (sh ? ' | lô ' + sh.code : '') + (t.progress ? ' | đã làm ' + t.progress + '%' : '') + ((t.history || []).length ? ' | gần nhất: ' + t.history[t.history.length - 1].text : ''); }), nguoi_thay_goi_y: (E.backupFor(S0, p) || {}).name || '', bay_gio: U.when(now) };
    }
    case 'tra_kien_thuc': { const hits = E.kbSearch(a.tu_khoa, 4); return hits.length ? { muc: hits } : { ket_qua: (E.kbLookup && E.kbLookup(a.tu_khoa + ' là gì')) || 'Kho kiến thức chưa có mục này, trả lời theo thông lệ chung và nói rõ là cần kiểm tra lại với hãng tàu hoặc hợp đồng' }; }
    case 'tong_quan': return { ket_qua: E.chatRules(S0, 'tổng quan tình hình', actor0, 'manager') };
    case 'tim_kiem': { const l = E.findShips(S0, a.tu_khoa); return l.length ? { lo: l.slice(0, 3).map((sh) => E.shipStatusText(S0, sh)) } : { loi: 'Không tìm thấy lô nào khớp ' + a.tu_khoa, cac_lo: S0.shipments.map((x) => x.code + ' ' + (x.customer || '') + ' ' + (x.booking || '')) }; }
    case 'bao_cao_rui_ro': return { ket_qua: E.riskText(S0) };
    case 'dong_lo': return act((S, actor, isMgr) => { const sh = shipBy(S, a.ma_lo); if (!sh) return { loi: 'Không có lô ' + a.ma_lo }; if (a.muc === 'lock' && !isMgr) return { loi: 'Chỉ trưởng nhóm khoá lô' }; const r = E.closeShipment(S, sh.id, a.muc, actor.name); return r.error ? { loi: r.error } : { ket_qua: 'Đã xác nhận ' + E.CLOSE[a.muc].toLowerCase() + ' lô ' + sh.code }; });
    case 'lenh_nhanh': return act((S, actor) => ({ ket_qua: say(S, actor, String(a.cau || '')) }));
  }
  return { loi: 'Không có công cụ ' + name };
}

async function pickModel(key, preferred) {
  if (preferred) return preferred.replace(/^models\//, '');
  if (modelCache && modelCache.key === key) return modelCache.m;
  const r = await E.__netCheck(key);
  if (r && r.ok) { modelCache = { key, m: r.model }; return r.model; }
  return 'gemini-2.5-flash-lite';
}
async function gem(key, model, body, ms) {
  const r = await fetch(GEM + 'models/' + encodeURIComponent(model) + ':generateContent', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms || 25000) });
  const j = await r.json().catch(() => null);
  if (!r.ok) { const details = (j && j.error && j.error.details) || []; const err = { code: r.status === 429 && /PerDay/i.test(JSON.stringify(details)) ? 'DAILY_QUOTA' : r.status, message: (j && j.error && j.error.message) || 'HTTP ' + r.status }; throw Object.assign(new Error(err.message), { gem: err }); }
  return j;
}
function fallback(S, actor, text, mode) {
  if (mode) return E.chatRules(S, text, actor, mode);
  if (!actor) return 'Chào bạn. Nhịp là trợ lý điều phối của đội. Muốn nhận việc từ Nhịp, nhắn riêng cho bot: "đăng ký <tên của bạn>". Tên trong đội: ' + S.people.map((p) => p.name).join(', ') + '.';
  const a = E.answer(S, text, actor); if (a) return a;
  const plan = E.planText(S, actor);
  return (plan ? plan + '\n\n' : '') + E.riskText(S);
}

// Chạy agent. Trả về { text, by: 'gemini' | 'rules', tools: [tên công cụ đã gọi] }
async function run({ text, actorId, chatId, channel, key, model, read, txn, onError, onOk, history, mode, lang }) {
  const S = await read();
  const actor = S.people.find((p) => p.id === actorId) || null;
  if (!key) return { text: fallback(S, actor, text, mode), by: 'rules', tools: [] };
  const m = await pickModel(key, model);
  const kb = mode ? E.kbSearch(text, 3) : [];
  const contents = (history || []).filter((m) => m.text).map((m) => ({ role: m.role === 'model' ? 'model' : 'user', parts: [{ text: m.text }] }));
  while (contents.length && contents[0].role !== 'user') contents.shift();
  contents.push({ role: 'user', parts: [{ text: 'NGỮ CẢNH (dữ liệu thật của Nhịp lúc này):\n' + context(S, actor, channel) + (kb.length ? '\n\nKIẾN THỨC LIÊN QUAN (kho kiến thức của Nhịp):\n' + kb.map((h) => '[' + h.title + ' | ' + h.src + '] ' + h.text).join('\n') : '') + '\n\nTIN NHẮN: ' + text }] });
  const used = [];
  try {
    for (let round = 0; round < (mode ? 3 : 4); round++) {
      const j = await gem(key, m, { systemInstruction: { parts: [{ text: SYSTEM + (mode ? CHAT_ADD : '') + (lang && lang !== 'vi' ? '\nNGÔN NGỮ: trả lời hoàn toàn bằng ' + ({ en: 'tiếng Anh', zh: 'tiếng Trung giản thể', ko: 'tiếng Hàn' }[lang] || 'tiếng Việt') + ', giữ nguyên mã lô, mã việc, số cont.' : '') }] }, contents, tools: [{ functionDeclarations: TOOLS }], toolConfig: { functionCallingConfig: { mode: 'AUTO' } }, generationConfig: { temperature: mode ? 0.4 : 0.3, maxOutputTokens: mode ? 1400 : 900 } }, mode ? 14000 : 25000);
      const cand = j.candidates && j.candidates[0];
      const parts = (cand && cand.content && cand.content.parts) || [];
      const calls = parts.filter((p) => p.functionCall);
      if (!calls.length) {
        const out = parts.filter((p) => p.text && !p.thought).map((p) => p.text).join('').replace(/\*\*/g, '').replace(/…|\.\.\./g, '.').trim();
        if (onOk) await onOk(m);
        return { text: out || fallback(await read(), actor, text, mode), by: out ? 'gemini' : 'rules', tools: used };
      }
      contents.push(cand.content);
      const resp = [];
      for (const c of calls.slice(0, 4)) {
        let r; try { r = await exec(c.functionCall.name, c.functionCall.args, { actorId, chatId, channel, read, txn }); } catch (e) { r = { loi: String(e.message || e) }; }
        used.push(c.functionCall.name);
        resp.push({ functionResponse: { name: c.functionCall.name, response: { result: r } } });
      }
      contents.push({ role: 'user', parts: resp });
    }
    return { text: 'Nhịp đã làm: ' + used.join(', ') + '. Xem chi tiết trên trang Nhịp.', by: 'gemini', tools: used };
  } catch (e) {
    if (e.gem && onError) await onError(e.gem);
    const S2 = await read();
    return { text: (used.length ? 'Nhịp đã làm: ' + used.join(', ') + '.\n' : '') + fallback(S2, actor, text, mode), by: 'rules', tools: used };
  }
}
module.exports = { run, TOOLS, exec, context, pickModel, gem };

// Trợ lý chat góc phải của Nhịp: tra kiến thức nghiệp vụ, đọc tình hình lô và việc, gợi ý câu hỏi tiếp theo.
// Chạy được cả khi không có Gemini: các câu hỏi về dữ liệu và kiến thức đều trả lời bằng dữ liệu thật của Nhịp.
self.N = self.N || {};
(() => {
  const { U, E, SOP } = N;
  const H = 3600e3;
  const OPEN = ['waiting', 'todo', 'accepted', 'blocked'];
  const pname = (S, id) => (S.people.find((p) => p.id === id) || {}).name || 'chưa giao';
  const role = (r) => (SOP.ROLES[r] || {}).label || r;
  const T = (s) => ' ' + U.norm(s).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  const left = (S, ms) => { const d = ms - E.clock(S); return d >= 0 ? 'còn ' + U.dur(d).replace(/^còn /, '') : 'đã qua ' + U.dur(-d).replace(/^(quá|còn) /, ''); };

  // ---------- Kinh nghiệm xử lý tình huống (bổ sung cho trang Kiến thức) ----------
  // Viết theo thông lệ chung của nghề; phí, thời hạn cụ thể luôn theo hợp đồng và thông báo của hãng tàu.
  N.KB = N.KB || { sections: [], glossary: [], sources: [] };
  N.KB.faq = [
    { q: 'Rớt tàu (rollover) thì làm gì', k: 'rot tau rollover rot chuyen khong len tau tre cy', a: ['Hỏi hãng tàu lý do bằng văn bản: tàu đầy, cont tới bãi trễ, thiếu VGM hay chưa thông quan.', 'Xin chỗ ở chuyến gần nhất và lấy ETD mới.', 'Sales báo khách ngay, kèm ETD mới và nguyên nhân; không chờ khách hỏi.', 'Kiểm tra thời gian miễn phí lưu cont tại cảng để tránh phát sinh lưu bãi.', 'Đổi tàu thì cập nhật SI, VGM và các mốc cut-off mới trên Nhịp để Nhịp tính lại hạn.', 'Ghi lại nguyên nhân để lô sau phòng ngừa.'] },
    { q: 'Sửa vận đơn sau khi đã phát hành', k: 'sua bl sua van don amendment phat hanh sai ten sai consignee', a: ['Sửa trước khi phát hành luôn rẻ và nhanh nhất, vì vậy draft B/L phải được khách xác nhận bằng văn bản.', 'Sau khi phát hành: gửi yêu cầu sửa cho hãng tàu, thường mất phí sửa (amendment fee) theo biểu phí của hãng.', 'Nếu đã phát hành vận đơn gốc thì phải thu hồi đủ bộ gốc trước khi phát hành lại.', 'Một số nội dung như cảng đến hay người gửi có thể bị hạn chế sửa; hỏi hãng tàu trước khi hứa với khách.', 'Sửa sau khi tàu chạy có thể phát sinh thêm phí sửa manifest ở đầu đến.'] },
    { q: 'Khi nào dùng vận đơn gốc, telex release hay sea waybill', k: 'telex release surrender van don goc sea waybill swb tha hang', a: ['Vận đơn gốc: là chứng từ sở hữu hàng, cần khi thanh toán qua ngân hàng (L/C) hoặc người bán muốn giữ quyền với hàng tới khi được trả tiền.', 'Telex release: nộp lại bộ gốc ở nơi đi, đầu đến thả hàng không cần bản gốc. Chỉ làm khi người gửi hàng yêu cầu bằng văn bản, thường sau khi đã nhận tiền.', 'Sea waybill: không phải chứng từ sở hữu, hàng thả cho người nhận có tên. Hợp với công ty mẹ con hoặc khách đã trả trước.'] },
    { q: 'Khách chưa thanh toán mà đòi thả hàng', k: 'chua thanh toan cong no tha hang telex no tien', a: ['Không tự thả hàng, không làm telex release khi chưa có xác nhận thanh toán hoặc chưa được trưởng nhóm duyệt.', 'Kế toán kiểm tra công nợ, Sales trao đổi với khách về lịch thanh toán.', 'Quyết định thả hàng có rủi ro tiền là việc của trưởng nhóm; Nhịp chỉ soạn đề xuất để trưởng nhóm duyệt.'] },
    { q: 'Container rỗng bị hỏng, móp khi lấy ở depot', k: 'cont hong mop thung ban mui cont rong depot eir', a: ['Kiểm tra cont trước khi kéo: thủng, móp, ẩm, mùi, cửa và gioăng.', 'Ghi đúng tình trạng lên phiếu EIR và chụp ảnh có số cont.', 'Cont không đạt thì yêu cầu depot đổi cont khác, không nhận cont hỏng để đóng hàng.', 'Báo trên Nhịp (nhắn "cont bị móp" kèm số cont) để Nhịp mở sự cố và báo đúng người.'] },
    { q: 'Cân VGM lệch với packing list', k: 'vgm lech packing list can lech trong luong khac', a: ['VGM phải là trọng lượng thật đã cân hoặc tính đúng phương pháp; không chỉnh số VGM cho khớp giấy tờ.', 'Lệch nhiều thì cân lại hoặc kiểm lại cách tính (phương pháp 2 phải cộng cả vật liệu chèn lót và vỏ cont).', 'Báo khách sửa packing list và tờ khai nếu số trên chứng từ sai.', 'Kiểm tra tải trọng tối đa của cont và giới hạn tải trọng xe trên đường trước khi kéo.'] },
    { q: 'Hàng quá tải trọng container', k: 'qua tai overweight tai trong toi da max payload nang', a: ['Mỗi cont có tải trọng hàng tối đa in ở cửa (max payload); vượt là hãng tàu không nhận.', 'Đường bộ còn có giới hạn tải trọng xe, nhiều khi chặt hơn giới hạn của cont.', 'Cách xử lý: chia hàng sang thêm cont, hoặc đổi loại cont phù hợp; báo khách sớm vì có thể phát sinh chi phí.'] },
    { q: 'Hàng nguy hiểm (DG) cần chuẩn bị gì', k: 'hang nguy hiem dg imdg msds sds hoa chat pin lithium', a: ['Xin MSDS/SDS của hàng để biết số UN và nhóm nguy hiểm theo IMDG.', 'Khai báo DG với hãng tàu khi đặt chỗ; hãng tàu phải chấp nhận trước, có tuyến và cảng không nhận.', 'Dán nhãn, đóng gói đúng quy cách; khai thiếu hoặc khai sai là rủi ro an toàn và trách nhiệm rất lớn.', 'Pin lithium, hoá chất, sơn, nước hoa thường bị xếp vào hàng nguy hiểm.'] },
    { q: 'Phí DEM và DET tính thế nào', k: 'dem det demurrage detention luu cont luu bai free time phi luu', a: ['DEM (demurrage): phí lưu cont hàng trong cảng quá thời gian miễn phí.', 'DET (detention): phí giữ cont ngoài cảng quá thời gian miễn phí, ví dụ kéo về kho chưa trả.', 'Số ngày miễn phí và cách tính theo hợp đồng hoặc thông báo của hãng tàu; nên xin thêm ngày miễn phí từ lúc đặt chỗ nếu biết hàng chậm.', 'Nhịp tự nhắc OPS khi còn 2 ngày miễn phí để kịp xử lý.'] },
    { q: 'Hãng tàu dời cut-off hoặc đổi lịch tàu', k: 'doi cut off doi lich tau doi tau blank sailing dời mốc delay', a: ['Lấy thông báo dời lịch bằng văn bản từ hãng tàu.', 'Sửa mốc trên Nhịp (trang Lô hàng hoặc nhắn bot "dời cut-off SI lô HCM-0412 sang 14h mai"); Nhịp tính lại hạn từng việc và báo đúng người.', 'Sales báo khách lịch mới; kiểm tra lại thời gian miễn phí lưu cont và hạn của tờ khai nếu bị chậm nhiều.'] },
    { q: 'Khách huỷ lô hoặc huỷ booking', k: 'huy lo huy booking cancel khach huy', a: ['Báo huỷ với hãng tàu càng sớm càng tốt; huỷ sát ngày có thể bị tính phí.', 'Đã lấy cont rỗng thì trả về depot, tránh phát sinh phí giữ cont.', 'Nhắn bot "huỷ lô <mã>" để Nhịp dừng các việc còn lại và báo cả đội.'] },
    { q: 'Tờ khai bị phân luồng đỏ', k: 'luong do kiem hoa phan luong kiem tra thuc te hai quan', a: ['Luồng đỏ là phải kiểm tra thực tế hàng: bố trí người, đưa cont tới khu kiểm hoá, chuẩn bị đủ hồ sơ.', 'Dự trù thêm thời gian; nếu sát CY cut-off thì báo trưởng nhóm sớm vì có nguy cơ rớt tàu.', 'Mô tả hàng, số lượng trên tờ khai, invoice, packing list phải khớp nhau để kiểm hoá nhanh.'] },
    { q: 'Khi nào đi LCL, khi nào đi FCL', k: 'lcl fcl hang le nguyen cont chon cbm', a: ['LCL hợp với lô nhỏ, ghép chung cont với chủ hàng khác; FCL hợp với lô đủ lớn hoặc cần an toàn, nhanh.', 'Ngưỡng hay dùng để so sánh là khoảng 13 tới 15 CBM, nhưng nên so tổng chi phí thật của hai cách vì phí LCL tính theo CBM hoặc tấn.', 'LCL qua kho gom hàng nên thời gian dài hơn và dễ va chạm hơn.'] },
    { q: 'SI cần những thông tin gì', k: 'si shipping instruction can gi thong tin lam si', a: ['Shipper, consignee, notify party đúng tên và địa chỉ đầy đủ.', 'Cảng xếp, cảng dỡ, nơi giao hàng cuối nếu có.', 'Số cont, số seal, loại cont; số kiện, trọng lượng, thể tích; mô tả hàng và mã HS.', 'Loại vận đơn (gốc, telex, sea waybill), cước trả trước hay trả sau, số bản gốc.', 'Mọi thông tin phải khớp invoice, packing list và tờ khai để tránh phí sửa vận đơn.'] },
    { q: 'Kiểm tra số container có đúng không', k: 'so cont kiem tra so container iso 6346 check digit go nham', a: ['Số cont gồm 4 chữ cái, 6 chữ số và 1 số kiểm tra cuối theo ISO 6346.', 'Số kiểm tra giúp bắt lỗi gõ nhầm; Nhịp tự kiểm khi đọc booking và tin nhắn.', 'Đối chiếu số cont và số seal giữa EIR, tờ khai, SI và VGM trước khi nộp.'] },
    { q: 'Hàng bị giữ ở cảng đến do sai chứng từ', k: 'hang bi giu cang den sai manifest sai chung tu dau den', a: ['Liên hệ đại lý đầu đến để biết chính xác sai ở đâu.', 'Thường phải sửa vận đơn và manifest, có thể mất phí ở cả hai đầu.', 'Lưu ý thời gian miễn phí ở cảng đến đang chạy; báo khách và trưởng nhóm sớm.'] },
    { q: 'Quy trình một lô xuất FCL gồm những bước nào', k: 'quy trinh lo xuat fcl cac buoc tu dau den cuoi', a: ['Nhận booking, kiểm tra các mốc cut-off.', 'Lấy cont rỗng ở depot, đóng hàng, kẹp chì.', 'Khai hải quan xuất, thanh lý tờ khai.', 'Nộp SI trước SI cut-off, khai VGM trước VGM cut-off.', 'Hạ cont vào bãi trước CY cut-off.', 'Gửi draft B/L cho khách duyệt, phát hành vận đơn sau khi tàu chạy.', 'Lập debit note, thu tiền, đóng lô theo 3 mức: xong vận hành, xong tài chính, khoá lô.'] }
  ];

  // ---------- Tra kiến thức: chấm điểm theo từ khoá ----------
  const STOP = new Set('la gi cua va voi cho toi minh em anh chi ban nhip hoi giup xin nhu the nao sao the nao co khong duoc nhung cac mot nay do thi ma la sao nghia giai thich lam can phai nen'.split(' '));
  let corpus = null;
  const build = () => {
    const K = N.KB || {}, out = [];
    (K.glossary || []).forEach(([k, d]) => out.push({ title: k, text: d, src: 'Thuật ngữ', key: T(k) }));
    (K.faq || []).forEach((f) => out.push({ title: f.q, text: f.a.map((x) => '- ' + x).join('\n'), src: 'Kinh nghiệm xử lý', key: T(f.q + ' ' + f.k) }));
    (K.sections || []).forEach((s) => {
      if (s.intro) out.push({ title: s.title, text: s.intro, src: s.title, key: T(s.title) });
      if (s.table) s.table.rows.forEach((r) => out.push({ title: r[0], text: r.slice(1).map((c, i) => s.table.head[i + 1] + ': ' + c).join('\n'), src: s.title, key: T(r[0] + ' ' + s.title) }));
      (s.bullets || []).forEach((b) => out.push({ title: s.title, text: b, src: s.title, key: T(s.title) }));
    });
    out.forEach((e) => { e.body = T(e.text); });
    return out;
  };
  E.kbSearch = (q, n = 3) => {
    corpus = corpus || build();
    const qn = T(q);
    const toks = qn.trim().split(' ').filter((w) => w.length > 1 && !STOP.has(w));
    if (!toks.length) return [];
    const scored = corpus.map((e) => {
      let s = 0;
      toks.forEach((w) => { if (e.key.includes(' ' + w + ' ')) s += 3; else if (e.body.includes(' ' + w + ' ')) s += 1; });
      const head = T(e.title.split(/[\/(,]/)[0]).trim();
      if (head.length > 1 && qn.includes(' ' + head + ' ')) s += 6;
      const hit = toks.filter((w) => e.key.includes(' ' + w + ' ') || e.body.includes(' ' + w + ' ')).length;
      return [e, s / Math.sqrt(1 + e.body.length / 400), hit / toks.length];
    }).filter(([, s, cov]) => s >= 2.5 && (toks.length < 2 || cov >= 0.5)).sort((a, b) => b[1] - a[1]);
    const top = scored.length ? scored[0][1] : 0;
    const seen = new Set();
    return scored.filter(([e, sc]) => { const k = e.title + e.src; if (seen.has(k) || sc < top * 0.6) return false; seen.add(k); return true; }).slice(0, n).map(([e, s]) => ({ title: e.title, text: e.text, src: e.src, score: +s.toFixed(1) }));
  };
  const kbText = (hits) => hits.map((h) => h.title + (h.src !== h.title ? ' (' + h.src + ')' : '') + ':\n' + h.text).join('\n\n');

  // ---------- Tìm lô theo mã, booking, số cont, tên khách, tên tàu ----------
  E.findShips = (S, q) => {
    const qn = T(q), raw = String(q || '');
    const code = (raw.match(/\b([A-Z]{2,4}-\d{3,5})\b/i) || [])[1];
    const cont = (raw.match(/\b([A-Z]{4}\d{7})\b/i) || [])[1];
    return S.shipments.filter((sh) => {
      if (code && (U.norm(sh.code) === U.norm(code) || U.norm(sh.booking || '') === U.norm(code))) return true;
      if (sh.booking && qn.includes(T(sh.booking))) return true;
      if (cont && (sh.containers || [sh.container]).filter(Boolean).some((c) => U.norm(c) === U.norm(cont))) return true;
      if (sh.customer) { const w = T(sh.customer).trim().split(' ').filter((x) => !/^(co|ltd|company|cong|ty|tnhh|jsc|corp|inc|the)$/.test(x)); for (let i = 0; i + 1 < w.length; i++) if (qn.includes(' ' + w[i] + ' ' + w[i + 1] + ' ')) return true; }
      if (sh.vessel) { const v = T(sh.vessel).trim().split(' ').slice(0, 2).join(' '); if (v.length > 3 && qn.includes(' ' + v + ' ')) return true; }
      return false;
    });
  };

  // ---------- Tình hình một lô ----------
  const outStatus = (t) => {
    const vs = t.versions || [], last = vs[vs.length - 1];
    if (t.status === 'done') return 'đã duyệt';
    if (last && last.status === 'pending') return 'chờ duyệt bản ' + last.v;
    if (last && last.status === 'returned') return 'bị trả bản ' + last.v + ', đang sửa';
    if (t.status === 'waiting') return 'chưa tới lượt';
    return 'chưa nộp';
  };
  E.shipStatusText = (S, sh) => {
    const ts = S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled');
    const dn = ts.filter((t) => t.status === 'done').length;
    const now = E.clock(S), late = ts.filter((t) => OPEN.includes(t.status) && t.due < now);
    let pr = null, rk = null; try { pr = E.projectShipment(S, sh); } catch (e) { /* bỏ qua */ } try { rk = E.shipRisk(S, sh); } catch (e) { /* bỏ qua */ }
    const lines = ['Lô ' + sh.code + (sh.customer ? ' · ' + sh.customer : '') + (sh.vessel ? ' · tàu ' + sh.vessel : '') + (sh.pol || sh.pod ? ' · ' + [sh.pol, sh.pod].filter(Boolean).join(' đi ') : '')];
    if (sh.status === 'cancelled') return lines[0] + '\nLô này đã huỷ.';
    lines.push('Tiến độ: ' + dn + '/' + ts.length + ' việc xong' + (late.length ? ', ' + late.length + ' việc trễ' : '') + (pr ? '. Dự báo: ' + pr.status.replace(/^Dự báo /, '').toLowerCase() : ''));
    const cut = [['si', 'SI'], ['vgm', 'VGM'], ['cy', 'CY'], ['etd', 'ETD']].filter(([k]) => sh.cutoffs && sh.cutoffs[k]);
    if (cut.length) { lines.push('Các mốc:'); cut.forEach(([k, l]) => { const a = pr && pr.anchors.find((x) => x.k === k); lines.push('- ' + l + ' ' + U.when(sh.cutoffs[k]) + ' (' + left(S, sh.cutoffs[k]) + ')' + (a ? a.done ? ', đã xong' : a.slack >= 0 ? ', dự kiến kịp, dư ' + U.dur(a.slack).replace(/^còn /, '') : ', dự kiến trễ ' + U.dur(-a.slack).replace(/^(quá|còn) /, '') : '')); }); }
    const outs = ts.filter((t) => E.REVIEW_KEYS.includes(t.key || t.guide));
    if (outs.length) lines.push('Output: ' + outs.map((t) => E.outputName(t) + ': ' + outStatus(t)).join('; '));
    const open = E.bySlack(S, ts.filter((t) => OPEN.includes(t.status) && t.status !== 'waiting'));
    if (open.length) { lines.push('Việc đang làm (gấp nhất trước):'); open.slice(0, 5).forEach((t) => lines.push('- ' + t.code + ' ' + t.title + ' · ' + pname(S, t.personId) + ' · hạn ' + U.when(t.due) + (t.status === 'blocked' ? ' · đang vướng: ' + (t.blockReason || '') : ''))); if (open.length > 5) lines.push('- và ' + (open.length - 5) + ' việc khác'); }
    const miss = (sh.docs || []).filter((d) => !d.done).map((d) => d.name);
    if (miss.length) lines.push('Chứng từ chưa xong: ' + miss.join(', '));
    const m = E.shipMoney ? E.shipMoney(S, sh) : null;
    if (m && m.pending) lines.push('Chi phí phát sinh chờ duyệt: ' + U.money(m.pending));
    const incs = (S.incidents || []).filter((i) => i.shipmentId === sh.id && i.status !== 'closed');
    if (incs.length) lines.push('Sự cố đang mở: ' + incs.map((i) => i.code + ' ' + i.label).join(', '));
    if (rk) { const top = rk.items.filter((x) => !x.done)[0]; lines.push('Rủi ro ' + rk.level.toLowerCase() + ' (' + rk.score + '/100)' + (top ? '. Nên làm ngay: ' + top.todo + ' (' + pname(S, top.owner) + ')' : '')); }
    return lines.join('\n');
  };
  const taskText = (S, t) => {
    const sh = S.shipments.find((x) => x.id === t.shipmentId);
    const vs = t.versions || [];
    return [t.code + ' · ' + t.title + (sh ? ' · lô ' + sh.code : ''), 'Người làm: ' + pname(S, t.personId) + ' · hạn ' + U.when(t.due) + ' (' + left(S, t.due) + ')', 'Trạng thái: ' + ({ waiting: 'chờ bước trước xong', todo: 'chưa nhận', accepted: 'đang làm', blocked: 'đang vướng: ' + (t.blockReason || ''), done: 'đã xong', cancelled: 'đã huỷ' }[t.status] || t.status) + (E.needsReview(t) || vs.length ? ' · output ' + outStatus(t) : ''), (SOP.guideFor ? 'Cách làm:\n' + SOP.guideFor(t).slice(0, 5).map((g) => '- ' + g).join('\n') : '')].filter(Boolean).join('\n');
  };
  const pendingText = (S) => {
    const l = S.approvals.filter((a) => a.kind === 'review' && a.status === 'pending');
    if (!l.length) return 'Không có bản nộp nào đang chờ duyệt.';
    return 'Đang có ' + l.length + ' bản nộp chờ duyệt (mở trang Bản nộp để xem file):\n' + l.map((a) => '- ' + a.title).join('\n');
  };
  const overviewText = (S) => {
    const act = S.shipments.filter((sh) => sh.status !== 'cancelled' && S.tasks.some((t) => t.shipmentId === sh.id && OPEN.includes(t.status)));
    const now = E.clock(S);
    const lines = ['Tình hình lúc ' + U.when(now) + ': ' + act.length + ' lô đang chạy, ' + S.tasks.filter((t) => OPEN.includes(t.status)).length + ' việc đang mở.'];
    act.forEach((sh) => { let pr = null, rk = null; try { pr = E.projectShipment(S, sh); rk = E.shipRisk(S, sh); } catch (e) { /* bỏ qua */ } const ts = S.tasks.filter((t) => t.shipmentId === sh.id && t.status !== 'cancelled'); lines.push('- ' + sh.code + (sh.customer ? ' (' + sh.customer + ')' : '') + ': ' + ts.filter((t) => t.status === 'done').length + '/' + ts.length + ' việc' + (pr ? ', ' + pr.status.replace(/^Dự báo /, '').toLowerCase() : '') + (rk ? ', rủi ro ' + rk.level.toLowerCase() : '')); });
    const pend = S.approvals.filter((a) => a.status === 'pending').length;
    if (pend) lines.push('Đang chờ trưởng nhóm quyết: ' + pend + ' mục.');
    const inc = (S.incidents || []).filter((i) => i.status !== 'closed').length;
    if (inc) lines.push('Sự cố đang mở: ' + inc + '.');
    return lines.join('\n') + '\n\n' + E.riskText(S);
  };

  const HELP = 'Nhịp là trợ lý điều phối của đội. Bạn có thể hỏi:\n- Tình hình một lô: "lô HCM-0412 đến đâu rồi", hoặc gõ số booking, số cont, tên khách\n- Việc: "hôm nay tôi làm gì trước", "ai đang trễ", "Minh Hiếu đang làm gì"\n- Bản nộp: "có bản nào chờ duyệt không"\n- Kiến thức: "VGM là gì", "telex release khác sea waybill thế nào", "rớt tàu thì làm gì"\n- Nhờ việc: "báo vướng NH-007 vì khách chưa gửi invoice", "nhắn Thảo Ly kiểm lại SI"';

  // Câu hỏi có câu trả lời chắc chắn từ dữ liệu: trả ngay, không cần Gemini
  E.chatDirect = (S, q, actor, scope) => {
    const n = T(q).trim();
    if (/^(xin chao|chao|hi|hello|alo|hey|chao nhip|nhip oi|ban oi)( nhip| ban| em| anh| chi)?$/.test(n)) return { answer: 'Chào ' + (actor ? actor.name : 'bạn') + '. ' + HELP, suggest: E.chatSuggest(S, q, actor, scope) };
    if (/^(help|tro giup|huong dan|ban lam duoc gi|nhip lam duoc gi|lam duoc gi)$/.test(n)) return { answer: HELP, suggest: E.chatSuggest(S, q, actor, scope) };
    if (/ (la gi|nghia la gi|nghia la|la sao|viet tat|khac gi|khac nhau|giai thich) /.test(' ' + n + ' ') || /^(giai thich|dinh nghia)/.test(n)) { const hits = E.kbSearch(q, / (khac|so sanh) /.test(' ' + n + ' ') ? 2 : 1); if (hits.length) return { answer: kbText(hits) + '\n\nHỏi thêm nếu bạn muốn ví dụ gắn với lô đang chạy.', suggest: E.chatSuggest(S, q, actor, scope) }; }
    const tc = (String(q).match(/\bNH-?(\d{1,4})\b/i) || [])[1];
    const asks = /(den dau|the nao|ra sao|tinh hinh|trang thai|status|sao roi|xong chua|toi dau)/.test(n) || n.split(' ').length <= 4;
    if (tc && asks && !/(vuong|xong|nop|nhan|gia han|doi han|giao)/.test(n.replace(/xong chua/, ''))) { const t = S.tasks.find((x) => x.code === 'NH-' + tc.padStart(3, '0')); if (t) return { answer: taskText(S, t), suggest: E.chatSuggest(S, q, actor, scope) }; }
    const ships = E.findShips(S, q);
    if (ships.length && asks && !/(huy|doi cut|doi moc|dong lo|chi phi|phi |su co|nhan |gui khach)/.test(n)) return { answer: ships.slice(0, 2).map((sh) => E.shipStatusText(S, sh)).join('\n\n'), suggest: E.chatSuggest(S, q, actor, scope) };
    return null;
  };

  // Trả lời khi không có Gemini (chưa có key, hết hạn mức hoặc lỗi mạng)
  E.chatRules = (S, q, actor, scope) => {
    const d = E.chatDirect(S, q, actor, scope); if (d) return d.answer;
    const n = T(q);
    const ships = E.findShips(S, q);
    if (ships.length) return ships.slice(0, 2).map((sh) => E.shipStatusText(S, sh)).join('\n\n');
    if (/ (so sanh|khac nhau|khac gi|khac voi|hay la|vs|hoac) /.test(n)) { const hits = E.kbSearch(q, 2); if (hits.length) return 'So sánh nhanh:\n\n' + kbText(hits); }
    if (/ (cho duyet|ban nop|output|can duyet) /.test(n)) return pendingText(S);
    const who = S.people.find((p) => n.includes(T(p.name)));
    if (who && !(actor && who.id === actor.id && / (toi|em) /.test(n))) return E.answer(S, q, actor) || ('Việc của ' + who.name + ': không có việc đang mở.');
    if (/ (toi|minh|em) /.test(n) && / (lam gi|viec|hom nay|uu tien|truoc) /.test(n) && actor) return E.planText(S, actor) || 'Bạn không có việc nào đang mở.';
    if (/ (tre|qua han|cham) /.test(n) && !S.tasks.some((t) => OPEN.includes(t.status) && t.due < E.clock(S))) return 'Không có việc nào trễ.\n\n' + E.riskText(S);
    if (/ (tong quan|tinh hinh|hom nay the nao|bao cao|tom tat) /.test(n)) return overviewText(S);
    const a = E.answer(S, q, actor); if (a) return a;
    const hits = E.kbSearch(q, 3);
    if (hits.length) return kbText(hits) + '\n\nXem đầy đủ ở trang Kiến thức.';
    return 'Nhịp chưa tìm được câu trả lời chắc chắn cho câu này trong dữ liệu và kho kiến thức. ' + HELP;
  };

  // Gợi ý câu hỏi tiếp theo theo đúng tình hình
  E.chatSuggest = (S, q, actor, scope) => {
    const out = [];
    const ships = q ? E.findShips(S, q) : [];
    const act = S.shipments.filter((sh) => sh.status !== 'cancelled' && S.tasks.some((t) => t.shipmentId === sh.id && OPEN.includes(t.status)));
    let worst = null; try { worst = act.map((sh) => [sh, E.shipRisk(S, sh).score]).sort((a, b) => b[1] - a[1])[0]; } catch (e) { /* bỏ qua */ }
    if (ships[0]) { out.push('Rủi ro lô ' + ships[0].code + ' là gì?'); out.push('Ai đang trễ ở lô ' + ships[0].code + '?'); }
    else if (worst) out.push('Lô ' + worst[0].code + ' đến đâu rồi?');
    if (scope === 'staff') { out.push('Hôm nay tôi nên làm gì trước?'); const t = actor && E.bySlack(S, S.tasks.filter((x) => x.personId === actor.id && OPEN.includes(x.status) && x.status !== 'waiting'))[0]; if (t) out.push('Cách làm ' + t.code + '?'); }
    else { if (S.approvals.some((a) => a.kind === 'review' && a.status === 'pending')) out.push('Có bản nào chờ duyệt không?'); out.push('Có gì đang trễ không?'); }
    const kb = ['VGM là gì?', 'Rớt tàu thì làm gì?', 'Telex release khác sea waybill thế nào?', 'Phí DEM và DET tính thế nào?', 'FOB khác FCA thế nào?', 'SI cần những thông tin gì?'];
    let hs = 0; String(q || '').split('').forEach((c) => { hs = (hs * 31 + c.charCodeAt(0)) % 9973; });
    const pick = kb[(hs + (S.rev || 0)) % kb.length];
    if (!out.includes(pick)) out.push(pick);
    return out.filter((x) => T(x) !== T(q || '')).slice(0, 4);
  };
})();

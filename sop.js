// Quy trình mẫu (SOP) của một forwarder: vai trò, đội demo, các bước một lô FCL xuất.
// Đây là dữ liệu, không phải logic. Công ty thật thay bằng quy trình của mình.
self.N = self.N || {};
(() => {
  const ROLES = {
    manager: { label: 'Trưởng nhóm điều phối', short: 'Điều phối', does: 'Nhận booking, duyệt kế hoạch, xử lý vướng mắc và quá hạn' },
    sales: { label: 'Sales / CS', short: 'Sales', does: 'Làm việc với khách: xác nhận lịch, lấy chứng từ, báo giá' },
    docs: { label: 'Chứng từ', short: 'Chứng từ', does: 'Soạn và nộp SI, kiểm draft B/L' },
    ops: { label: 'Hiện trường / Điều độ', short: 'Hiện trường', does: 'Điều xe, đóng hàng, cân và khai VGM, hạ cont vào cảng' },
    acct: { label: 'Kế toán', short: 'Kế toán', does: 'Xuất hoá đơn, theo dõi công nợ' }
  };

  // Đội demo có sẵn để cài xong là chạy. Sửa ở trang Nhân sự.
  const DEMO_PEOPLE = [
    { name: 'Cúc Ly', role: 'manager', email: '' },
    { name: 'Khang', role: 'sales', email: '' },
    { name: 'Vy', role: 'docs', email: '' },
    { name: 'Nam', role: 'ops', email: '' },
    { name: 'Linh', role: 'acct', email: '' }
  ];

  // Các bước một lô FCL xuất. Hạn tính ngược từ các mốc trên booking.
  // anchor: mốc gốc (now = lúc giao, si, vgm, cy, etd); offH: số giờ cộng/trừ; deps: bước phải xong trước; doc: chứng từ được đánh dấu khi xong.
  const FCL_EXPORT = [
    { key: 'confirm', effort: 20, role: 'sales', title: 'Xác nhận booking và lịch đóng hàng với khách', anchor: 'now', offH: 2, deps: [], guide: 'confirm' },
    { key: 'collect', effort: 60, role: 'sales', title: 'Lấy commercial invoice và packing list từ khách', anchor: 'si', offH: -8, deps: ['confirm'], docs: ['Commercial invoice', 'Packing list'], guide: 'collect' },
    { key: 'truck', effort: 40, role: 'ops', title: 'Điều xe kéo cont rỗng, hẹn giờ đóng hàng', anchor: 'vgm', offH: -10, deps: ['confirm'], guide: 'truck' },
    { key: 'si_draft', effort: 60, role: 'docs', title: 'Soạn SI nháp, gửi khách xác nhận consignee', anchor: 'si', offH: -3, deps: ['collect'], guide: 'si' },
    { key: 'si_check', effort: 15, role: 'docs', title: 'Kiểm chéo SI với booking, invoice, packing list (người thứ hai)', anchor: 'si', offH: -1.5, deps: ['si_draft'], guide: 'si_check', notSameAs: 'si_draft' },
    { key: 'si_submit', effort: 20, role: 'docs', title: 'Nộp SI cho hãng tàu', anchor: 'si', offH: -0.5, deps: ['si_check'], docs: ['SI'], guide: 'si_submit' },
    { key: 'vgm', effort: 45, role: 'ops', title: 'Lấy phiếu cân và khai VGM', anchor: 'vgm', offH: -1, deps: ['truck'], docs: ['VGM'], guide: 'vgm' },
    { key: 'gatein', effort: 120, role: 'ops', title: 'Hạ cont vào cảng (gate-in)', anchor: 'cy', offH: -2, deps: ['vgm'], guide: 'gatein' },
    { key: 'bl', effort: 40, role: 'docs', title: 'Kiểm draft B/L và gửi khách duyệt', anchor: 'cy', offH: 6, deps: ['si_submit'], docs: ['Draft B/L'], guide: 'bl' },
    { key: 'invoice', effort: 30, role: 'acct', title: 'Xuất hoá đơn phí local và gửi debit note', anchor: 'etd', offH: 0, deps: ['bl'], guide: 'invoice' }
  ];
  const DOCS = ['SI', 'VGM', 'Packing list', 'Commercial invoice', 'Draft B/L'];
  // Màu riêng cho từng vai trò, dùng thống nhất trên mọi trang
  const COLORS = { manager: '#9b2738', sales: '#2c6fd6', docs: '#7b4fd0', ops: '#e07b16', acct: '#1f9d68' };

  // Kiến thức gửi kèm mỗi việc: vì sao quan trọng, thuật ngữ, lỗi hay gặp. Người làm đọc rồi tự vận dụng.
  const KNOW = {
    confirm: { why: 'Booking xác nhận chỗ trên tàu. Sai loại cont hay ngày đóng hàng từ đầu thì mọi bước sau đều sai theo.', terms: ['Booking confirmation: hãng tàu xác nhận giữ chỗ, ghi tàu, chuyến, cảng và các mốc cut-off', 'FCL: hàng nguyên container'], mistakes: ['Không đối chiếu loại cont (20DC, 40HC) với yêu cầu của khách', 'Quên báo khách các mốc cut-off ngay từ đầu'] },
    collect: { why: 'Invoice và packing list là nguồn số liệu cho SI. Số kiện, trọng lượng lệch thì vận đơn sai và mất phí sửa.', terms: ['Commercial invoice: hoá đơn thương mại, ghi giá trị hàng', 'Packing list: chi tiết số kiện, trọng lượng, thể tích'], mistakes: ['Số kiện trên invoice khác packing list', 'Nhận bản nháp của khách rồi quên lấy bản cuối'] },
    truck: { why: 'Cont rỗng phải lấy đúng depot, đúng loại, kịp giờ đóng hàng để còn cân VGM và hạ cảng trước CY cut-off.', terms: ['Depot: bãi cấp cont rỗng', 'EIR: phiếu giao nhận cont, ghi tình trạng cont lúc nhận'], mistakes: ['Nhận cont hư mà không ghi vào EIR, sau bị tính phí', 'Hẹn kho sát giờ, xe kẹt là trễ cả chuỗi'] },
    si: { why: 'SI là thông tin để hãng tàu in vận đơn. Sửa sau cut-off thường mất phí và có thể chậm phát hành B/L.', terms: ['SI (Shipping Instruction): hướng dẫn làm vận đơn', 'Consignee: người nhận hàng', 'Notify party: bên được thông báo khi hàng đến'], mistakes: ['Consignee chưa được khách xác nhận bằng văn bản', 'Mô tả hàng không khớp invoice'] },
    si_check: { why: 'Gần một nửa vận đơn phải sửa vì SI sai hoặc khách đổi thông tin, và lỗi chủ yếu do gõ nhầm. Người thứ hai đối chiếu trước khi nộp rẻ hơn nhiều so với phí sửa vận đơn sau cut-off.', terms: ['Nguyên tắc 4 mắt: người soạn và người kiểm là hai người khác nhau', 'Số kiểm tra container: chữ số cuối của số cont, tính theo ISO 6346'], mistakes: ['Kiểm bằng cách đọc lại bản của chính mình', 'Không đối chiếu số kiện, trọng lượng giữa SI, packing list và VGM', 'Bỏ qua tên consignee, notify viết tắt khác L/C'] },
    si_submit: { why: 'Cut-off SI là hạn cứng. Nộp trễ là phí nộp trễ; sửa sau hạn là phí sửa vận đơn.', terms: ['Doc cut-off / SI cut-off: hạn nộp hướng dẫn làm vận đơn'], mistakes: ['Nộp SI rồi không lưu xác nhận đã nộp', 'Để sát giờ, hệ thống hãng tàu chậm là trễ'] },
    vgm: { why: 'Theo SOLAS, container không có VGM thì không được xếp lên tàu.', terms: ['VGM (Verified Gross Mass): tổng trọng lượng cont đã đóng hàng, có xác nhận', 'Phương pháp 1: cân cả cont; phương pháp 2: cộng trọng lượng hàng và vỏ cont'], mistakes: ['VGM lệch nhiều so với SI mà không báo', 'Quên ký tên người khai'] },
    gatein: { why: 'Hạ cont vào cảng sau CY cut-off là rớt tàu, lô phải chờ chuyến sau.', terms: ['CY cut-off: hạn cuối hạ cont hàng vào cảng', 'Gate-in: cont qua cổng cảng'], mistakes: ['Không gửi EIR về cho bộ phận chứng từ', 'Không báo sớm khi xe kẹt'] },
    bl: { why: 'Draft B/L sai mà khách duyệt thì vận đơn gốc sai, sửa sau khi phát hành rất tốn kém.', terms: ['Draft B/L: bản nháp vận đơn', 'B/L: vận đơn, chứng từ sở hữu hàng'], mistakes: ['Không đối chiếu từng dòng với SI', 'Gửi khách duyệt mà không hẹn hạn trả lời'] },
    invoice: { why: 'Xuất hoá đơn đúng hạn giúp thu tiền đúng hạn và tránh tranh chấp phí.', terms: ['Local charge: phí tại cảng (THC, phí chứng từ, seal)', 'Debit note: giấy báo nợ gửi khách'], mistakes: ['Thiếu phí phát sinh (sửa vận đơn, lưu bãi)', 'Sai tên pháp nhân trên hoá đơn'] },
    generic: { why: 'Làm đúng yêu cầu và báo lại cho Nhịp để cả nhóm biết tiến độ.', terms: [], mistakes: ['Làm xong mà không báo, người làm bước sau không biết'] }
  };

  // Sự cố thường gặp và việc cần làm ngay. offH tính từ lúc báo sự cố.
  const INCIDENTS = {
    damage: { label: 'Hàng hư hỏng, vỡ', sev: 'cao', re: /(vỡ|bể|hư hỏng|hỏng hàng|móp hàng|bẹp|nứt|damage|broken)/, steps: [
      { role: 'ops', title: 'Chụp ảnh hiện trạng, lập biên bản với kho và tài xế', offH: 1, effort: 40, know: ['Chụp toàn cảnh, cận cảnh, số cont và seal', 'Biên bản ghi rõ giờ, nơi, người chứng kiến'] },
      { role: 'manager', title: 'Quyết định phương án: đóng lại, thay hàng, hay xin đổi chuyến', offH: 3, effort: 30, know: ['Xem cut-off còn bao lâu trước khi quyết', 'Ghi quyết định vào Nhịp để cả nhóm theo'] },
      { role: 'sales', title: 'Báo khách tình trạng và phương án xử lý', offH: 2, effort: 20, know: ['Báo sự thật, kèm ảnh, chưa hứa bồi thường', 'Hẹn giờ cập nhật tiếp theo'] },
      { role: 'docs', title: 'Thông báo bảo hiểm hoặc hãng tàu, chuẩn bị hồ sơ claim', offH: 24, effort: 60, know: ['Hồ sơ claim: ảnh, biên bản, invoice, packing list, B/L', 'Báo trong thời hạn quy định của hợp đồng bảo hiểm'] }
    ] },
    spill: { label: 'Đổ hàng khi đóng hoặc dỡ', sev: 'cao', re: /(đổ hàng|rơi hàng|sập hàng|ngã hàng|tràn)/, steps: [
      { role: 'ops', title: 'Dừng đóng hàng, chụp ảnh, kiểm đếm số kiện hư', offH: 1, effort: 40, know: ['Đếm lại số kiện còn tốt để cập nhật packing list'] },
      { role: 'sales', title: 'Báo khách, xin hàng thay thế hoặc xác nhận giảm số lượng', offH: 2, effort: 20, know: ['Cần khách xác nhận bằng văn bản nếu đổi số lượng'] },
      { role: 'docs', title: 'Cập nhật packing list và SI nếu số lượng thay đổi', offH: 6, effort: 40, know: ['Sửa trước cut-off SI thì không mất phí sửa vận đơn'] },
      { role: 'manager', title: 'Quyết định có cần dời chuyến không', offH: 3, effort: 20, know: ['So thời gian đóng lại với CY cut-off'] }
    ] },
    container: { label: 'Container móp, thủng, bẩn', sev: 'trung bình', re: /(cont|container).*(móp|thủng|bẩn|rỉ|rò rỉ|hư|hỏng)|(móp|thủng).*cont/, steps: [
      { role: 'ops', title: 'Yêu cầu depot đổi cont, ghi hư hỏng vào EIR', offH: 1, effort: 40, know: ['Không đóng hàng vào cont hư; ghi EIR để không bị tính phí'] },
      { role: 'docs', title: 'Cập nhật số cont mới cho SI và VGM', offH: 4, effort: 20, know: ['Số cont sai trên SI là vận đơn sai'] },
      { role: 'sales', title: 'Báo khách số cont mới và giờ đóng hàng mới', offH: 4, effort: 15, know: [] }
    ] },
    rollover: { label: 'Rớt tàu', sev: 'cao', re: /(rớt tàu|rolled|rollover|không kịp tàu|lỡ tàu|đổi (sang )?tàu|đổi chuyến|chuyển tàu)/, steps: [
      { role: 'sales', title: 'Báo khách lô rớt tàu, lý do và chuyến thay thế', offH: 1, effort: 20, know: ['Báo sớm, kèm ngày đi dự kiến mới'] },
      { role: 'manager', title: 'Làm việc với hãng tàu xin chỗ chuyến gần nhất', offH: 4, effort: 40, know: ['Hỏi phí đổi chuyến và phí lưu bãi phát sinh'] },
      { role: 'docs', title: 'Cập nhật booking và SI theo chuyến mới', offH: 6, effort: 40, know: [] },
      { role: 'ops', title: 'Kiểm tra phí lưu bãi, lưu cont (DEM/DET) phát sinh', offH: 12, effort: 30, know: ['Thời gian miễn phí thường tính cả thứ bảy, chủ nhật'] }
    ] },
    truck: { label: 'Xe trễ, kẹt cảng', sev: 'trung bình', re: /(xe (tới |đến |về |lấy cont |kéo )?(trễ|muộn)|kẹt xe|tắc đường|xe hư|xe hỏng|kẹt cảng|xe chưa (tới|đến)|không có xe|thiếu xe)/, steps: [
      { role: 'ops', title: 'Liên hệ nhà xe, chuẩn bị xe thay thế', offH: 0.5, effort: 20, know: ['Hỏi giờ đến dự kiến cụ thể'] },
      { role: 'manager', title: 'Báo hãng tàu xin thêm giờ hạ cont nếu sát CY cut-off', offH: 1, effort: 20, know: [] },
      { role: 'sales', title: 'Báo khách nếu ảnh hưởng giờ đóng hàng', offH: 2, effort: 15, know: [] }
    ] },
    docs: { label: 'Sai chứng từ', sev: 'trung bình', re: /(sai chứng từ|sai si|sai b\/l|sai bl|sai vận đơn|nhầm thông tin|sai consignee|sai trọng lượng)/, steps: [
      { role: 'docs', title: 'Sửa SI hoặc gửi yêu cầu sửa vận đơn', offH: 2, effort: 40, know: ['Trước cut-off sửa SI; sau cut-off là sửa vận đơn có phí'] },
      { role: 'sales', title: 'Xác nhận lại thông tin đúng với khách bằng văn bản', offH: 1, effort: 15, know: [] },
      { role: 'acct', title: 'Ghi nhận phí sửa vận đơn để tính vào debit note', offH: 24, effort: 15, know: [] }
    ] }
  };
  // Đọc trên chữ có dấu để không nhầm "vô" với "vỡ"
  const detectIncident = (text) => { const t = String(text || '').toLowerCase(); if (!/(sự cố|vỡ|bể|đổ hàng|rơi hàng|sập hàng|móp|thủng|rớt tàu|lỡ tàu|đổi tàu|đổi sang tàu|đổi chuyến|chuyển tàu|kẹt xe|xe trễ|xe tới trễ|xe đến trễ|xe tới muộn|xe đến muộn|không có xe|thiếu xe|xe hỏng|xe chưa tới|kẹt cảng|xe hư|hư hỏng|sai chứng từ|sai si|sai vận đơn|sai b\/l|sai consignee|sai trọng lượng|damage|broken|rolled|rollover)/.test(t)) return null; const hit = Object.entries(INCIDENTS).find(([, v]) => v.re.test(t)); return hit ? hit[0] : null; };
  const GLOSSARY = [
    ['FCL / LCL', 'Hàng nguyên container / hàng lẻ ghép container'], ['Booking confirmation', 'Hãng tàu xác nhận giữ chỗ, ghi tàu, chuyến, cảng và các mốc cut-off'],
    ['SI (Shipping Instruction)', 'Thông tin để hãng tàu làm vận đơn: shipper, consignee, mô tả hàng, số cont và seal'], ['Doc / SI cut-off', 'Hạn nộp SI. Trễ là phí nộp trễ; sửa sau hạn là phí sửa vận đơn'],
    ['VGM', 'Tổng trọng lượng cont đã đóng hàng có xác nhận. Không có VGM thì cont không được xếp lên tàu (SOLAS)'], ['CY cut-off', 'Hạn cuối hạ cont hàng vào cảng. Trễ là rớt tàu'],
    ['B/L, Draft B/L', 'Vận đơn và bản nháp vận đơn để khách duyệt'], ['ETD / ETA', 'Ngày tàu chạy dự kiến / ngày tàu đến dự kiến'],
    ['EIR', 'Phiếu giao nhận container, ghi tình trạng cont lúc giao nhận'], ['DEM / DET', 'Phí lưu cont trong cảng / phí giữ cont ngoài cảng quá thời gian miễn phí'],
    ['Local charge', 'Phí tại cảng: THC, phí chứng từ, seal'], ['Rollover (rớt tàu)', 'Cont không lên được chuyến đã đặt, phải chuyển sang chuyến sau']
  ];

  const GUIDES = {
    confirm: ['Gọi hoặc nhắn khách xác nhận số booking, loại cont, ngày đóng hàng.', 'Báo khách các mốc cut-off ghi trên booking.', 'Nhắc khách gửi invoice và packing list sớm.'],
    collect: ['Xin khách commercial invoice và packing list bản mềm.', 'Kiểm số kiện, trọng lượng, số khối khớp giữa hai chứng từ.', 'Chuyển cho bộ phận chứng từ ngay khi đủ.'],
    truck: ['Đặt xe kéo cont rỗng theo booking.', 'Hẹn giờ đóng hàng với kho của khách.', 'Báo số xe và giờ đến cho khách.'],
    si: ['Đối chiếu booking: tàu, chuyến, cảng xếp, cảng dỡ.', 'Soạn SI: shipper, consignee, notify, mô tả hàng, số cont và seal, trọng lượng.', 'Gửi SI nháp cho khách xác nhận consignee và mô tả hàng.'],
    si_check: ['Mở SI nháp cạnh booking, commercial invoice và packing list.', 'Đối chiếu: số booking, số cont và seal, số kiện, trọng lượng, mô tả hàng, HS code.', 'Đối chiếu tên và địa chỉ shipper, consignee, notify với xác nhận của khách.', 'Sai chỗ nào thì nhắn "vướng" kèm chỗ sai; đúng hết thì nhắn "xong".'],
    si_submit: ['Nộp SI trên hệ thống hãng tàu trước cut-off SI.', 'Lưu xác nhận đã nộp.', 'Sau cut-off, mỗi lần sửa vận đơn có thể mất phí.'],
    vgm: ['Lấy phiếu cân container sau khi đóng hàng.', 'Kiểm trọng lượng VGM khớp với SI; lệch nhiều thì báo trưởng nhóm.', 'Khai VGM trước cut-off VGM. Thiếu VGM, cont không được xếp lên tàu.'],
    gatein: ['Kéo cont hàng về cảng trước CY cut-off.', 'Gửi phiếu EIR cho bộ phận chứng từ.', 'Báo ngay nếu xe kẹt hoặc trễ.'],
    bl: ['Đối chiếu draft B/L với SI đã nộp.', 'Gửi khách duyệt, ghi lại yêu cầu sửa nếu có.', 'Xác nhận lại với hãng tàu.'],
    invoice: ['Lập hoá đơn phí local theo báo giá đã chốt.', 'Gửi debit note cho khách.', 'Theo dõi thanh toán.'],
    generic: ['Đọc kỹ yêu cầu trong tin giao việc.', 'Hỏi lại trưởng nhóm nếu thiếu thông tin.', 'Nhắn "xong" cho Nhịp khi hoàn thành.']
  };

  // Đoán vai trò từ nội dung việc (dùng khi file là danh sách việc tự do).
  const ROLE_HINTS = [
    ['docs', /\b(si|b\/l|bl|van don|chung tu|shipping instruction|draft|mau packing|packing list mau)\b/],
    ['ops', /\b(vgm|can|xe|cont|dong hang|gate|cang|kho|hien truong)\b/],
    ['acct', /\b(hoa don|debit|cong no|thanh toan|ke toan|invoice phi)\b/],
    ['sales', /\b(khach|bao gia|booking|lich|cuoc|lien he|cs)\b/]
  ];
  // Chấm điểm theo số từ khoá khớp; hoà thì theo thứ tự chứng từ, hiện trường, kế toán, sales.
  const guessRole = (title) => {
    const t = N.U.norm(title);
    const best = ROLE_HINTS.map(([role, re]) => [role, (t.match(new RegExp(re.source, 'g')) || []).length]).sort((a, b) => b[1] - a[1])[0];
    return best && best[1] > 0 ? best[0] : 'manager';
  };
  const guideFor = (task) => task.steps || GUIDES[task.guide] || GUIDES.generic;

  const knowFor = (task) => (task.know ? { why: '', terms: [], mistakes: task.know } : KNOW[task.guide] || KNOW.generic);
  N.SOP = { ROLES, DEMO_PEOPLE, FCL_EXPORT, DOCS, GUIDES, guessRole, guideFor, COLORS, KNOW, knowFor, INCIDENTS, detectIncident, GLOSSARY };
})();

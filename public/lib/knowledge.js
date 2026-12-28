// Kiến thức nghiệp vụ cho nhân viên forwarder: dùng ở trang Kiến thức và khi nhân viên hỏi bot "X là gì".
// Viết lại bằng lời của Nhịp từ các nguồn liệt kê ở cuối; số liệu có thể khác theo hãng tàu, hợp đồng và thời điểm.
self.N = self.N || {};
(() => {
  N.KB = {
    sections: [
      { id: 'incoterms', title: 'Incoterms 2020: ai lo việc gì', tone: 'blue',
        intro: 'Incoterms 2020 của Phòng Thương mại Quốc tế (ICC) có 11 điều kiện. Điều kiện ghi trên hợp đồng quyết định forwarder làm cho bên nào, phần việc đến đâu, ai trả cước và ai lo thủ tục hải quan. Đọc kỹ địa điểm đi kèm (ví dụ FOB Cát Lái): đó là nơi chuyển chi phí, nhưng không phải lúc nào cũng là nơi chuyển rủi ro.',
        table: { head: ['Mã', 'Phương thức', 'Rủi ro chuyển cho người mua khi', 'Thông quan xuất', 'Lưu ý cho forwarder'], rows: [
          ['EXW', 'Mọi phương thức', 'Hàng được để sẵn tại cơ sở người bán, chưa bốc lên xe', 'Người mua', 'Người mua nước ngoài khó đứng tên tờ khai xuất ở Việt Nam, nên thường đề nghị khách đổi sang FCA'],
          ['FCA', 'Mọi phương thức', 'Giao hàng cho người chuyên chở do người mua chỉ định tại nơi thoả thuận', 'Người bán', 'Bản 2020 cho phép thoả thuận để người bán nhận B/L đã xếp hàng; hợp với hàng container hơn FOB'],
          ['CPT', 'Mọi phương thức', 'Giao cho người chuyên chở đầu tiên', 'Người bán', 'Người bán trả cước tới nơi đến nhưng rủi ro đã chuyển từ lúc giao'],
          ['CIP', 'Mọi phương thức', 'Giao cho người chuyên chở đầu tiên', 'Người bán', 'Như CPT, thêm bảo hiểm; bản 2020 mặc định mức bảo hiểm rộng ICC (A)'],
          ['DAP', 'Mọi phương thức', 'Hàng sẵn sàng để dỡ tại nơi đến', 'Người bán', 'Người mua lo thông quan nhập và thuế nhập'],
          ['DPU', 'Mọi phương thức', 'Hàng đã dỡ xong tại nơi đến', 'Người bán', 'Thay cho DAT của bản 2010; là điều kiện duy nhất người bán phải dỡ hàng'],
          ['DDP', 'Mọi phương thức', 'Giao tại nơi đến, đã thông quan nhập', 'Người bán', 'Người bán gánh cả thông quan và thuế nhập ở nước người mua'],
          ['FAS', 'Đường biển, thuỷ nội địa', 'Hàng đặt dọc mạn tàu ở cảng đi', 'Người bán', 'Hay dùng cho hàng rời, hàng siêu trường'],
          ['FOB', 'Đường biển, thuỷ nội địa', 'Hàng đã lên tàu ở cảng đi', 'Người bán', 'Hàng container thực tế giao ở bãi trước khi lên tàu, nên rủi ro giữa bãi và tàu dễ tranh chấp'],
          ['CFR', 'Đường biển, thuỷ nội địa', 'Hàng đã lên tàu ở cảng đi', 'Người bán', 'Người bán trả cước tới cảng đến; khách thường nhờ forwarder báo giá cước'],
          ['CIF', 'Đường biển, thuỷ nội địa', 'Hàng đã lên tàu ở cảng đi', 'Người bán', 'Như CFR, thêm bảo hiểm mức tối thiểu ICC (C) nếu không thoả thuận khác']
        ] } },
      { id: 'docs', title: 'Chứng từ của một lô xuất FCL', tone: 'violet',
        intro: 'Phần lớn sai sót chứng từ đến từ gõ nhầm chứ không phải thông tin sai từ đầu. Một bộ chứng từ khớp nhau (booking, invoice, packing list, tờ khai, SI, VGM) là cách rẻ nhất để tránh phí sửa vận đơn và hàng bị giữ.',
        table: { head: ['Chứng từ', 'Ai làm', 'Dùng để', 'Lỗi hay gặp'], rows: [
          ['Booking confirmation', 'Hãng tàu', 'Giữ chỗ; ghi tàu, chuyến, cảng, loại cont và các mốc cut-off', 'Không đọc kỹ cut-off, không báo khách khi hãng tàu đổi lịch'],
          ['Commercial invoice', 'Người bán (khách)', 'Giá trị hàng để khai hải quan và xin C/O', 'Tên hàng, số lượng lệch với packing list'],
          ['Packing list', 'Người bán (khách)', 'Số kiện, trọng lượng, thể tích', 'Trọng lượng khác số cân VGM'],
          ['Tờ khai hải quan xuất', 'Khách hoặc đại lý hải quan', 'Thông quan hàng xuất (mã loại hình B11 cho xuất kinh doanh)', 'Sai số cont, seal; phải khai sửa'],
          ['SI (Shipping Instruction)', 'Forwarder hoặc khách', 'Hướng dẫn hãng tàu làm vận đơn', 'Sai consignee, notify; mô tả hàng khác invoice'],
          ['VGM', 'Người gửi hàng chịu trách nhiệm', 'Khai tổng trọng lượng cont đã đóng hàng', 'Gửi trễ sau cut-off VGM, cont không được xếp lên tàu'],
          ['C/O (chứng nhận xuất xứ)', 'Khách xin qua hệ thống eCoSys của Bộ Công Thương', 'Để người mua hưởng thuế ưu đãi theo hiệp định', 'Chọn sai mẫu C/O, thiếu bảng kê nguyên liệu'],
          ['B/L hoặc Sea waybill', 'Hãng tàu (MBL) hoặc forwarder (HBL)', 'Bằng chứng hợp đồng vận chuyển, biên nhận hàng', 'Không cho khách duyệt draft trước khi phát hành']
        ] } },
      { id: 'vgm', title: 'VGM theo SOLAS', tone: 'orange',
        intro: 'Từ 1/7/2016, công ước SOLAS yêu cầu mỗi container đóng hàng phải có trọng lượng toàn bộ đã xác minh (VGM) trước khi xếp lên tàu. Không có VGM thì cont không được xếp. Người gửi hàng ghi trên vận đơn là bên chịu trách nhiệm.',
        bullets: ['Phương pháp 1: cân cả container sau khi đã đóng hàng và kẹp chì, bằng cân đã kiểm định.', 'Phương pháp 2: cân từng kiện hàng, pallet, vật liệu chèn lót rồi cộng thêm trọng lượng vỏ cont ghi ở cửa. Cách này cần được cơ quan có thẩm quyền chấp thuận và không hợp với hàng rời như ngũ cốc, phế liệu.', 'Người khai VGM phải có người được uỷ quyền ký xác nhận; nộp trước cut-off VGM của hãng tàu.', 'Lỗi hay gặp: lấy số cân ước tính, quên trọng lượng pallet, khai cho nhầm số cont.'] },
      { id: 'bl', title: 'Các loại vận đơn và cách thả hàng', tone: 'teal',
        table: { head: ['Loại', 'Là chứng từ sở hữu?', 'Thả hàng ở cảng đến', 'Khi nào dùng'], rows: [
          ['Original B/L (vận đơn gốc)', 'Có', 'Người nhận phải xuất trình bản gốc', 'Thanh toán L/C, khách mới, cần giữ quyền kiểm soát hàng đến khi được trả tiền'],
          ['Surrendered B/L, Telex release', 'Bản gốc đã nộp lại ở nơi đi nên hết giá trị sở hữu', 'Hãng tàu báo điện cho đầu đến, thả hàng không cần bản gốc', 'Đã nhận tiền hoặc tin khách; hãng tàu thường thu phí điện giao hàng, khoảng 30 đến 100 USD mỗi vận đơn'],
          ['Sea waybill (Express release)', 'Không', 'Giao cho người có tên trên chứng từ sau khi xác minh danh tính', 'Đối tác lâu năm, hàng đi thường xuyên, cần thả hàng nhanh'],
          ['House B/L và Master B/L', 'Tuỳ cách phát hành', 'HBL do forwarder phát hành cho khách; MBL do hãng tàu phát hành cho forwarder', 'Forwarder gom hàng hoặc muốn giữ khách; phải khớp thông tin giữa hai vận đơn']
        ] } },
      { id: 'customs', title: 'Hải quan xuất khẩu tại Việt Nam', tone: 'green',
        intro: 'Tờ khai xuất được khai trên hệ thống VNACCS/VCIS. Sau khi đăng ký, hệ thống tự phân luồng dựa vào mức độ tuân thủ của doanh nghiệp và tính chất hàng.',
        table: { head: ['Luồng', 'Hải quan làm gì', 'Forwarder cần chuẩn bị'], rows: [
          ['Xanh', 'Thông quan, không kiểm tra hồ sơ chi tiết và không kiểm tra hàng', 'In tờ khai, làm thủ tục thanh lý và hạ bãi đúng giờ'],
          ['Vàng', 'Kiểm tra hồ sơ giấy', 'Bộ hồ sơ đầy đủ: hợp đồng, invoice, packing list, giấy phép nếu có'],
          ['Đỏ', 'Kiểm tra hồ sơ và kiểm tra thực tế hàng', 'Xếp lịch kiểm hoá, cộng thêm thời gian trước CY cut-off, báo khách ngay']
        ] },
        bullets: ['Khai sai số cont hoặc số seal phải khai sửa tờ khai trước khi hạ bãi.', 'Luồng đỏ thường làm lô trễ một đến hai ngày: Nhịp nên được báo ngay để tính lại hạn các việc sau.'] },
      { id: 'cont', title: 'Container: kích thước và tải trọng tham khảo', tone: 'amber',
        intro: 'Kích thước ngoài, kích thước trong tối thiểu và tổng trọng lượng tối đa do tiêu chuẩn ISO 6346 quy định; vỏ cont, thể tích thực và tải trọng khác nhau theo hãng và nhà sản xuất. Thể tích "nên xếp" thấp hơn thể tích danh nghĩa vì kiện hàng không lấp kín mọi khoảng trống.',
        table: { head: ['Loại', 'Lòng cont D x R x C (m)', 'Thể tích danh nghĩa', 'Nên dự tính xếp', 'Tải trọng hàng khoảng'], rows: [
          ['20GP (20 feet thường)', '5,90 x 2,35 x 2,39', 'khoảng 33 CBM', '28 đến 30 CBM', 'khoảng 28 tấn'],
          ['40GP (40 feet thường)', '12,03 x 2,35 x 2,39', 'khoảng 67,7 CBM', '58 đến 60 CBM', 'khoảng 26,7 tấn'],
          ['40HC (40 feet cao)', '12,03 x 2,35 x 2,70', 'khoảng 76 CBM', '66 đến 68 CBM', 'khoảng 26,5 tấn'],
          ['45HC', '13,56 x 2,35 x 2,70', 'khoảng 86 CBM', '74 đến 76 CBM', 'khoảng 27,7 tấn'],
          ['20RF (lạnh)', 'khoảng 5,45 x 2,29 x 2,27', 'khoảng 28 CBM', 'theo hãng', 'theo hãng']
        ] },
        bullets: ['Số container gồm 4 chữ cái (3 chữ mã chủ sở hữu, chữ thứ tư là U với cont chở hàng), 6 chữ số và 1 số kiểm tra cuối. Nhịp tự kiểm số cuối này để bắt lỗi gõ nhầm.', 'Tổng trọng lượng tối đa thường là 30.480 kg cho cont thường; nhiều nước còn giới hạn tải trọng đường bộ thấp hơn.'] },
      { id: 'fees', title: 'Phí và phụ phí hay gặp', tone: 'wine',
        table: { head: ['Phí', 'Là gì', 'Mẹo kiểm soát'], rows: [
          ['THC', 'Phí xếp dỡ tại cảng, thu theo cont', 'Báo rõ trong báo giá local charge'],
          ['Phí chứng từ (DOC), phí seal', 'Phí phát hành vận đơn và kẹp chì', 'Gộp vào debit note theo lô'],
          ['Phí sửa vận đơn (amendment)', 'Thu khi sửa thông tin sau khi đã nộp SI hoặc sau cut-off', 'Kiểm chéo SI trước khi nộp'],
          ['Phí điện giao hàng (telex release)', 'Thu khi thả hàng không cần vận đơn gốc', 'Báo khách trước nếu chọn surrender'],
          ['DEM', 'Phí lưu cont hàng trong cảng quá thời gian miễn phí', 'Theo dõi ngày miễn phí, hạ bãi không quá sớm'],
          ['DET', 'Phí giữ cont ngoài cảng quá thời gian miễn phí', 'Lấy rỗng sát ngày đóng hàng; Nhịp đếm ngày miễn phí từ lúc lấy rỗng'],
          ['Storage', 'Phí lưu bãi do cảng hoặc kho thu', 'Hỏi rõ bãi, số ngày miễn phí từng cảng'],
          ['BAF hoặc EBS', 'Phụ phí nhiên liệu', 'Kiểm tra hiệu lực theo tháng khi báo giá'],
          ['LSS', 'Phụ phí nhiên liệu ít lưu huỳnh', 'Một số hãng đã gộp vào BAF'],
          ['PSS, GRI', 'Phụ phí mùa cao điểm, đợt tăng giá chung', 'Báo giá ghi rõ hiệu lực đến ngày nào'],
          ['CIC', 'Phụ phí mất cân bằng vỏ cont', 'Hay gặp ở tuyến thiếu vỏ rỗng']
        ] } },
      { id: 'prevent', title: 'Phòng rủi ro cho từng lô', tone: 'navy',
        bullets: ['Gần một nửa vận đơn phải sửa vì SI sai hoặc khách đổi thông tin: luôn kiểm chéo SI với booking, invoice, packing list (người thứ hai làm).', 'Sai số cont hoặc seal kéo theo khai sửa tờ khai và VGM: kiểm số kiểm tra container ngay khi nhận booking.', 'Cut-off rơi vào Chủ nhật hoặc sáng thứ Hai: chốt chứng từ trước chiều thứ Bảy.', 'Luồng đỏ hoặc xe trễ: cộng thêm ít nhất nửa ngày trước CY cut-off.', 'Lấy cont rỗng quá sớm làm mất ngày miễn phí DET: lấy rỗng sát ngày đóng hàng.', 'Khách chậm gửi invoice và packing list: nhắc từ 2 ngày trước SI, gửi sẵn mẫu cần điền.', 'Một vai trò chỉ có một người: luôn có người dự phòng biết việc ở mức làm được.'] },
      { id: 'hr', title: 'Luật lao động cơ bản cho trưởng nhóm', tone: 'violet',
        intro: 'Các mốc dưới đây theo Bộ luật Lao động 2019 (hiệu lực từ 1/1/2021) và quy định bảo hiểm năm 2026; Nhịp dùng chúng để ước tính ở trang Nhân sự. Kế toán và nhân sự vẫn là bên chốt.',
        table: { head: ['Nội dung', 'Mức theo luật'], rows: [
          ['Nghỉ hằng năm', '12 ngày làm việc khi làm đủ 12 tháng trong điều kiện bình thường; làm chưa đủ 12 tháng thì tính theo tỷ lệ'],
          ['Giới hạn làm thêm', 'Tổng giờ bình thường và làm thêm không quá 12 giờ một ngày; làm thêm không quá 40 giờ một tháng và 200 giờ một năm (một số ngành được tới 300 giờ)'],
          ['Tiền làm thêm', 'Ít nhất 150% vào ngày thường, 200% vào ngày nghỉ hằng tuần, 300% vào ngày lễ tết'],
          ['Bảo hiểm bắt buộc người lao động đóng', '10,5% tiền lương đóng bảo hiểm: 8% hưu trí tử tuất, 1,5% bảo hiểm y tế, 1% bảo hiểm thất nghiệp'],
          ['Bảo hiểm doanh nghiệp đóng', '21,5% tiền lương đóng bảo hiểm (tổng hai bên 32%)']
        ] } }
    ],
    glossary: [
      ['FCL / LCL', 'Hàng nguyên container / hàng lẻ ghép chung container với chủ hàng khác'],
      ['Booking / Booking confirmation', 'Yêu cầu giữ chỗ và xác nhận của hãng tàu, ghi tàu, chuyến, cảng, loại cont, các mốc cut-off'],
      ['SI (Shipping Instruction)', 'Thông tin để hãng tàu làm vận đơn: shipper, consignee, notify, mô tả hàng, số cont và seal'],
      ['Cut-off / Closing time', 'Hạn chót của hãng tàu cho từng việc: nộp SI, khai VGM, hạ cont vào bãi'],
      ['Doc cut-off / SI cut-off', 'Hạn nộp SI; trễ thì có thể mất phí hoặc rớt tàu, sửa sau hạn thì mất phí sửa vận đơn'],
      ['VGM', 'Tổng trọng lượng cont đã đóng hàng có xác nhận, bắt buộc theo SOLAS trước khi xếp tàu'],
      ['CY cut-off', 'Hạn cuối hạ cont hàng vào bãi cảng; trễ là rớt tàu'],
      ['ETD / ETA', 'Ngày tàu dự kiến chạy / ngày tàu dự kiến đến'],
      ['POL / POD', 'Cảng xếp hàng / cảng dỡ hàng'],
      ['B/L, Draft B/L', 'Vận đơn và bản nháp vận đơn gửi khách duyệt trước khi phát hành'],
      ['HBL / MBL', 'Vận đơn forwarder phát hành cho khách / vận đơn hãng tàu phát hành cho forwarder'],
      ['Telex release / Surrender', 'Nộp lại vận đơn gốc ở nơi đi để đầu đến thả hàng không cần bản gốc'],
      ['Sea waybill', 'Giấy gửi hàng đường biển, không phải chứng từ sở hữu, thả hàng cho người có tên'],
      ['Shipper / Consignee / Notify party', 'Người gửi hàng / người nhận hàng / bên được báo khi hàng đến'],
      ['Incoterms', 'Bộ 11 điều kiện thương mại của ICC, xác định chi phí, rủi ro và thủ tục giữa người mua và người bán'],
      ['FOB / CIF / FCA / EXW', 'Các điều kiện Incoterms hay gặp; xem bảng Incoterms 2020 trong Kiến thức'],
      ['C/O', 'Giấy chứng nhận xuất xứ; mẫu D (ASEAN), E (ASEAN–Trung Quốc), AK (ASEAN–Hàn Quốc), VK (Việt Nam–Hàn Quốc), EUR.1 (EU), CPTPP'],
      ['HS code', 'Mã số phân loại hàng hoá để tính thuế và áp chính sách quản lý'],
      ['VNACCS/VCIS', 'Hệ thống thông quan điện tử của hải quan Việt Nam'],
      ['Luồng xanh / vàng / đỏ', 'Kết quả phân luồng tờ khai: miễn kiểm tra / kiểm tra hồ sơ / kiểm tra hồ sơ và thực tế hàng'],
      ['Depot', 'Bãi cấp và nhận lại container rỗng'],
      ['EIR', 'Phiếu giao nhận container, ghi tình trạng cont lúc giao nhận'],
      ['Seal', 'Kẹp chì niêm phong container, số seal phải khớp SI và tờ khai'],
      ['Tare weight', 'Trọng lượng vỏ container, in ở cửa cont'],
      ['DEM / DET', 'Phí lưu cont hàng trong cảng / phí giữ cont ngoài cảng khi quá thời gian miễn phí'],
      ['Free time', 'Số ngày miễn phí lưu cont theo hợp đồng với hãng tàu'],
      ['Local charge', 'Các phí tại cảng: THC, phí chứng từ, seal'],
      ['THC', 'Phí xếp dỡ container tại cảng'],
      ['BAF / LSS / PSS / GRI / CIC', 'Phụ phí nhiên liệu / nhiên liệu ít lưu huỳnh / mùa cao điểm / tăng giá chung / mất cân bằng vỏ cont'],
      ['Rollover (rớt tàu)', 'Cont không lên được chuyến đã đặt, phải chuyển sang chuyến sau'],
      ['Amendment fee', 'Phí sửa vận đơn sau khi đã nộp SI hoặc sau cut-off'],
      ['Debit note', 'Giấy báo các khoản khách phải trả cho lô hàng'],
      ['Kiểm chéo (nguyên tắc 4 mắt)', 'Người thứ hai kiểm tra trước khi nộp, người soạn và người kiểm là hai người khác nhau'],
      ['ISO 6346', 'Tiêu chuẩn mã số và kích thước container, có số kiểm tra cuối để bắt lỗi gõ nhầm']
    ],
    sources: [
      ['ICC Incoterms 2020 (tóm tắt của DHL)', 'https://www.dhl.com/gb-en/home/freight/help-center-for-european-road-and-rail/incoterms-2020-rules.html'],
      ['Incoterms 2020, UPS', 'https://www.ups.com/us/en/supplychain/resources/incoterms-2020'],
      ['Know Your Incoterms, trade.gov', 'https://www.trade.gov/print/pdf/node/79'],
      ['Document drudgery, FreightWaves', 'https://www.freightwaves.com/news/document-drudgery'],
      ['SI amendment charge, Maersk', 'https://www.maersk.com/support/faqs/when-does-a-shipping-instruction-amendment-charge-apply'],
      ['SOLAS VGM shipper guide, DHL Global Forwarding', 'https://www.dhl.com/content/dam/dhl/global/dhl-global-forwarding/documents/pdf/dhl-glo-dgf-solas-shipping-guide.pdf'],
      ['Verified Gross Mass, Maersk', 'https://www.maersk.com/transportation-services/verified-gross-mass/contact-us'],
      ['Bill of lading vs sea waybill, Maersk', 'https://maersk.com/logistics-explained/shipping-documentation/2023/10/03/difference-bill-of-lading-sea-waybill'],
      ['Telex release, GoFreight', 'https://gofreight.com/glossary/telex-release'],
      ['Certificates of Origin in Vietnam, Vietnam Briefing', 'https://www.vietnam-briefing.com/news/certificates-of-origin-vietnam-brief-guide-c-o-application.html/'],
      ['Quyết định 2538/QĐ-TCHQ về thủ tục hải quan, LuatVietnam', 'https://luatvietnam.vn/xuat-nhap-khau/quyet-dinh-2538-qd-tchq-2024-quy-trinh-trinh-tu-thu-tuc-hai-quan-doi-voi-hang-hoa-xuat-khau-nhap-khau-372256-d1.html'],
      ['Thủ tục hải quan khi nhập khẩu vào Việt Nam, Trung tâm WTO', 'https://trungtamwto.vn/thi-truong-duc/19566-thu-tuc-hai-quan-va-thong-quan-khi-nhap-khau-vao-viet-nam'],
      ['Cargo container sizes, DHL', 'https://www.dhl.com/gb-en/home/global-forwarding/freight-forwarding-education-center/cargo-container-sizes-and-types.html'],
      ['Container types and dimensions, CargoLinked', 'https://cargolinked.com/guides/container-types-and-dimensions'],
      ['Làm thêm giờ theo Bộ luật Lao động 2019, LuatVietnam', 'https://luatvietnam.vn/lao-dong-tien-luong/quy-dinh-ve-lam-them-gio-moi-nhat-theo-bo-luat-lao-dong-2019-562-26925-article.html'],
      ['Hỏi đáp thời giờ làm việc, nghỉ ngơi theo BLLĐ 2019 (UBND Gò Dầu, Tây Ninh)', 'https://godau.tayninh.gov.vn/PublishingImages/H%E1%BB%8Fi%20-%20%C4%91%C3%A1p%20ph%C3%A1p%20lu%E1%BA%ADt%20v%E1%BB%81%20th%E1%BB%9Di%20gi%E1%BB%9D%20l%C3%A0m%20vi%E1%BB%87c,%20th%E1%BB%9Di%20gi%E1%BB%9D%20ngh%E1%BB%89%20ng%C6%A1i%20trong%20B%E1%BB%99%20Lu%E1%BA%ADt%20lao%20%C4%91%E1%BB%99ng%20n%C4%83m%202019.pdf'],
      ['Mức đóng bảo hiểm xã hội năm 2026, LuatVietnam', 'https://luatvietnam.vn/bao-hiem/muc-dong-bao-hiem-xa-hoi-563-21732-article.html']
    ]
  };
})();

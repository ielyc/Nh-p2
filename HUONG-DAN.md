# Nhịp bản web trên Vercel

Trang quản lý giống bản extension, chạy trên Vercel (miễn phí). Dữ liệu lưu trong Upstash Redis. Zalo đẩy tin thẳng vào Nhịp nên bot trả lời trong vài giây; không cần mở Chrome, không cần n8n hay Apps Script (trừ phần gửi email).

Mất khoảng 20 phút. Cần một máy tính có Chrome hoặc Edge.

## 1. Đưa code lên GitHub

1. Tạo tài khoản ở github.com/signup.
2. Bấm dấu **+** góc trên phải > **New repository**. Tên: `nhip`. Chọn **Private** (trong code có email của đội). Bấm **Create repository**.
3. Trên trang repo trống, bấm dòng chữ **uploading an existing file**.
4. Giải nén `nhip-vercel.zip`. Mở thư mục `nhip-vercel`, chọn **tất cả** bên trong (api, lib, public, server, package.json, vercel.json, HUONG-DAN.md) rồi kéo thả vào trang GitHub. Chờ tải xong, bấm **Commit changes**.

## 2. Triển khai trên Vercel

1. Vào vercel.com/signup > **Continue with GitHub**, cho phép Vercel đọc repo.
2. **Add New** > **Project** > chọn repo `nhip` > **Import** > giữ nguyên mọi ô > **Deploy**.
3. Xong sẽ có link dạng `https://nhip-xxxx.vercel.app`.

## 3. Gắn chỗ lưu dữ liệu (bắt buộc)

1. Trong project trên Vercel, mở tab **Storage** > **Create Database** > chọn **Upstash** (Redis) > gói **Free** > tạo và **Connect** vào project `nhip`.
2. Mở tab **Deployments** > bấm **⋯** ở bản mới nhất > **Redeploy**. Bước này để Nhịp đọc được chỗ lưu vừa gắn.

Chưa gắn thì trang Cài đặt báo đỏ "chưa gắn Upstash" và dữ liệu sẽ mất.

## 4. Mở trang và nhập khoá

1. Mở link Vercel, đặt mật khẩu trang quản lý (ít nhất 6 ký tự).
2. **Cài đặt và kết nối** > dán **Bot Token mới**, **Gemini key mới** và **link Apps Script email** > **Lưu và kiểm tra**. Ô mã bí mật email để trống (script email bản 2 không cần mã). Khoá chỉ nằm trên máy chủ, trang không bao giờ hiện lại.
   - Script email bản 2 nằm trong file `nhip-email-apps-script.gs`: tạo dự án Apps Script mới, dán file, triển khai Web app (Thực thi: Tôi, Truy cập: Bất kỳ ai), chép link /exec vào trang Nhịp. Không chia sẻ link này.
3. Bấm **Nối webhook Zalo**. Từ giờ Zalo gửi tin thẳng vào Nhịp.

## 5. Lịch chạy mỗi phút (để Nhịp tự nhắc và dự báo)

1. Tạo tài khoản ở cron-job.org > **Create cronjob**.
2. URL: chép từ ô "Lịch chạy mỗi phút" ở trang Cài đặt. Chọn **Every 1 minute** > **Create**.
3. Quay lại trang Cài đặt, dòng **Lịch chạy** đổi thành "chạy vừa xong".

## 6. Đội đăng ký với bot

- Gỡ extension Nhịp và bản Apps Script cũ ở mọi máy.
- Mỗi bạn nhắn **riêng** cho bot: `đăng ký Hoàng Bách` (đúng tên ở trang Nhân sự). Bot trả lời kèm **link trang việc riêng** của người đó; nhắn `link` để lấy lại.
- Trưởng nhóm: `đăng ký Cúc Ly <mã 4 số>`; mã ở đầu trang Nhân sự.
- Nhóm Zalo là **tuỳ chọn**: mọi việc đã đi qua tin riêng, email và trang việc riêng. Muốn nối nhóm thì trong nhóm gõ @ rồi chọn bot trong danh sách (Zalo chỉ chuyển cho bot tin có tag hoặc tin trả lời tin của bot). Không tag được thì bỏ qua, Nhịp vẫn chạy đủ.

## Nộp việc ở đâu

- **Trang quản lý, tab Công việc:** chọn lô ở thanh ngang trên cùng (mỗi ô lô có tiến độ, mốc gần nhất, số việc trễ, số bản chờ duyệt). Việc có output (Phiếu VGM, Draft B/L, Debit note) có cột Output: bấm **Nộp file**, chọn hoặc kéo nhiều tệp (PDF, ảnh, Excel, Word, mỗi tệp tối đa 3 MB, ảnh lớn được tự nén), thêm link Drive nếu cần, ghi chú. Nút Nộp chỉ bật khi đã có ít nhất một tệp hoặc một link. Trưởng nhóm duyệt hoặc trả lại ngay trong bảng.
- **Nhân viên:** trang việc riêng (bot gửi link khi đăng ký, nhắn `link` để lấy lại) có cùng khối nộp nhiều tệp.
- **Zalo:** `nộp NH-007 <link Google Drive>`. Báo `xong NH-007` mà không có file thì Nhịp chưa ghi bản nộp và gửi lại link trang việc riêng để tải file lên.
- **Trang Bản nộp:** xem mọi bản đã nộp kèm tệp, lọc theo lô ở thanh trên cùng.
- Tệp lưu trong Upstash, giữ 45 ngày, tổng tối đa khoảng 150 MB. Link mở tệp có mã riêng: ai có link mới mở được.

## Trợ lý Nhịp ở góc phải

Mọi trang (cả trang việc riêng của nhân viên) có nút con Nhịp ở góc phải dưới. Hỏi tình hình lô (gõ mã lô, số booking, số cont hoặc tên khách), việc nên làm trước, ai đang trễ, bản nào chờ duyệt, hoặc kiến thức nghiệp vụ (VGM, telex release, DEM/DET, rớt tàu, hàng nguy hiểm). Có Gemini thì Nhịp tự gọi công cụ đọc dữ liệu rồi trả lời; hết hạn mức thì trả lời bằng dữ liệu và kho kiến thức, không im lặng. Bấm vào mã việc hoặc mã lô trong câu trả lời để mở thẳng.

## Nhịp 3.0 có gì mới

- **Giao diện mới, sáng và tối** (nút trên thanh trên cùng). Thanh trên cùng luôn cho biết đang xem dữ liệu thật hay đang tua giờ mô phỏng, và số sự cố đang mở.
- **Hồ sơ lô 360**: hải trình trên bản đồ (tàu chạy theo ETD/ETA), thời tiết biển thật từ Open-Meteo tại từng điểm trên tuyến, mô hình 3D lô hàng (cont đứng đúng chặng: depot, kho khách, bãi cảng, trên tàu), giải trình quyết định, phát lại chuỗi hành động của agent, DEM/DET và hạn L/C, soạn tin 4 bên.
- **Ứng phó sự cố**: 6 bước, người được giao phải xác nhận (web hoặc Zalo "nhận SC-001 ghi chú"); quá 30 phút chưa ai nhận thì Nhịp leo thang lên trưởng nhóm.
- **Kiểm chứng và kiểm thử**: bảng sức khoẻ từng nguồn dữ liệu, 4 kịch bản thử ngoại lệ, 12 kiểm thử logic chạy ngay trên web.
- **Demo 3 màn**: nút trên thanh trên cùng, bấm một lần cho từng bước trình bày.
- **Trợ lý Nhịp**: nói bằng micro, đọc to câu trả lời, ra lệnh mở màn hình ("mở bản đồ", "mở 3D", "chạy kiểm thử").

## Nhịp 3.1 có gì mới
- Sự cố: phần "Mô phỏng và dự báo sự cố" chạy 8 kịch bản (chứng từ trễ, xe trễ, cont hỏng, luồng đỏ, cut-off sớm, người nghỉ, rớt tàu, bão) trên bản sao dữ liệu, cho thấy mốc nào vỡ, lùi bao lâu, ai bị ảnh hưởng, nên làm gì. "Điểm yếu từng lô" tự thử cả 8 kịch bản cho mọi lô đang chạy.
- Hồ sơ lô 360: bản đồ dùng nền Esri (không cần key), có thanh kéo và nút "Mô phỏng hành trình". Tab 3D có nút "Phát các công đoạn". Tab DEM/DET có "Tự điền từ văn bản": tải booking, hợp đồng hoặc L/C, Nhịp tự điền và ghi câu gốc.
- Booking có ghi free time hoặc hạn L/C thì Nhịp tự điền ngay khi mở lô.
- Ngôn ngữ: chọn ở góc phải trên cùng (Việt, English, 中文, 한국어). Trợ lý trả lời theo ngôn ngữ đã chọn (cần Gemini). Trên Zalo nhắn "ngôn ngữ English".
- Zalo: nhắn tự nhiên, không cần đúng cú pháp; tin nào không phải lệnh đều chuyển cho Gemini.
- Kiểm chứng và kiểm thử nằm cuối trang Cài đặt và kết nối.

## Nhịp 3.2 có gì mới
- Lô hàng và Hồ sơ lô 360 gộp thành một trang Lô hàng. Bấm "Tất cả lô" để xem danh sách, bấm một lô để mở các tab: Hồ sơ lô, Tiến độ và rủi ro, Hải trình và thời tiết, Mô hình 3D, DEM/DET và L/C, Soạn tin, Giải trình và phát lại.
- Thanh bên chia nhóm: Điều phối, Theo dõi lô, Đội ngũ, Trợ lý AI, Hệ thống.
- Tiến độ và rủi ro: biểu đồ Gantt mọi bước của lô, đường găng, thanh kéo thời gian, và mô phỏng Monte Carlo 400 lần cho ra xác suất kịp từng mốc, phân bố giờ xong, bước ảnh hưởng nhiều nhất. Tham số rủi ro là giả định, ghi rõ trong "Mô hình tính thế nào".
- Sự cố và dự báo: chạy kịch bản thì thấy Gantt trước và sau sự cố, xác suất kịp mốc thay đổi ra sao.
- Soạn tin: 4 bên nhận, 17 mục đích, email hoặc Zalo ngắn, trang trọng hoặc thân thiện, tiếng Việt hoặc tiếng Anh (tiếng Trung, tiếng Hàn qua AI), chọn dữ kiện đưa vào, sửa trực tiếp, kiểm tra trước khi gửi (còn chỗ trống, có số tiền trong tin gửi khách), viết lại bằng AI, ghi vào hồ sơ lô. Nhịp không tự gửi.

## Nhịp 3.3 có gì mới
- Tab "Container và đóng hàng" thay mô hình bãi cảng: chặng từng container có giờ thật và giờ dự kiến, kiểm số cont theo ISO 6346, kế hoạch đóng hàng (số kiện xếp được, thể tích, tải trọng, VGM ước tính, trọng tâm, khoảng trống phía cửa) và sơ đồ xếp hàng 3D. Loại cont, số kiện, trọng lượng đọc từ booking; sửa được rồi bấm Lưu và tính lại.
- Tab "Hải trình và thời tiết" thêm: chặng xe kéo trên ảnh vệ tinh (đặt vị trí kho khách bằng cách chạm bản đồ, tick "Kho trong nội đô" để tính giờ cấm xe 6:00 tới 22:00), giờ xe phải rời kho để kịp CY cut-off, các điểm cần lưu ý trên tuyến, so sánh tuyến Suez với vòng Mũi Hảo Vọng, cửa sổ khởi hành ETD +0/+24/+48 giờ theo sóng.

## Thầy hỏi "AI agent ở đâu?"

Mở trang **AI Agent** trên web. Câu trả lời ngắn: Nhịp tự nhận biết (booking, tin Zalo, giờ cut-off), tự hiểu (quy tắc và Gemini chọn công cụ), tự quyết (ai làm, việc nào ít thời gian dư nhất, mốc nào sẽ trễ), tự hành động (giao việc, nhắn riêng, gửi mail, mở sự cố, dời các việc sau), và chỉ dừng lại để con người duyệt những gì dính tới khách, tiền và trách nhiệm. Bằng chứng nằm ở khung "Nhịp vừa làm gì" và số liệu 24 giờ qua.

## Giới hạn cần biết

- Gemini key miễn phí có thể hết lượt giữa buổi. Khi đó bot vẫn trả lời bằng quy tắc (lệnh, việc, rủi ro), chỉ bớt linh hoạt với câu hỏi tự do.
- Zalo Bot chưa gửi được file; file Excel và Word đi qua email.
- Nhịp không tự nhắn khách và không báo giá; mọi tin gửi khách, chi tiền, nhận trách nhiệm đều chờ trưởng nhóm duyệt.
- Gói Hobby của Vercel dành cho dự án cá nhân, không thương mại; đủ cho buổi demo.

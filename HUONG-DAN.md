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
2. **Cài đặt và kết nối** > dán **Bot Token mới**, **Gemini key mới**, **link Apps Script email** và **mã bí mật email mới** > **Lưu và kiểm tra**. Khoá chỉ nằm trên máy chủ, trang không bao giờ hiện lại.
   - Đổi mã bí mật email: mở Apps Script email cũ, sửa dòng `const SECRET = '...'` thành mã mới, rồi **Triển khai > Quản lý việc triển khai > bút chì > Phiên bản mới > Triển khai** (link giữ nguyên).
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

- **Nhân viên:** mở link trang việc riêng (bot gửi khi đăng ký). Mỗi việc có nút Nhận việc, ô ghi chú, ô link file (Google Drive, Zalo Cloud), nút Nộp bản hoặc Báo xong, nút Báo vướng. Hoặc nhắn bot `xong NH-007`, `nộp NH-007 đã cân lại`.
- **Trưởng nhóm:** Tổng quan > Cần bạn quyết, hoặc bấm vào một việc để mở ô chi tiết: xem các bản đã nộp, Duyệt hoặc Trả lại kèm lý do, nộp thay khi nhân viên gửi file qua kênh khác. Trên Zalo: `duyệt NH-007` hoặc `trả NH-007 <lý do>`.
- VGM, draft B/L và debit note phải được duyệt mới chuyển bước. Bản mới tự làm bản cũ hết hiệu lực.

## Kịch bản demo 10 phút

Mã việc (NH-001, NH-007) có thể khác, xem ở trang Công việc.

1. **Nhận booking:** trưởng nhóm vào Tài liệu demo > booking PDF > Đưa vào Nhịp > duyệt. Bốn điện thoại nhận tin riêng kèm hướng dẫn, đồng thời có email.
2. **Nhận và xong việc:** Bách nhắn `xong NH-001`; Hiếu (OPS) nhắn `xong NH-003`. Bước sau tự mở và Nhịp báo người kế tiếp.
3. **Nộp và duyệt:** Hiếu nhắn `xong NH-007` (VGM). Nhịp ghi là nộp bản 1, chờ trưởng nhóm duyệt. Trưởng nhóm nhắn `trả NH-007 trọng lượng lệch packing list`. Hiếu nhắn `nộp NH-007 đã cân lại`, rồi trưởng nhóm nhắn `duyệt NH-007`.
4. **Sự cố, nhắn tự do:** Hiếu nhắn "cont DEMU7781230 bị móp góc phải, em đang ở depot". Nhịp mở sự cố, phân công 3 người, trang Sự cố hiện dự báo các mốc bị ảnh hưởng.
5. **Chi phí phát sinh:** Hiếu nhắn "phí nâng hạ 350k lô HCM-0412". Nhịp ghi vào lô, báo Sales xin khách xác nhận.
6. **Agent tư vấn:** Bách nhắn "khách hỏi lô của họ sao rồi, em trả lời sao". Nhịp soạn sẵn tin cho khách, chờ trưởng nhóm duyệt, không tự gửi khách.
7. **Chủ động dự báo:** bấm +1 ngày ở góc trái. Nhịp nhắn trưởng nhóm khi một lô sắp trễ, kèm việc đang chặn và gợi ý người làm cùng.
8. **Đóng lô:** trang Lô hàng > Xong vận hành, Xong tài chính, Khoá lô. Nhịp không cho khoá khi còn việc hay chi phí chưa duyệt.
9. **Báo cáo:** trang Báo cáo tuần > Gửi email kèm Excel và Word.

## Thầy hỏi "AI agent ở đâu?"

Mở trang **AI Agent** trên web. Câu trả lời ngắn: Nhịp tự nhận biết (booking, tin Zalo, giờ cut-off), tự hiểu (quy tắc và Gemini chọn công cụ), tự quyết (ai làm, việc nào ít thời gian dư nhất, mốc nào sẽ trễ), tự hành động (giao việc, nhắn riêng, gửi mail, mở sự cố, dời các việc sau), và chỉ dừng lại để con người duyệt những gì dính tới khách, tiền và trách nhiệm. Bằng chứng nằm ở khung "Nhịp vừa làm gì" và số liệu 24 giờ qua.

## Giới hạn cần biết

- Gemini key miễn phí có thể hết lượt giữa buổi. Khi đó bot vẫn trả lời bằng quy tắc (lệnh, việc, rủi ro), chỉ bớt linh hoạt với câu hỏi tự do.
- Zalo Bot chưa gửi được file; file Excel và Word đi qua email.
- Nhịp không tự nhắn khách và không báo giá; mọi tin gửi khách, chi tiền, nhận trách nhiệm đều chờ trưởng nhóm duyệt.
- Gói Hobby của Vercel dành cho dự án cá nhân, không thương mại; đủ cho buổi demo.

# Ý tưởng phát triển sau này

Mục 1 đã làm. Các mục còn lại chỉ là ghi chú, chưa có gì trong code. Khi làm, cấu trúc dữ liệu có thể phải đổi. Lúc đó viết một bước chuyển đổi dữ liệu cũ một lần là được.

## 1. App iPhone chạy local (đã làm, dạng PWA)

- Thêm trang vào màn hình chính iPhone là chạy như app, mở được khi không có mạng. Cách cài: xem README.
- Chỉ chạy trên máy, không đồng bộ. Giữ dữ liệu bằng tệp sao lưu; app tự nhắc khi đã lâu chưa sao lưu.
- Chọn PWA thay vì app native: không cần tài khoản Apple Developer, không phải cài lại mỗi 7 ngày. Đổi lại, trang web không đọc được Apple Health (xem mục 4).

## 2. Ghi chú cho từng ngày

- Nhấn vào một ngày trên bảng tuần để thêm vài dòng ghi chú cho ngày đó.

## 3. AI miễn phí chấm điểm từ thông tin nhập trong ngày

- Từ ghi chú trong ngày (ý tưởng 2: ăn gì, uống gì, đi bao nhiêu bước), AI chấm thay cho việc tự chấm theo cảm nhận.
- Có thể chọn một dịch vụ có gói miễn phí (Google AI Studio, Groq, OpenRouter…). Gói miễn phí thay đổi thường xuyên, nên kiểm tra lại lúc làm.
- **Khóa API** không được để trong code, vì repo trang web là public.
- **Riêng tư:** thông tin ăn uống sẽ được gửi cho nhà cung cấp AI. Gói miễn phí thường được dùng dữ liệu để huấn luyện.

## 4. Kết nối app Sức khỏe trên điện thoại

- Lấy số bước, giấc ngủ, cân nặng để hỗ trợ chấm điểm.
- Trang web **không đọc trực tiếp được** Apple Health. Muốn đọc phải là app native, mà mục 1 đã chọn PWA.
- Với bản web, cách dễ nhất là dùng app Phím tắt (Shortcuts) trên iPhone: chạy tự động mỗi tối, lấy số liệu sức khỏe rồi mở trang kèm số liệu trên URL.

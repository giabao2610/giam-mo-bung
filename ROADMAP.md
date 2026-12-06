# Ý tưởng phát triển sau này

Đây chỉ là ghi chú, chưa có gì trong code. Khi làm, cấu trúc dữ liệu có thể phải đổi. Lúc đó viết một bước chuyển đổi dữ liệu cũ một lần là được.

## 1. App iPhone chạy local

- Làm sau khi bản web đầu tiên đã ổn.
- Chỉ chạy trên máy, không đồng bộ. Dữ liệu mất thì thôi.

## 2. Ghi chú cho từng ngày

- Nhấn vào một ngày trên bảng tuần để thêm vài dòng ghi chú cho ngày đó.

## 3. AI miễn phí chấm sao từ thông tin nhập trong ngày

- Từ ghi chú trong ngày (ý tưởng 2: ăn gì, uống gì, đi bao nhiêu bước), AI chấm thay cho việc tự chấm theo cảm nhận.
- Có thể chọn một dịch vụ có gói miễn phí (Google AI Studio, Groq, OpenRouter…). Gói miễn phí thay đổi thường xuyên, nên kiểm tra lại lúc làm.
- **Khóa API** không được để trong code, vì repo trang web là public.
- **Riêng tư:** thông tin ăn uống sẽ được gửi cho nhà cung cấp AI. Gói miễn phí thường được dùng dữ liệu để huấn luyện.

## 4. Kết nối app Sức khỏe trên điện thoại

- Lấy số bước, giấc ngủ, cân nặng để hỗ trợ chấm điểm.
- Trang web **không đọc trực tiếp được** Apple Health. Muốn đọc phải là app native, nên hợp để làm cùng ý tưởng 1.
- Với bản web, cách dễ nhất là dùng app Phím tắt (Shortcuts) trên iPhone: chạy tự động mỗi tối, lấy số liệu sức khỏe rồi mở trang kèm số liệu trên URL.

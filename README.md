# Giảm mỡ bụng

Trang web cá nhân, gồm:

- bảng tuần, tự chấm 1–5 điểm cho mỗi ngày theo cảm nhận bằng cách chạm hoặc kéo;
- điểm trung bình của tuần;
- cẩm nang giảm mỡ bụng.

HTML, CSS, JS thuần. Không cần build, không có backend.

## Chạy thử trên máy

```bash
python3 -m http.server 8000
# mở http://localhost:8000 (mở thẳng tệp index.html sẽ không chạy, vì app.js là ES module)
```

Kiểm thử phần đọc dữ liệu (`data.js`), cần Node 18 trở lên, không phải cài gì thêm:

```bash
npm test
```

## Đưa lên GitHub Pages

1. Push repo lên GitHub (public).
2. Vào Settings → Pages → Source: "Deploy from a branch" → Branch: `main`, thư mục `/ (root)`.
3. Khoảng 1 phút sau, trang có ở `https://<username>.github.io/giam-mo-bung/`.

## Cách dùng

- **Tuần:** mỗi ngày là một thanh. Chạm vào thanh để chấm 1–5 điểm (càng cao càng nhiều điểm), hoặc kéo lên xuống; trong lúc chạm, phía trên ngón tay hiện nhãn điểm (ví dụ "4 · Tốt"). Kéo xuống dưới đáy thanh để xóa. Phía trên là điểm trung bình của các ngày đã chấm.
- Mỗi lần chạm hoặc kéo, cuối màn hình hiện thông báo kèm nút **Hoàn tác** trong 8 giây, để sửa khi chạm nhầm.
- **8 tuần gần nhất:** biểu đồ dưới bảng, mỗi cột là điểm trung bình một tuần. Chạm một cột để xem tuần đó.
- Dùng mũi tên để đổi tuần. Bấm vào tiêu đề tuần để mở lịch và nhảy tới tuần bất kỳ.
- Nút (i) ở góc trên mở bảng hướng dẫn chấm và các nút sao lưu dữ liệu. Chạm vùng tối bên ngoài, nút × hoặc phím Esc để đóng.
- Bàn phím: Tab để chọn ngày, mũi tên lên xuống hoặc phím 0–5 để chấm.

## Dữ liệu

- Điểm lưu trong `localStorage` của trình duyệt (khóa `giam-mo-bung:v2`), không gửi đi đâu và không đồng bộ giữa các máy.
- Xóa dữ liệu trình duyệt thì mất.
- Trên iPhone, nên thêm trang vào màn hình chính để Safari không tự xóa dữ liệu khi lâu không mở.
- Nút "Tải bản sao lưu" và "Khôi phục từ bản sao lưu" nằm trong ô (i), dùng để giữ dữ liệu bằng tệp `.json`. Trên điện thoại, nút sao lưu mở bảng Chia sẻ: chọn "Lưu vào Tệp". Trên máy tính thì tệp được tải xuống.
- Dữ liệu có số phiên bản (`version`). Nếu dữ liệu trên máy hoặc tệp sao lưu do phiên bản mới hơn của app tạo, app sẽ không ghi đè mà báo cần cập nhật.

## Ý tưởng sau này

Xem [ROADMAP.md](ROADMAP.md).

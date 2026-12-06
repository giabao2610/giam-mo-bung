# Giảm mỡ bụng

Trang web cá nhân, gồm:

- bảng tuần, tự chấm 1–5 sao cho mỗi ngày theo cảm nhận bằng cách chạm hoặc kéo;
- trung bình sao của tuần;
- cẩm nang giảm mỡ bụng.

HTML, CSS, JS thuần. Không cần build, không có backend.

## Chạy thử trên máy

```bash
python3 -m http.server 8000
# mở http://localhost:8000
```

## Đưa lên GitHub Pages

1. Push repo lên GitHub (public).
2. Vào Settings → Pages → Source: "Deploy from a branch" → Branch: `main`, thư mục `/ (root)`.
3. Khoảng 1 phút sau, trang có ở `https://<username>.github.io/giam-mo-bung/`.

## Cách dùng

- **Tuần:** mỗi ngày là một thanh. Chạm vào thanh để chấm 1–5 sao (càng cao càng nhiều sao), hoặc kéo lên xuống. Kéo xuống dưới đáy thanh để xóa. Màu thanh: 1–2 sao cam đỏ, 3 sao vàng, 4–5 sao xanh. Phía trên là sao trung bình của các ngày đã chấm.
- Dùng mũi tên để đổi tuần. Bấm vào tiêu đề tuần để mở lịch và nhảy tới tuần bất kỳ.
- Nút (i) ở góc trên có hướng dẫn chấm và nút sao lưu dữ liệu.
- Bàn phím: Tab để chọn ngày, mũi tên lên xuống hoặc phím 0–5 để chấm.

## Dữ liệu

- Số sao lưu trong `localStorage` của trình duyệt (khóa `giam-mo-bung:v2`), không gửi đi đâu và không đồng bộ giữa các máy.
- Xóa dữ liệu trình duyệt thì mất.
- Trên iPhone, nên thêm trang vào màn hình chính để Safari không tự xóa dữ liệu khi lâu không mở.
- Nút "Tải bản sao lưu" và "Khôi phục từ bản sao lưu" nằm trong ô (i), dùng để giữ dữ liệu bằng tệp `.json`.

## Ý tưởng sau này

Xem [ROADMAP.md](ROADMAP.md).

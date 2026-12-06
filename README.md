# Giảm mỡ bụng

Trang web cá nhân, gồm:

- tự chấm 1–5 sao cho mỗi ngày theo cảm nhận;
- xem trung bình sao của từng tuần;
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

- **Trang Ngày:** bấm sao để chấm, bấm lại sao đang chọn để xóa. Dải 7 ngày dùng để chọn ngày trong tuần, mũi tên để đổi tuần. Bấm vào tiêu đề ngày để mở lịch và nhảy tới ngày bất kỳ.
- **Trang Tuần:** trung bình sao của các ngày đã chấm. Ngày chưa chấm không tính. Bấm vào cột của một ngày để mở ngày đó.

## Dữ liệu

- Số sao lưu trong `localStorage` của trình duyệt (khóa `giam-mo-bung:v2`), không gửi đi đâu và không đồng bộ giữa các máy.
- Xóa dữ liệu trình duyệt thì mất.
- Trên iPhone, nên thêm trang vào màn hình chính để Safari không tự xóa dữ liệu khi lâu không mở.
- Nút "Tải bản sao lưu" và "Khôi phục từ bản sao lưu" ở cuối trang dùng để giữ dữ liệu bằng tệp `.json`.

## Ý tưởng sau này

Xem [ROADMAP.md](ROADMAP.md).

# Leanly

Trang web cá nhân giúp giảm mỡ bụng (tên cũ: Giảm mỡ bụng; đường link và tên repo vẫn là `giam-mo-bung`), gồm:

- bảng tuần, tự chấm 1–5 điểm cho mỗi ngày theo cảm nhận bằng cách chạm hoặc kéo;
- điểm trung bình của tuần;
- cẩm nang giảm mỡ bụng.

HTML, CSS, JS thuần. Không cần build, không có backend. Là một PWA: thêm vào màn hình chính iPhone thì chạy như app, mở được khi không có mạng.

## Chạy thử trên máy

```bash
python3 -m http.server 8000
# mở http://localhost:8000 (mở thẳng tệp index.html sẽ không chạy, vì app.js là ES module)
```

Service worker (`sw.js`) lưu sẵn các tệp, nên sau khi sửa code, lần tải trang đầu tiên vẫn là bản cũ. Bấm "Tải lại" trên thông báo "Đã có bản mới", hoặc tải lại trang thêm một lần.

Kiểm thử phần dữ liệu (`data.js`) và danh sách tệp của service worker. Cần Node 18 trở lên, không phải cài gì thêm:

```bash
npm test
```

## Đưa lên GitHub Pages

1. Push repo lên GitHub (public).
2. Vào Settings → Pages → Source: "Deploy from a branch" → Branch: `main`, thư mục `/ (root)`.
3. Khoảng 1 phút sau, trang có ở `https://<username>.github.io/giam-mo-bung/`.

App đã cài trên điện thoại tự lấy bản mới ở nền khi mở, rồi hiện thông báo "Đã có bản mới" kèm nút **Tải lại**. Không cần đổi số phiên bản nào khi push.

## Cài lên iPhone

1. Mở trang bằng **Safari**.
2. Bấm nút Chia sẻ → **Thêm vào Màn hình chính**. Nếu có công tắc "Mở dưới dạng ứng dụng web" thì để bật → **Thêm**.
3. Từ đó mở bằng biểu tượng trên màn hình chính.

App ở màn hình chính có dữ liệu riêng, không dùng chung với tab Safari. Đã chấm trong Safari thì sao lưu ở Safari trước, rồi mở app và khôi phục. Xóa biểu tượng khỏi màn hình chính là xóa luôn dữ liệu của app, nên sao lưu trước khi xóa.

## Cách dùng

- **Tuần:** mỗi ngày là một thanh. Chạm vào thanh để chấm 1–5 điểm (càng cao càng nhiều điểm), hoặc kéo lên xuống; trong lúc chạm, phía trên ngón tay hiện nhãn điểm (ví dụ "4 · Tốt"). Kéo xuống dưới đáy thanh để xóa. Phía trên là điểm trung bình của các ngày đã chấm.
- Mỗi lần chạm hoặc kéo, cuối màn hình hiện thông báo kèm nút **Hoàn tác** trong 8 giây, để sửa khi chạm nhầm.
- **8 tuần gần nhất:** biểu đồ dưới bảng, mỗi cột là điểm trung bình một tuần. Chạm một cột để xem tuần đó.
- Dùng mũi tên để đổi tuần. Bấm vào tiêu đề tuần để mở lịch và nhảy tới tuần bất kỳ.
- Nút (i) ở góc trên mở bảng hướng dẫn chấm và các nút sao lưu dữ liệu. Chạm vùng tối bên ngoài, nút × hoặc phím Esc để đóng.
- Bàn phím: Tab để chọn ngày, mũi tên lên xuống hoặc phím 0–5 để chấm.
- Giao diện tối tự bật theo cài đặt của máy.

## Dữ liệu

- Điểm lưu trong `localStorage` của trình duyệt (khóa `giam-mo-bung:v2`), không gửi đi đâu và không đồng bộ giữa các máy.
- Xóa dữ liệu trình duyệt thì mất.
- Trên iPhone, nên thêm trang vào màn hình chính để Safari không tự xóa dữ liệu khi lâu không mở. Khi chạy từ màn hình chính, app còn xin trình duyệt giữ dữ liệu lâu dài (`navigator.storage.persist()`).
- Nút "Tải bản sao lưu" và "Khôi phục từ bản sao lưu" nằm trong ô (i), dùng để giữ dữ liệu bằng tệp `.json`. Trên điện thoại, nút sao lưu mở bảng Chia sẻ: chọn "Lưu vào Tệp". Trên máy tính thì tệp được tải xuống.
- App nhớ lần sao lưu gần nhất (ghi trong ô (i)). Lúc mở app, nếu chưa sao lưu lần nào mà đã chấm từ 7 ngày, hoặc lần trước đã hơn 30 ngày và có ngày mới được chấm, thì hiện lời nhắc kèm nút **Sao lưu**. Đã nhắc thì 7 ngày sau mới nhắc lại.
- Dữ liệu có số phiên bản (`version`). Nếu dữ liệu trên máy hoặc tệp sao lưu do phiên bản mới hơn của app tạo, app sẽ không ghi đè mà báo cần cập nhật.

## Font

Cormorant Garamond và Be Vietnam Pro, chứa sẵn trong `fonts/` (chỉ bộ chữ Latin và tiếng Việt), theo giấy phép SIL Open Font License (`fonts/OFL-*.txt`).

## Ý tưởng sau này

Xem [ROADMAP.md](ROADMAP.md).

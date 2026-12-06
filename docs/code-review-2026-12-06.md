# Code Review — Giảm mỡ bụng — 2026-12-06

## 1. Project Summary
- **What it does:** Trang web cá nhân. Người dùng tự chấm 1–5 điểm cho từng ngày bằng cách chạm hoặc kéo một thanh dọc. Trang hiện điểm trung bình của tuần và có một trang "Cẩm nang" giảm mỡ bụng (nội dung tĩnh).
- **Stack:** HTML, CSS, JS thuần (`index.html`, `style.css`, `app.js` khoảng 350 dòng). Không build, không thư viện, không backend. Font lấy từ Google Fonts. Dự định đưa lên GitHub Pages (repo public).
- **Architecture shape:** Một trang, một script chạy ở cuối `<body>`. Trạng thái nằm trong hai biến toàn cục `data` (điểm theo ngày) và `ui` (tab, tuần đang xem). Toàn bộ dữ liệu lưu thành một chuỗi JSON trong `localStorage` (khóa `giam-mo-bung:v2`). Đổi tab bằng `#hash`. Sao lưu/khôi phục bằng tệp `.json`.
- **Apparent maturity:** Bản mẫu cá nhân ở giai đoạn đầu: 3 commit, cùng ngày 2026-12-06. ROADMAP đã có kế hoạch thêm ghi chú theo ngày, AI chấm điểm và app iPhone.
- **Notable conventions:** Chú thích và chữ trên giao diện bằng tiếng Việt. Tính ngày theo giờ máy (không dùng UTC), khóa ngày dạng `YYYY-MM-DD`. Vẽ lại từng ngày thay vì dựng lại cả bảng để giữ focus. Lỗi `localStorage` được bắt và báo qua một dòng trạng thái.

## 2. Scope of this review
- **Files read in full:** `app.js`, `index.html`, `style.css`, `README.md`, `ROADMAP.md`. Đây là toàn bộ repo. Đã xem thêm diff của cả 3 commit để kiểm tra khóa lưu trữ và CSS còn sót.
- **Files sampled / skimmed:** Không có.
- **Files intentionally skipped:** Không có.
- **Kiểm tra khi chạy thật:** Mở trang trong Chromium (Playwright), cỡ màn hình 390×664 và 375×548, chạy từ một bản sao trong thư mục tạm. Đã xác nhận bằng cách chạy: lỗi mất dữ liệu khi mở hai tab, chạm ra ngoài ô (i) thì chấm điểm luôn, chuột phải và Alt+← đổi điểm, dòng trạng thái bị ẩn ở tab Cẩm nang và nằm dưới mép màn hình trên máy nhỏ, và trang vẫn chạy bình thường khi bỏ `'unsafe-inline'` khỏi CSP.
- **Anything the reviewer could not determine:** Chưa thử trên iPhone thật. Phần sao lưu trên Safari iOS (nhất là khi mở từ màn hình chính) chỉ được đánh giá qua đọc code và hiểu biết về trình duyệt, chưa chạy thử (xem M2). Không đánh giá tính đúng về y khoa của Cẩm nang, chỉ nêu một điểm có thể kiểm chứng (L12).

## 3. Headline findings
- Không có lỗi bảo mật nghiêm trọng. Mọi chỗ dùng `innerHTML` chỉ chèn giá trị do code tự tạo, và dữ liệu nhập vào được kiểm tra chặt.
- **Rủi ro lớn nhất là điểm bị ghi đè mà người dùng không biết.** Một cú chạm bất kỳ lên thanh lưu điểm ngay, không có hoàn tác. Hai thao tác rất thường gặp gây ra việc này: chạm ra ngoài để đóng ô (i), và vuốt lên thanh để cuộn trang trên điện thoại nhỏ.
- Mở trang ở hai tab thì tab lưu sau xóa mất điểm của tab kia (đã chạy thử và thấy mất).
- Sao lưu là cách duy nhất để giữ dữ liệu, nhưng đang yếu ở hai chỗ: tải tệp có thể không chạy trên iPhone, và thông báo kết quả nằm ở chỗ người dùng thường không thấy.
- Phần còn lại là việc nhỏ: phím tắt trình duyệt bị nuốt, các trường hợp góc của thao tác kéo, cách đánh phiên bản dữ liệu chưa sẵn sàng cho ROADMAP, và vài điểm về trợ năng.

## 4. Findings

### Critical
None.

### High

### [High] [Correctness] H1 · Chạm hoặc vuốt vô tình là ghi đè điểm của ngày cũ, không có hoàn tác
**Location:** `app.js:160-171` (pointerdown gọi `setRating` ngay), `app.js:254-256` (bấm ra ngoài để đóng ô (i)), `style.css:13` và `style.css:277` (thanh cao 45vh, `touch-action: none`)
**What:** Hễ ngón tay chạm vào bất kỳ thanh nào của tuần đang xem (kể cả các ngày đã qua) là điểm được ghi ngay lúc `pointerdown`, rồi lưu khi nhấc tay. Không hỏi lại, không có nút hoàn tác.
**Why it matters:** Hai thao tác rất phổ biến sẽ lặng lẽ làm hỏng dữ liệu:
1. Ô (i) đang mở, người dùng chạm vào vùng trống để đóng nó. Nếu chỗ chạm rơi vào một thanh thì ô (i) đóng **và** ngày đó bị chấm điểm. Đã chạy thử: chạm vào thanh Thứ Hai lúc ô (i) đang mở thì lưu `{"2026-11-30":1}`.
2. Trên máy màn hình nhỏ, trang phải cuộn: ở 375×548 (vùng nhìn thấy của iPhone SE) trang cao 614px. Bảng chiếm phần lớn màn hình (y = 234–481). Vì có `touch-action: none`, vuốt lên bảng để cuộn sẽ không cuộn mà chấm điểm cho ngày dưới ngón tay.
Điểm trung bình tuần sai mà người dùng không biết. Họ cũng không có cách quay lại điểm cũ.
**Suggested direction:** Việc rẻ nhất và hiệu quả nhất là thêm hoàn tác cho lần sửa gần nhất (ví dụ dòng "Đã đổi Thứ Hai: 4 → 1 · Hoàn tác"). Thêm vào đó: khi ô (i) đang mở, cú chạm đầu tiên ra ngoài chỉ đóng ô (i) mà không chuyển xuống thanh. Có thể cân nhắc chỉ ghi điểm khi nhấc tay, hoặc chỉ khi ngón tay đi theo chiều dọc, để vuốt ngang hay chạm nhầm không làm gì.

### Medium

### [Medium] [Correctness] M1 · Mở hai tab thì tab lưu sau xóa dữ liệu của tab kia
**Location:** `app.js:61-69` (`save()` ghi đè toàn bộ `data` đang giữ trong bộ nhớ), cả file không có trình nghe sự kiện `storage`
**What:** Mỗi tab đọc `localStorage` đúng một lần lúc mở trang, sau đó luôn ghi toàn bộ bản trong bộ nhớ của mình đè lên.
**Why it matters:** Đã chạy thử: tab A chấm Thứ Hai = 5, sau đó tab B (mở trước đó) chấm hôm nay = 2, kết quả lưu chỉ còn `{"2026-12-06":2}`. Điểm Thứ Hai mất hẳn. Chuyện này cũng xảy ra nếu khôi phục bản sao lưu ở một tab trong khi tab khác vẫn mở. Trên điện thoại hay có nhiều tab cũ còn treo, nên tình huống này dễ gặp hơn tưởng.
**Suggested direction:** Nghe sự kiện `window` `storage` với `STORE_KEY`. Khi có thay đổi thì đọc lại `data` và vẽ lại. Hoặc đọc lại và gộp ngay trước mỗi lần `save()`.

### [Medium] [Correctness] M2 · Tải bản sao lưu có thể không chạy trên iPhone, nhưng trang vẫn báo thành công
**Location:** `app.js:310-322`, nhất là `app.js:319` (`revokeObjectURL` sau 1 giây) và `app.js:321`. Liên quan `README.md:35-36`.
**What:** Sao lưu dùng thẻ `<a download>` trỏ tới blob URL và thu hồi URL sau 1 giây. Dòng "Đã tải bản sao lưu" hiện ra dù việc tải có thành công hay không.
**Why it matters:** Đây là cách duy nhất để không mất dữ liệu, và README hướng người dùng iPhone thêm trang vào màn hình chính. Safari iOS, nhất là khi chạy từ màn hình chính, xử lý `a.download` với blob URL không ổn định. Safari còn có thể hỏi người dùng trước khi tải, mà lúc đó URL có thể đã bị thu hồi (thư viện FileSaver.js giữ URL 40 giây chính vì lý do này). Nếu lỗi, người dùng tin là đã có bản sao lưu trong khi thực ra không có. *Chưa thử trên máy thật: cần kiểm tra trên iPhone, cả trong Safari lẫn khi mở từ màn hình chính.*
**Suggested direction:** Thử trên iPhone thật trước. Dùng `navigator.share({ files: [...] })` khi `navigator.canShare` cho phép (iOS hỗ trợ, và người dùng lưu thẳng vào Tệp). Kéo dài thời gian trước khi thu hồi URL. Đổi câu báo thành kiểu "Đã tạo tệp sao lưu, hãy kiểm tra trong mục Tải về/Tệp".

### [Medium] [Correctness] M3 · Thông báo trạng thái thường không nhìn thấy, nên khôi phục lỗi cũng im lặng
**Location:** `index.html:76` (`#status` nằm trong `#view-tuan`), `style.css:352`, `app.js:6`, `app.js:321`, `app.js:334`, `app.js:342`
**What:** Mọi thông báo (sao lưu, khôi phục, lỗi bộ nhớ, dữ liệu hỏng) đều ghi vào `#status`. Phần tử này nằm trong tab Tuần, ở cuối trang. Nhưng nút (i) với các nút sao lưu/khôi phục thì có ở cả hai tab.
**Why it matters:** Đã chạy thử: ở tab Cẩm nang, `#status` không được vẽ ra (`getClientRects().length === 0`), và trình đọc màn hình cũng không đọc thay đổi trong vùng bị ẩn. Vì vậy chọn nhầm tệp khi khôi phục ở tab Cẩm nang sẽ không có phản hồi nào. Ở tab Tuần trên màn hình 375×548, dòng trạng thái nằm ở y = 560, dưới mép màn hình. Người dùng bấm nút ở góc trên mà kết quả lại nằm khuất bên dưới.
**Suggested direction:** Đưa vùng trạng thái ra ngoài `#view-tuan` và cố định trên màn hình (kiểu toast, cạnh dưới hoặc ngay dưới header). Tự ẩn sau vài giây, trừ các thông báo lỗi.

### Low

### [Low] [Correctness] L1 · Chuột phải hoặc chuột giữa cũng chấm điểm, và trạng thái kéo có thể bị kẹt
**Location:** `app.js:160-171`, `app.js:183-195`
**What:** `pointerdown` không kiểm tra `e.button` hay `e.isPrimary`. Đã chạy thử: chuột phải gần đỉnh thanh lưu 5 điểm (rồi menu chuột phải hiện lên). Ngoài ra, biến `drag` chỉ được xóa khi `pointerup`/`pointercancel` đi tới `#tracks`. Không có xử lý `lostpointercapture`.
**Why it matters:** Nếu `pointerup` không tới được `#tracks` thì `drag` không bao giờ được xóa. Ví dụ: một ngón tay đang kéo, ngón khác bấm ‹ › hoặc đổi tab làm bảng bị dựng lại và thanh đang giữ bị gỡ khỏi trang. Hoặc trên macOS, menu chuột phải mở ngay khi nhấn chuột. Khi đó dòng `if (!track || drag) return;` (`app.js:162`) sẽ bỏ qua mọi cú chạm sau, bảng "đơ" cho tới khi tải lại trang. Phần kẹt này là suy ra từ code, chưa dựng lại được trong trình duyệt tự động.
**Suggested direction:** Bỏ qua `e.button !== 0`. Kết thúc thao tác kéo cả khi nhận `lostpointercapture`. Hủy thao tác kéo (trả lại điểm cũ) trước khi dựng lại bảng.

### [Low] [Correctness] L2 · Phím tắt của trình duyệt bị nuốt và biến thành chấm điểm
**Location:** `app.js:197-214`
**What:** Bộ xử lý phím không kiểm tra `altKey`, `ctrlKey`, `metaKey`. Đã chạy thử: Alt+← (phím Quay lại trên Windows/Linux) khi đang focus vào một thanh làm điểm giảm từ 5 xuống 4 và chặn luôn việc quay lại trang. Cmd+← trên Mac và Cmd/Ctrl+số cũng bị chặn tương tự.
**Why it matters:** Người dùng bàn phím vừa không dùng được phím tắt quen thuộc, vừa đổi điểm mà không để ý.
**Suggested direction:** Thoát sớm khi có phím bổ trợ (`if (e.altKey || e.ctrlKey || e.metaKey) return;`).

### [Low] [Correctness] L3 · Sang ngày mới chỉ được nhận ra khi trang ẩn rồi hiện lại; "hôm nay" được tính ở hai nơi
**Location:** `app.js:96`, `app.js:300-307`; so với các lời gọi `today()` trực tiếp ở `app.js:79`, `app.js:125-126`
**What:** `ui.todayKey` chỉ được cập nhật trong `visibilitychange`. Trong khi đó `weekStats` và `renderWeek` gọi `today()` trực tiếp.
**Why it matters:** Để tab mở và hiển thị qua nửa đêm (máy tính): bảng vẫn tô "hôm nay" là ngày hôm qua, còn ngày mới vẫn là thanh nét đứt "tương lai" nên không chấm được. Dòng tổng kết lại dùng ngày thật, nên số "đã chấm x/y ngày" lệch với bảng.
**Suggested direction:** Kiểm tra sang ngày cả khi `focus`/`pageshow` hoặc bằng một hẹn giờ thưa (mỗi phút). Chỉ lấy "hôm nay" từ một nguồn.

### [Low] [Design] L4 · Bản dữ liệu hỏng được cất riêng nhưng người dùng không lấy lại được, và cứ mỗi lần mở trang lại cất thêm
**Location:** `app.js:50-58`
**What:** Khi dữ liệu không hợp lệ, trang lưu bản thô vào `giam-mo-bung:v2:hong-<thời gian>` và chạy với dữ liệu rỗng, nhưng không ghi lại khóa chính. Việc kiểm tra là được ăn cả ngã về không: chỉ một mục sai là bỏ cả bộ dữ liệu.
**Why it matters:** Thông báo nói "Bản lỗi vẫn được cất riêng", nhưng không có nút nào để tải nó về, nên chỉ lấy lại được bằng DevTools (không làm được trên iPhone). Nếu người dùng không chấm gì sau đó, mỗi lần mở trang lại tạo thêm một bản sao mới.
**Suggested direction:** Ghi `freshData()` vào khóa chính ngay sau khi cất bản lỗi, để không tạo bản sao lặp lại. Thêm nút "Tải bản lỗi" trong ô (i) khi có bản lỗi. Cân nhắc giữ lại các mục hợp lệ thay vì bỏ hết.

### [Low] [Design] L5 · Cách đánh phiên bản dữ liệu chưa sẵn sàng cho các thay đổi trong ROADMAP
**Location:** `app.js:29` (`:v2`), `app.js:40`, `app.js:53`, `app.js:339` (`version: 1` viết cứng ở 3 chỗ); `ROADMAP.md:3`
**What:** Trường `version` được ghi ra nhưng không bao giờ được đọc. `isValidData` nhận mọi `version`. Tên khóa có `v2` trong khi đối tượng ghi `version: 1` (từ commit đầu đã như vậy).
**Why it matters:** ROADMAP đã nói ý tưởng 2 (ghi chú theo ngày) sẽ đổi cấu trúc dữ liệu và cần "một bước chuyển đổi". Hiện chưa có chỗ nào để đặt bước đó. Một tệp sao lưu theo định dạng mới đem nhập vào bản cũ, hoặc ngược lại, sẽ bị coi là "hỏng" thay vì được nhận ra là khác phiên bản.
**Suggested direction:** Dùng một hằng `DATA_VERSION`. Đọc `version` khi tải và khi nhập, chạy hàm chuyển đổi theo phiên bản, và báo rõ khi gặp phiên bản mới hơn bản đang chạy. Quyết định chỉ dùng một trong hai: phiên bản trong tên khóa hoặc trong dữ liệu.

### [Low] [Design] L6 · Dữ liệu dễ mất mà chưa có biện pháp chủ động
**Location:** `app.js:61-67`; `README.md:33-36`
**What:** Toàn bộ dữ liệu chỉ nằm trong `localStorage`. Trang không gọi `navigator.storage.persist()`, không nhớ lần sao lưu gần nhất và không nhắc sao lưu.
**Why it matters:** README đã nói rõ rủi ro, nhưng người dùng phải tự nhớ. Mất dữ liệu là rủi ro lớn nhất của một app theo dõi.
**Suggested direction:** Gọi `navigator.storage.persist()` khi mở trang (không tốn gì). Lưu ngày sao lưu gần nhất và hiện một nhắc nhở nhẹ trong ô (i) khi đã quá N ngày.

### [Low] [Dependencies & build] L7 · Chưa sẵn sàng cho "thêm vào màn hình chính" như README hướng dẫn
**Location:** `index.html:7-16`; `README.md:35`
**What:** Không có `apple-touch-icon` (favicon SVG dạng data URI không được iOS dùng làm biểu tượng), không có web manifest hay service worker. Font tải từ Google Fonts.
**Why it matters:** Biểu tượng trên màn hình chính sẽ là ảnh chụp trang. Không có mạng thì app không mở được, nên không chấm được điểm lúc ngoại tuyến. Mỗi lần mở trang đều gửi yêu cầu tới Google, ngược với tinh thần "không gửi đi đâu" (dù điểm thì đúng là không bị gửi).
**Suggested direction:** Thêm `apple-touch-icon` dạng PNG. Nếu muốn dùng ngoại tuyến, thêm một service worker nhỏ lưu sẵn 3 tệp. Cân nhắc tự host 2 font, khi đó có thể thu hẹp CSP (`font-src 'self'`).

### [Low] [Security] L8 · CSP cho phép `'unsafe-inline'` ở style mà không cần
**Location:** `index.html:6`
**What:** `style-src` có `'unsafe-inline'`, nhưng trang không có `style=` hay `<style>` nào. `el.style.height = …` (`app.js:107`) là thao tác qua CSSOM, CSP không chặn.
**Why it matters:** Đã chạy thử bản bỏ `'unsafe-inline'`: thanh vẫn tô 80% đúng, console không có lỗi CSP. Giữ quyền thừa thì sau này lỡ có lỗi chèn HTML, kẻ xấu chèn CSS được (đổi giao diện, dò dữ liệu qua CSS). Hiện chưa thấy chỗ nào chèn HTML được, nên đây chỉ là gia cố thêm.
**Suggested direction:** Bỏ `'unsafe-inline'` khỏi `style-src`.

### [Low] [Accessibility] L9 · Viền focus màu vàng quá nhạt
**Location:** `style.css:8`, `style.css:33-36`
**What:** Viền focus dùng `--tape-deep` (#D9A514). Độ tương phản chỉ khoảng 2,1:1 trên nền `--paper` (#F4F7F6) và khoảng 2,1:1 trên nền trắng, dưới mức 3:1 mà WCAG yêu cầu cho thành phần không phải chữ.
**Why it matters:** Người dùng bàn phím khó biết đang đứng ở thanh nào, trong khi bàn phím là cách chấm được README nhắc tới.
**Suggested direction:** Dùng `--ink` cho viền focus, hoặc viền đôi (vàng + mực).

### [Low] [Accessibility] L10 · Thuộc tính ARIA chưa khớp với hành vi
**Location:** `app.js:137-138` (thanh trượt dọc không có `aria-orientation="vertical"`), `index.html:36` (`role="dialog"` nhưng không chuyển focus vào khi mở), `index.html:61` (ô ngày có `aria-hidden="true"` nhưng vẫn bị `focus()` ở `app.js:229`)
**What:** Thanh trượt mặc định được hiểu là nằm ngang. Ô (i) tự nhận là dialog nhưng không quản lý focus. Ô chọn ngày bị ẩn khỏi trình đọc màn hình nhưng vẫn nhận focus.
**Why it matters:** Trình đọc màn hình đọc sai hướng thanh. Người dùng trình đọc màn hình mở ô (i) mà không được đưa vào trong. Focus có lúc rơi vào một phần tử "vô hình".
**Suggested direction:** Thêm `aria-orientation="vertical"`. Hoặc chuyển focus vào ô (i) khi mở, hoặc bỏ `role="dialog"` và coi nó là một vùng mở rộng (đã có sẵn `aria-expanded`). Bỏ `aria-hidden` trên ô ngày, hoặc không gọi `focus()` vào nó.

### [Low] [Testing] L11 · Không có kiểm thử, và cách viết code hiện tại khó thêm kiểm thử
**Location:** `app.js` (toàn file)
**What:** Không có kiểm thử nào. Các hàm thuần (`keyOf`, `fromKey`, `mondayOf`, `levelAt`, `isValidData`, `weekStats`) nằm chung file với code chạm DOM ngay khi tải (`app.js:69`, `app.js:100`), nên không thể import riêng để thử.
**Why it matters:** Hai chỗ đáng thử nhất là phép tính ngày/tuần (Chủ nhật, cuối năm) và `isValidData` (quyết định có bỏ dữ liệu của người dùng hay không). Cả hai sẽ phải đổi khi làm ROADMAP. Với một trang cá nhân cỡ này thì không cần cả bộ kiểm thử, nhưng vài ca thử cho hai chỗ trên là đáng làm.
**Suggested direction:** Tách các hàm thuần ra `lib.js` (ES module, `<script type="module">`) và viết vài ca thử chạy bằng `node --test`. Vẫn không cần bước build.

### [Low] [Documentation] L12 · Cẩm nang dùng ngưỡng của nam mà không nói rõ, và không có lời lưu ý y khoa
**Location:** `index.html:88` ("mỡ toàn thân xuống khoảng 15%"), `index.html:140` ("dưới 90 cm")
**What:** Vòng bụng 90 cm là ngưỡng IDF cho nam giới châu Á (nữ là 80 cm). Mức 15% mỡ cũng là con số cho nam. Trang không có câu kiểu "không thay thế tư vấn của bác sĩ".
**Why it matters:** Nội dung viết cho chính chủ thì đúng. Nhưng repo và trang sẽ public trên GitHub Pages, người khác đọc có thể hiểu sai mốc.
**Suggested direction:** Ghi "(nam)" bên cạnh các mốc, hoặc thêm mốc cho nữ. Thêm một dòng lưu ý ở cuối Cẩm nang.

### Nit

### [Nit] [Consistency] N1 · CSS còn sót từ thời dùng sao
**Location:** `style.css:330-338`
**What:** `.lab-val` vẫn để `display: inline-flex; gap: .1rem`, vốn dùng để xếp số cạnh biểu tượng sao. Commit `9fa12e2` đã bỏ sao và giờ chỉ còn một con số.
**Suggested direction:** Bỏ `display`/`align-items`/`gap`.

### [Nit] [Documentation] N2 · ROADMAP vẫn nói "chấm sao"
**Location:** `ROADMAP.md:14`
**What:** Tiêu đề "AI miễn phí chấm sao…" không còn khớp sau khi đổi sang điểm 1–5.
**Suggested direction:** Đổi thành "chấm điểm".

### [Nit] [Consistency] N3 · Phím mũi tên ở thanh tab chỉ đúng khi có 2 tab
**Location:** `app.js:291-297`
**What:** Cả ← và → đều đi tới tab kế tiếp (`+ 1`). Không hỗ trợ Home/End.
**Suggested direction:** ← thì lùi, → thì tiến. Nên sửa ngay khi thêm tab thứ ba.

### [Nit] [Correctness] N4 · Tệp khôi phục chấp nhận ngày không tồn tại và ngày tương lai
**Location:** `app.js:30`, `app.js:35-38`, `app.js:321`, `app.js:337-338`
**What:** `KEY_RE` nhận cả `2026-13-45`. Ngày tương lai cũng được nhận. Các mục này không bao giờ hiện lên bảng, nhưng vẫn được đếm trong câu "(n ngày đã chấm)" lúc khôi phục và sao lưu.
**Suggested direction:** Kiểm tra `keyOf(fromKey(k)) === k`. Đếm riêng các ngày hợp lệ.

## 5. Recommended next steps
1. **Chống ghi đè vô tình (H1):** thêm hoàn tác cho lần sửa gần nhất. Không cho cú chạm dùng để đóng ô (i) rơi xuống thanh. Bỏ qua chuột phải và chuột giữa.
2. **Đồng bộ giữa các tab (M1):** nghe sự kiện `storage`, đọc lại `data` và vẽ lại.
3. **Đưa thông báo ra chỗ nhìn thấy được (M3):** một vùng trạng thái cố định, dùng chung cho cả hai tab.
4. **Thử sao lưu/khôi phục trên iPhone thật (M2),** cả trong Safari và khi mở từ màn hình chính. Nếu tải tệp không chạy thì chuyển sang `navigator.share` với tệp. Kéo dài thời gian trước khi thu hồi blob URL.
5. **Sửa nhanh phần bàn phím và thao tác kéo:** bỏ qua phím bổ trợ (L2), xử lý `lostpointercapture` (L1).
6. **Trước khi làm ý tưởng 2 trong ROADMAP:** chuẩn hóa `version` và thêm hàm chuyển đổi dữ liệu (L5). Sửa cách cất bản dữ liệu hỏng (L4).
7. **Những sửa đổi một dòng:** bỏ `'unsafe-inline'` (L8), thêm `aria-orientation` (L10), đổi màu viền focus (L9), thêm `apple-touch-icon` (L7), gọi `navigator.storage.persist()` (L6).
8. **Tùy chọn:** tách hàm thuần ra module và viết vài ca thử cho phép tính ngày và `isValidData` (L11).

## 6. Things that are good
- **Tính ngày cẩn thận:** dùng giờ máy chứ không dùng UTC, khóa `YYYY-MM-DD` có số 0 đệm nên so sánh chuỗi là đúng, `Math.round` khi chia ngày tránh được lệch giờ mùa hè, `mondayOf` xử lý đúng Chủ nhật.
- **Không có lỗ hổng XSS:** `innerHTML` chỉ chèn giá trị do code tự tạo từ ngày tháng. Dữ liệu nhập vào được kiểm tra chặt: khóa theo regex, giá trị là số nguyên 1–5, nên khóa kiểu `__proto__` cũng bị từ chối.
- **Có CSP và khá chặt** (`connect-src 'none'`, `base-uri 'none'`, `form-action 'none'`). Hiếm thấy ở một trang cá nhân.
- **Không xóa dữ liệu khi gặp lỗi:** dữ liệu hỏng được cất riêng thay vì ghi đè. Lỗi `localStorage` (chế độ ẩn danh) được bắt và báo. Khôi phục có hỏi xác nhận. `pointercancel` trả lại điểm cũ.
- **Đã nghĩ tới trợ năng:** thanh có `role="slider"` với `aria-valuetext` bằng tiếng Việt, dùng được bàn phím, có `aria-live` và `prefers-reduced-motion`, chỉ vẽ lại một ngày để giữ focus.
- **Tài liệu trung thực:** README nói rõ giới hạn của `localStorage` trên iPhone. ROADMAP đã cảnh báo trước chuyện khóa API trong repo public và chuyện dữ liệu ăn uống gửi cho nhà cung cấp AI.
- **Gọn:** 3 tệp, không phụ thuộc, không cần build. Dễ đọc hết trong một lần.

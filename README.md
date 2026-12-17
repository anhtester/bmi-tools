<p align="center"><img src="assets/logo.svg" width="96" alt="BMI Tools logo"></p>

# BMI Tools

Công cụ tính **chỉ số BMI** (Body Mass Index) online: tự động tính từ chiều cao và cân nặng, tự phân loại và xuất kết quả ra Excel hoặc TXT.

**Dùng ngay:** https://anhtester.github.io/bmi-tools/

## Tính năng

- Tính BMI tự động ngay khi nhập chiều cao (cm, hoặc gõ mét như `1,7`) và cân nặng (kg). Gõ số thập phân bằng dấu phẩy hay dấu chấm đều được (`65,5` hoặc `65.5`). Nhập bằng ô số hoặc thanh trượt; phím ↑/↓ tăng giảm (giữ Shift để bước ×10).
- Tự phân loại theo 2 chuẩn, chuyển qua lại ở góc trên:
  - **WHO** (người trưởng thành): Gầy độ III / II / I, Bình thường, Thừa cân, Béo phì độ I / II / III.
  - **Châu Á – Thái Bình Dương (IDI & WPRO)**: Thiếu cân, Bình thường, Thừa cân, Béo phì độ I / II.
- Thanh đo màu, khoảng cân nặng lý tưởng theo chiều cao, số kg cần tăng hoặc giảm, lời khuyên ngắn.
- Bảng phân loại nằm ở cột riêng bên phải, tự tô sáng mức của bạn.
- Chế độ tối (dark mode): nút ☾/☀ ở góc trên, mặc định theo cài đặt của máy, nhớ lựa chọn cho lần sau.
- Bấm vào chỉ số BMI hoặc nhãn phân loại để copy ngay.
- Nút × trong ô nhập để xóa nhanh; Tab nhảy thẳng giữa các ô.
- Lưu nhiều kết quả vào danh sách (lưu trong trình duyệt, không gửi đi đâu).
- **Xuất Excel (.xlsx)**: sheet *Kết quả BMI* và sheet *Bảng phân loại*.
- **Xuất TXT**: báo cáo dạng văn bản, UTF-8.
- Nếu danh sách trống, nút xuất sẽ xuất kết quả đang hiển thị.

## Bảng phân loại

Công thức: `BMI = Cân nặng (kg) / [Chiều cao (m)]²`

| WHO | Phân loại | IDI & WPRO | Phân loại |
|---|---|---|---|
| < 16 | Gầy độ III | < 18.5 | Thiếu cân |
| 16 – 16.9 | Gầy độ II | 18.5 – 22.9 | Bình thường |
| 17 – 18.4 | Gầy độ I | 23 – 24.9 | Thừa cân |
| 18.5 – 24.9 | Bình thường | 25 – 29.9 | Béo phì độ I |
| 25 – 29.9 | Thừa cân | ≥ 30 | Béo phì độ II |
| 30 – 34.9 | Béo phì độ I | | |
| 35 – 39.9 | Béo phì độ II | | |
| ≥ 40 | Béo phì độ III | | |

Bảng áp dụng cho người trưởng thành (từ 20 tuổi). BMI chỉ là công cụ sàng lọc, không thay thế chẩn đoán của bác sĩ.

## Chạy trên máy

Trang tĩnh, không cần cài đặt hay build. Mở `index.html` bằng trình duyệt, hoặc:

```bash
npx serve .
```

## Cấu trúc

```
index.html        Giao diện
css/style.css     Giao diện, màu sắc
js/bmi.js         Tính BMI và phân loại (hàm thuần)
js/export.js      Tạo dữ liệu xuất Excel / TXT
js/xlsx.js        Bộ ghi file .xlsx tự viết, không phụ thuộc thư viện
js/app.js         Xử lý giao diện
assets/           Logo, ảnh xem trước khi chia sẻ link (og-image.jpg), icon iPhone
tests/            Test tự động (chạy trước mỗi lần deploy)
tools/            Nguồn HTML của các ảnh PNG + script tạo lại ảnh
```

## Test

```bash
node --test "tests/*.test.js"
python tests/check_xlsx.py tests/.out/sample.xlsx
```

Kiểm tra: đọc số có dấu phẩy, công thức BMI, mọi ngưỡng phân loại của 2 chuẩn, cân nặng lý tưởng, file TXT, và file Excel (zip, CRC, XML hợp lệ, đúng sheet và dữ liệu tiếng Việt).

## Ảnh xem trước khi chia sẻ link

Khi dán link vào Zalo, Facebook, Messenger... sẽ hiện ảnh `assets/og-image.jpg`. Sửa giao diện ảnh trong `tools/og-image.html`, rồi tạo lại ảnh (cần Edge hoặc Chrome, Python + Pillow):

```bash
bash tools/make-images.sh
```

## Khi cập nhật

Chỉ cần push lên nhánh `main`. Workflow [.github/workflows/deploy.yml](.github/workflows/deploy.yml) sẽ tự:

1. Chạy test. Nếu có test lỗi thì dừng, bản online giữ nguyên như cũ.
2. Gắn mã commit vào đường dẫn CSS/JS (`css/style.css?v=dev` thành `css/style.css?v=<mã commit>`), để trình duyệt luôn tải file mới thay vì dùng bản cũ trong cache.
3. Deploy lên GitHub Pages.

Trong mã nguồn cứ để `?v=dev`, không cần sửa tay.

## Giấy phép

[MIT](LICENSE): tự do dùng, sửa, chia sẻ, kể cả cho mục đích thương mại, miễn giữ lại thông tin bản quyền.

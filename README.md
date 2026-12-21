<p align="center"><img src="assets/logo.svg" width="96" alt="BMI Tools logo"></p>

# BMI Tools

Công cụ tính **chỉ số BMI** (Body Mass Index) online: tự động tính từ chiều cao và cân nặng, tự phân loại BMI và thể lực, xuất kết quả ra Excel hoặc TXT.

**Dùng ngay:** https://anhtester.github.io/bmi-tools/

## Tính năng

- Tính BMI tự động ngay khi nhập chiều cao (cm, hoặc gõ mét như `1,7`) và cân nặng (kg). Gõ số thập phân bằng dấu phẩy hay dấu chấm đều được (`65,5` hoặc `65.5`). Nhập bằng ô số hoặc thanh trượt; phím ↑/↓ tăng giảm (giữ Shift để bước ×10). Chỉ số BMI hiển thị 2 số sau dấu phẩy (`24,45`).
- Tự phân loại theo 2 chuẩn, chuyển qua lại ở góc trên:
  - **WHO** (người trưởng thành): Gầy độ III / II / I, Bình thường, Thừa cân, Béo phì độ I / II / III.
  - **Châu Á – Thái Bình Dương (IDI & WPRO)**: Thiếu cân, Bình thường, Thừa cân, Béo phì độ I / II.
- **Phân loại thể lực** loại I–V theo chiều cao, cân nặng và vòng ngực, bảng riêng cho nam và nữ. Mỗi chỉ tiêu được xếp loại riêng, loại thể lực lấy theo chỉ tiêu thấp nhất. Chưa nhập vòng ngực thì tạm xếp theo chiều cao và cân nặng.
- Thanh đo màu, khoảng cân nặng lý tưởng theo chiều cao, số kg cần tăng hoặc giảm, lời khuyên ngắn.
- Cột riêng bên phải có bảng phân loại thể lực (ở trên) và bảng phân loại BMI. Bảng thể lực chỉ tô ô ứng với từng số đo và ô loại thể lực của bạn; bảng BMI tô sáng mức của bạn.
- Chế độ tối (dark mode): nút ☾/☀ ở góc trên, mặc định theo cài đặt của máy, nhớ lựa chọn cho lần sau.
- Bấm vào chỉ số BMI hoặc nhãn phân loại để copy ngay.
- Nút × trong ô nhập để xóa nhanh; Tab nhảy thẳng giữa các ô.
- Lưu nhiều kết quả vào danh sách, có cột **Ngực (cm)** và **Thể lực** (lưu trong trình duyệt, không gửi đi đâu).
- **Xuất Excel (.xlsx)**: sheet *Kết quả BMI* có cột *Vòng ngực (cm)* và *Thể lực*; sheet *Bảng phân loại* có cả bảng BMI và bảng thể lực cho nam, nữ.
- **Xuất TXT**: báo cáo dạng văn bản, UTF-8, có dòng vòng ngực và thể lực.
- Nếu danh sách trống, nút xuất sẽ xuất kết quả đang hiển thị.

## Bảng phân loại

Công thức: `BMI = Cân nặng (kg) / [Chiều cao (m)]²`

| WHO | Phân loại | IDI & WPRO | Phân loại |
|---|---|---|---|
| < 16 | Gầy độ III | < 18.5 | Thiếu cân |
| 16 – 16.99 | Gầy độ II | 18.5 – 22.99 | Bình thường |
| 17 – 18.49 | Gầy độ I | 23 – 24.99 | Thừa cân |
| 18.5 – 24.99 | Bình thường | 25 – 29.99 | Béo phì độ I |
| 25 – 29.99 | Thừa cân | ≥ 30 | Béo phì độ II |
| 30 – 34.99 | Béo phì độ I | | |
| 35 – 39.99 | Béo phì độ II | | |
| ≥ 40 | Béo phì độ III | | |

Bảng áp dụng cho người trưởng thành (từ 20 tuổi). BMI chỉ là công cụ sàng lọc, không thay thế chẩn đoán của bác sĩ.

### Thể lực

| Loại | Nam: cao (cm) | Nam: nặng (kg) | Nam: ngực (cm) | Nữ: cao (cm) | Nữ: nặng (kg) | Nữ: ngực (cm) |
|---|---|---|---|---|---|---|
| I | ≥ 163 | ≥ 50 | ≥ 82 | ≥ 155 | ≥ 45 | ≥ 76 |
| II | 158 – 162 | 47 – 49 | 79 – 81 | 151 – 154 | 43 – 44 | 74 – 75 |
| III | 154 – 157 | 45 – 46 | 76 – 78 | 147 – 150 | 40 – 42 | 72 – 73 |
| IV | 150 – 153 | 41 – 44 | 74 – 75 | 143 – 146 | 38 – 39 | 70 – 71 |
| V | < 150 | < 41 | < 74 | < 143 | < 38 | < 70 |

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

## Giấy phép

[MIT](LICENSE): tự do dùng, sửa, chia sẻ, kể cả cho mục đích thương mại, miễn giữ lại thông tin bản quyền.

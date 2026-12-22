# Quy ước làm việc nhóm

## 1. Nhánh (branch)

- `main`: bản ổn định, dùng để demo và nộp bài. Không push trực tiếp.
- Mỗi việc làm trên một nhánh riêng, tách từ `main`:
  - `feature/<số-issue>-<mô-tả-ngắn>`, ví dụ `feature/12-timeline-drag-drop`
  - `fix/<số-issue>-<mô-tả-ngắn>`, ví dụ `fix/31-login-error-message`
  - `docs/<mô-tả-ngắn>` cho tài liệu, sơ đồ
- Làm xong thì mở Pull Request vào `main`, xóa nhánh sau khi gộp.

## 2. Commit

Dùng tiền tố, viết ngắn gọn:

- `feat:` thêm tính năng
- `fix:` sửa lỗi
- `docs:` tài liệu, sơ đồ
- `style:` giao diện, định dạng (không đổi logic)
- `test:` kịch bản và mã kiểm thử
- `chore:` cấu hình, công cụ

Ví dụ: `feat: thêm kiểm tra xung đột giờ mở cửa (#14)`

## 3. Pull Request

- Gắn issue liên quan bằng `Closes #số`.
- Điền đủ mẫu PR. Cần ít nhất 1 thành viên khác review trước khi gộp.
- Gộp bằng Squash and merge để lịch sử gọn.

## 4. Issue và Scrum trên GitHub

- Mỗi tính năng là một Issue theo mẫu User Story. Lỗi theo mẫu Bug Report.
- Mỗi Sprint là một Milestone (Sprint 0 đến Sprint 5). Gán Issue vào Milestone khi Sprint Planning.
- Bảng GitHub Projects có các cột: Backlog, Sprint Backlog, In Progress, In Review, Testing, Done.
- Product Owner sắp xếp thứ tự ưu tiên Backlog. Mỗi người tự nhận Issue và cập nhật cột trước Daily Scrum.

## 5. Definition of Done

Một Issue chỉ được chuyển sang Done khi:

- Chức năng chạy đúng theo tiêu chí chấp nhận.
- Hiển thị đúng trên máy tính và điện thoại.
- Tester đã kiểm thử và không còn lỗi nghiêm trọng.
- Code đã được review và gộp vào `main`.

## 6. Bảo mật (repo công khai)

Repo này công khai nên ai cũng đọc được toàn bộ lịch sử commit. Không commit:

- File dịch vụ Firebase (service account JSON), file `.env`, mật khẩu, token.
- Khóa Google Maps hoặc API thời tiết chưa giới hạn. Phải giới hạn khóa theo tên miền (HTTP referrer) và đặt hạn mức chi phí trong Google Cloud trước khi dùng.
- Mã số sinh viên, số điện thoại, email cá nhân của thành viên, ảnh chụp có thông tin cá nhân.

Lưu ý khác:

- Cấu hình Firebase của web app có thể nằm trong file môi trường, nhưng chỉ an toàn khi Firestore Security Rules được đặt đúng như SRS.
- Một khóa đã lỡ commit vẫn nằm trong lịch sử dù đã xóa file. Báo Manager ngay để thu hồi và tạo khóa mới.
- Bật Secret scanning và Push protection trong Settings > Code security của repo.

# SmartTrip

Ứng dụng web app xây dựng lộ trình du lịch thông minh. Người dùng nhập điểm đến, số ngày, ngân sách, số người và sở thích. Hệ thống gợi ý lộ trình theo từng ngày, hiển thị bản đồ, ước tính chi phí và cho phép chỉnh sửa, lưu, chia sẻ lộ trình, quản lý chi tiêu và chia tiền nhóm.

Đồ án môn học, Nhóm 1 (DA1, DA2, DA3). Quy trình phát triển: Scrum.

## Tính năng (9 trang)

1. Đăng nhập / Đăng ký
2. Trang chủ
3. Tạo lộ trình (Smart Planner)
4. Chi tiết và chỉnh sửa lộ trình (Timeline kéo-thả)
5. Bản đồ và điều hướng
6. Khám phá và chi tiết địa điểm
7. Lộ trình đã lưu, lịch sử và cộng đồng
8. Ngân sách và chi tiêu (chia tiền nhóm)
9. Tài khoản cá nhân

## Công nghệ

Angular, Ionic, Firebase (Authentication, Firestore, Storage), Google Maps API (dự phòng OpenStreetMap), API thời tiết. Kiến trúc MVC.

## Cấu trúc thư mục

```
smarttrip/
├── docs/
│   ├── srs/          Đặc tả yêu cầu (SRS)
│   └── diagrams/     Sơ đồ draw.io (UML, class, sequence)
├── src/              Mã nguồn ứng dụng (thêm sau khi khởi tạo dự án Angular/Ionic)
├── scripts/          Script hỗ trợ (tạo label GitHub...)
└── .github/          Mẫu issue, mẫu pull request
```

## Chạy dự án

Cập nhật sau khi khởi tạo dự án Angular/Ionic. Dự kiến:

```
npm install
ionic serve
```

Cấu hình Firebase: tạo file môi trường theo hướng dẫn của nhóm, không commit khóa bí mật (xem CONTRIBUTING.md).

## Nhóm thực hiện

| Thành viên | Vai trò |
|---|---|
| Trần Văn Quân | Manager / Product Owner |
| Lê Ngọc Lan Vy | SYS Designer |
| Nguyễn Ngọc Tấn | Frontend Developer |
| Dương Võ Quang Vinh | Backend Developer |
| Đinh Trần Ngọc Uyên | UI Designer |
| Hoàng Thị Ngọc Ánh | Tester |
| Nguyễn Phương Vy | Tester |

## Quy trình làm việc

Xem [CONTRIBUTING.md](CONTRIBUTING.md). Công việc được theo dõi bằng Issues, Milestones (mỗi Sprint) và GitHub Projects.

## Tài liệu

- Đặc tả yêu cầu: `docs/srs/SRS_SmartTrip_v2_0_public.docx`
- Sơ đồ: thư mục `docs/diagrams/` (mở bằng draw.io)

#!/usr/bin/env bash
# Tạo nhãn (label) cho repo bằng GitHub CLI (gh).
# Cách dùng: đăng nhập `gh auth login`, vào thư mục repo rồi chạy: bash scripts/create-labels.sh
set -e
mk() { gh label create "$1" --color "$2" --description "$3" --force; }

# Loại việc
mk feature   0E8A16 "Tính năng mới"
mk bug       D73A4A "Lỗi cần sửa"
mk docs      0075CA "Tài liệu, sơ đồ"
mk design    A2EEEF "Thiết kế UI/UX"
mk test      FBCA04 "Kiểm thử"

# Mức ưu tiên
mk "P1-cao"        B60205 "Ưu tiên cao"
mk "P2-trung-binh" FF9F1C "Ưu tiên trung bình"
mk "P3-thap"       C5DEF5 "Ưu tiên thấp"

# Theo trang
mk "page:auth"     5319E7 "Trang 1 - Đăng nhập / Đăng ký"
mk "page:home"     5319E7 "Trang 2 - Trang chủ"
mk "page:planner"  5319E7 "Trang 3 - Tạo lộ trình"
mk "page:timeline" 5319E7 "Trang 4 - Timeline"
mk "page:map"      5319E7 "Trang 5 - Bản đồ"
mk "page:explore"  5319E7 "Trang 6 - Khám phá địa điểm"
mk "page:saved"    5319E7 "Trang 7 - Lộ trình đã lưu và cộng đồng"
mk "page:budget"   5319E7 "Trang 8 - Ngân sách và chi tiêu"
mk "page:profile"  5319E7 "Trang 9 - Tài khoản cá nhân"

# Milestone (Sprint)
for s in 0 1 2 3 4 5; do
  gh api repos/:owner/:repo/milestones -f title="Sprint $s" >/dev/null 2>&1 || true
done
echo "Xong."

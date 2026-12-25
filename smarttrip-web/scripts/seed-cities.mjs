// Dữ liệu địa điểm Đà Nẵng, Hội An, Phú Quốc (bản tham khảo 12/2026)
// Tọa độ, giá, giờ mở cửa là tham khảo: PHẢI kiểm tra lại (chạy --check).
// Cách chạy: node scripts/seed-cities.mjs --dry | --check | (không tham số = nạp)
import { readFileSync } from 'node:fs';

// [mã, tên, địa chỉ, loại, lat, lng, nhãn, giá/người (HOTEL: /đêm), phút, trong nhà, giờ mở, giờ đóng]
const A = 'ATTRACTION', R = 'RESTAURANT', H = 'HOTEL';
const CITIES = [
  { code: 'dn', city: 'Đà Nẵng', key: 'da nang', rows: [
    ['ba-na', 'Sun World Ba Na Hills (Cầu Vàng)', 'Xã Hòa Vang, Đà Nẵng', A, 15.9977, 107.9881, 'CHECKIN NATURE', 1000000, 420, false],
    ['ngu-hanh-son', 'Ngũ Hành Sơn', '81 Huyền Trân Công Chúa, Đà Nẵng', A, 16.0040, 108.2635, 'NATURE CULTURE', 40000, 120, false, '07:00', '17:30'],
    ['linh-ung', 'Chùa Linh Ứng Sơn Trà', 'Bãi Bụt, bán đảo Sơn Trà, Đà Nẵng', A, 16.1002, 108.2779, 'CULTURE CHECKIN', 0, 90, false],
    ['my-khe', 'Bãi biển Mỹ Khê', 'Võ Nguyên Giáp, Đà Nẵng', A, 16.0610, 108.2470, 'NATURE RELAX', 0, 120, false],
    ['cau-rong', 'Cầu Rồng', 'Đường Nguyễn Văn Linh, Đà Nẵng', A, 16.0611, 108.2275, 'CHECKIN', 0, 45, false],
    ['bao-tang-cham', 'Bảo tàng Điêu khắc Chăm', '02 Đường 2 Tháng 9, Đà Nẵng', A, 16.0605, 108.2234, 'CULTURE', 60000, 90, true, '07:30', '17:00'],
    ['cho-han', 'Chợ Hàn', '119 Trần Phú, Đà Nẵng', A, 16.0683, 108.2243, 'FOOD', 0, 60, true, '06:00', '19:00'],
    ['nha-tho', 'Nhà thờ Chính tòa Đà Nẵng', '156 Trần Phú, Đà Nẵng', A, 16.0668, 108.2233, 'CULTURE CHECKIN', 0, 30, false],
    ['asia-park', 'Công viên Châu Á (Asia Park)', '01 Phan Đăng Lưu, Đà Nẵng', A, 16.0390, 108.2265, 'CHECKIN', 200000, 180, false],
    ['son-tra', 'Bán đảo Sơn Trà (đỉnh Bàn Cờ)', 'Bán đảo Sơn Trà, Đà Nẵng', A, 16.1217, 108.2770, 'NATURE', 0, 150, false],
    ['mi-quang-1a', 'Mì Quảng 1A', '1A Hải Phòng, Đà Nẵng', R, 16.0723, 108.2225, 'FOOD', 50000, 45, true],
    ['ba-mua', 'Mì Quảng Bà Mua', '19 Trần Bình Trọng, Đà Nẵng', R, 16.0664, 108.2196, 'FOOD', 60000, 45, true],
    ['tran', 'Bánh tráng cuốn thịt heo Trần', '04 Lê Duẩn, Đà Nẵng', R, 16.0715, 108.2240, 'FOOD', 150000, 60, true],
    ['be-man', 'Hải sản Bé Mặn', 'Võ Nguyên Giáp, Đà Nẵng', R, 16.0860, 108.2500, 'FOOD', 300000, 90, false],
    ['ba-duong', 'Bánh xèo Bà Dưỡng', 'K280/23 Hoàng Diệu, Đà Nẵng', R, 16.0579, 108.2167, 'FOOD', 80000, 60, true],
    ['cong-cafe', 'Cộng Cà Phê Bạch Đằng', '96-98 Bạch Đằng, Đà Nẵng', R, 16.0686, 108.2249, 'RELAX', 60000, 60, true],
    ['furama', 'Furama Resort Đà Nẵng', '105 Võ Nguyên Giáp, Đà Nẵng', H, 16.0395, 108.2496, 'RELAX', 3500000, 720, true],
    ['novotel', 'Novotel Danang Premier Han River', '36 Bạch Đằng, Đà Nẵng', H, 16.0776, 108.2237, 'RELAX', 2500000, 720, true],
    ['muong-thanh', 'Mường Thanh Luxury Đà Nẵng', '270 Võ Nguyên Giáp, Đà Nẵng', H, 16.0484, 108.2482, 'RELAX', 1400000, 720, true],
    ['cho-con', 'Chợ Cồn', '290 Hùng Vương, Đà Nẵng', A, 16.0678, 108.2143, 'FOOD', 0, 60, true],
    ['song-han', 'Cầu Sông Hàn', 'Lê Duẩn, Đà Nẵng', A, 16.0723, 108.2263, 'CHECKIN', 0, 30, false],
    ['tinh-yeu', 'Cầu Tình Yêu và Cá Chép hóa Rồng', 'Trần Hưng Đạo, Đà Nẵng', A, 16.0632, 108.2294, 'CHECKIN', 0, 30, false],
    ['apec', 'Công viên APEC', 'Đường 2 Tháng 9, Đà Nẵng', A, 16.0585, 108.2235, 'CHECKIN RELAX', 0, 45, false],
    ['bao-tang-dn', 'Bảo tàng Đà Nẵng', 'Trần Phú, Đà Nẵng', A, 16.0765, 108.2232, 'CULTURE', 20000, 75, true],
    ['my-thuat', 'Bảo tàng Mỹ thuật Đà Nẵng', '78 Lê Duẩn, Đà Nẵng', A, 16.0711, 108.2167, 'CULTURE', 20000, 60, true],
    ['than-tai', 'Công viên suối khoáng nóng Núi Thần Tài', 'Hòa Phú, Đà Nẵng', A, 15.9690, 108.0190, 'RELAX NATURE', 400000, 300, false],
    ['non-nuoc', 'Bãi biển Non Nước', 'Trường Sa, Đà Nẵng', A, 15.9990, 108.2720, 'NATURE RELAX', 0, 120, false],
    ['hai-van', 'Đèo Hải Vân', 'Quốc lộ 1A, Đà Nẵng', A, 16.1885, 108.1310, 'NATURE CHECKIN', 0, 120, false],
    ['helio', 'Chợ đêm Helio', 'Đường 2 Tháng 9, Đà Nẵng', A, 16.0375, 108.2240, 'FOOD CHECKIN', 0, 90, false],
    ['cha-ca-109', 'Bún chả cá 109', '109 Nguyễn Chí Thanh, Đà Nẵng', R, 16.0708, 108.2205, 'FOOD', 45000, 45, true],
    ['bun-mam', 'Bún mắm Vân', 'Kiệt 23 Trần Kế Xương, Đà Nẵng', R, 16.0690, 108.2160, 'FOOD', 40000, 45, true],
    ['madame-lan', 'Nhà hàng Madame Lân', '04 Bạch Đằng, Đà Nẵng', R, 16.0815, 108.2235, 'FOOD', 200000, 75, true],
    ['nam-danh', 'Hải sản Năm Đảnh', 'K139/59/38 Trần Quang Khải, Đà Nẵng', R, 16.1010, 108.2530, 'FOOD', 200000, 75, false],
    ['43-factory', '43 Factory Coffee Roaster', 'Lô 422 Ngô Thì Sỹ, Đà Nẵng', R, 16.0485, 108.2455, 'RELAX', 80000, 60, true],
    ['ba-vi', 'Mì Quảng Bà Vị', '166 Lê Đình Dương, Đà Nẵng', R, 16.0615, 108.2180, 'FOOD', 40000, 45, true],
    ['thia-go', 'Nhà hàng Thìa Gỗ', '53 Phan Thúc Duyện, Đà Nẵng', R, 16.0535, 108.2450, 'FOOD', 150000, 75, true],
    ['waterfront', 'Waterfront Đà Nẵng', '150 Bạch Đằng, Đà Nẵng', R, 16.0655, 108.2250, 'RELAX FOOD', 300000, 90, true],
    ['apsara', 'Nhà hàng Apsara', '222 Trần Phú, Đà Nẵng', R, 16.0625, 108.2228, 'FOOD CULTURE', 300000, 90, true],
    ['intercon', 'InterContinental Danang Sun Peninsula', 'Bãi Bắc, Sơn Trà, Đà Nẵng', H, 16.1215, 108.3060, 'RELAX', 12000000, 720, true],
    ['brilliant', 'Brilliant Hotel', '162 Bạch Đằng, Đà Nẵng', H, 16.0645, 108.2250, 'RELAX', 1200000, 720, true],
  ] },
  { code: 'ha', city: 'Hội An', key: 'hoi an', rows: [
    ['pho-co', 'Phố cổ Hội An', 'Trần Phú, Hội An, Đà Nẵng', A, 15.8773, 108.3286, 'CULTURE CHECKIN', 80000, 150, false],
    ['chua-cau', 'Chùa Cầu', 'Nguyễn Thị Minh Khai, Hội An', A, 15.8771, 108.3260, 'CULTURE CHECKIN', 0, 30, false],
    ['tan-ky', 'Nhà cổ Tấn Ký', '101 Nguyễn Thái Học, Hội An', A, 15.8763, 108.3277, 'CULTURE', 0, 40, true],
    ['phuc-kien', 'Hội quán Phúc Kiến', '46 Trần Phú, Hội An', A, 15.8776, 108.3313, 'CULTURE', 0, 45, true],
    ['cho-hoi-an', 'Chợ Hội An', 'Trần Phú, Hội An', A, 15.8769, 108.3319, 'FOOD', 0, 45, false],
    ['nguyen-hoang', 'Chợ đêm Nguyễn Hoàng', 'Nguyễn Hoàng, Hội An', A, 15.8755, 108.3255, 'CHECKIN FOOD', 0, 60, false, '17:00', '22:00'],
    ['an-bang', 'Bãi biển An Bàng', 'Hai Bà Trưng, Hội An', A, 15.9137, 108.3405, 'NATURE RELAX', 0, 150, false],
    ['tra-que', 'Làng rau Trà Quế', 'Trà Quế, Hội An', A, 15.9023, 108.3372, 'NATURE', 35000, 90, false],
    ['rung-dua', 'Rừng dừa Bảy Mẫu', 'Cẩm Thanh, Hội An', A, 15.8780, 108.3760, 'NATURE', 150000, 120, false],
    ['thanh-ha', 'Làng gốm Thanh Hà', 'Thanh Hà, Hội An', A, 15.8790, 108.3005, 'CULTURE', 35000, 90, false],
    ['ba-le', 'Giếng Bá Lễ - Cao lầu, bánh xèo', '45/51 Trần Hưng Đạo, Hội An', R, 15.8799, 108.3289, 'FOOD', 120000, 60, false],
    ['phuong', 'Bánh mì Phượng', '2B Phan Chu Trinh, Hội An', R, 15.8785, 108.3320, 'FOOD', 40000, 30, true],
    ['madam-khanh', 'Bánh mì Madam Khánh', '115 Trần Cao Vân, Hội An', R, 15.8820, 108.3270, 'FOOD', 40000, 30, true],
    ['ba-buoi', 'Cơm gà Bà Buội', '22 Phan Chu Trinh, Hội An', R, 15.8788, 108.3305, 'FOOD', 70000, 45, true],
    ['morning-glory', 'Morning Glory', '106 Nguyễn Thái Học, Hội An', R, 15.8765, 108.3274, 'FOOD', 200000, 75, true],
    ['reaching-out', 'Reaching Out Tea House', '131 Trần Phú, Hội An', R, 15.8772, 108.3272, 'RELAX', 100000, 60, true],
    ['anantara', 'Anantara Hoi An Resort', '01 Phạm Hồng Thái, Hội An', H, 15.8770, 108.3360, 'RELAX', 3500000, 720, true],
    ['little-hoi-an', 'Little Hội An Boutique Hotel & Spa', '02 Thoại Ngọc Hầu, Hội An', H, 15.8743, 108.3236, 'RELAX', 1500000, 720, true],
    ['victoria', 'Victoria Hội An Beach Resort', 'Biển Cửa Đại, Hội An', H, 15.8985, 108.3640, 'RELAX', 2800000, 720, true],
    ['quang-dong', 'Hội quán Quảng Đông', '176 Trần Phú, Hội An', A, 15.8772, 108.3263, 'CULTURE', 0, 40, true],
    ['trieu-chau', 'Hội quán Triều Châu', '157 Nguyễn Duy Hiệu, Hội An', A, 15.8780, 108.3345, 'CULTURE', 0, 40, true],
    ['phung-hung', 'Nhà cổ Phùng Hưng', '04 Nguyễn Thị Minh Khai, Hội An', A, 15.8772, 108.3256, 'CULTURE', 0, 40, true],
    ['duc-an', 'Nhà cổ Đức An', '129 Trần Phú, Hội An', A, 15.8771, 108.3275, 'CULTURE', 0, 30, true],
    ['toc-tran', 'Nhà thờ tộc Trần', '21 Lê Lợi, Hội An', A, 15.8782, 108.3288, 'CULTURE', 0, 30, true],
    ['gom-su', 'Bảo tàng Gốm sứ Mậu dịch', '80 Trần Phú, Hội An', A, 15.8773, 108.3290, 'CULTURE', 0, 30, true],
    ['chuc-thanh', 'Chùa Chúc Thánh', 'Khu vực Tân An, Hội An', A, 15.8875, 108.3260, 'CULTURE', 0, 45, false],
    ['an-hoi', 'Cầu An Hội và sông Hoài', 'Bạch Đằng, Hội An', A, 15.8759, 108.3265, 'CHECKIN', 0, 45, false],
    ['cua-dai', 'Bãi biển Cửa Đại', 'Cửa Đại, Hội An', A, 15.8950, 108.3690, 'NATURE RELAX', 0, 120, false],
    ['cu-lao-cham', 'Cù Lao Chàm', 'Xã đảo Tân Hiệp, Đà Nẵng', A, 15.9550, 108.5130, 'NATURE', 600000, 420, false],
    ['thanh-cao-lau', 'Cao lầu Thanh', '26 Thái Phiên, Hội An', R, 15.8805, 108.3290, 'FOOD', 40000, 45, true],
    ['mot', 'Mót Hội An (nước thảo mộc)', '150 Trần Phú, Hội An', R, 15.8773, 108.3268, 'FOOD CHECKIN', 20000, 20, false],
    ['vys-market', 'Vy\'s Market Restaurant', '03 Nguyễn Hoàng, Hội An', R, 15.8757, 108.3258, 'FOOD', 150000, 75, true],
    ['miss-ly', 'Miss Ly Cafe', '22 Nguyễn Huệ, Hội An', R, 15.8772, 108.3315, 'FOOD', 120000, 60, true],
    ['streets', 'Streets Restaurant Cafe', '17 Lê Lợi, Hội An', R, 15.8785, 108.3290, 'FOOD', 150000, 60, true],
    ['nu-eatery', 'Nữ Eatery', '10A Nguyễn Thị Minh Khai, Hội An', R, 15.8773, 108.3252, 'FOOD', 150000, 60, true],
    ['good-morning', 'Good Morning Vietnam', '11 Lê Lợi, Hội An', R, 15.8778, 108.3290, 'FOOD', 180000, 60, true],
    ['faifo', 'Faifo Coffee', '130 Trần Phú, Hội An', R, 15.8771, 108.3274, 'RELAX CHECKIN', 70000, 60, true],
    ['secret-garden', 'Secret Garden Restaurant', '132/2 Trần Phú, Hội An', R, 15.8770, 108.3272, 'FOOD RELAX', 250000, 90, false],
    ['four-seasons', 'Four Seasons Resort The Nam Hai', 'Điện Bàn, Đà Nẵng', H, 15.9360, 108.3190, 'RELAX', 15000000, 720, true],
    ['la-siesta', 'La Siesta Hoi An Resort & Spa', '132 Hùng Vương, Hội An', H, 15.8810, 108.3185, 'RELAX', 1800000, 720, true],
  ] },
  { code: 'pq', city: 'Phú Quốc', key: 'phu quoc', rows: [
    ['vinwonders', 'VinWonders Phú Quốc', 'Bãi Dài, Gành Dầu, Phú Quốc', A, 10.3360, 103.8560, 'CHECKIN', 950000, 360, false],
    ['safari', 'Vinpearl Safari Phú Quốc', 'Bãi Dài, Gành Dầu, Phú Quốc', A, 10.3370, 103.8900, 'NATURE', 650000, 240, false],
    ['hon-thom', 'Cáp treo Hòn Thơm (Sun World)', 'Ga An Thới, Phú Quốc', A, 10.0270, 104.0080, 'NATURE CHECKIN', 650000, 360, false],
    ['bai-sao', 'Bãi Sao', 'An Thới, Phú Quốc', A, 10.0570, 104.0360, 'NATURE RELAX', 0, 180, false],
    ['dinh-cau', 'Dinh Cậu', 'Bạch Đằng, Dương Đông, Phú Quốc', A, 10.2176, 103.9560, 'CULTURE CHECKIN', 0, 45, false],
    ['cho-dem', 'Chợ đêm Phú Quốc', 'Bạch Đằng, Dương Đông, Phú Quốc', A, 10.2170, 103.9595, 'FOOD', 0, 90, false, '17:00', '23:00'],
    ['nha-tu', 'Di tích Nhà tù Phú Quốc', '350 Nguyễn Văn Cừ, An Thới, Phú Quốc', A, 10.0440, 104.0180, 'CULTURE', 0, 75, false],
    ['ho-quoc', 'Thiền viện Trúc Lâm Hộ Quốc', 'Dương Tơ, Phú Quốc', A, 10.1100, 104.0280, 'CULTURE NATURE', 0, 60, false],
    ['suoi-tranh', 'Suối Tranh', 'Dương Tơ, Phú Quốc', A, 10.1805, 104.0170, 'NATURE', 20000, 90, false],
    ['grand-world', 'Grand World Phú Quốc', 'Gành Dầu, Phú Quốc', A, 10.3300, 103.8570, 'CHECKIN', 0, 150, false],
    ['bun-quay', 'Bún quậy Kiến Xây', '28 Bạch Đằng, Dương Đông, Phú Quốc', R, 10.2178, 103.9590, 'FOOD', 60000, 45, true],
    ['ra-khoi', 'Nhà hàng Ra Khơi', '131 Đường 30 Tháng 4, Dương Đông, Phú Quốc', R, 10.2135, 103.9620, 'FOOD', 300000, 90, true],
    ['xin-chao', 'Nhà hàng Xin Chào', '66 Trần Hưng Đạo, Dương Đông, Phú Quốc', R, 10.2150, 103.9575, 'FOOD', 300000, 90, false],
    ['crab-house', 'Crab House Phú Quốc', '26 Nguyễn Trãi, Dương Đông, Phú Quốc', R, 10.2190, 103.9600, 'FOOD', 350000, 90, true],
    ['sanato', 'Sunset Sanato Beach Club', 'Bắc Bãi Trường, Dương Tơ, Phú Quốc', R, 10.1600, 103.9730, 'RELAX CHECKIN', 150000, 90, false],
    ['ham-ninh', 'Làng chài Hàm Ninh (hải sản)', 'Hàm Ninh, Phú Quốc', R, 10.1800, 104.0490, 'FOOD', 250000, 90, false],
    ['jw', 'JW Marriott Phu Quoc Emerald Bay', 'Bãi Khem, An Thới, Phú Quốc', H, 10.0330, 104.0300, 'RELAX', 9000000, 720, true],
    ['vinpearl', 'Vinpearl Resort & Spa Phú Quốc', 'Bãi Dài, Gành Dầu, Phú Quốc', H, 10.3340, 103.8500, 'RELAX', 2500000, 720, true],
    ['seashells', 'Seashells Phu Quoc Hotel & Spa', 'Đường Võ Thị Sáu, Dương Đông, Phú Quốc', H, 10.2200, 103.9575, 'RELAX', 1800000, 720, true],
    ['bai-khem', 'Bãi Khem', 'An Thới, Phú Quốc', A, 10.0340, 104.0330, 'NATURE RELAX', 0, 150, false],
    ['bai-dai', 'Bãi Dài', 'Gành Dầu, Phú Quốc', A, 10.3200, 103.8560, 'NATURE RELAX', 0, 150, false],
    ['ganh-dau-cape', 'Mũi Gành Dầu', 'Gành Dầu, Phú Quốc', A, 10.3710, 103.8380, 'NATURE CHECKIN', 0, 60, false],
    ['rach-vem', 'Làng chài Rạch Vẹm (sao biển)', 'Gành Dầu, Phú Quốc', A, 10.3720, 103.9370, 'NATURE CHECKIN', 0, 120, false],
    ['coi-nguon', 'Bảo tàng Cội Nguồn', '149 Trần Hưng Đạo, Phú Quốc', A, 10.1985, 103.9670, 'CULTURE', 20000, 60, true],
    ['khai-hoan', 'Nhà thùng nước mắm Khải Hoàn', 'Hùng Vương, Dương Đông, Phú Quốc', A, 10.2230, 103.9730, 'CULTURE FOOD', 0, 45, true],
    ['ngoc-trai', 'Cơ sở ngọc trai Ngọc Hiền', 'Dương Tơ, Phú Quốc', A, 10.1500, 103.9780, 'CULTURE', 0, 45, true],
    ['sung-hung', 'Chùa Sùng Hưng Cổ Tự', 'Dương Đông, Phú Quốc', A, 10.2185, 103.9625, 'CULTURE', 0, 30, false],
    ['town', 'Sunset Town và Cầu Hôn', 'An Thới, Phú Quốc', A, 10.0290, 104.0050, 'CHECKIN', 0, 150, false],
    ['vuon-tieu', 'Vườn tiêu Khu Tượng', 'Cửa Dương, Phú Quốc', A, 10.2600, 104.0000, 'NATURE', 0, 45, false],
    ['bun-ken', 'Bún kèn Út Lượm', '87 Đường 30 Tháng 4, Phú Quốc', R, 10.2150, 103.9620, 'FOOD', 35000, 30, true],
    ['thanh-hung', 'Bún quậy Thanh Hùng', 'Trần Hưng Đạo, Dương Đông, Phú Quốc', R, 10.2100, 103.9615, 'FOOD', 60000, 45, true],
    ['trung-duong', 'Trùng Dương Marina', '136 Đường 30 Tháng 4, Phú Quốc', R, 10.2175, 103.9565, 'FOOD', 300000, 90, false],
    ['sakura', 'Sakura Restaurant', 'Trần Hưng Đạo, Phú Quốc (cần xác minh)', R, 10.1900, 103.9680, 'FOOD', 200000, 75, true],
    ['buddy', 'Buddy Ice Cream & Info Cafe', 'Bạch Đằng, Dương Đông, Phú Quốc', R, 10.2168, 103.9580, 'RELAX', 80000, 45, true],
    ['chuon-chuon', 'Chuồn Chuồn Bistro & Sky Bar', 'Đồi Sao Mai, Dương Đông, Phú Quốc', R, 10.2120, 103.9660, 'RELAX CHECKIN', 150000, 90, false],
    ['ocsen', 'OCSEN Beach Bar & Club', '118 Trần Hưng Đạo, Phú Quốc', R, 10.2000, 103.9630, 'RELAX', 200000, 90, false],
    ['hai-san-ganh-dau', 'Hải sản Gành Dầu', 'Gành Dầu, Phú Quốc (cần xác minh)', R, 10.3690, 103.8420, 'FOOD', 250000, 90, false],
    ['spice-house', 'The Spice House (Cassia Cottage)', '100C Trần Hưng Đạo, Phú Quốc', R, 10.2030, 103.9625, 'FOOD', 400000, 90, false],
    ['intercon-pq', 'InterContinental Phu Quoc Long Beach', 'Bãi Trường, Dương Tơ, Phú Quốc', H, 10.1150, 103.9850, 'RELAX', 4500000, 720, true],
    ['lahana', 'Lahana Resort Phú Quốc', '91/3 Trần Hưng Đạo, Phú Quốc', H, 10.2030, 103.9665, 'RELAX', 1500000, 720, true],
  ] },
];

const normalize = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[đĐ]/g, 'd').toLowerCase().trim();
const week = (open, close) => Object.fromEntries(
  ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => [d, { open, close }]));
const level = (v) => (v === 0 ? 0 : v <= 60000 ? 1 : v <= 200000 ? 2 : v <= 1000000 ? 3 : 4);

const places = CITIES.flatMap(({ code, city, key, rows }) => rows.map(
  ([id, name, address, category, lat, lng, tags, price, minutes, indoor, open, close]) => ({
    placeId: `${code}-city-${id}`, name, nameNormalized: normalize(name), city,
    cityNormalized: key, category, tags: tags.split(' '), lat, lng, address, images: [],
    avgPriceVnd: price, priceLevel: level(price), durationMinutes: minutes,
    openingHours: open ? week(open, close) : null, isIndoor: indoor,
    ratingAvg: 0, ratingCount: 0, status: 'ACTIVE',
  })));

for (const c of CITIES) console.log(c.city, c.rows.length);
if (new Set(places.map((p) => p.placeId)).size !== places.length) throw new Error('Trùng mã');
if (process.argv.includes('--dry')) process.exit(0);

// So tọa độ với OpenStreetMap (1 yêu cầu/giây), chỉ báo cáo, không sửa
if (process.argv.includes('--check')) {
  for (const p of places) {
    const url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' +
      encodeURIComponent(`${p.name}, ${p.city}`);
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'SmartTrip-student-project' } });
      const [hit] = await res.json();
      if (!hit) console.log('KHÔNG TÌM THẤY |', p.name);
      else {
        const km = Math.hypot(hit.lat - p.lat, (hit.lon - p.lng) * Math.cos(p.lat * Math.PI / 180)) * 111;
        if (km > 0.3) console.log(`LỆCH ${km.toFixed(1)} km | ${p.name} | OSM: ${hit.lat}, ${hit.lon}`);
      }
    } catch (e) { console.log('LỖI |', p.name, e.message); }
    await new Promise((r) => setTimeout(r, 1100));
  }
  process.exit(0);
}

const { initializeApp, cert } = await import('firebase-admin/app');
const { getFirestore, GeoPoint } = await import('firebase-admin/firestore');
initializeApp({ credential: cert(JSON.parse(readFileSync('D:/code/serviceAccountKey.json', 'utf8'))) });
const db = getFirestore();
const batch = db.batch();
for (const { lat, lng, ...p } of places) {
  batch.set(db.collection('places').doc(p.placeId), { ...p, location: new GeoPoint(lat, lng) });
}
await batch.commit();
console.log('Đã nạp xong', places.length, 'địa điểm');

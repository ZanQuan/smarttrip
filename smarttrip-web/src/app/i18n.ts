const DICT = `
Trang chủ|Home
Khám phá|Explore
Tạo lộ trình|Plan a trip
Bản đồ|Map
Lộ trình của tôi|My trips
Ngân sách|Budget
Tạo mới|New
Chuyến đi|Trips
Tài khoản|Account
Lộ trình|Itinerary
Cài đặt cá nhân|Settings
Hồ sơ|Profile
Sở thích du lịch|Travel interests
Ngôn ngữ & giao diện|Language & appearance
Thông báo|Notifications
Đăng xuất|Sign out
Thông tin cá nhân|Personal information
Đổi ảnh đại diện|Change photo
JPG hoặc PNG, tối đa 2 MB|JPG or PNG, up to 2 MB
Họ và tên|Full name
Gửi lại email xác minh|Resend verification email
Đổi mật khẩu|Change password
Sở thích du lịch mặc định|Default travel interests
Dùng làm lựa chọn có sẵn mỗi khi bạn tạo lộ trình mới.|Preselected whenever you plan a new trip.
Thiên nhiên|Nature
Văn hóa|Culture
Ẩm thực|Food
Nghỉ dưỡng|Relaxation
Phượt|Adventure
Ngôn ngữ|Language
Chế độ hiển thị|Display mode
☀ Sáng|☀ Light
☾ Tối|☾ Dark
Nhắc lịch trình trước 1 ngày|Remind me 1 day before
Cảnh báo khi vượt ngân sách|Warn me when over budget
Khi bạn bè chỉnh sửa lộ trình chung|When friends edit a shared trip
Hủy|Cancel
Lưu thay đổi|Save changes
Đã lưu.|Saved.
Bạn muốn đi đâu tiếp theo?|Where to next?
Tạo lộ trình mới|Plan a new trip
Điểm đến nổi bật|Featured destinations
Xem tất cả|See all
Lộ trình mẫu theo mùa|Seasonal sample trips
Mùa đông|Winter
Mùa hè|Summer
Theo khu vực|By area
Điểm đến|Destination
Ngày đi|Start date
Ngày về|End date
Số người|Travelers
Ngân sách dự kiến (VND)|Budget (VND)
Sở thích|Interests
Nhịp độ mỗi ngày|Daily pace
Thư thả|Relaxed
Vừa phải|Moderate
Dày đặc|Packed
Tạo lộ trình tự động|Generate itinerary
Đang tạo lộ trình...|Generating...
Bạn sẽ nhận được|What you get
Thời tiết dự kiến|Weather forecast
Xem|View
Xóa|Delete
Xác nhận xóa|Confirm delete
Địa điểm ở Đà Lạt|Places in Da Lat
Tham quan|Sightseeing
Ăn uống|Dining
Lưu trú|Stay
Cà phê|Coffee
Bộ lọc|Filters
Khoảng giá|Price
Miễn phí|Free
Dưới 100k|Under 100k
Trên 100k|Over 100k
Khoảng cách từ trung tâm|Distance from center
Đánh giá|Rating
Xóa bộ lọc|Clear filters
+ Thêm vào Ngày 1|+ Add to Day 1
Xem chi tiết và đánh giá|Details and reviews
Bản đồ & điều hướng|Map & directions
Điểm dừng|Stops
Lân cận|Nearby
Chỉ đường|Directions
Về Timeline|Back to timeline
Ngân sách & chi tiêu|Budget & spending
Ngân sách ban đầu|Initial budget
Chi phí dự kiến|Planned cost
Đã chi thực tế|Actually spent
Còn lại so với ngân sách|Remaining
Theo hạng mục|By category
Hạng mục|Category
Dự kiến|Planned
Thực tế|Actual
Đã dùng|Used
Di chuyển|Transport
Vé tham quan|Tickets
Khác|Other
Thêm khoản chi|Add expense
Số tiền (VND)|Amount (VND)
Người chi|Paid by
Thêm|Add
Chia tiền theo đầu người|Split per person
Thành viên|Member
Đã chi|Paid
Chênh lệch|Balance
Ai trả ai|Who pays whom
Không ai nợ ai.|Nobody owes anything.
Người đi cùng|Companions
✓ Lưu lộ trình|✓ Save trip
Chia sẻ|Share
+ Thêm điểm dừng|+ Add a stop
Chi phí ước tính|Estimated cost
Xem ngân sách chi tiết|View budget details
Kiểm tra lộ trình|Trip check
Sáng|Morning
Trưa|Noon
Chiều|Afternoon
Tối|Evening
`;

export function startI18n(): void {
  if (localStorage.getItem('lang') !== 'en') return;
  document.documentElement.lang = 'en';
  const map = new Map(DICT.trim().split('\n').map((l) => l.split('|') as [string, string]));
  const parts: [RegExp, string][] = [
    [/(\d+) ngày/g, '$1 days'], [/(\d+) người/g, '$1 people'], [/(\d+) đêm/g, '$1 nights'],
    [/(\d+) phút/g, '$1 min'], [/Ngày (\d+)/g, 'Day $1'], [/Bản nháp/g, 'Draft'],
    [/Chi phí dự kiến:/g, 'Planned cost:'], [/Địa điểm yêu thích/g, 'Favorite places'],
  ];
  const tr = (text: string): string => {
    const key = text.replace(/\s+/g, ' ').trim();
    const hit = map.get(key);
    if (hit) return text.replace(text.trim(), () => hit);
    return parts.reduce((s, [re, to]) => s.replace(re, to), text);
  };
  const walk = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      const next = tr(node.nodeValue ?? '');
      if (next !== node.nodeValue) node.nodeValue = next;
      return;
    }
    if (node instanceof HTMLInputElement) {
      const next = tr(node.placeholder);
      if (next !== node.placeholder) node.placeholder = next;
    }
    node.childNodes.forEach(walk);
  };
  new MutationObserver((list) => list.forEach((m) => {
    if (m.type === 'characterData') walk(m.target);
    m.addedNodes.forEach(walk);
  })).observe(document.body, { subtree: true, childList: true, characterData: true });
  walk(document.body);
}

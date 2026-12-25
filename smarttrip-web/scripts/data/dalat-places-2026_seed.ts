// @ts-nocheck
import { Place } from '../../src/app/models/place.model';
/**
 * SmartTrip - dữ liệu địa điểm Đà Lạt (bộ seed tham khảo 2026).
 * Lưu ý:
 * - Tọa độ là điểm ghim tham khảo, cần kiểm tra lại bằng Google Maps/OSM trước khi phát hành.
 * - avgPriceVnd là chi phí tham khảo/người; HOTEL là giá tham khảo/đêm.
 * - openingHours = null nghĩa là chưa xác minh được lịch mở cửa đáng tin cậy.
 * - Thay PLACE_IMAGE bằng URL ảnh đã tải lên Firebase Storage trước khi demo chính thức.
 */
const CITY = 'Đà Lạt, Lâm Đồng';
const CITY_NORMALIZED = 'da lat';
const PLACE_IMAGE = '/assets/images/place-placeholder.webp';

type SeedRow = {
  id: string; name: string; address: string; category: Place['category'];
  lat: number; lng: number; tags: string[]; price: number; priceLevel: number;
  duration: number; indoor: boolean; rating: number; ratingCount: number;
  hours: Place['openingHours'];
};

const daily = (open: string, close: string): Place['openingHours'] => ({
  mon: { open, close }, tue: { open, close }, wed: { open, close },
  thu: { open, close }, fri: { open, close }, sat: { open, close }, sun: { open, close },
});

const rows: SeedRow[] = [
  // ATTRACTION (20)
  { id:'dalat-ho-xuan-huong', name:'Hồ Xuân Hương', address:'Trung tâm thành phố Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9404, lng:108.4426, tags:['THIEN_NHIEN','CHECK_IN','DI_DAO','MIEN_PHI'], price:0, priceLevel:0, duration:60, indoor:false, rating:4.7, ratingCount:0, hours:null },
  { id:'dalat-quang-truong-lam-vien', name:'Quảng trường Lâm Viên', address:'Trần Quốc Toản, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9416, lng:108.4415, tags:['CHECK_IN','KIEN_TRUC','GIAI_TRI','MIEN_PHI'], price:0, priceLevel:0, duration:60, indoor:false, rating:4.0, ratingCount:168, hours:daily('07:00','22:00') },
  { id:'dalat-cho-dem', name:'Chợ Đà Lạt và Chợ đêm', address:'Nguyễn Thị Minh Khai, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9419, lng:108.4383, tags:['MUA_SAM','AM_THUC','CHECK_IN'], price:50000, priceLevel:1, duration:90, indoor:false, rating:4.3, ratingCount:0, hours:null },
  { id:'dalat-ga-da-lat', name:'Ga Đà Lạt', address:'01 Quang Trung, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9460, lng:108.4594, tags:['KIEN_TRUC','LICH_SU','CHECK_IN'], price:50000, priceLevel:1, duration:90, indoor:true, rating:4.2, ratingCount:4817, hours:daily('07:00','17:30') },
  { id:'dalat-vuon-hoa', name:'Vườn hoa thành phố Đà Lạt', address:'02 Trần Nhân Tông, phường Lâm Viên - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9522, lng:108.4454, tags:['HOA','THIEN_NHIEN','CHECK_IN'], price:100000, priceLevel:2, duration:90, indoor:false, rating:3.9, ratingCount:1218, hours:daily('06:30','18:00') },
  { id:'dalat-datanla', name:'Khu du lịch thác Datanla', address:'QL20, đèo Prenn, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9006, lng:108.4417, tags:['THAC_NUOC','MAO_HIEM','THIEN_NHIEN'], price:80000, priceLevel:2, duration:150, indoor:false, rating:4.1, ratingCount:1506, hours:daily('07:30','16:30') },
  { id:'dalat-langbiang', name:'Khu du lịch Langbiang', address:'305 Langbiang, phường Lang Biang - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:12.0397, lng:108.4418, tags:['NUI_RUNG','THIEN_NHIEN','TREKKING','CHECK_IN'], price:50000, priceLevel:2, duration:180, indoor:false, rating:4.1, ratingCount:9071, hours:daily('07:30','17:00') },
  { id:'dalat-thien-vien-truc-lam', name:'Thiền viện Trúc Lâm', address:'Khu du lịch hồ Tuyền Lâm, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9090, lng:108.4420, tags:['TAM_LINH','KIEN_TRUC','THIEN_NHIEN','MIEN_PHI'], price:0, priceLevel:0, duration:75, indoor:false, rating:4.6, ratingCount:4064, hours:daily('07:00','17:00') },
  { id:'dalat-ho-tuyen-lam', name:'Hồ Tuyền Lâm', address:'Khu du lịch hồ Tuyền Lâm, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9058, lng:108.4429, tags:['HO','THIEN_NHIEN','CHEO_THUYEN','CHECK_IN'], price:0, priceLevel:0, duration:90, indoor:false, rating:4.9, ratingCount:123, hours:null },
  { id:'dalat-cap-treo-robin', name:'Khu du lịch cáp treo Đà Lạt', address:'Đồi Robin, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9295, lng:108.4450, tags:['CAP_TREO','CHECK_IN','THIEN_NHIEN'], price:150000, priceLevel:2, duration:90, indoor:false, rating:4.3, ratingCount:77, hours:daily('07:30','16:45') },
  { id:'dalat-thung-lung-tinh-yeu', name:'Thung lũng Tình Yêu', address:'03-05-07 Mai Anh Đào, phường Lâm Viên - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9815, lng:108.4552, tags:['CHECK_IN','HOA','CAP_DOI','THIEN_NHIEN'], price:250000, priceLevel:3, duration:180, indoor:false, rating:3.9, ratingCount:484, hours:daily('07:30','17:00') },
  { id:'dalat-doi-mong-mo', name:'Đồi Mộng Mơ', address:'05 Mai Anh Đào, phường Lâm Viên - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9825, lng:108.4550, tags:['CHECK_IN','THIEN_NHIEN','VAN_HOA'], price:250000, priceLevel:3, duration:120, indoor:false, rating:4.3, ratingCount:3125, hours:daily('07:30','17:30') },
  { id:'dalat-fresh-garden', name:'Fresh Garden Đà Lạt', address:'90B Vạn Thành, phường Cam Ly - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9518, lng:108.4110, tags:['VUON_HOA','CHECK_IN','THIEN_NHIEN'], price:100000, priceLevel:2, duration:120, indoor:false, rating:3.2, ratingCount:6, hours:daily('07:30','17:30') },
  { id:'dalat-bao-tang-lam-dong', name:'Bảo tàng Lâm Đồng', address:'04 Hùng Vương, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9430, lng:108.4630, tags:['BAO_TANG','LICH_SU','VAN_HOA','TRONG_NHA'], price:30000, priceLevel:1, duration:90, indoor:true, rating:4.3, ratingCount:45, hours:daily('07:30','17:00') },
  { id:'dalat-dinh-1', name:'Dinh 1 (King Palace)', address:'01 Trần Quang Diệu, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9528, lng:108.4750, tags:['LICH_SU','KIEN_TRUC','CHECK_IN'], price:90000, priceLevel:2, duration:90, indoor:true, rating:0, ratingCount:0, hours:daily('07:30','17:00') },
  { id:'dalat-dinh-3', name:'Dinh III Bảo Đại', address:'01 Triệu Việt Vương, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9170, lng:108.4350, tags:['LICH_SU','KIEN_TRUC','TRONG_NHA'], price:40000, priceLevel:1, duration:75, indoor:true, rating:0, ratingCount:0, hours:daily('07:00','17:30') },
  { id:'dalat-nha-tho-con-ga', name:'Nhà thờ Chính tòa Đà Lạt (Nhà thờ Con Gà)', address:'15 Trần Phú, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9358, lng:108.4358, tags:['KIEN_TRUC','TAM_LINH','CHECK_IN','MIEN_PHI'], price:0, priceLevel:0, duration:45, indoor:true, rating:0, ratingCount:0, hours:null },
  { id:'dalat-domaine-de-marie', name:'Nhà thờ Domaine de Marie', address:'01 Ngô Quyền, phường Cam Ly - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9510, lng:108.4300, tags:['KIEN_TRUC','TAM_LINH','CHECK_IN','MIEN_PHI'], price:0, priceLevel:0, duration:45, indoor:false, rating:0, ratingCount:0, hours:null },
  { id:'dalat-chua-linh-phuoc', name:'Chùa Linh Phước (Chùa Ve Chai)', address:'120 Tự Phước, phường Xuân Trường - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9290, lng:108.4840, tags:['TAM_LINH','KIEN_TRUC','VAN_HOA','MIEN_PHI'], price:0, priceLevel:0, duration:75, indoor:true, rating:0, ratingCount:0, hours:daily('07:00','17:00') },
  { id:'dalat-delight-park', name:'Delight Park Đà Lạt', address:'113 Hồ Xuân Hương, phường Lâm Viên - Đà Lạt, Lâm Đồng', category:'ATTRACTION', lat:11.9650, lng:108.4620, tags:['GIAI_TRI','CHECK_IN','BUOI_TOI'], price:150000, priceLevel:2, duration:120, indoor:false, rating:4.4, ratingCount:658, hours:daily('09:00','22:00') },

  // RESTAURANT (15)
  { id:'dalat-leguda', name:'Léguda Buffet Rau Đà Lạt', address:'Lầu 1, Khu du lịch cáp treo, Đồi Robin, Đà Lạt, Lâm Đồng', category:'RESTAURANT', lat:11.9298, lng:108.4452, tags:['BUFFET','RAU_DA_LAT','LAU','GIA_DINH'], price:120000, priceLevel:2, duration:90, indoor:true, rating:4.7, ratingCount:5359, hours:daily('10:00','20:00') },
  { id:'dalat-banh-can-nha-chung', name:'Bánh căn Nhà Chung', address:'01 Nhà Chung, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'RESTAURANT', lat:11.9345, lng:108.4348, tags:['DAC_SAN','BANH_CAN','AN_SANG'], price:50000, priceLevel:1, duration:45, indoor:false, rating:3.9, ratingCount:2955, hours:null },
  { id:'dalat-lau-ga-tao-ngo', name:'Lẩu gà lá é Tao Ngộ', address:'10Bis Ba Tháng Tư, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'RESTAURANT', lat:11.9310, lng:108.4450, tags:['DAC_SAN','LAU','GA_LA_E','AN_TOI'], price:180000, priceLevel:2, duration:90, indoor:true, rating:4.0, ratingCount:1057, hours:daily('08:00','22:00') },
  { id:'dalat-nem-nuong-ba-hung', name:'Nem nướng Bà Hùng', address:'D51-D52 Khu quy hoạch Hoàng Văn Thụ, Đà Lạt, Lâm Đồng', category:'RESTAURANT', lat:11.9330, lng:108.4250, tags:['DAC_SAN','NEM_NUONG','AN_TRUA','AN_TOI'], price:60000, priceLevel:1, duration:60, indoor:true, rating:4.0, ratingCount:54, hours:daily('09:00','21:00') },
  { id:'dalat-dalat-pho', name:'Tiệm ăn Đà Lạt Phố', address:'38 Tăng Bạt Hổ, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'RESTAURANT', lat:11.9410, lng:108.4370, tags:['MON_VIET','AN_TRUA','AN_TOI'], price:100000, priceLevel:2, duration:75, indoor:true, rating:4.9, ratingCount:230, hours:daily('09:30','20:45') },
  { id:'dalat-now-bistro', name:'NOW Bistro - Coffee', address:'18 Huỳnh Thúc Kháng, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'RESTAURANT', lat:11.9320, lng:108.4320, tags:['CA_PHE','BISTRO','AN_SANG','TRONG_NHA'], price:120000, priceLevel:2, duration:75, indoor:true, rating:4.8, ratingCount:34, hours:daily('07:00','21:00') },
  { id:'dalat-huong-que-quan', name:'Hương Quê Quán', address:'Hẻm 27 Hai Bà Trưng, phường Cam Ly - Đà Lạt, Lâm Đồng', category:'RESTAURANT', lat:11.9430, lng:108.4300, tags:['DAC_SAN','GA_NUONG','COM_LAM','GIA_DINH'], price:150000, priceLevel:2, duration:90, indoor:true, rating:4.2, ratingCount:1230, hours:daily('10:00','22:00') },
  { id:'dalat-moon-dining', name:'Moon Dining', address:'01 Hà Huy Tập, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'RESTAURANT', lat:11.9330, lng:108.4300, tags:['AU','BISTRO','AN_TOI','CAP_DOI'], price:300000, priceLevel:3, duration:120, indoor:true, rating:4.9, ratingCount:1711, hours:null },
  { id:'dalat-tui-mo-to', name:'Túi Mơ To Garden Restaurant', address:'Hẻm 31 Sào Nam, phường Xuân Trường - Đà Lạt, Lâm Đồng', category:'RESTAURANT', lat:11.9560, lng:108.4700, tags:['VUON','CHECK_IN','BBQ','AN_TOI'], price:180000, priceLevel:2, duration:90, indoor:false, rating:4.7, ratingCount:2700, hours:null },
  { id:'dalat-nam-nuong', name:'Nậm Nướng Đà Lạt', address:'07 Hoàng Diệu, phường Cam Ly - Đà Lạt, Lâm Đồng', category:'RESTAURANT', lat:11.9380, lng:108.4260, tags:['NUONG','BBQ','AN_TOI','NHOM_BAN'], price:180000, priceLevel:2, duration:90, indoor:true, rating:4.9, ratingCount:11669, hours:null },
  { id:'dalat-manwah', name:'Manwah Đà Lạt', address:'03 Nguyễn Chí Thanh, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'RESTAURANT', lat:11.9410, lng:108.4350, tags:['BUFFET','LAU','AN_TOI','GIA_DINH'], price:350000, priceLevel:3, duration:120, indoor:true, rating:4.8, ratingCount:1809, hours:null },
  { id:'dalat-moto-laurie', name:'Moto Laurie Cafe & Bistro', address:'08 Ngô Thì Sỹ, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'RESTAURANT', lat:11.9290, lng:108.4300, tags:['CA_PHE','BISTRO','PIZZA','AN_SANG'], price:180000, priceLevel:2, duration:90, indoor:true, rating:4.8, ratingCount:1724, hours:null },
  { id:'dalat-shree-ganesha', name:'Shree Ganesha Indian Restaurant', address:'07 Thủ Khoa Huân, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'RESTAURANT', lat:11.9380, lng:108.4360, tags:['AN_DO','CHAY_CO_THE','AN_TOI'], price:180000, priceLevel:2, duration:90, indoor:true, rating:4.8, ratingCount:1699, hours:null },
  { id:'dalat-trang-cookery', name:"Trang's Cookery Restaurant", address:'Đà Lạt, Lâm Đồng (cần xác minh số nhà/chi nhánh)', category:'RESTAURANT', lat:11.9400, lng:108.4380, tags:['MON_VIET','AN_TRUA','AN_TOI'], price:150000, priceLevel:2, duration:75, indoor:true, rating:4.8, ratingCount:1400, hours:null },
  { id:'dalat-fungi-chingu', name:'Fungi Chingu Đà Lạt', address:'Khu trung tâm Đà Lạt, Lâm Đồng (cần xác minh chi nhánh)', category:'RESTAURANT', lat:11.9410, lng:108.4370, tags:['HAN_QUOC','NUONG','AN_TOI','NHOM_BAN'], price:200000, priceLevel:2, duration:90, indoor:true, rating:0, ratingCount:0, hours:null },

  // HOTEL (5) - giá tham khảo/đêm, phải kiểm tra theo ngày đặt phòng
  { id:'dalat-grand-mercure', name:'Grand Mercure Dalat Resort', address:'03 Nguyễn Du, phường Lâm Viên - Đà Lạt, Lâm Đồng', category:'HOTEL', lat:11.9520, lng:108.4600, tags:['RESORT','CAO_CAP','NGHI_DUONG'], price:2500000, priceLevel:4, duration:720, indoor:true, rating:4.9, ratingCount:630, hours:null },
  { id:'dalat-dalat-wonder', name:'Dalat Wonder Resort', address:'19 Hoa Hồng, Khu du lịch hồ Tuyền Lâm, Đà Lạt, Lâm Đồng', category:'HOTEL', lat:11.8960, lng:108.4210, tags:['RESORT','HO_TUYEN_LAM','NGHI_DUONG'], price:1800000, priceLevel:4, duration:720, indoor:true, rating:4.4, ratingCount:192, hours:null },
  { id:'dalat-terracotta', name:'Terracotta Hotel & Resort Dalat', address:'Phân khu chức năng 7.9, Khu du lịch hồ Tuyền Lâm, Đà Lạt, Lâm Đồng', category:'HOTEL', lat:11.8930, lng:108.4330, tags:['RESORT','HO_TUYEN_LAM','GIA_DINH'], price:2000000, priceLevel:4, duration:720, indoor:true, rating:3.7, ratingCount:356, hours:null },
  { id:'dalat-merperle', name:'MerPerle Dalat Hotel', address:'Hùng Vương, phường Xuân Hương - Đà Lạt, Lâm Đồng', category:'HOTEL', lat:11.9440, lng:108.4630, tags:['HOTEL','TRUNG_TAM','CAO_CAP'], price:2200000, priceLevel:4, duration:720, indoor:true, rating:5.0, ratingCount:2, hours:null },
  { id:'dalat-archy-stayin', name:'Archy Stayin Nam Hồ Đà Lạt', address:'89 Nam Hồ, phường Xuân Trường - Đà Lạt, Lâm Đồng', category:'HOTEL', lat:11.9700, lng:108.4800, tags:['HOMESTAY','YEN_TINH','NHOM_BAN'], price:800000, priceLevel:2, duration:720, indoor:true, rating:5.0, ratingCount:638, hours:null },
];

export const DALAT_PLACES_2026: Place[] = rows.map((row) => ({
  placeId: row.id,
  name: row.name,
  nameNormalized: row.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(),
  city: CITY,
  cityNormalized: CITY_NORMALIZED,
  category: row.category,
  tags: row.tags,
  location: new GeoPoint(row.lat, row.lng),
  address: row.address,
  images: [PLACE_IMAGE],
  avgPriceVnd: row.price,
  priceLevel: row.priceLevel,
  durationMinutes: row.duration,
  openingHours: row.hours,
  isIndoor: row.indoor,
  ratingAvg: row.rating,
  ratingCount: row.ratingCount,
  status: 'ACTIVE',
}));

// Có thể dùng DALAT_PLACES_2026 trong script seed Firestore:
// for (const place of DALAT_PLACES_2026) {
//   await setDoc(doc(db, 'places', place.placeId), place);
// }

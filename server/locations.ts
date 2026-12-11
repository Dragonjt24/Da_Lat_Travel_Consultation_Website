import crypto from 'node:crypto';
import { getSupplierById } from './auth.ts';

export interface CategoryRecord {
  id: string;
  name: string;
  description: string;
}

export interface ReviewRecord {
  id: string;
  tourist_id: string;
  tourist_name: string;
  location_id: string;
  location_name: string;
  rating: number;
  comment: string;
  status: 'VISIBLE' | 'HIDDEN' | 'REPORTED';
  is_sample: boolean;
  created_at: string;
}

export interface ProviderServiceRecord {
  id: string;
  supplier_id: string;
  location_id: string | null;
  name: string;
  description: string | null;
  price: number;
  unit: string;
  is_active: boolean;
  created_at: string;
}

export interface LocationRecord {
  id: string;
  supplier_id: string;
  name: string;
  short_description: string;
  address: string;
  district: string;
  description: string;
  price_min: number;
  price_max: number;
  latitude: number;
  longitude: number;
  opening_time: string;
  closing_time: string;
  phone: string;
  website_url?: string;
  image_url: string;
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'HIDDEN';
  is_featured: boolean;
  is_sample: boolean;
  category_ids: string[];
  tags: string[];
  created_at: string;
  updated_at: string;
}

export const CATEGORIES: CategoryRecord[] = [
  { id: 'c1000000-0000-4000-8000-000000000001', name: 'Thiên nhiên & Ngắm cảnh', description: 'Hồ, đồi thông, thác nước, điểm săn mây' },
  { id: 'c1000000-0000-4000-8000-000000000002', name: 'Cà phê & Check-in', description: 'Quán cà phê view đồi, vườn hoa, không gian nghệ thuật' },
  { id: 'c1000000-0000-4000-8000-000000000003', name: 'Ẩm thực địa phương', description: 'Đặc sản Đà Lạt, chợ đêm, quán ăn bản địa' },
  { id: 'c1000000-0000-4000-8000-000000000004', name: 'Văn hóa & Tâm linh', description: 'Thiền viện, dinh thự, kiến trúc lịch sử' },
  { id: 'c1000000-0000-4000-8000-000000000005', name: 'Trải nghiệm & Phiêu lưu', description: 'Xe trượt ống, chèo SUP, trekking' },
];

const SUPPLIER_1 = '11111111-1111-4111-8111-111111111111';
const SUPPLIER_2 = '22222222-2222-4222-8222-222222222222';
const nowIso = '2026-12-01T08:00:00.000Z';

export const SEEDED_LOCATIONS: LocationRecord[] = [
  {
    id: 'a1b2c3d4-1001-4000-8000-000000000001',
    supplier_id: SUPPLIER_1,
    name: 'Hồ Xuân Hương',
    short_description: 'Trái tim xanh giữa trung tâm Đà Lạt, lý tưởng dạo bộ buổi sáng và ngắm hoàng hôn.',
    address: 'Phường 1, Thành phố Đà Lạt, Lâm Đồng',
    district: 'Phường 1',
    description: '[Dữ liệu mẫu] Hồ nước nhân tạo nổi tiếng nằm ngay trung tâm thành phố Đà Lạt, bao quanh bởi rừng thông và công viên hoa.',
    price_min: 0,
    price_max: 60000,
    latitude: 11.940419,
    longitude: 108.442254,
    opening_time: '00:00',
    closing_time: '23:59',
    phone: '02633822342',
    image_url: '/images/dalat-hero.jpg',
    status: 'ACTIVE',
    is_featured: true,
    is_sample: true,
    category_ids: [CATEGORIES[0].id],
    tags: ['thiên nhiên', 'ngắm cảnh', 'dạo bộ', 'hồ'],
    created_at: nowIso,
    updated_at: nowIso,
  },
  {
    id: 'a1b2c3d4-1002-4000-8000-000000000002',
    supplier_id: SUPPLIER_1,
    name: 'Thung Lũng Tình Yêu',
    short_description: 'Khu du lịch sinh thái lãng mạn với đồi thông, vườn hoa và hồ Đa Thiện.',
    address: 'Số 7 Đường Mai Anh Đào, Phường 8, Đà Lạt',
    district: 'Phường 8',
    description: '[Dữ liệu mẫu] Quần thể cảnh quan đồi thông và hồ nước nằm cách trung tâm Đà Lạt khoảng 5km về phía Bắc.',
    price_min: 250000,
    price_max: 350000,
    latitude: 11.977615,
    longitude: 108.448832,
    opening_time: '07:00',
    closing_time: '17:00',
    phone: '02633821448',
    image_url: '/images/dalat-hero.jpg',
    status: 'ACTIVE',
    is_featured: true,
    is_sample: true,
    category_ids: [CATEGORIES[0].id, CATEGORIES[4].id],
    tags: ['thiên nhiên', 'ngắm cảnh', 'check-in', 'gia đình'],
    created_at: nowIso,
    updated_at: nowIso,
  },
  {
    id: 'a1b2c3d4-1003-4000-8000-000000000003',
    supplier_id: SUPPLIER_2,
    name: 'Tiệm Cà Phê Túi Mơ To',
    short_description: 'Quán cà phê vườn cúc họa mi nhìn ra thung lũng đèn lồng.',
    address: 'Hẻm 31 Sào Nam, Phường 11, Đà Lạt',
    district: 'Phường 11',
    description: '[Dữ liệu mẫu] Không gian nhà kính ấm áp, thưởng thức cà phê rang xay giữa vườn cúc họa mi và tầm nhìn đồi núi.',
    price_min: 55000,
    price_max: 110000,
    latitude: 11.956201,
    longitude: 108.477412,
    opening_time: '07:45',
    closing_time: '21:45',
    phone: '0938622234',
    image_url: '/images/dalat-garden-cafe.jpg',
    status: 'ACTIVE',
    is_featured: true,
    is_sample: true,
    category_ids: [CATEGORIES[1].id],
    tags: ['cà phê', 'ngắm cảnh', 'check-in', 'chill'],
    created_at: nowIso,
    updated_at: nowIso,
  },
  {
    id: 'a1b2c3d4-1004-4000-8000-000000000004',
    supplier_id: SUPPLIER_1,
    name: 'Đồi Chè Cầu Đất',
    short_description: 'Đồi chè xanh trải dài kết hợp săn mây bình minh và cánh đồng điện gió.',
    address: 'Thôn Trường Thọ, Xã Trạm Hành, Đà Lạt',
    district: 'Xã Trạm Hành',
    description: '[Dữ liệu mẫu] Vùng nguyên liệu trà lâu đời ở độ cao 1.650m, điểm đón bình minh và săn mây lý tưởng.',
    price_min: 0,
    price_max: 120000,
    latitude: 11.832145,
    longitude: 108.567891,
    opening_time: '05:00',
    closing_time: '17:30',
    phone: '02633989668',
    image_url: '/images/dalat-tea-hills.jpg',
    status: 'ACTIVE',
    is_featured: true,
    is_sample: true,
    category_ids: [CATEGORIES[0].id, CATEGORIES[1].id],
    tags: ['thiên nhiên', 'săn mây', 'ngắm cảnh', 'cà phê'],
    created_at: nowIso,
    updated_at: nowIso,
  },
  {
    id: 'a1b2c3d4-1006-4000-8000-000000000006',
    supplier_id: SUPPLIER_1,
    name: 'Thiền Viện Trúc Lâm & Hồ Tuyền Lâm',
    short_description: 'Không gian thanh tịnh trên núi Phượng Hoàng hướng mặt hồ Tuyền Lâm.',
    address: 'Đường Trúc Lâm Yên Tử, Phường 3, Đà Lạt',
    district: 'Phường 3',
    description: '[Dữ liệu mẫu] Thiền viện lớn nằm giữa rừng thông bên hồ Tuyền Lâm, kết hợp tham quan cáp treo và chèo thuyền.',
    price_min: 0,
    price_max: 100000,
    latitude: 11.903351,
    longitude: 108.435284,
    opening_time: '05:00',
    closing_time: '21:00',
    phone: '02633827565',
    image_url: '/images/dalat-hero.jpg',
    status: 'ACTIVE',
    is_featured: true,
    is_sample: true,
    category_ids: [CATEGORIES[3].id, CATEGORIES[0].id],
    tags: ['thiên nhiên', 'tâm linh', 'ngắm cảnh', 'yên bình'],
    created_at: nowIso,
    updated_at: nowIso,
  },
  {
    id: 'a1b2c3d4-1007-4000-8000-000000000007',
    supplier_id: SUPPLIER_2,
    name: 'Chợ Đêm Đà Lạt',
    short_description: 'Thiên đường ẩm thực đường phố với bánh tráng nướng, sữa đậu nành nóng.',
    address: 'Đường Nguyễn Thị Minh Khai, Phường 1, Đà Lạt',
    district: 'Phường 1',
    description: '[Dữ liệu mẫu] Điểm hẹn ẩm thực và mua sắm đặc sản về đêm sôi động nhất trung tâm thành phố.',
    price_min: 30000,
    price_max: 200000,
    latitude: 11.942841,
    longitude: 108.436998,
    opening_time: '17:00',
    closing_time: '23:30',
    phone: '02633822100',
    image_url: '/images/dalat-garden-cafe.jpg',
    status: 'ACTIVE',
    is_featured: false,
    is_sample: true,
    category_ids: [CATEGORIES[2].id],
    tags: ['ẩm thực', 'mua sắm', 'về đêm', 'đường phố'],
    created_at: nowIso,
    updated_at: nowIso,
  },
  {
    id: 'a1b2c3d4-1009-4000-8000-000000000009',
    supplier_id: SUPPLIER_1,
    name: 'Thác Datanla',
    short_description: 'Thác nước giữa rừng thông với hệ thống xe trượt ống xuyên rừng.',
    address: 'Quốc lộ 20, Đèo Prenn, Phường 3, Đà Lạt',
    district: 'Phường 3',
    description: '[Dữ liệu mẫu] Điểm du lịch trải nghiệm với thác nước nhiều tầng, máng trượt xuyên rừng và hoạt động leo thác.',
    price_min: 80000,
    price_max: 250000,
    latitude: 11.901674,
    longitude: 108.449439,
    opening_time: '07:30',
    closing_time: '17:00',
    phone: '02633823238',
    image_url: '/images/dalat-waterfall.jpg',
    status: 'ACTIVE',
    is_featured: true,
    is_sample: true,
    category_ids: [CATEGORIES[4].id, CATEGORIES[0].id],
    tags: ['thiên nhiên', 'trải nghiệm', 'thác nước', 'mạo hiểm'],
    created_at: nowIso,
    updated_at: nowIso,
  },
];

export const REVIEWS_STORE: ReviewRecord[] = SEEDED_LOCATIONS.map((loc, idx) => ({
  id: `r1000000-0000-4000-8000-00000000000${idx + 1}`,
  tourist_id: '00000000-0000-4000-8000-000000000099',
  tourist_name: '[Du khách mẫu] Minh Anh',
  location_id: loc.id,
  location_name: loc.name,
  rating: 5,
  comment: `[Đánh giá mẫu thử nghiệm] ${loc.short_description}`,
  status: 'VISIBLE',
  is_sample: true,
  created_at: nowIso,
}));

export const SERVICES_STORE: ProviderServiceRecord[] = SEEDED_LOCATIONS.map((loc, idx) => ({
  id: `s1000000-0000-4000-8000-00000000000${idx + 1}`,
  supplier_id: loc.supplier_id,
  location_id: loc.id,
  name: `Gói tham quan tiêu chuẩn - ${loc.name}`,
  description: '[Dịch vụ mẫu] Vé vào cổng / trải nghiệm cơ bản.',
  price: loc.price_min,
  unit: 'người',
  is_active: true,
  created_at: nowIso,
}));

export const BOOKMARKS_STORE = new Map<string, Set<string>>();
export const PREFERENCES_STORE = new Map<string, Record<string, unknown>>();
export const PLANS_STORE = new Map<string, Array<Record<string, unknown>>>();
export const AUDIT_LOGS_STORE: Array<Record<string, unknown>> = [];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function serializeLocation(loc: LocationRecord) {
  const visibleRevs = REVIEWS_STORE.filter((r) => r.location_id === loc.id && r.status === 'VISIBLE');
  const avg = visibleRevs.length
    ? Math.round((visibleRevs.reduce((acc, r) => acc + r.rating, 0) / visibleRevs.length) * 100) / 100
    : 0;
  return {
    id: loc.id,
    supplier_id: loc.supplier_id,
    name: loc.name,
    short_description: loc.short_description,
    address: loc.address,
    district: loc.district,
    description: loc.description,
    price_min: loc.price_min,
    price_max: loc.price_max,
    latitude: loc.latitude,
    longitude: loc.longitude,
    opening_time: loc.opening_time,
    closing_time: loc.closing_time,
    phone: loc.phone,
    website_url: loc.website_url ?? null,
    status: loc.status,
    is_featured: loc.is_featured,
    is_sample: loc.is_sample,
    image_url: loc.image_url,
    avg_rating: avg,
    review_count: visibleRevs.length,
    categories: CATEGORIES.filter((c) => loc.category_ids.includes(c.id)),
    created_at: loc.created_at,
    updated_at: loc.updated_at,
  };
}

export interface LocationFilterParams {
  search?: string;
  type_id?: string;
  district?: string;
  supplier_id?: string;
  min_price?: number;
  max_price?: number;
  featured_only?: boolean;
  limit?: number;
  offset?: number;
  sort?: string;
}

export function listPublicLocations(filters: LocationFilterParams) {
  let results = SEEDED_LOCATIONS.filter((loc) => loc.status === 'ACTIVE');

  if (filters.search) {
    const q = filters.search.trim().toLowerCase();
    if (q) {
      results = results.filter(
        (loc) =>
          loc.name.toLowerCase().includes(q) ||
          loc.address.toLowerCase().includes(q) ||
          loc.description.toLowerCase().includes(q) ||
          loc.tags.some((t) => t.toLowerCase().includes(q)),
      );
    }
  }
  if (filters.type_id) {
    results = results.filter((loc) => loc.category_ids.includes(filters.type_id!));
  }
  if (filters.district) {
    results = results.filter((loc) => loc.district === filters.district);
  }
  if (filters.supplier_id) {
    results = results.filter((loc) => loc.supplier_id === filters.supplier_id);
  }
  if (filters.featured_only) {
    results = results.filter((loc) => loc.is_featured);
  }
  if (filters.min_price !== undefined) {
    results = results.filter((loc) => (loc.price_max ?? loc.price_min) >= filters.min_price!);
  }
  if (filters.max_price !== undefined) {
    results = results.filter((loc) => loc.price_min <= filters.max_price!);
  }

  const serialized = results.map(serializeLocation);
  const sort = filters.sort ?? 'name';
  serialized.sort((a, b) => {
    switch (sort) {
      case '-name':
        return b.name.localeCompare(a.name, 'vi');
      case 'price_min':
        return (a.price_min ?? 0) - (b.price_min ?? 0);
      case '-price_min':
        return (b.price_min ?? 0) - (a.price_min ?? 0);
      case 'rating':
        return b.avg_rating - a.avg_rating || b.review_count - a.review_count;
      default:
        return a.name.localeCompare(b.name, 'vi');
    }
  });

  const offset = filters.offset ?? 0;
  const end = filters.limit !== undefined ? offset + filters.limit : undefined;
  return serialized.slice(offset, end);
}

export function getPublicLocationDetail(id: string, accountId?: string | null) {
  const loc = SEEDED_LOCATIONS.find((l) => l.id === id && l.status === 'ACTIVE');
  if (!loc) return undefined;
  const base = serializeLocation(loc);
  const savedSet = accountId ? BOOKMARKS_STORE.get(accountId) : undefined;
  const supplier = getSupplierById(loc.supplier_id);
  return {
    ...base,
    images: [
      {
        id: crypto.randomUUID(),
        location_id: loc.id,
        image_url: loc.image_url,
        alt_text: loc.name,
        is_primary: true,
        is_ai_generated: false,
        display_order: 0,
        created_at: loc.created_at,
      },
    ],
    services: SERVICES_STORE.filter((s) => s.location_id === loc.id && s.is_active),
    reviews: REVIEWS_STORE.filter((r) => r.location_id === loc.id && r.status === 'VISIBLE'),
    is_bookmarked: Boolean(savedSet?.has(loc.id)),
    supplier_name: supplier?.name ?? null,
  };
}

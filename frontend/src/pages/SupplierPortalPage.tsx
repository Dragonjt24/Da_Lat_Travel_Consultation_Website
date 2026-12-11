import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Flag,
  Heart,
  ImagePlus,
  LayoutDashboard,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Tag,
  Trash2,
} from 'lucide-react';
import { TableSkeleton } from '../components/ui/Skeletons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { locationsApi, supplierApi } from '../services/dalatApi';
import type {
  Category,
  Location,
  ProviderServiceItem,
  ReviewItem,
  SupplierOverview,
  SupplierProfile,
} from '../types/api';
import {
  formatDateVi,
  formatPriceRange,
  formatTimeShort,
  formatVnd,
} from '../utils/formatters';

type SupplierTab = 'overview' | 'locations' | 'services' | 'reviews' | 'profile';

const STATUS_BADGES: Record<string, { label: string; className: string }> = {
  ACTIVE: { label: 'Đang hiển thị', className: 'bg-[#DDEBE3] text-[#1F4D3A]' },
  PENDING: { label: 'Chờ Admin duyệt', className: 'bg-[#D6A85B]/25 text-[#6E4F12]' },
  HIDDEN: { label: 'Đã ẩn', className: 'bg-[#26352D]/10 text-[#53645B]' },
  INACTIVE: { label: 'Tạm ngưng', className: 'bg-red-100 text-red-700' },
};

function toTimeInput(value?: string | null, fallback = '07:30') {
  if (!value) return fallback;
  return value.slice(0, 5);
}

export default function SupplierPortalPage() {
  const { isAuthenticated, hasRole } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<SupplierTab>('overview');
  const [overview, setOverview] = useState<SupplierOverview | null>(null);
  const [profile, setProfile] = useState<SupplierProfile | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<ProviderServiceItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Location create / edit form state
  const [editingLocId, setEditingLocId] = useState<string | null>(null);
  const [locName, setLocName] = useState('');
  const [locAddress, setLocAddress] = useState('');
  const [locDistrict, setLocDistrict] = useState('Phường 1');
  const [locShortDesc, setLocShortDesc] = useState('');
  const [locDescription, setLocDescription] = useState('');
  const [locPriceMin, setLocPriceMin] = useState(0);
  const [locPriceMax, setLocPriceMax] = useState(150000);
  const [locOpen, setLocOpen] = useState('07:30');
  const [locClose, setLocClose] = useState('21:00');
  const [locPhone, setLocPhone] = useState('');
  const [locWebsite, setLocWebsite] = useState('');
  const [selectedCatIds, setSelectedCatIds] = useState<string[]>([]);
  const [savingLoc, setSavingLoc] = useState(false);

  // Location list filters & inline delete confirmation
  const [locSearch, setLocSearch] = useState('');
  const [locStatusFilter, setLocStatusFilter] = useState<'ALL' | 'ACTIVE' | 'PENDING' | 'HIDDEN'>('ALL');
  const [confirmDeleteLocId, setConfirmDeleteLocId] = useState<string | null>(null);

  // Service create / edit form state
  const [editingSvcId, setEditingSvcId] = useState<string | null>(null);
  const [svcName, setSvcName] = useState('');
  const [svcLocationId, setSvcLocationId] = useState('');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcPrice, setSvcPrice] = useState(100000);
  const [svcUnit, setSvcUnit] = useState('người');
  const [svcActive, setSvcActive] = useState(true);
  const [svcFilterLocId, setSvcFilterLocId] = useState('ALL');
  const [savingSvc, setSavingSvc] = useState(false);

  // Reviews filters
  const [revFilterLocId, setRevFilterLocId] = useState('ALL');
  const [revFilterRating, setRevFilterRating] = useState<'ALL' | '5' | '4' | '3' | 'LOW'>('ALL');

  // Supplier profile edit
  const [bizName, setBizName] = useState('');
  const [bizContactEmail, setBizContactEmail] = useState('');
  const [bizPhone, setBizPhone] = useState('');
  const [bizWebsite, setBizWebsite] = useState('');
  const [bizDesc, setBizDesc] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const loadData = useCallback(async () => {
    if (!isAuthenticated || (!hasRole('SUPPLIER') && !hasRole('ADMIN'))) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [ovData, meData, locList, catList, svcList, revList] = await Promise.all([
        supplierApi.overview().catch(() => null),
        supplierApi.me().catch(() => null),
        supplierApi.locations(),
        locationsApi.categories(),
        supplierApi.services(),
        supplierApi.reviews(),
      ]);
      setOverview(ovData);
      setProfile(meData);
      if (meData) {
        setBizName(meData.name);
        setBizContactEmail(meData.contact_email ?? '');
        setBizPhone(meData.phone ?? '');
        setBizWebsite(meData.website_url ?? '');
        setBizDesc(meData.description ?? '');
      }
      setLocations(locList);
      setCategories(catList);
      setServices(svcList);
      setReviews(revList);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tải dữ liệu nhà cung cấp', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, hasRole, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const refreshOverview = useCallback(async () => {
    try {
      const ov = await supplierApi.overview();
      setOverview(ov);
    } catch {
      // Optional refresh
    }
  }, []);

  const locationMap = useMemo(() => {
    const map = new Map<string, Location>();
    for (const loc of locations) map.set(loc.id, loc);
    return map;
  }, [locations]);

  const filteredLocations = useMemo(() => {
    const q = locSearch.trim().toLowerCase();
    return locations.filter((loc) => {
      if (locStatusFilter !== 'ALL' && loc.status !== locStatusFilter) return false;
      if (!q) return true;
      return (
        loc.name.toLowerCase().includes(q) ||
        loc.address.toLowerCase().includes(q) ||
        (loc.district ?? '').toLowerCase().includes(q)
      );
    });
  }, [locations, locSearch, locStatusFilter]);

  const filteredServices = useMemo(() => {
    if (svcFilterLocId === 'ALL') return services;
    if (svcFilterLocId === 'GENERAL') return services.filter((s) => !s.location_id);
    return services.filter((s) => s.location_id === svcFilterLocId);
  }, [services, svcFilterLocId]);

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (revFilterLocId !== 'ALL' && r.location_id !== revFilterLocId) return false;
      if (revFilterRating === '5' && r.rating !== 5) return false;
      if (revFilterRating === '4' && r.rating !== 4) return false;
      if (revFilterRating === '3' && r.rating !== 3) return false;
      if (revFilterRating === 'LOW' && r.rating > 2) return false;
      return true;
    });
  }, [reviews, revFilterLocId, revFilterRating]);

  if (!isAuthenticated || (!hasRole('SUPPLIER') && !hasRole('ADMIN'))) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-[#26352D]">
          Kênh Nhà cung cấp dịch vụ
        </h1>
        <p className="mt-3 text-sm text-[#53645B]">
          Khu vực này dành cho đối tác Nhà cung cấp đã đăng ký.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/auth/register-supplier"
            className="rounded-xl bg-[#1F4D3A] px-5 py-2.5 text-sm font-semibold text-[#F8F5EF]"
          >
            Đăng ký đối tác
          </Link>
          <Link
            to="/auth/login"
            className="rounded-xl border border-[#1F4D3A]/20 bg-white px-5 py-2.5 text-sm font-semibold text-[#1F4D3A]"
          >
            Đăng nhập
          </Link>
        </div>
      </div>
    );
  }

  const resetLocationForm = () => {
    setEditingLocId(null);
    setLocName('');
    setLocAddress('');
    setLocDistrict('Phường 1');
    setLocShortDesc('');
    setLocDescription('');
    setLocPriceMin(0);
    setLocPriceMax(150000);
    setLocOpen('07:30');
    setLocClose('21:00');
    setLocPhone('');
    setLocWebsite('');
    setSelectedCatIds([]);
  };

  const startEditLocation = (loc: Location) => {
    setEditingLocId(loc.id);
    setLocName(loc.name);
    setLocAddress(loc.address);
    setLocDistrict(loc.district ?? 'Phường 1');
    setLocShortDesc(loc.short_description ?? '');
    setLocDescription(loc.description ?? '');
    setLocPriceMin(Number(loc.price_min ?? 0));
    setLocPriceMax(Number(loc.price_max ?? 0));
    setLocOpen(toTimeInput(loc.opening_time, '07:30'));
    setLocClose(toTimeInput(loc.closing_time, '21:00'));
    setLocPhone(loc.phone ?? '');
    setLocWebsite(loc.website_url ?? '');
    setSelectedCatIds(loc.categories.map((c) => c.id));
    setTab('locations');
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locPriceMax < locPriceMin) {
      showToast('Giá tối đa phải lớn hơn hoặc bằng giá tối thiểu', 'error');
      return;
    }
    setSavingLoc(true);
    const payload = {
      name: locName.trim(),
      address: locAddress.trim(),
      district: locDistrict.trim() || null,
      short_description: locShortDesc.trim() || null,
      description: locDescription.trim() || locShortDesc.trim() || null,
      price_min: locPriceMin,
      price_max: locPriceMax,
      opening_time: `${locOpen}:00`,
      closing_time: `${locClose}:00`,
      phone: locPhone.trim() || null,
      website_url: locWebsite.trim() || null,
      category_ids: selectedCatIds,
    };
    try {
      if (editingLocId) {
        const updated = await locationsApi.update(editingLocId, payload);
        setLocations((prev) => prev.map((l) => (l.id === editingLocId ? updated : l)));
        showToast('Đã cập nhật thông tin địa điểm', 'success');
        resetLocationForm();
      } else {
        const created = await locationsApi.create(payload);
        setLocations((prev) => [created, ...prev]);
        showToast('Đã gửi địa điểm mới (đang chờ Admin phê duyệt)', 'success');
        resetLocationForm();
      }
      await refreshOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu địa điểm', 'error');
    } finally {
      setSavingLoc(false);
    }
  };

  const handleUploadImage = async (locationId: string, file: File | undefined) => {
    if (!file) return;
    try {
      const img = await locationsApi.uploadImage(locationId, file, undefined, true);
      setLocations((prev) =>
        prev.map((loc) => (loc.id === locationId ? { ...loc, image_url: img.image_url } : loc)),
      );
      showToast('Đã tải ảnh đại diện lên thành công', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Tải ảnh thất bại', 'error');
    }
  };

  const handleHideLocation = async (locationId: string) => {
    try {
      await locationsApi.hide(locationId);
      setLocations((prev) =>
        prev.map((loc) => (loc.id === locationId ? { ...loc, status: 'HIDDEN' } : loc)),
      );
      showToast('Đã ẩn địa điểm khỏi công khai', 'info');
      await refreshOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể ẩn địa điểm', 'error');
    }
  };

  const handleRestoreLocation = async (locationId: string) => {
    try {
      const restored = await locationsApi.restore(locationId);
      setLocations((prev) => prev.map((loc) => (loc.id === locationId ? restored : loc)));
      showToast('Đã mở lại và gửi duyệt địa điểm', 'success');
      await refreshOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể khôi phục địa điểm', 'error');
    }
  };

  const handlePermanentDeleteLocation = async (locationId: string) => {
    try {
      await locationsApi.removePermanently(locationId);
      setLocations((prev) => prev.filter((loc) => loc.id !== locationId));
      setServices((prev) => prev.filter((svc) => svc.location_id !== locationId));
      setReviews((prev) => prev.filter((rev) => rev.location_id !== locationId));
      if (editingLocId === locationId) resetLocationForm();
      setConfirmDeleteLocId(null);
      showToast('Đã xóa địa điểm khỏi hệ thống', 'info');
      await refreshOverview();
    } catch (err) {
      setConfirmDeleteLocId(null);
      showToast(err instanceof Error ? err.message : 'Không thể xóa địa điểm', 'error');
    }
  };

  const resetServiceForm = () => {
    setEditingSvcId(null);
    setSvcName('');
    setSvcLocationId('');
    setSvcDesc('');
    setSvcPrice(100000);
    setSvcUnit('người');
    setSvcActive(true);
  };

  const startEditService = (svc: ProviderServiceItem) => {
    setEditingSvcId(svc.id);
    setSvcName(svc.name);
    setSvcLocationId(svc.location_id ?? '');
    setSvcDesc(svc.description ?? '');
    setSvcPrice(Number(svc.price ?? 0));
    setSvcUnit(svc.unit || 'người');
    setSvcActive(svc.is_active);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSvc(true);
    const payload = {
      name: svcName.trim(),
      location_id: svcLocationId || null,
      description: svcDesc.trim() || null,
      price: svcPrice,
      unit: svcUnit.trim() || 'người',
      is_active: svcActive,
    };
    try {
      if (editingSvcId) {
        const updated = await supplierApi.updateService(editingSvcId, payload);
        setServices((prev) => prev.map((s) => (s.id === editingSvcId ? updated : s)));
        showToast('Đã cập nhật dịch vụ', 'success');
        resetServiceForm();
      } else {
        const created = await supplierApi.createService(payload);
        setServices((prev) => [created, ...prev]);
        showToast('Đã thêm dịch vụ mới', 'success');
        resetServiceForm();
      }
      await refreshOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu dịch vụ', 'error');
    } finally {
      setSavingSvc(false);
    }
  };

  const handleToggleServiceActive = async (svc: ProviderServiceItem) => {
    try {
      const updated = await supplierApi.updateService(svc.id, { is_active: !svc.is_active });
      setServices((prev) => prev.map((s) => (s.id === svc.id ? updated : s)));
      showToast(updated.is_active ? 'Đã mở bán dịch vụ' : 'Đã tạm ngưng dịch vụ', 'info');
      await refreshOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể đổi trạng thái dịch vụ', 'error');
    }
  };

  const handleDeleteService = async (serviceId: string) => {
    try {
      await supplierApi.deleteService(serviceId);
      setServices((prev) => prev.filter((s) => s.id !== serviceId));
      if (editingSvcId === serviceId) resetServiceForm();
      showToast('Đã xóa dịch vụ', 'info');
      await refreshOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa dịch vụ', 'error');
    }
  };

  const handleReportReview = async (reviewId: string) => {
    try {
      const updated = await supplierApi.reportReview(reviewId);
      setReviews((prev) => prev.map((r) => (r.id === reviewId ? updated : r)));
      showToast('Đã gửi báo cáo đánh giá tới Quản trị viên', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể báo cáo đánh giá', 'error');
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await supplierApi.updateMe({
        name: bizName.trim(),
        contact_email: bizContactEmail.trim() || null,
        phone: bizPhone.trim() || null,
        website_url: bizWebsite.trim() || null,
        description: bizDesc.trim() || null,
      });
      setProfile(updated);
      showToast('Đã cập nhật hồ sơ doanh nghiệp', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cập nhật thất bại', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const computedTotalReviews = overview?.total_reviews ?? reviews.length;
  const maxStarCount = Math.max(
    1,
    ...['5', '4', '3', '2', '1'].map((s) => overview?.rating_breakdown?.[s] ?? 0),
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Navigation */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#26352D]/10 pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#1F4D3A]">
              Cổng đối tác Nhà cung cấp
            </span>
            <span
              className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${
                profile?.status === 'APPROVED'
                  ? 'bg-[#DDEBE3] text-[#1F4D3A]'
                  : profile?.status === 'PENDING'
                    ? 'bg-[#D6A85B]/25 text-[#6E4F12]'
                    : 'bg-red-100 text-red-700'
              }`}
            >
              {profile?.status === 'APPROVED'
                ? 'Đã phê duyệt'
                : profile?.status === 'PENDING'
                  ? 'Đang chờ Admin duyệt'
                  : profile?.status || 'ACTIVE'}
            </span>
          </div>
          <h1 className="font-display mt-1 text-3xl font-bold text-[#26352D]">
            {profile?.name || 'Quản lý cơ sở & Địa điểm'}
          </h1>
        </div>

        <nav
          aria-label="Menu Nhà cung cấp"
          className="flex flex-wrap gap-1.5 rounded-2xl border border-[#26352D]/15 bg-white p-1.5 shadow-xs"
        >
          {[
            { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
            { id: 'locations', label: `Địa điểm (${locations.length})`, icon: MapPin },
            { id: 'services', label: `Dịch vụ (${services.length})`, icon: Tag },
            { id: 'reviews', label: `Đánh giá (${reviews.length})`, icon: Star },
            { id: 'profile', label: 'Hồ sơ cơ sở', icon: Building2 },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as SupplierTab)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  tab === item.id
                    ? 'bg-[#1F4D3A] text-[#F8F5EF]'
                    : 'text-[#53645B] hover:bg-[#F8F5EF] hover:text-[#26352D]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {profile?.status === 'PENDING' && (
        <div className="mt-5 rounded-2xl border border-[#D6A85B]/50 bg-[#D6A85B]/15 px-4 py-3 text-xs text-[#6E4F12]">
          Hồ sơ Nhà cung cấp của bạn đang ở trạng thái chờ Admin phê duyệt. Bạn vẫn có thể thêm và
          chỉnh sửa trước danh sách địa điểm, hình ảnh và bảng giá dịch vụ.
        </div>
      )}

      {loading ? (
        <div className="mt-8">
          <TableSkeleton rows={5} />
        </div>
      ) : tab === 'overview' ? (
        <div className="mt-8 space-y-8">
          {/* 4 KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => setTab('locations')}
              className="rounded-3xl border border-[#26352D]/10 bg-white p-5 text-left shadow-xs transition hover:border-[#1F4D3A]/40"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-[#53645B]">
                <span>Địa điểm sở hữu</span>
                <MapPin className="h-4 w-4 text-[#1F4D3A]" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold text-[#26352D] tabular-nums">
                {overview?.total_locations ?? locations.length}
              </p>
              <p className="mt-1 text-xs text-[#53645B] tabular-nums">
                {overview?.active_locations ?? 0} hiển thị · {overview?.pending_locations ?? 0} chờ duyệt
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTab('services')}
              className="rounded-3xl border border-[#26352D]/10 bg-white p-5 text-left shadow-xs transition hover:border-[#1F4D3A]/40"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-[#53645B]">
                <span>Dịch vụ & Vé đang mở</span>
                <Tag className="h-4 w-4 text-[#1F4D3A]" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold text-[#26352D] tabular-nums">
                {overview?.active_services ?? services.filter((s) => s.is_active).length}
              </p>
              <p className="mt-1 text-xs text-[#53645B] tabular-nums">
                Tổng {overview?.total_services ?? services.length} gói dịch vụ
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTab('reviews')}
              className="rounded-3xl border border-[#26352D]/10 bg-white p-5 text-left shadow-xs transition hover:border-[#1F4D3A]/40"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-[#53645B]">
                <span>Điểm đánh giá trung bình</span>
                <Star className="h-4 w-4 text-[#D6A85B]" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold text-[#26352D] tabular-nums">
                {overview?.avg_rating ? overview.avg_rating.toFixed(1) : '0.0'} ★
              </p>
              <p className="mt-1 text-xs text-[#53645B] tabular-nums">
                Từ {computedTotalReviews} lượt nhận xét của du khách
              </p>
            </button>

            <div className="rounded-3xl border border-[#26352D]/10 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-[#53645B]">
                <span>Lượt khách lưu yêu thích</span>
                <Heart className="h-4 w-4 text-[#1F4D3A]" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold text-[#26352D] tabular-nums">
                {overview?.total_bookmarks ?? 0}
              </p>
              <p className="mt-1 text-xs text-[#53645B]">Trên tất cả địa điểm của bạn</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Rating breakdown */}
            <div className="rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-xs lg:col-span-5">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#1F4D3A]" />
                <h2 className="font-display text-xl font-bold text-[#26352D]">
                  Phân bổ đánh giá theo sao
                </h2>
              </div>
              <div className="mt-5 space-y-3">
                {['5', '4', '3', '2', '1'].map((star) => {
                  const count = overview?.rating_breakdown?.[star] ?? 0;
                  const pct = Math.round((count / maxStarCount) * 100);
                  return (
                    <div key={star} className="flex items-center gap-3 text-xs">
                      <span className="w-10 font-semibold text-[#26352D] tabular-nums">{star} ★</span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#F8F5EF]">
                        <div
                          className="h-full rounded-full bg-[#1F4D3A]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right font-semibold text-[#53645B] tabular-nums">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick management actions & recent locations */}
            <div className="rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-xs lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-[#26352D]">
                  Thao tác nhanh & Trạng thái địa điểm
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    resetLocationForm();
                    setTab('locations');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F4D3A] px-3.5 py-2 text-xs font-semibold text-[#F8F5EF] hover:bg-[#163829]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm địa điểm mới
                </button>
              </div>
              {locations.length === 0 ? (
                <p className="mt-4 text-sm text-[#53645B]">
                  Bạn chưa có địa điểm nào. Nhấn &ldquo;Thêm địa điểm mới&rdquo; để bắt đầu đăng tải.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {locations.slice(0, 4).map((loc) => {
                    const badge = STATUS_BADGES[loc.status] ?? {
                      label: loc.status,
                      className: 'bg-[#F8F5EF] text-[#53645B]',
                    };
                    return (
                      <div
                        key={loc.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#26352D]/10 bg-[#F8F5EF]/50 p-3.5"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={loc.image_url || '/images/dalat-hero.jpg'}
                            alt={loc.name}
                            className="h-12 w-16 rounded-xl object-cover"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[#26352D]">{loc.name}</span>
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                            </div>
                            <p className="text-xs text-[#53645B] tabular-nums">
                              ★ {loc.avg_rating.toFixed(1)} ({loc.review_count} đánh giá) ·{' '}
                              {formatPriceRange(loc.price_min, loc.price_max)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => startEditLocation(loc)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#1F4D3A]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F4D3A] hover:bg-[#DDEBE3]/60"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Chỉnh sửa
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : tab === 'locations' ? (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Create / Edit Location Form */}
          <form
            onSubmit={handleSaveLocation}
            className="h-fit space-y-4 rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-xs lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#26352D]">
                {editingLocId ? 'Chỉnh sửa địa điểm' : 'Thêm địa điểm mới'}
              </h2>
              {editingLocId && (
                <button
                  type="button"
                  onClick={resetLocationForm}
                  className="text-xs font-semibold text-[#53645B] hover:text-[#26352D]"
                >
                  Hủy sửa
                </button>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
                Tên địa điểm *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={locName}
                onChange={(e) => setLocName(e.target.value)}
                placeholder="VD: Tiệm Cà Phê Rừng Thông"
                className="mt-1 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
                Địa chỉ chi tiết *
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={locAddress}
                onChange={(e) => setLocAddress(e.target.value)}
                placeholder="Số đường, Phường/Xã, TP. Đà Lạt"
                className="mt-1 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
                  Khu vực (Phường/Xã)
                </label>
                <input
                  type="text"
                  value={locDistrict}
                  onChange={(e) => setLocDistrict(e.target.value)}
                  placeholder="Phường 1"
                  className="mt-1 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
                  Giờ mở – đóng cửa
                </label>
                <div className="mt-1 grid grid-cols-2 gap-1.5">
                  <input
                    type="time"
                    value={locOpen}
                    onChange={(e) => setLocOpen(e.target.value)}
                    className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-2 py-2 text-xs"
                  />
                  <input
                    type="time"
                    value={locClose}
                    onChange={(e) => setLocClose(e.target.value)}
                    className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-2 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
                  Giá từ (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={locPriceMin}
                  onChange={(e) => setLocPriceMin(Math.max(0, Number(e.target.value)))}
                  className="mt-1 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
                  Giá đến (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={locPriceMax}
                  onChange={(e) => setLocPriceMax(Math.max(0, Number(e.target.value)))}
                  className="mt-1 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  value={locPhone}
                  onChange={(e) => setLocPhone(e.target.value)}
                  placeholder="0263xxxxxxx"
                  className="mt-1 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
                  Website / Fanpage
                </label>
                <input
                  type="text"
                  value={locWebsite}
                  onChange={(e) => setLocWebsite(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
                Mô tả ngắn
              </label>
              <textarea
                rows={2}
                value={locShortDesc}
                onChange={(e) => setLocShortDesc(e.target.value)}
                placeholder="Điểm nổi bật ngắn gọn..."
                className="mt-1 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 p-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
                Mô tả chi tiết
              </label>
              <textarea
                rows={3}
                value={locDescription}
                onChange={(e) => setLocDescription(e.target.value)}
                placeholder="Không gian, tiện ích, hướng dẫn trải nghiệm..."
                className="mt-1 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 p-3 text-sm"
              />
            </div>

            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
                Danh mục
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {categories.map((cat) => {
                  const active = selectedCatIds.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        setSelectedCatIds((prev) =>
                          active ? prev.filter((id) => id !== cat.id) : [...prev, cat.id],
                        )
                      }
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        active ? 'bg-[#1F4D3A] text-white' : 'bg-[#F8F5EF] text-[#53645B]'
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={savingLoc}
              className="w-full rounded-xl bg-[#1F4D3A] py-3 text-sm font-semibold text-[#F8F5EF] transition hover:bg-[#163829] disabled:opacity-60"
            >
              {savingLoc
                ? 'Đang lưu...'
                : editingLocId
                  ? 'Lưu thay đổi địa điểm'
                  : 'Thêm & Gửi phê duyệt'}
            </button>
          </form>

          {/* Supplier Locations List */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#26352D]/10 bg-white p-3.5">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#53645B]" />
                <input
                  type="search"
                  value={locSearch}
                  onChange={(e) => setLocSearch(e.target.value)}
                  placeholder="Tìm địa điểm theo tên, địa chỉ..."
                  className="w-full rounded-xl border border-[#26352D]/10 bg-[#F8F5EF]/60 py-2 pl-9 pr-3 text-xs"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {(['ALL', 'ACTIVE', 'PENDING', 'HIDDEN'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setLocStatusFilter(st)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                      locStatusFilter === st
                        ? 'bg-[#1F4D3A] text-[#F8F5EF]'
                        : 'bg-[#F8F5EF] text-[#53645B]'
                    }`}
                  >
                    {st === 'ALL'
                      ? 'Tất cả'
                      : st === 'ACTIVE'
                        ? 'Hiển thị'
                        : st === 'PENDING'
                          ? 'Chờ duyệt'
                          : 'Đã ẩn'}
                  </button>
                ))}
              </div>
            </div>

            {filteredLocations.length === 0 ? (
              <div className="rounded-3xl border border-[#26352D]/10 bg-white p-8 text-center text-sm text-[#53645B]">
                Không có địa điểm phù hợp bộ lọc hiện tại.
              </div>
            ) : (
              filteredLocations.map((loc) => {
                const badge = STATUS_BADGES[loc.status] ?? {
                  label: loc.status,
                  className: 'bg-[#F8F5EF] text-[#53645B]',
                };
                const isDeleting = confirmDeleteLocId === loc.id;
                return (
                  <div
                    key={loc.id}
                    className={`rounded-2xl border bg-white p-4 shadow-xs transition ${
                      editingLocId === loc.id ? 'border-[#1F4D3A] ring-1 ring-[#1F4D3A]/20' : 'border-[#26352D]/10'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex gap-3.5">
                        <img
                          src={loc.image_url || '/images/dalat-hero.jpg'}
                          alt={loc.name}
                          className="h-20 w-24 shrink-0 rounded-xl object-cover bg-[#DDEBE3]"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className={`rounded-md px-2 py-0.5 font-semibold ${badge.className}`}>
                              {badge.label}
                            </span>
                            <span className="text-[#53645B]">{loc.district || 'Đà Lạt'}</span>
                            <span className="text-[#D6A85B] font-semibold tabular-nums">
                              ★ {loc.avg_rating.toFixed(1)} ({loc.review_count})
                            </span>
                          </div>
                          <Link
                            to={`/locations/${loc.id}`}
                            className="mt-1 block font-display text-lg font-bold text-[#26352D] hover:text-[#1F4D3A] hover:underline"
                          >
                            {loc.name}
                          </Link>
                          <p className="text-xs text-[#53645B]">{loc.address}</p>
                          <p className="mt-1 text-xs font-medium text-[#1F4D3A] tabular-nums">
                            {formatPriceRange(loc.price_min, loc.price_max)} ·{' '}
                            {formatTimeShort(loc.opening_time)}–{formatTimeShort(loc.closing_time)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEditLocation(loc)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#1F4D3A]/25 px-3 py-1.5 text-xs font-semibold text-[#1F4D3A] hover:bg-[#DDEBE3]/50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Sửa
                        </button>
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#26352D]/15 px-3 py-1.5 text-xs font-semibold text-[#26352D] hover:bg-[#F8F5EF]">
                          <ImagePlus className="h-3.5 w-3.5" />
                          Ảnh
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => void handleUploadImage(loc.id, e.target.files?.[0])}
                          />
                        </label>
                        {loc.status === 'HIDDEN' ? (
                          <button
                            type="button"
                            onClick={() => void handleRestoreLocation(loc.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#1F4D3A]/25 bg-[#DDEBE3]/40 px-3 py-1.5 text-xs font-semibold text-[#1F4D3A] hover:bg-[#DDEBE3]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Mở lại
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleHideLocation(loc.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#26352D]/15 px-3 py-1.5 text-xs font-semibold text-[#53645B] hover:bg-[#F8F5EF]"
                          >
                            <EyeOff className="h-3.5 w-3.5" />
                            Ẩn
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteLocId(isDeleting ? null : loc.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Xóa
                        </button>
                      </div>
                    </div>

                    {isDeleting && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
                        <span>
                          Xác nhận xóa vĩnh viễn địa điểm &ldquo;{loc.name}&rdquo;? Hành động này không thể
                          hoàn tác.
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteLocId(null)}
                            className="rounded-lg border border-red-200 bg-white px-3 py-1 font-semibold text-[#26352D]"
                          >
                            Hủy
                          </button>
                          <button
                            type="button"
                            onClick={() => void handlePermanentDeleteLocation(loc.id)}
                            className="rounded-lg bg-red-700 px-3 py-1 font-semibold text-white hover:bg-red-800"
                          >
                            Xóa vĩnh viễn
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : tab === 'services' ? (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSaveService}
            className="h-fit space-y-4 rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-xs lg:col-span-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#26352D]">
                {editingSvcId ? 'Chỉnh sửa dịch vụ' : 'Thêm dịch vụ / Vé'}
              </h2>
              {editingSvcId && (
                <button
                  type="button"
                  onClick={resetServiceForm}
                  className="text-xs font-semibold text-[#53645B]"
                >
                  Hủy
                </button>
              )}
            </div>
            <input
              type="text"
              required
              value={svcName}
              onChange={(e) => setSvcName(e.target.value)}
              placeholder="Tên dịch vụ hoặc combo vé"
              className="w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
            />
            <select
              value={svcLocationId}
              onChange={(e) => setSvcLocationId(e.target.value)}
              className="w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
            >
              <option value="">Áp dụng chung cho cơ sở</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                step={10000}
                value={svcPrice}
                onChange={(e) => setSvcPrice(Math.max(0, Number(e.target.value)))}
                className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm tabular-nums"
              />
              <input
                type="text"
                value={svcUnit}
                onChange={(e) => setSvcUnit(e.target.value)}
                placeholder="Đơn vị (người / lượt)"
                className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
              />
            </div>
            <textarea
              rows={2}
              value={svcDesc}
              onChange={(e) => setSvcDesc(e.target.value)}
              placeholder="Mô tả chi tiết quyền lợi gói dịch vụ..."
              className="w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 p-3 text-sm"
            />
            <label className="flex items-center gap-2 text-xs font-medium text-[#26352D]">
              <input
                type="checkbox"
                checked={svcActive}
                onChange={(e) => setSvcActive(e.target.checked)}
                className="h-4 w-4 accent-[#1F4D3A]"
              />
              Hiển thị đang mở bán cho du khách
            </label>
            <button
              type="submit"
              disabled={savingSvc}
              className="w-full rounded-xl bg-[#1F4D3A] py-2.5 text-sm font-semibold text-[#F8F5EF] disabled:opacity-60"
            >
              {savingSvc ? 'Đang lưu...' : editingSvcId ? 'Lưu dịch vụ' : 'Thêm dịch vụ'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#26352D]/10 bg-white p-3.5">
              <span className="text-xs font-semibold text-[#53645B]">Lọc theo địa điểm:</span>
              <select
                value={svcFilterLocId}
                onChange={(e) => setSvcFilterLocId(e.target.value)}
                className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-1.5 text-xs"
              >
                <option value="ALL">Tất cả dịch vụ ({services.length})</option>
                <option value="GENERAL">Áp dụng chung cho cơ sở</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>

            {filteredServices.length === 0 ? (
              <div className="rounded-2xl border border-[#26352D]/10 bg-white p-8 text-center text-sm text-[#53645B]">
                Chưa có dịch vụ nào khớp bộ lọc.
              </div>
            ) : (
              filteredServices.map((svc) => {
                const linkedLoc = svc.location_id ? locationMap.get(svc.location_id) : null;
                return (
                  <div
                    key={svc.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#26352D]/10 bg-white p-4 shadow-xs"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-[#26352D]">{svc.name}</h3>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                            svc.is_active
                              ? 'bg-[#DDEBE3] text-[#1F4D3A]'
                              : 'bg-[#26352D]/10 text-[#53645B]'
                          }`}
                        >
                          {svc.is_active ? 'Đang mở' : 'Tạm ngưng'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#53645B] tabular-nums">
                        {formatVnd(svc.price)} / {svc.unit}
                        {linkedLoc ? ` · ${linkedLoc.name}` : ' · Chung toàn cơ sở'}
                      </p>
                      {svc.description && (
                        <p className="mt-1 text-xs text-[#53645B]">{svc.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleToggleServiceActive(svc)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#26352D]/15 px-3 py-1.5 text-xs font-semibold text-[#26352D] hover:bg-[#F8F5EF]"
                      >
                        {svc.is_active ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Tạm ngưng
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Mở lại
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditService(svc)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#1F4D3A]/20 px-3 py-1.5 text-xs font-semibold text-[#1F4D3A] hover:bg-[#DDEBE3]/50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteService(svc.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xóa
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : tab === 'reviews' ? (
        <div className="mt-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#26352D]/10 bg-white p-4">
            <select
              value={revFilterLocId}
              onChange={(e) => setRevFilterLocId(e.target.value)}
              className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2 text-xs"
            >
              <option value="ALL">Tất cả địa điểm ({reviews.length})</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'ALL', label: 'Tất cả sao' },
                { id: '5', label: '5 ★' },
                { id: '4', label: '4 ★' },
                { id: '3', label: '3 ★' },
                { id: 'LOW', label: '1–2 ★' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRevFilterRating(opt.id as typeof revFilterRating)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    revFilterRating === opt.id
                      ? 'bg-[#1F4D3A] text-[#F8F5EF]'
                      : 'bg-[#F8F5EF] text-[#53645B]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {filteredReviews.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center text-sm text-[#53645B]">
              Chưa có đánh giá nào khớp bộ lọc.
            </div>
          ) : (
            filteredReviews.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#26352D]/10 bg-white p-5 shadow-xs"
              >
                <div className="max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#1F4D3A]">
                      {rev.location_name || 'Địa điểm'}
                    </span>
                    <span className="text-[#53645B]">· {rev.tourist_name}</span>
                    <span className="font-semibold text-[#D6A85B] tabular-nums">
                      {'★'.repeat(rev.rating)}
                    </span>
                    <span className="text-[#53645B]">· {formatDateVi(rev.created_at)}</span>
                    {rev.status === 'REPORTED' && (
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        Đã báo cáo Admin
                      </span>
                    )}
                    {rev.status === 'HIDDEN' && (
                      <span className="rounded-md bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                        Đã bị Admin ẩn
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-[#53645B]">
                    {rev.comment || '(Du khách không để lại bình luận)'}
                  </p>
                </div>

                {rev.status === 'VISIBLE' && (
                  <button
                    type="button"
                    onClick={() => void handleReportReview(rev.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    Báo cáo vi phạm
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <form
          onSubmit={handleUpdateProfile}
          className="mt-8 max-w-2xl space-y-4 rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#26352D]">
              Thông tin doanh nghiệp & Đối tác
            </h2>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F4D3A]">
              <CheckCircle2 className="h-4 w-4" />
              {profile?.status || 'ACTIVE'}
            </span>
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
              Tên doanh nghiệp / Cơ sở *
            </label>
            <input
              type="text"
              required
              value={bizName}
              onChange={(e) => setBizName(e.target.value)}
              placeholder="Tên doanh nghiệp"
              className="mt-1 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
                Email liên hệ
              </label>
              <input
                type="email"
                value={bizContactEmail}
                onChange={(e) => setBizContactEmail(e.target.value)}
                placeholder="lienhe@coso.vn"
                className="mt-1 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
                Số điện thoại liên hệ
              </label>
              <input
                type="tel"
                value={bizPhone}
                onChange={(e) => setBizPhone(e.target.value)}
                placeholder="0263xxxxxxx"
                className="mt-1 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
              Website / Trang chính thức
            </label>
            <input
              type="text"
              value={bizWebsite}
              onChange={(e) => setBizWebsite(e.target.value)}
              placeholder="https://..."
              className="mt-1 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#53645B]">
              Giới thiệu cơ sở dịch vụ
            </label>
            <textarea
              rows={4}
              value={bizDesc}
              onChange={(e) => setBizDesc(e.target.value)}
              placeholder="Mô tả cơ sở dịch vụ, phong cách phục vụ..."
              className="mt-1 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 p-3 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-xl bg-[#1F4D3A] px-6 py-2.5 text-sm font-semibold text-[#F8F5EF] hover:bg-[#163829] disabled:opacity-60"
          >
            {savingProfile ? 'Đang lưu...' : 'Lưu thông tin cơ sở'}
          </button>
        </form>
      )}
    </div>
  );
}

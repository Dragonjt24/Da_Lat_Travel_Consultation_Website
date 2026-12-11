import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { TableSkeleton } from '../components/ui/Skeletons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { adminApi, locationsApi } from '../services/dalatApi';
import type {
  AccountProfile,
  AdminOverview,
  AuditLogItem,
  Location,
  ReviewItem,
  SupplierProfile,
} from '../types/api';
import { formatDateVi, formatPriceRange, formatVnd } from '../utils/formatters';

type AdminTab =
  | 'dashboard'
  | 'accounts'
  | 'suppliers'
  | 'locations'
  | 'categories'
  | 'reviews'
  | 'ai_plans'
  | 'audit';

export default function AdminPortalPage() {
  const { isAuthenticated, hasRole } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [suppliers, setSuppliers] = useState<SupplierProfile[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [accounts, setAccounts] = useState<AccountProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [accountQuery, setAccountQuery] = useState('');
  const [accountRoleFilter, setAccountRoleFilter] = useState('ALL');
  const [supplierFilter, setSupplierFilter] = useState('ALL');
  const [locationQuery, setLocationQuery] = useState('');
  const [locationStatusFilter, setLocationStatusFilter] = useState('ALL');
  const [reviewFilter, setReviewFilter] = useState('ALL');
  const [auditFilter, setAuditFilter] = useState('');

  // Create account form
  const [newAccEmail, setNewAccEmail] = useState('');
  const [newAccPassword, setNewAccPassword] = useState('');
  const [newAccName, setNewAccName] = useState('');
  const [newAccPhone, setNewAccPhone] = useState('');
  const [newAccRole, setNewAccRole] = useState<'TOURIST' | 'SUPPLIER' | 'ADMIN'>('TOURIST');
  const [creatingAcc, setCreatingAcc] = useState(false);

  // Create / edit category form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);

  // Create location form from Admin
  const [locName, setLocName] = useState('');
  const [locAddress, setLocAddress] = useState('');
  const [locDistrict, setLocDistrict] = useState('Phường 1');
  const [locShortDesc, setLocShortDesc] = useState('');
  const [locPriceMin, setLocPriceMin] = useState(0);
  const [locPriceMax, setLocPriceMax] = useState(150000);
  const [locCatIds, setLocCatIds] = useState<string[]>([]);
  const [creatingLoc, setCreatingLoc] = useState(false);

  const loadAll = useCallback(async () => {
    if (!isAuthenticated || !hasRole('ADMIN')) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [ov, sup, loc, rev, acc, logs] = await Promise.all([
        adminApi.overview(),
        adminApi.suppliers(),
        adminApi.locations(),
        adminApi.reviews(),
        adminApi.accounts(),
        adminApi.auditLogs(),
      ]);
      setOverview(ov);
      setSuppliers(sup);
      setLocations(loc);
      setReviews(rev);
      setAccounts(acc);
      setAuditLogs(logs);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tải dữ liệu quản trị', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, hasRole, showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredAccounts = useMemo(() => {
    const q = accountQuery.trim().toLowerCase();
    return accounts.filter((a) => {
      const matchesRole = accountRoleFilter === 'ALL' || a.roles.includes(accountRoleFilter);
      const matchesQuery =
        !q || a.email.toLowerCase().includes(q) || (a.full_name ?? '').toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [accounts, accountQuery, accountRoleFilter]);

  const filteredSuppliers = useMemo(
    () => suppliers.filter((s) => supplierFilter === 'ALL' || s.status === supplierFilter),
    [suppliers, supplierFilter],
  );

  const filteredLocations = useMemo(() => {
    const q = locationQuery.trim().toLowerCase();
    return locations.filter((l) => {
      const matchesStatus = locationStatusFilter === 'ALL' || l.status === locationStatusFilter;
      const matchesQuery =
        !q ||
        l.name.toLowerCase().includes(q) ||
        l.address.toLowerCase().includes(q) ||
        (l.district ?? '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [locations, locationQuery, locationStatusFilter]);

  const filteredReviews = useMemo(
    () => reviews.filter((r) => reviewFilter === 'ALL' || r.status === reviewFilter),
    [reviews, reviewFilter],
  );

  const filteredAuditLogs = useMemo(() => {
    const q = auditFilter.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (log) =>
        log.action.toLowerCase().includes(q) || log.target_type.toLowerCase().includes(q),
    );
  }, [auditLogs, auditFilter]);

  if (!isAuthenticated || !hasRole('ADMIN')) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-[#26352D]">
          Khu vực Quản trị hệ thống
        </h1>
        <p className="mt-3 text-sm text-[#53645B]">
          Bạn cần đăng nhập bằng tài khoản Quản trị viên (ADMIN) để truy cập Dashboard và bảng điều
          khiển kiểm duyệt.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/auth/login"
            className="rounded-xl bg-[#1F4D3A] px-6 py-3 text-sm font-semibold text-[#F8F5EF]"
          >
            Đăng nhập Quản trị
          </Link>
        </div>
      </div>
    );
  }

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingAcc(true);
    try {
      await adminApi.createAccount({
        email: newAccEmail.trim(),
        password: newAccPassword,
        full_name: newAccName.trim(),
        role: newAccRole,
        phone: newAccPhone.trim() || undefined,
      });
      setNewAccEmail('');
      setNewAccPassword('');
      setNewAccName('');
      setNewAccPhone('');
      showToast(`Đã tạo tài khoản ${newAccRole} thành công`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tạo tài khoản', 'error');
    } finally {
      setCreatingAcc(false);
    }
  };

  const handleAccountStatus = async (id: string, status: string) => {
    try {
      await adminApi.updateAccountStatus(id, status);
      showToast(`Đã cập nhật trạng thái tài khoản: ${status}`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Thao tác thất bại', 'error');
    }
  };

  const handleModerateSupplier = async (id: string, status: string) => {
    try {
      await adminApi.moderateSupplier(id, status);
      showToast(`Đã cập nhật nhà cung cấp thành ${status}`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Thao tác thất bại', 'error');
    }
  };

  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingLoc(true);
    try {
      await locationsApi.create({
        name: locName.trim(),
        address: locAddress.trim(),
        district: locDistrict.trim() || null,
        short_description: locShortDesc.trim() || null,
        price_min: locPriceMin,
        price_max: locPriceMax,
        category_ids: locCatIds,
      });
      setLocName('');
      setLocAddress('');
      setLocShortDesc('');
      setLocCatIds([]);
      showToast('Đã tạo địa điểm mới (ACTIVE)', 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tạo địa điểm', 'error');
    } finally {
      setCreatingLoc(false);
    }
  };

  const handleModerateLocation = async (id: string, status: string, is_featured?: boolean) => {
    try {
      await adminApi.moderateLocation(id, status, is_featured);
      showToast(`Đã cập nhật địa điểm (${status})`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Thao tác thất bại', 'error');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      if (editingCatId) {
        await adminApi.updateCategory(editingCatId, catName.trim(), catDesc.trim() || undefined);
        showToast('Đã cập nhật danh mục', 'success');
      } else {
        await adminApi.createCategory(catName.trim(), catDesc.trim() || undefined);
        showToast('Đã tạo danh mục mới', 'success');
      }
      setCatName('');
      setCatDesc('');
      setEditingCatId(null);
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu danh mục', 'error');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await adminApi.deleteCategory(id);
      showToast('Đã xóa danh mục', 'info');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa danh mục', 'error');
    }
  };

  const handleModerateReview = async (id: string, status: string) => {
    try {
      await adminApi.moderateReview(id, status);
      showToast(`Đã cập nhật đánh giá thành ${status}`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Thao tác thất bại', 'error');
    }
  };

  const handleExportReport = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      overview,
      suppliers_count: suppliers.length,
      locations_count: locations.length,
      reviews_count: reviews.length,
      audit_logs: auditLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dalattravel-admin-report-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất báo cáo quản trị JSON', 'success');
  };

  const stats = overview?.stats;
  const pendingSuppliers = suppliers.filter((s) => s.status === 'PENDING');
  const pendingLocations = locations.filter((l) => l.status === 'PENDING');
  const reportedReviews = reviews.filter((r) => r.status === 'REPORTED');
  const maxCatCount = Math.max(1, ...(overview?.by_category.map((c) => c.count) ?? [1]));
  const maxDistCount = Math.max(1, ...(overview?.by_district.map((d) => d.count) ?? [1]));

  const navItems: Array<{ id: AdminTab; label: string; badge?: number }> = [
    { id: 'dashboard', label: 'Dashboard Tổng quan' },
    { id: 'accounts', label: 'Tài khoản & Phân quyền', badge: accounts.length },
    {
      id: 'suppliers',
      label: 'Nhà cung cấp',
      badge: pendingSuppliers.length > 0 ? pendingSuppliers.length : undefined,
    },
    {
      id: 'locations',
      label: 'Địa điểm du lịch',
      badge: pendingLocations.length > 0 ? pendingLocations.length : undefined,
    },
    { id: 'categories', label: 'Danh mục du lịch', badge: overview?.categories.length },
    {
      id: 'reviews',
      label: 'Kiểm duyệt Đánh giá',
      badge: reportedReviews.length > 0 ? reportedReviews.length : undefined,
    },
    { id: 'ai_plans', label: 'Giám sát AI & Lịch trình' },
    { id: 'audit', label: 'Nhật ký hệ thống' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#26352D]/10 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#1F4D3A]">
            Trung tâm điều hành · DaLatTravel
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold text-[#26352D]">
            Bảng điều khiển Quản trị
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadAll()}
            className="rounded-xl border border-[#26352D]/15 bg-white px-4 py-2 text-xs font-semibold text-[#26352D] hover:bg-[#DDEBE3]/50"
          >
            Làm mới dữ liệu
          </button>
          <button
            type="button"
            onClick={handleExportReport}
            className="rounded-xl bg-[#1F4D3A] px-4 py-2 text-xs font-semibold text-[#F8F5EF] hover:bg-[#163829]"
          >
            Xuất báo cáo JSON
          </button>
        </div>
      </div>

      {/* Main Layout: Sidebar + Content */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav
            aria-label="Menu quản trị"
            className="flex flex-row gap-1.5 overflow-x-auto rounded-2xl border border-[#26352D]/10 bg-white p-2 shadow-sm lg:flex-col"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                  tab === item.id
                    ? 'bg-[#1F4D3A] text-[#F8F5EF]'
                    : 'text-[#26352D] hover:bg-[#DDEBE3]/60'
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`tabular-nums rounded-md px-1.5 py-0.5 text-[11px] ${
                      tab === item.id
                        ? 'bg-white/20 text-white'
                        : 'bg-[#DDEBE3] text-[#1F4D3A]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        <section className="min-w-0 lg:col-span-9">
          {loading ? (
            <TableSkeleton rows={7} />
          ) : tab === 'dashboard' && stats ? (
            <div className="space-y-6">
              {/* KPI Strip */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {[
                  {
                    label: 'Tổng tài khoản',
                    value: stats.total_accounts,
                    sub: `${stats.total_tourists} Du khách · ${stats.total_suppliers} Nhà cung cấp`,
                    targetTab: 'accounts' as AdminTab,
                  },
                  {
                    label: 'Địa điểm hoạt động',
                    value: stats.active_locations,
                    sub: `${stats.pending_locations} chờ duyệt / tổng ${stats.total_locations}`,
                    targetTab: 'locations' as AdminTab,
                  },
                  {
                    label: 'Nhà cung cấp chờ duyệt',
                    value: stats.pending_suppliers,
                    sub: `Tổng ${stats.total_suppliers} đối tác đăng ký`,
                    targetTab: 'suppliers' as AdminTab,
                  },
                  {
                    label: 'Đánh giá cộng đồng',
                    value: stats.total_reviews,
                    sub: `${stats.reported_reviews} đánh giá bị báo cáo`,
                    targetTab: 'reviews' as AdminTab,
                  },
                  {
                    label: 'Lịch trình du khách',
                    value: stats.total_plans,
                    sub: 'Kế hoạch chuyến đi đã tạo',
                    targetTab: 'ai_plans' as AdminTab,
                  },
                  {
                    label: 'Phiên tư vấn AI',
                    value: stats.total_ai_consultations,
                    sub: 'Gợi ý lịch trình thông minh',
                    targetTab: 'ai_plans' as AdminTab,
                  },
                ].map((kpi) => (
                  <button
                    key={kpi.label}
                    type="button"
                    onClick={() => setTab(kpi.targetTab)}
                    className="rounded-2xl border border-[#26352D]/10 bg-white p-5 text-left shadow-sm transition hover:border-[#1F4D3A]/40 hover:shadow-md"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                      {kpi.label}
                    </p>
                    <p className="font-display tabular-nums mt-1 text-3xl font-bold text-[#1F4D3A]">
                      {kpi.value}
                    </p>
                    <p className="mt-1 text-xs text-[#53645B]">{kpi.sub}</p>
                  </button>
                ))}
              </div>

              {/* Charts: Category & District breakdowns */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm">
                  <h2 className="font-display text-lg font-bold text-[#26352D]">
                    Phân bổ địa điểm theo danh mục
                  </h2>
                  <div className="mt-4 space-y-3">
                    {overview?.by_category.map((pt) => (
                      <div key={pt.label}>
                        <div className="flex justify-between text-xs font-medium text-[#26352D]">
                          <span>{pt.label}</span>
                          <span className="tabular-nums font-semibold text-[#1F4D3A]">{pt.count}</span>
                        </div>
                        <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#DDEBE3]/70">
                          <div
                            className="h-full rounded-full bg-[#1F4D3A]"
                            style={{ width: `${Math.round((pt.count / maxCatCount) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm">
                  <h2 className="font-display text-lg font-bold text-[#26352D]">
                    Mật độ địa điểm theo khu vực
                  </h2>
                  <div className="mt-4 space-y-3">
                    {overview?.by_district.map((pt) => (
                      <div key={pt.label}>
                        <div className="flex justify-between text-xs font-medium text-[#26352D]">
                          <span>{pt.label}</span>
                          <span className="tabular-nums font-semibold text-[#1F4D3A]">{pt.count}</span>
                        </div>
                        <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#F8F5EF]">
                          <div
                            className="h-full rounded-full bg-[#D6A85B]"
                            style={{ width: `${Math.round((pt.count / maxDistCount) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Queue & Recent Audit Logs */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm">
                  <h2 className="font-display text-lg font-bold text-[#26352D]">
                    Hàng đợi cần phê duyệt nhanh
                  </h2>
                  {pendingSuppliers.length === 0 && pendingLocations.length === 0 ? (
                    <p className="mt-4 rounded-2xl bg-[#DDEBE3]/40 p-4 text-sm text-[#1F4D3A]">
                      Tất cả nhà cung cấp và địa điểm hiện đã được xử lý.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {pendingSuppliers.map((sup) => (
                        <div
                          key={sup.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-[#26352D]/10 p-3.5"
                        >
                          <div>
                            <p className="text-[11px] font-semibold text-[#D6A85B]">
                              NHÀ CUNG CẤP CHỜ DUYỆT
                            </p>
                            <p className="text-sm font-semibold text-[#26352D]">{sup.name}</p>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleModerateSupplier(sup.id, 'APPROVED')}
                              className="rounded-lg bg-[#1F4D3A] px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              Duyệt
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleModerateSupplier(sup.id, 'SUSPENDED')}
                              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700"
                            >
                              Từ chối
                            </button>
                          </div>
                        </div>
                      ))}
                      {pendingLocations.map((loc) => (
                        <div
                          key={loc.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-[#26352D]/10 p-3.5"
                        >
                          <div>
                            <p className="text-[11px] font-semibold text-[#D6A85B]">
                              ĐỊA ĐIỂM CHỜ DUYỆT
                            </p>
                            <p className="text-sm font-semibold text-[#26352D]">{loc.name}</p>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleModerateLocation(loc.id, 'ACTIVE', loc.is_featured)}
                              className="rounded-lg bg-[#1F4D3A] px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              Duyệt
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleModerateLocation(loc.id, 'HIDDEN', false)}
                              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700"
                            >
                              Ẩn
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold text-[#26352D]">
                      Hoạt động quản trị gần đây
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('audit')}
                      className="text-xs font-semibold text-[#1F4D3A] hover:underline"
                    >
                      Xem tất cả →
                    </button>
                  </div>
                  {auditLogs.length === 0 ? (
                    <p className="mt-4 text-sm text-[#53645B]">Chưa có nhật ký hoạt động mới.</p>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {auditLogs.slice(0, 6).map((log) => (
                        <div
                          key={log.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-[#F8F5EF] px-3.5 py-2.5 text-xs"
                        >
                          <span className="font-semibold text-[#1F4D3A]">{log.action}</span>
                          <span className="text-[#53645B]">{formatDateVi(log.created_at)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : tab === 'accounts' ? (
            <div className="space-y-6">
              {/* Create account directly by Admin */}
              <form
                onSubmit={handleCreateAccount}
                className="rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm"
              >
                <h2 className="font-display text-xl font-bold text-[#26352D]">
                  Tạo tài khoản mới
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={newAccName}
                    onChange={(e) => setNewAccName(e.target.value)}
                    placeholder="Họ tên / Tên cơ sở"
                    className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2 text-sm"
                  />
                  <input
                    type="email"
                    required
                    value={newAccEmail}
                    onChange={(e) => setNewAccEmail(e.target.value)}
                    placeholder="Email"
                    className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2 text-sm"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newAccPassword}
                    onChange={(e) => setNewAccPassword(e.target.value)}
                    placeholder="Mật khẩu (>= 8 ký tự)"
                    className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2 text-sm"
                  />
                  <select
                    value={newAccRole}
                    onChange={(e) => setNewAccRole(e.target.value as typeof newAccRole)}
                    className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2 text-sm"
                  >
                    <option value="TOURIST">Du khách (TOURIST)</option>
                    <option value="SUPPLIER">Nhà cung cấp (SUPPLIER)</option>
                    <option value="ADMIN">Quản trị viên (ADMIN)</option>
                  </select>
                  <button
                    type="submit"
                    disabled={creatingAcc}
                    className="rounded-xl bg-[#1F4D3A] px-4 py-2 text-sm font-semibold text-[#F8F5EF] disabled:opacity-60"
                  >
                    {creatingAcc ? 'Đang tạo...' : '+ Tạo tài khoản'}
                  </button>
                </div>
              </form>

              {/* Filter & Accounts list */}
              <div className="flex flex-wrap gap-3">
                <input
                  type="search"
                  value={accountQuery}
                  onChange={(e) => setAccountQuery(e.target.value)}
                  placeholder="Tìm theo email hoặc tên..."
                  className="flex-1 rounded-xl border border-[#26352D]/15 bg-white px-3.5 py-2 text-sm"
                />
                <select
                  value={accountRoleFilter}
                  onChange={(e) => setAccountRoleFilter(e.target.value)}
                  className="rounded-xl border border-[#26352D]/15 bg-white px-3.5 py-2 text-sm"
                >
                  <option value="ALL">Tất cả vai trò</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="SUPPLIER">SUPPLIER</option>
                  <option value="TOURIST">TOURIST</option>
                </select>
              </div>

              <div className="space-y-2.5">
                {filteredAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#26352D]/10 bg-white p-4 shadow-sm"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#1F4D3A]">
                        {acc.roles.join(', ')} · {acc.status}
                      </p>
                      <p className="font-semibold text-[#26352D]">
                        {acc.full_name || acc.email}
                      </p>
                      <p className="text-xs text-[#53645B]">{acc.email}</p>
                    </div>
                    <div className="flex gap-2">
                      {acc.status !== 'ACTIVE' && (
                        <button
                          type="button"
                          onClick={() => void handleAccountStatus(acc.id, 'ACTIVE')}
                          className="rounded-lg bg-[#DDEBE3] px-3 py-1.5 text-xs font-semibold text-[#1F4D3A]"
                        >
                          Kích hoạt
                        </button>
                      )}
                      {acc.status !== 'LOCKED' && (
                        <button
                          type="button"
                          onClick={() => void handleAccountStatus(acc.id, 'LOCKED')}
                          className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700"
                        >
                          Khóa
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'suppliers' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {['ALL', 'PENDING', 'APPROVED', 'SUSPENDED'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setSupplierFilter(st)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                      supplierFilter === st
                        ? 'bg-[#1F4D3A] text-white'
                        : 'border border-[#26352D]/15 bg-white text-[#26352D]'
                    }`}
                  >
                    {st === 'ALL' ? 'Tất cả' : st}
                  </button>
                ))}
              </div>
              {filteredSuppliers.map((sup) => (
                <div
                  key={sup.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#26352D]/10 bg-white p-5 shadow-sm"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#1F4D3A]">{sup.status}</p>
                    <h2 className="font-semibold text-[#26352D]">{sup.name}</h2>
                    <p className="text-xs text-[#53645B]">
                      {sup.contact_email || 'Không có email'} · {sup.phone || 'Chưa có SĐT'}
                    </p>
                    {sup.description && (
                      <p className="mt-1 text-xs text-[#53645B]">{sup.description}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleModerateSupplier(sup.id, 'APPROVED')}
                      className="rounded-xl bg-[#1F4D3A] px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      Duyệt
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleModerateSupplier(sup.id, 'SUSPENDED')}
                      className="rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700"
                    >
                      Tạm ngưng
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : tab === 'locations' ? (
            <div className="space-y-6">
              {/* Create location directly by Admin */}
              <form
                onSubmit={handleCreateLocation}
                className="space-y-3 rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm"
              >
                <h2 className="font-display text-xl font-bold text-[#26352D]">
                  Thêm địa điểm Đà Lạt mới
                </h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    value={locName}
                    onChange={(e) => setLocName(e.target.value)}
                    placeholder="Tên địa điểm"
                    className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={locAddress}
                    onChange={(e) => setLocAddress(e.target.value)}
                    placeholder="Địa chỉ"
                    className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={locDistrict}
                    onChange={(e) => setLocDistrict(e.target.value)}
                    placeholder="Phường / Xã"
                    className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={locPriceMin}
                    onChange={(e) => setLocPriceMin(Number(e.target.value))}
                    placeholder="Giá tối thiểu"
                    className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2 text-sm tabular-nums"
                  />
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={locPriceMax}
                    onChange={(e) => setLocPriceMax(Number(e.target.value))}
                    placeholder="Giá tối đa"
                    className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2 text-sm tabular-nums"
                  />
                  <input
                    type="text"
                    value={locShortDesc}
                    onChange={(e) => setLocShortDesc(e.target.value)}
                    placeholder="Mô tả ngắn"
                    className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {overview?.categories.map((cat) => {
                      const active = locCatIds.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() =>
                            setLocCatIds((prev) =>
                              active ? prev.filter((id) => id !== cat.id) : [...prev, cat.id],
                            )
                          }
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                            active ? 'bg-[#1F4D3A] text-white' : 'bg-[#F8F5EF] text-[#53645B]'
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="submit"
                    disabled={creatingLoc}
                    className="rounded-xl bg-[#1F4D3A] px-5 py-2 text-sm font-semibold text-[#F8F5EF]"
                  >
                    {creatingLoc ? 'Đang thêm...' : '+ Thêm địa điểm'}
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap gap-3">
                <input
                  type="search"
                  value={locationQuery}
                  onChange={(e) => setLocationQuery(e.target.value)}
                  placeholder="Tìm địa điểm theo tên, địa chỉ, khu vực..."
                  className="flex-1 rounded-xl border border-[#26352D]/15 bg-white px-3.5 py-2 text-sm"
                />
                <select
                  value={locationStatusFilter}
                  onChange={(e) => setLocationStatusFilter(e.target.value)}
                  className="rounded-xl border border-[#26352D]/15 bg-white px-3.5 py-2 text-sm"
                >
                  <option value="ALL">Tất cả trạng thái</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="PENDING">PENDING</option>
                  <option value="HIDDEN">HIDDEN</option>
                </select>
              </div>

              <div className="space-y-3">
                {filteredLocations.map((loc) => (
                  <div
                    key={loc.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#26352D]/10 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#1F4D3A]">
                        {loc.status} {loc.is_featured ? '· NỔI BẬT' : ''} · {loc.district || 'Đà Lạt'}
                      </p>
                      <Link
                        to={`/locations/${loc.id}`}
                        className="font-semibold text-[#26352D] hover:underline"
                      >
                        {loc.name}
                      </Link>
                      <p className="text-xs text-[#53645B]">
                        {loc.address} · {formatPriceRange(loc.price_min, loc.price_max)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleModerateLocation(loc.id, 'ACTIVE', loc.is_featured)}
                        className="rounded-xl bg-[#1F4D3A] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Duyệt (ACTIVE)
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleModerateLocation(loc.id, 'ACTIVE', !loc.is_featured)}
                        className="rounded-xl bg-[#D6A85B] px-3 py-1.5 text-xs font-semibold text-[#163829]"
                      >
                        {loc.is_featured ? 'Bỏ nổi bật' : 'Đặt nổi bật'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleModerateLocation(loc.id, 'HIDDEN', false)}
                        className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700"
                      >
                        Ẩn
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'categories' ? (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveCategory}
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#26352D]/10 bg-white p-5 shadow-sm"
              >
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Tên danh mục..."
                  className="flex-1 rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2 text-sm"
                />
                <input
                  type="text"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Mô tả ngắn"
                  className="flex-1 rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#1F4D3A] px-4 py-2 text-sm font-semibold text-[#F8F5EF]"
                >
                  {editingCatId ? 'Cập nhật' : '+ Thêm danh mục'}
                </button>
                {editingCatId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatId(null);
                      setCatName('');
                      setCatDesc('');
                    }}
                    className="rounded-xl px-3 py-2 text-xs font-semibold text-[#53645B]"
                  >
                    Hủy
                  </button>
                )}
              </form>

              <div className="space-y-3">
                {overview?.categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#26352D]/10 bg-white p-4 shadow-sm"
                  >
                    <div>
                      <h3 className="font-semibold text-[#26352D]">
                        {cat.name}{' '}
                        <span className="tabular-nums text-xs font-normal text-[#53645B]">
                          ({cat.location_count} địa điểm)
                        </span>
                      </h3>
                      <p className="text-xs text-[#53645B]">{cat.description}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setCatName(cat.name);
                          setCatDesc(cat.description ?? '');
                        }}
                        className="rounded-lg bg-[#DDEBE3] px-3 py-1.5 text-xs font-semibold text-[#1F4D3A]"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteCategory(cat.id)}
                        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'reviews' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {['ALL', 'REPORTED', 'VISIBLE', 'HIDDEN'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setReviewFilter(st)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                      reviewFilter === st
                        ? 'bg-[#1F4D3A] text-white'
                        : 'border border-[#26352D]/15 bg-white text-[#26352D]'
                    }`}
                  >
                    {st === 'ALL' ? 'Tất cả' : st}
                  </button>
                ))}
              </div>
              {filteredReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#26352D]/10 bg-white p-5 shadow-sm"
                >
                  <div className="max-w-2xl">
                    <p className="text-xs font-semibold text-[#1F4D3A]">
                      {rev.status} · {rev.location_name || 'Địa điểm'} · {rev.tourist_name} ·{' '}
                      <span className="text-[#D6A85B]">{'★'.repeat(rev.rating)}</span>
                    </p>
                    <p className="mt-1 text-sm text-[#26352D]">{rev.comment}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleModerateReview(rev.id, 'VISIBLE')}
                      className="rounded-xl bg-[#1F4D3A] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Hiển thị
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleModerateReview(rev.id, 'HIDDEN')}
                      className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700"
                    >
                      Ẩn
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : tab === 'ai_plans' ? (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm">
                <h2 className="font-display text-lg font-bold text-[#26352D]">
                  Phiên tư vấn AI gần đây ({overview?.recent_consultations.length ?? 0})
                </h2>
                {!overview?.recent_consultations.length ? (
                  <p className="mt-4 text-sm text-[#53645B]">Chưa có phiên tư vấn AI nào được lưu.</p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {overview.recent_consultations.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-2xl border border-[#26352D]/10 bg-[#F8F5EF]/60 p-4 text-xs"
                      >
                        <div className="flex justify-between font-semibold text-[#1F4D3A]">
                          <span>
                            {c.model_name || 'AI'} · {c.proposal_count} điểm
                          </span>
                          <span className="text-[#53645B]">{formatDateVi(c.created_at)}</span>
                        </div>
                        <p className="mt-1.5 font-medium text-[#26352D]">{c.question}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm">
                <h2 className="font-display text-lg font-bold text-[#26352D]">
                  Lịch trình du khách ({overview?.recent_plans.length ?? 0})
                </h2>
                {!overview?.recent_plans.length ? (
                  <p className="mt-4 text-sm text-[#53645B]">Chưa có lịch trình nào được tạo.</p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {overview.recent_plans.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-2xl border border-[#26352D]/10 bg-[#F8F5EF]/60 p-4 text-xs"
                      >
                        <div className="flex justify-between font-semibold text-[#1F4D3A]">
                          <span>{p.status}</span>
                          <span className="tabular-nums">{formatVnd(p.total_cost)}</span>
                        </div>
                        <p className="mt-1 font-semibold text-[#26352D]">{p.name}</p>
                        <p className="mt-0.5 text-[#53645B]">
                          {p.tourist_name} · {p.stop_count} điểm dừng ·{' '}
                          {formatDateVi(p.start_date)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <input
                type="search"
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                placeholder="Lọc theo hành động hoặc đối tượng (ví dụ: LOCATION, SUPPLIER, ACCOUNT)..."
                className="w-full rounded-xl border border-[#26352D]/15 bg-white px-3.5 py-2.5 text-sm"
              />
              {filteredAuditLogs.length === 0 ? (
                <div className="rounded-2xl bg-white p-8 text-center text-sm text-[#53645B]">
                  Chưa có bản ghi nhật ký phù hợp.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredAuditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-2xl border border-[#26352D]/10 bg-white p-4 text-xs shadow-sm"
                    >
                      <div className="flex flex-wrap justify-between gap-2 font-semibold text-[#1F4D3A]">
                        <span>{log.action}</span>
                        <span className="text-[#53645B]">{formatDateVi(log.created_at)}</span>
                      </div>
                      <p className="mt-1 text-[#53645B]">
                        Đối tượng: {log.target_type}{' '}
                        {log.target_id ? `(${log.target_id.slice(0, 8)}...)` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

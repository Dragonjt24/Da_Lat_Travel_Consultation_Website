import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { locationsApi, plansApi } from '../services/dalatApi';
import type { Location, Plan } from '../types/api';
import { formatDateVi, formatTimeShort, formatVnd } from '../utils/formatters';

export default function PlansPage() {
  const { isAuthenticated, hasRole } = useAuth();
  const { showToast } = useToast();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);

  const [newName, setNewName] = useState('');
  const [newStart, setNewStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [newEnd, setNewEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const [creating, setCreating] = useState(false);

  const [stopLocationId, setStopLocationId] = useState('');
  const [stopDate, setStopDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [stopStart, setStopStart] = useState('08:30');
  const [stopEnd, setStopEnd] = useState('10:30');
  const [stopCost, setStopCost] = useState(100000);
  const [stopNote, setStopNote] = useState('');

  const loadPlans = useCallback(async () => {
    if (!isAuthenticated || !hasRole('TOURIST')) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [planList, locList] = await Promise.all([
        plansApi.list(),
        locationsApi.list({ limit: 50, sort: 'name' }),
      ]);
      setPlans(planList);
      setLocations(locList);
      if (locList.length > 0 && !stopLocationId) {
        setStopLocationId(locList[0].id);
      }
      if (planList.length > 0) {
        setSelectedId((prev) => (prev && planList.some((p) => p.id === prev) ? prev : planList[0].id));
      } else {
        setSelectedId(null);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tải lịch trình', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, hasRole, showToast, stopLocationId]);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  const selectedPlan = plans.find((p) => p.id === selectedId) ?? null;

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const created = await plansApi.create({
        name: newName.trim(),
        start_date: newStart,
        end_date: newEnd,
        status: 'ACTIVE',
      });
      setNewName('');
      setPlans((prev) => [created, ...prev]);
      setSelectedId(created.id);
      showToast('Đã tạo lịch trình mới', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tạo lịch trình', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleDeletePlan = async (planId: string) => {
    try {
      await plansApi.remove(planId);
      setPlans((prev) => prev.filter((p) => p.id !== planId));
      showToast('Đã xóa lịch trình', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa lịch trình', 'error');
    }
  };

  const handleStatusChange = async (planId: string, status: Plan['status']) => {
    try {
      const updated = await plansApi.update(planId, { status });
      setPlans((prev) => prev.map((p) => (p.id === planId ? updated : p)));
      showToast('Đã cập nhật trạng thái lịch trình', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật', 'error');
    }
  };

  const handleAddStop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan || !stopLocationId) return;
    try {
      const updated = await plansApi.addItem(selectedPlan.id, {
        location_id: stopLocationId,
        visit_date: stopDate,
        start_time: stopStart ? `${stopStart}:00` : null,
        end_time: stopEnd ? `${stopEnd}:00` : null,
        cost: Number(stopCost) || 0,
        note: stopNote.trim() || null,
        order_index: selectedPlan.details.length,
      });
      setPlans((prev) => prev.map((p) => (p.id === selectedPlan.id ? updated : p)));
      setStopNote('');
      showToast('Đã thêm điểm dừng vào lịch trình', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể thêm điểm dừng', 'error');
    }
  };

  const handleRemoveStop = async (itemId: string) => {
    if (!selectedPlan) return;
    try {
      const updated = await plansApi.removeItem(selectedPlan.id, itemId);
      setPlans((prev) => prev.map((p) => (p.id === selectedPlan.id ? updated : p)));
      showToast('Đã xóa điểm dừng', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa điểm dừng', 'error');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-[#26352D]">Lịch trình cá nhân</h1>
        <p className="mt-3 text-sm text-[#53645B]">
          Đăng nhập bằng tài khoản Du khách để lập kế hoạch tham quan và theo dõi chi phí chuyến đi.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/auth/login"
            className="rounded-xl bg-[#1F4D3A] px-6 py-3 text-sm font-semibold text-[#F8F5EF]"
          >
            Đăng nhập
          </Link>
          <Link
            to="/ai"
            className="rounded-xl border border-[#1F4D3A]/25 bg-white px-6 py-3 text-sm font-semibold text-[#1F4D3A]"
          >
            Dùng thử tư vấn AI
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#26352D]/10 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#1F4D3A]">
            Kế hoạch chuyến đi
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold text-[#26352D]">
            Lịch trình cá nhân
          </h1>
        </div>
        <Link
          to="/ai"
          className="rounded-xl bg-[#D6A85B] px-5 py-2.5 text-sm font-semibold text-[#163829]"
        >
          + Tạo bằng Trợ lý AI
        </Link>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left: Create & List */}
        <div className="space-y-6 lg:col-span-4">
          <form
            onSubmit={handleCreatePlan}
            className="space-y-3 rounded-2xl border border-[#26352D]/10 bg-white p-5 shadow-sm"
          >
            <h2 className="font-semibold text-[#1F4D3A]">Tạo lịch trình thủ công</h2>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ví dụ: Đà Lạt cuối tuần 2N1Đ"
              className="w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={newStart}
                onChange={(e) => setNewStart(e.target.value)}
                className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2 text-xs"
              />
              <input
                type="date"
                value={newEnd}
                onChange={(e) => setNewEnd(e.target.value)}
                className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={creating}
              className="w-full rounded-xl bg-[#1F4D3A] py-2.5 text-sm font-semibold text-[#F8F5EF]"
            >
              {creating ? 'Đang tạo...' : 'Tạo lịch trình'}
            </button>
          </form>

          <div className="space-y-2.5">
            {loading ? (
              <div className="h-24 animate-pulse rounded-2xl bg-[#DDEBE3]/60" />
            ) : plans.length === 0 ? (
              <div className="rounded-2xl border border-[#26352D]/10 bg-white p-6 text-center text-sm text-[#53645B]">
                Bạn chưa có lịch trình nào.
              </div>
            ) : (
              plans.map((plan) => (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(plan.id);
                    setStopDate(plan.start_date);
                  }}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    selectedId === plan.id
                      ? 'border-[#1F4D3A] bg-[#DDEBE3]/40 shadow-sm'
                      : 'border-[#26352D]/10 bg-white hover:border-[#1F4D3A]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-[#26352D]">{plan.name}</h3>
                    <span className="text-[11px] font-semibold text-[#1F4D3A]">{plan.status}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#53645B]">
                    {formatDateVi(plan.start_date)} – {formatDateVi(plan.end_date)} ·{' '}
                    <span className="tabular-nums font-medium text-[#1F4D3A]">
                      {formatVnd(plan.total_cost)}
                    </span>
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right: Selected Plan Details */}
        <div className="lg:col-span-8">
          {!selectedPlan ? (
            <div className="rounded-3xl border border-dashed border-[#26352D]/20 bg-white/70 p-12 text-center text-sm text-[#53645B]">
              Chọn một lịch trình ở cột bên trái hoặc tạo lịch trình mới để quản lý điểm dừng.
            </div>
          ) : (
            <div className="space-y-6 rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#26352D]/10 pb-5">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#26352D]">
                    {selectedPlan.name}
                  </h2>
                  <p className="mt-1 text-sm text-[#53645B]">
                    {formatDateVi(selectedPlan.start_date)} – {formatDateVi(selectedPlan.end_date)} ·
                    Tổng dự kiến:{' '}
                    <span className="tabular-nums font-bold text-[#1F4D3A]">
                      {formatVnd(selectedPlan.total_cost)}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={selectedPlan.status}
                    onChange={(e) =>
                      void handleStatusChange(selectedPlan.id, e.target.value as Plan['status'])
                    }
                    className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF] px-3 py-2 text-xs font-semibold"
                  >
                    <option value="DRAFT">Nháp (DRAFT)</option>
                    <option value="ACTIVE">Đang áp dụng (ACTIVE)</option>
                    <option value="COMPLETED">Hoàn thành</option>
                    <option value="CANCELLED">Đã hủy</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleDeletePlan(selectedPlan.id)}
                    className="rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    Xóa
                  </button>
                </div>
              </div>

              {/* Add stop form */}
              <form
                onSubmit={handleAddStop}
                className="grid gap-3 rounded-2xl bg-[#F8F5EF] p-4 sm:grid-cols-6"
              >
                <select
                  value={stopLocationId}
                  onChange={(e) => setStopLocationId(e.target.value)}
                  className="rounded-xl border border-[#26352D]/15 bg-white px-3 py-2 text-sm sm:col-span-2"
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={stopDate}
                  onChange={(e) => setStopDate(e.target.value)}
                  className="rounded-xl border border-[#26352D]/15 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="time"
                  value={stopStart}
                  onChange={(e) => setStopStart(e.target.value)}
                  className="rounded-xl border border-[#26352D]/15 bg-white px-2.5 py-2 text-xs"
                />
                <input
                  type="time"
                  value={stopEnd}
                  onChange={(e) => setStopEnd(e.target.value)}
                  className="rounded-xl border border-[#26352D]/15 bg-white px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={stopCost}
                  onChange={(e) => setStopCost(Number(e.target.value))}
                  placeholder="Chi phí"
                  className="rounded-xl border border-[#26352D]/15 bg-white px-3 py-2 text-xs tabular-nums"
                />
                <input
                  type="text"
                  value={stopNote}
                  onChange={(e) => setStopNote(e.target.value)}
                  placeholder="Ghi chú (tùy chọn)..."
                  className="rounded-xl border border-[#26352D]/15 bg-white px-3 py-2 text-xs sm:col-span-4"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#1F4D3A] px-4 py-2 text-xs font-semibold text-[#F8F5EF] sm:col-span-2"
                >
                  + Thêm điểm dừng
                </button>
              </form>

              {/* Stops List */}
              {selectedPlan.details.length === 0 ? (
                <p className="text-sm text-[#53645B]">
                  Chưa có điểm dừng nào trong lịch trình này. Hãy thêm địa điểm ở biểu mẫu phía trên.
                </p>
              ) : (
                <div className="space-y-3">
                  {selectedPlan.details.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#26352D]/10 p-4"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#1F4D3A]">
                          {formatDateVi(item.visit_date)}
                          {item.start_time && item.end_time
                            ? ` · ${formatTimeShort(item.start_time)}–${formatTimeShort(item.end_time)}`
                            : ''}
                        </p>
                        <Link
                          to={`/locations/${item.location_id}`}
                          className="mt-0.5 block font-semibold text-[#26352D] hover:underline"
                        >
                          {item.location_name}
                        </Link>
                        <p className="text-xs text-[#53645B]">
                          {item.note || item.description || item.location_address}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="tabular-nums text-sm font-semibold text-[#1F4D3A]">
                          {formatVnd(item.cost)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleRemoveStop(item.id)}
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

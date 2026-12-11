import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { aiApi, locationsApi } from '../services/dalatApi';
import type {
  ConsultationHistoryItem,
  Location,
  RecommendationItem,
  RecommendationOutput,
} from '../types/api';
import { formatDateVi, formatTimeShort, formatVnd } from '../utils/formatters';

const PREFERENCE_OPTIONS = [
  'Thiên nhiên & Ngắm cảnh',
  'Cà phê & Check-in',
  'Ẩm thực địa phương',
  'Văn hóa & Tâm linh',
  'Trải nghiệm & Phiêu lưu',
  'Săn mây',
  'Nghỉ dưỡng yên tĩnh',
];

const COMPANION_OPTIONS = ['Cặp đôi', 'Gia đình', 'Nhóm bạn', 'Đi một mình'];
const TRANSPORT_OPTIONS = ['Xe máy', 'Ô tô riêng / Taxi', 'Thuê xe du lịch', 'Đi bộ kết hợp taxi'];
const TIME_OF_DAY_OPTIONS = ['Cả ngày', 'Sáng - Chiều', 'Chiều - Tối'];

export default function AiPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, hasRole } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'consult' | 'history'>('consult');
  const [locations, setLocations] = useState<Location[]>([]);

  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [durationDays, setDurationDays] = useState(2);
  const [budget, setBudget] = useState(2000000);
  const [numberOfPeople, setNumberOfPeople] = useState(2);
  const [companionType, setCompanionType] = useState('Cặp đôi');
  const [transport, setTransport] = useState('Xe máy');
  const [timeOfDay, setTimeOfDay] = useState('Cả ngày');
  const [departurePoint, setDeparturePoint] = useState('Chợ Đà Lạt / Phường 1');
  const [preferences, setPreferences] = useState<string[]>([
    'Thiên nhiên & Ngắm cảnh',
    'Cà phê & Check-in',
  ]);
  const [priorityIds, setPriorityIds] = useState<string[]>(() => {
    const p = searchParams.get('priority');
    return p ? [p] : [];
  });

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<RecommendationOutput | null>(null);
  const [planName, setPlanName] = useState('Lịch trình Đà Lạt AI');
  const [savingPlan, setSavingPlan] = useState(false);

  const [history, setHistory] = useState<ConsultationHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    locationsApi
      .list({ limit: 50, sort: 'rating' })
      .then(setLocations)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (tab === 'history' && isAuthenticated && hasRole('TOURIST')) {
      setLoadingHistory(true);
      aiApi
        .history()
        .then(setHistory)
        .catch((err) => {
          showToast(err instanceof Error ? err.message : 'Không thể tải lịch sử tư vấn', 'error');
        })
        .finally(() => setLoadingHistory(false));
    }
  }, [tab, isAuthenticated, hasRole, showToast]);

  const togglePreference = (item: string) => {
    setPreferences((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    );
  };

  const togglePriority = (id: string) => {
    setPriorityIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 10 ? [...prev, id] : prev,
    );
  };

  const handleConsult = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await aiApi.consult({
        start_date: startDate || null,
        duration_days: durationDays,
        budget,
        number_of_people: numberOfPeople,
        companion_type: companionType,
        transport,
        time_of_day: timeOfDay,
        departure_point: departurePoint.trim() || null,
        preferences,
        priority_location_ids: priorityIds,
      });
      setResult(data);
      setPlanName(`Đà Lạt ${durationDays}N - ${companionType}`);
      showToast('Đã tạo gợi ý lịch trình Đà Lạt', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tạo gợi ý AI', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAsPlan = async () => {
    if (!result?.consultation_id) {
      showToast('Vui lòng đăng nhập tài khoản Du khách trước khi tư vấn để lưu thành lịch trình', 'info');
      navigate('/auth/login');
      return;
    }
    if (!planName.trim()) {
      showToast('Vui lòng nhập tên lịch trình', 'error');
      return;
    }
    setSavingPlan(true);
    try {
      await aiApi.savePlan(result.consultation_id, planName.trim(), startDate);
      showToast('Đã lưu thành lịch trình cá nhân!', 'success');
      navigate('/plans');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu lịch trình', 'error');
    } finally {
      setSavingPlan(false);
    }
  };

  const groupedByDay = useMemo(() => {
    if (!result) return [];
    const map = new Map<number, RecommendationItem[]>();
    for (const item of result.proposals) {
      const list = map.get(item.day) ?? [];
      list.push(item);
      map.set(item.day, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [result]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#26352D]/10 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#1F4D3A]">
            Trợ lý AI Đà Lạt
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold text-[#26352D] sm:text-4xl">
            Tư vấn lịch trình cá nhân hóa
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#53645B]">
            Đề xuất lộ trình tham quan theo ngày, ngân sách và sở thích từ dữ liệu địa điểm thực tế.
          </p>
        </div>

        <div className="flex gap-2 rounded-xl border border-[#26352D]/15 bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('consult')}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === 'consult' ? 'bg-[#1F4D3A] text-[#F8F5EF]' : 'text-[#53645B] hover:text-[#26352D]'
            }`}
          >
            Tạo lịch trình mới
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === 'history' ? 'bg-[#1F4D3A] text-[#F8F5EF]' : 'text-[#53645B] hover:text-[#26352D]'
            }`}
          >
            Lịch sử tư vấn
          </button>
        </div>
      </div>

      {tab === 'history' ? (
        <div className="mt-8">
          {!isAuthenticated || !hasRole('TOURIST') ? (
            <div className="rounded-3xl border border-[#26352D]/10 bg-white p-10 text-center">
              <p className="text-sm text-[#53645B]">
                Đăng nhập tài khoản Du khách để xem lại lịch sử tư vấn AI và chuyển đổi thành lịch trình.
              </p>
              <Link
                to="/auth/login"
                className="mt-4 inline-block rounded-xl bg-[#1F4D3A] px-5 py-2.5 text-sm font-semibold text-[#F8F5EF]"
              >
                Đăng nhập
              </Link>
            </div>
          ) : loadingHistory ? (
            <div className="space-y-4">
              <div className="h-28 animate-pulse rounded-2xl bg-[#DDEBE3]/60" />
              <div className="h-28 animate-pulse rounded-2xl bg-[#DDEBE3]/60" />
            </div>
          ) : history.length === 0 ? (
            <div className="rounded-3xl border border-[#26352D]/10 bg-white p-10 text-center text-sm text-[#53645B]">
              Bạn chưa có phiên tư vấn AI nào được lưu.
            </div>
          ) : (
            <div className="space-y-5">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#26352D]/10 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold text-[#1F4D3A]">{item.question}</h2>
                    <span className="text-xs text-[#53645B]">
                      {formatDateVi(item.created_at)} · {item.model_name || 'AI'}
                    </span>
                  </div>
                  {item.response && (
                    <p className="mt-2 text-sm text-[#53645B]">{item.response}</p>
                  )}
                  <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {item.proposals.map((p, idx) => (
                      <Link
                        key={`${p.location_id}-${idx}`}
                        to={`/locations/${p.location_id}`}
                        className="rounded-xl border border-[#26352D]/10 bg-[#F8F5EF]/70 p-3 text-xs transition hover:border-[#1F4D3A]"
                      >
                        <span className="font-semibold text-[#1F4D3A]">
                          Ngày {p.day} · {p.session_period}
                        </span>
                        <div className="mt-1 font-medium text-[#26352D]">{p.location_name}</div>
                        <div className="mt-1 text-[#53645B] tabular-nums">
                          Dự kiến {formatVnd(p.estimated_cost)}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Consultation Form */}
          <form
            onSubmit={handleConsult}
            className="space-y-5 rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm lg:col-span-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Ngày khởi hành
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Số ngày (1–30)
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={durationDays}
                  onChange={(e) => setDurationDays(Math.max(1, Number(e.target.value)))}
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2.5 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Tổng ngân sách (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={budget}
                  onChange={(e) => setBudget(Math.max(0, Number(e.target.value)))}
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2.5 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Số người đi
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={numberOfPeople}
                  onChange={(e) => setNumberOfPeople(Math.max(1, Number(e.target.value)))}
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2.5 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Nhóm đồng hành
                </label>
                <select
                  value={companionType}
                  onChange={(e) => setCompanionType(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2.5 text-sm"
                >
                  {COMPANION_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Phương tiện
                </label>
                <select
                  value={transport}
                  onChange={(e) => setTransport(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2.5 text-sm"
                >
                  {TRANSPORT_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Khung giờ ưu tiên
                </label>
                <select
                  value={timeOfDay}
                  onChange={(e) => setTimeOfDay(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2.5 text-sm"
                >
                  {TIME_OF_DAY_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Điểm xuất phát
                </label>
                <input
                  type="text"
                  value={departurePoint}
                  onChange={(e) => setDeparturePoint(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                Sở thích & phong cách
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {PREFERENCE_OPTIONS.map((item) => {
                  const selected = preferences.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => togglePreference(item)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                        selected
                          ? 'bg-[#1F4D3A] text-[#F8F5EF]'
                          : 'border border-[#26352D]/15 bg-[#F8F5EF] text-[#26352D] hover:bg-[#DDEBE3]'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            {locations.length > 0 && (
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Địa điểm ưu tiên muốn ghé (tuỳ chọn)
                </span>
                <div className="mt-2 flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-[#26352D]/10 p-2.5">
                  {locations.slice(0, 14).map((loc) => {
                    const active = priorityIds.includes(loc.id);
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => togglePriority(loc.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs transition ${
                          active
                            ? 'bg-[#D6A85B] font-semibold text-[#163829]'
                            : 'bg-[#F8F5EF] text-[#53645B] hover:text-[#26352D]'
                        }`}
                      >
                        {loc.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#1F4D3A] py-3.5 text-sm font-semibold text-[#F8F5EF] shadow-sm transition hover:bg-[#163829] disabled:opacity-60"
            >
              {submitting ? 'Đang thiết kế lịch trình...' : 'Tạo gợi ý lịch trình AI'}
            </button>
          </form>

          {/* Recommendation Result */}
          <div className="lg:col-span-7">
            {submitting ? (
              <div className="space-y-4 rounded-3xl border border-[#26352D]/10 bg-white p-8">
                <div className="h-6 w-2/3 animate-pulse rounded bg-[#DDEBE3]" />
                <div className="h-4 w-full animate-pulse rounded bg-[#DDEBE3]/60" />
                <div className="h-32 w-full animate-pulse rounded-2xl bg-[#DDEBE3]/50" />
                <div className="h-32 w-full animate-pulse rounded-2xl bg-[#DDEBE3]/50" />
              </div>
            ) : !result ? (
              <div className="flex h-full flex-col items-center justify-center rounded-3xl border border-dashed border-[#26352D]/20 bg-white/70 p-10 text-center">
                <img
                  src="/images/dalat-garden-cafe.jpg"
                  alt="Không gian Đà Lạt"
                  className="mb-5 h-44 w-72 rounded-2xl object-cover shadow-sm"
                />
                <h2 className="font-display text-2xl font-bold text-[#26352D]">
                  Sẵn sàng phác thảo chuyến đi của bạn
                </h2>
                <p className="mt-2 max-w-md text-sm text-[#53645B]">
                  Điền thông tin bên trái và nhấn nút tạo gợi ý để nhận lịch trình chi tiết từng buổi
                  trong ngày kèm chi phí ước tính.
                </p>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="rounded-3xl border border-[#1F4D3A]/20 bg-[#1F4D3A] p-6 text-[#F8F5EF] shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#D6A85B]">
                    <span className="font-semibold uppercase tracking-wider">
                      Kết quả tư vấn ({result.provider_used})
                    </span>
                    <span className="tabular-nums">
                      Tổng dự kiến:{' '}
                      {formatVnd(
                        result.proposals.reduce((acc, p) => acc + Number(p.estimated_cost || 0), 0),
                      )}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#DDEBE3]">{result.summary}</p>

                  {/* Save as plan bar */}
                  <div className="mt-5 flex flex-col gap-2.5 border-t border-white/15 pt-4 sm:flex-row">
                    <input
                      type="text"
                      value={planName}
                      onChange={(e) => setPlanName(e.target.value)}
                      placeholder="Tên lịch trình khi lưu..."
                      className="flex-1 rounded-xl bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-[#DDEBE3]/70 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSaveAsPlan()}
                      disabled={savingPlan}
                      className="rounded-xl bg-[#D6A85B] px-5 py-2.5 text-sm font-semibold text-[#163829] transition hover:bg-[#e4bc75] disabled:opacity-60"
                    >
                      {savingPlan ? 'Đang lưu...' : 'Lưu thành lịch trình'}
                    </button>
                  </div>
                </div>

                {groupedByDay.map(([day, items]) => (
                  <div
                    key={day}
                    className="rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm"
                  >
                    <h3 className="font-display text-xl font-bold text-[#1F4D3A]">
                      Ngày {day}
                    </h3>
                    <div className="mt-4 space-y-4">
                      {items.map((item, idx) => (
                        <div
                          key={`${item.location_id}-${idx}`}
                          className="rounded-2xl border border-[#26352D]/10 bg-[#F8F5EF]/60 p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <span className="text-xs font-semibold uppercase tracking-wider text-[#1F4D3A]">
                                {item.session_period}
                                {item.start_time && item.end_time
                                  ? ` · ${formatTimeShort(item.start_time)}–${formatTimeShort(item.end_time)}`
                                  : ''}
                              </span>
                              <Link
                                to={`/locations/${item.location_id}`}
                                className="mt-1 block text-base font-bold text-[#26352D] hover:text-[#1F4D3A] hover:underline"
                              >
                                {item.location_name}
                              </Link>
                              <p className="text-xs text-[#53645B]">{item.location_address}</p>
                            </div>
                            <div className="text-right">
                              <span className="tabular-nums text-sm font-semibold text-[#1F4D3A]">
                                {formatVnd(item.estimated_cost)}
                              </span>
                              <div className="text-[11px] text-[#53645B] tabular-nums">
                                Phù hợp {Number(item.score).toFixed(0)}%
                              </div>
                            </div>
                          </div>
                          <p className="mt-2.5 text-sm text-[#53645B]">{item.reason}</p>
                          {item.transport_note && (
                            <p className="mt-1.5 text-xs text-[#1F4D3A]">
                              Di chuyển: {item.transport_note}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import LocationCard from '../components/tourism/LocationCard';
import { LocationCardSkeleton } from '../components/ui/Skeletons';
import { useAuth } from '../context/AuthContext';
import { bookmarksApi, locationsApi, reviewsApi } from '../services/dalatApi';
import type { Category, Location, ReviewItem } from '../types/api';
import { formatDateVi } from '../utils/formatters';

export default function HomePage() {
  const navigate = useNavigate();
  const { isAuthenticated, hasRole } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Location[]>([]);
  const [topRated, setTopRated] = useState<Location[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadHome() {
      setLoading(true);
      setError(null);
      try {
        const [cats, featLocs, ratedLocs, recentRevs] = await Promise.all([
          locationsApi.categories(),
          locationsApi.list({ featured_only: true, limit: 6, sort: 'rating' }),
          locationsApi.list({ limit: 3, sort: 'rating' }),
          reviewsApi.recent(4),
        ]);
        if (!active) return;
        setCategories(cats);
        setFeatured(featLocs);
        setTopRated(ratedLocs);
        setReviews(recentRevs);

        if (isAuthenticated && hasRole('TOURIST')) {
          try {
            const bms = await bookmarksApi.list();
            if (active) setBookmarkedIds(new Set(bms.map((b) => b.location_id)));
          } catch {
            // Optional tourist state
          }
        } else {
          setBookmarkedIds(new Set());
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu trang chủ');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadHome();
    return () => {
      active = false;
    };
  }, [isAuthenticated, hasRole]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/locations?search=${encodeURIComponent(q)}` : '/locations');
  };

  const handleBookmarkChange = (locationId: string, saved: boolean) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (saved) next.add(locationId);
      else next.delete(locationId);
      return next;
    });
  };

  return (
    <div className="bg-[#F8F5EF]">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-[#163829] text-[#F8F5EF]">
        <img
          src="/images/dalat-hero.jpg"
          alt="Rừng thông và mặt hồ Đà Lạt trong sương sớm"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#163829]/90 via-[#1F4D3A]/75 to-[#163829]/45" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-2xl"
          >
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#D6A85B]">
              Cao nguyên Lâm Viên · Đà Lạt
            </p>
            <h1 className="font-display mt-3 text-4xl font-bold leading-tight text-[#F8F5EF] sm:text-5xl lg:text-6xl">
              Chạm vào nhịp thở dịu êm giữa rừng thông Đà Lạt
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#DDEBE3] sm:text-lg">
              Khám phá điểm đến bản địa, đọc đánh giá thực tế và để trợ lý AI thiết kế lịch trình
              cá nhân hóa theo ngân sách và sở thích của bạn.
            </p>

            {/* Search bar */}
            <form
              onSubmit={handleSearch}
              className="mt-8 flex flex-col gap-2.5 rounded-2xl bg-[#F8F5EF] p-2 shadow-xl sm:flex-row sm:items-center"
            >
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm đồi chè, hồ nước, quán cà phê vườn hoa..."
                aria-label="Tìm kiếm địa điểm Đà Lạt"
                className="flex-1 rounded-xl bg-transparent px-4 py-3 text-sm text-[#26352D] placeholder:text-[#53645B] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#1F4D3A] px-6 py-3 text-sm font-semibold text-[#F8F5EF] transition hover:bg-[#163829]"
              >
                Tìm địa điểm
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
              <Link
                to="/ai"
                className="inline-flex items-center gap-2 rounded-xl bg-[#D6A85B] px-5 py-2.5 font-semibold text-[#163829] shadow-sm transition hover:bg-[#e0b872]"
              >
                Tư vấn lịch trình AI
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                to="/locations"
                className="inline-flex items-center gap-1.5 font-medium text-[#DDEBE3] underline-offset-4 hover:text-white hover:underline"
              >
                Xem tất cả điểm đến
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Categories Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#1F4D3A]">
              Chủ đề trải nghiệm
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-[#26352D] sm:text-3xl">
              Danh mục du lịch Đà Lạt
            </h2>
          </div>
          <Link to="/locations" className="text-sm font-semibold text-[#1F4D3A] hover:underline">
            Khám phá toàn bộ →
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/locations?type_id=${encodeURIComponent(cat.id)}`}
              className="group rounded-2xl border border-[#26352D]/10 bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#1F4D3A]/40 hover:shadow-md"
            >
              <h3 className="font-semibold text-[#1F4D3A] group-hover:text-[#163829]">
                {cat.name}
              </h3>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#53645B]">
                {cat.description || 'Khám phá những địa điểm được tuyển chọn tại Đà Lạt.'}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Featured Locations */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#1F4D3A]">
              Tuyển chọn bản địa
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-[#26352D] sm:text-3xl">
              Địa điểm nổi bật
            </h2>
          </div>
          <Link to="/locations?featured_only=true" className="text-sm font-semibold text-[#1F4D3A] hover:underline">
            Xem thêm điểm nổi bật →
          </Link>
        </div>

        {error && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
            {error}
          </div>
        )}

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 3 }).map((_, idx) => <LocationCardSkeleton key={idx} />)
            : featured.slice(0, 6).map((loc) => (
                <LocationCard
                  key={loc.id}
                  location={loc}
                  bookmarked={bookmarkedIds.has(loc.id)}
                  onBookmarkChange={handleBookmarkChange}
                />
              ))}
        </div>
      </section>

      {/* 4. Top Rated Locations */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#1F4D3A]">
              Du khách bình chọn
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-[#26352D] sm:text-3xl">
              Địa điểm được đánh giá cao
            </h2>
          </div>
          <Link to="/locations?sort=rating" className="text-sm font-semibold text-[#1F4D3A] hover:underline">
            Xếp hạng cao nhất →
          </Link>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 3 }).map((_, idx) => <LocationCardSkeleton key={idx} />)
            : topRated.map((loc) => (
                <LocationCard
                  key={loc.id}
                  location={loc}
                  bookmarked={bookmarkedIds.has(loc.id)}
                  onBookmarkChange={handleBookmarkChange}
                />
              ))}
        </div>
      </section>

      {/* 5. AI Itinerary Showcase */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid overflow-hidden rounded-3xl bg-[#1F4D3A] text-[#F8F5EF] shadow-lg lg:grid-cols-12">
          <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#D6A85B]">
              Trợ lý lập kế hoạch thông minh
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold leading-snug sm:text-4xl">
              Gợi ý lịch trình AI cá nhân hóa theo ngày & ngân sách
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#DDEBE3] sm:text-base">
              Nhập số ngày đi, tổng ngân sách, số thành viên, phương tiện di chuyển và các điểm ưu
              tiên. Hệ thống sẽ tổng hợp lịch trình từ dữ liệu địa điểm thực tế tại Đà Lạt để bạn
              lưu ngay vào kế hoạch cá nhân.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/ai"
                className="rounded-xl bg-[#D6A85B] px-6 py-3 text-sm font-semibold text-[#163829] transition hover:bg-[#e2b974]"
              >
                Tạo lịch trình ngay
              </Link>
              <Link
                to="/plans"
                className="rounded-xl border border-[#DDEBE3]/30 px-5 py-3 text-sm font-medium text-[#F8F5EF] transition hover:bg-white/10"
              >
                Xem lịch trình đã lưu
              </Link>
            </div>
          </div>
          <div className="relative min-h-[260px] lg:col-span-5">
            <img
              src="/images/dalat-tea-hills.jpg"
              alt="Đồi chè Cầu Đất Đà Lạt trong ánh nắng sớm"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 6. Traveler Reviews Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#1F4D3A]">
            Cảm nhận thực tế
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold text-[#26352D] sm:text-3xl">
            Đánh giá & trải nghiệm từ du khách
          </h2>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="flex flex-col justify-between rounded-2xl border border-[#26352D]/10 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#D6A85B] tabular-nums">
                    {'★'.repeat(rev.rating)}
                    {'☆'.repeat(Math.max(0, 5 - rev.rating))}
                  </span>
                  {rev.is_sample && (
                    <span className="text-[11px] font-medium text-[#53645B]">Mẫu tham khảo</span>
                  )}
                </div>
                {rev.location_name && (
                  <Link
                    to={`/locations/${rev.location_id}`}
                    className="mt-2 block text-sm font-semibold text-[#1F4D3A] hover:underline"
                  >
                    {rev.location_name}
                  </Link>
                )}
                <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-[#53645B]">
                  {rev.comment || 'Trải nghiệm tuyệt vời tại Đà Lạt.'}
                </p>
              </div>
              <div className="mt-4 border-t border-[#26352D]/10 pt-3 text-xs text-[#53645B]">
                <span className="font-semibold text-[#26352D]">{rev.tourist_name}</span>
                {' · '}
                <span>{formatDateVi(rev.created_at)}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

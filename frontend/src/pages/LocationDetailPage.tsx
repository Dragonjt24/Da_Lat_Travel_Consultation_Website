import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { bookmarksApi, locationsApi, reviewsApi } from '../services/dalatApi';
import type { LocationDetail } from '../types/api';
import { formatDateVi, formatPriceRange, formatTimeShort, formatVnd } from '../utils/formatters';

export default function LocationDetailPage() {
  const { locationId } = useParams<{ locationId: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, hasRole, user } = useAuth();
  const { showToast } = useToast();

  const [detail, setDetail] = useState<LocationDetail | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!locationId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await locationsApi.detail(locationId);
      setDetail(data);
      const primary = data.images.find((i) => i.is_primary) ?? data.images[0];
      setActiveImage(primary?.image_url ?? data.image_url ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải thông tin địa điểm');
    } finally {
      setLoading(false);
    }
  }, [locationId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleToggleBookmark = async () => {
    if (!detail) return;
    if (!isAuthenticated) {
      showToast('Vui lòng đăng nhập để lưu địa điểm yêu thích', 'info');
      navigate('/auth/login');
      return;
    }
    if (!hasRole('TOURIST')) {
      showToast('Tính năng yêu thích dành cho Du khách', 'info');
      return;
    }
    try {
      if (detail.is_bookmarked) {
        await bookmarksApi.remove(detail.id);
        setDetail({ ...detail, is_bookmarked: false });
        showToast('Đã bỏ khỏi danh sách yêu thích', 'info');
      } else {
        await bookmarksApi.add(detail.id);
        setDetail({ ...detail, is_bookmarked: true });
        showToast('Đã lưu vào danh sách yêu thích', 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật yêu thích', 'error');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    if (!isAuthenticated) {
      navigate('/auth/login');
      return;
    }
    setSubmittingReview(true);
    try {
      await reviewsApi.create({
        location_id: detail.id,
        rating,
        comment: comment.trim() || undefined,
      });
      setComment('');
      showToast('Cảm ơn bạn đã gửi đánh giá!', 'success');
      await loadDetail();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể gửi đánh giá', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      await reviewsApi.remove(reviewId);
      showToast('Đã xóa đánh giá', 'info');
      await loadDetail();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa đánh giá', 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-8 w-48 animate-pulse rounded bg-[#DDEBE3]" />
        <div className="mt-6 aspect-[16/7] w-full animate-pulse rounded-3xl bg-[#DDEBE3]/60" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#26352D]">Không tìm thấy địa điểm</h1>
        <p className="mt-2 text-sm text-[#53645B]">{error}</p>
        <Link
          to="/locations"
          className="mt-6 inline-block rounded-xl bg-[#1F4D3A] px-5 py-2.5 text-sm font-semibold text-[#F8F5EF]"
        >
          Quay lại danh sách
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-[#53645B]">
        <Link to="/" className="hover:text-[#1F4D3A]">Trang chủ</Link>
        <span>/</span>
        <Link to="/locations" className="hover:text-[#1F4D3A]">Địa điểm</Link>
        <span>/</span>
        <span className="truncate font-medium text-[#26352D]">{detail.name}</span>
      </nav>

      {/* Main Grid */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-3xl border border-[#26352D]/10 bg-[#DDEBE3]">
            {activeImage ? (
              <img
                src={activeImage}
                alt={detail.name}
                referrerPolicy="no-referrer"
                className="aspect-[16/10] w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[16/10] w-full items-center justify-center bg-gradient-to-br from-[#1F4D3A] to-[#2F6B51] text-[#F8F5EF]">
                <span className="font-display text-2xl">{detail.name}</span>
              </div>
            )}
          </div>

          {detail.images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {detail.images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImage(img.image_url)}
                  className={`h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    activeImage === img.image_url ? 'border-[#1F4D3A]' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img.image_url}
                    alt={img.alt_text || detail.name}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info Panel */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm sm:p-8 lg:col-span-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1F4D3A]">
              <span>
                {detail.categories.map((c) => c.name).join(' · ') || 'Điểm đến Đà Lạt'}
              </span>
              {detail.is_sample && (
                <span className="text-[#53645B]">· Dữ liệu mẫu</span>
              )}
            </div>

            <h1 className="font-display mt-2 text-3xl font-bold text-[#26352D]">
              {detail.name}
            </h1>

            <div className="mt-3 flex items-center gap-3 text-sm">
              <span className="font-semibold text-[#D6A85B] tabular-nums">
                ★ {detail.avg_rating > 0 ? detail.avg_rating.toFixed(1) : 'Chưa có'}
              </span>
              <span className="text-[#53645B] tabular-nums">
                ({detail.review_count} đánh giá)
              </span>
              {detail.supplier_name && (
                <span className="text-[#53645B]">· Bởi {detail.supplier_name}</span>
              )}
            </div>

            <p className="mt-5 text-sm leading-relaxed text-[#53645B]">
              {detail.description || detail.short_description}
            </p>

            <dl className="mt-6 space-y-3 border-t border-[#26352D]/10 pt-5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#53645B]">Địa chỉ</dt>
                <dd className="text-right font-medium text-[#26352D]">{detail.address}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#53645B]">Khu vực</dt>
                <dd className="font-medium text-[#26352D]">{detail.district || 'Đà Lạt'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#53645B]">Giờ mở cửa</dt>
                <dd className="tabular-nums font-medium text-[#26352D]">
                  {formatTimeShort(detail.opening_time)} – {formatTimeShort(detail.closing_time)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#53645B]">Chi phí tham khảo</dt>
                <dd className="tabular-nums font-semibold text-[#1F4D3A]">
                  {formatPriceRange(detail.price_min, detail.price_max)}
                </dd>
              </div>
              {detail.phone && (
                <div className="flex justify-between gap-4">
                  <dt className="text-[#53645B]">Liên hệ</dt>
                  <dd className="tabular-nums font-medium text-[#26352D]">{detail.phone}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleToggleBookmark}
              className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                detail.is_bookmarked
                  ? 'border-[#D6A85B] bg-[#D6A85B]/15 text-[#26352D]'
                  : 'border-[#1F4D3A]/25 bg-white text-[#1F4D3A] hover:bg-[#DDEBE3]/60'
              }`}
            >
              {detail.is_bookmarked ? '★ Đã yêu thích' : '☆ Lưu yêu thích'}
            </button>
            <Link
              to={`/ai?priority=${detail.id}`}
              className="flex items-center justify-center rounded-xl bg-[#1F4D3A] px-4 py-3 text-sm font-semibold text-[#F8F5EF] transition hover:bg-[#163829]"
            >
              Đưa vào lịch trình AI
            </Link>
          </div>
        </div>
      </div>

      {/* Services section */}
      {detail.services.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-[#26352D]">Dịch vụ & Bảng giá</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {detail.services.map((svc) => (
              <div
                key={svc.id}
                className="rounded-2xl border border-[#26352D]/10 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-[#26352D]">{svc.name}</h3>
                  <span className="tabular-nums shrink-0 font-semibold text-[#1F4D3A]">
                    {formatVnd(svc.price)} / {svc.unit}
                  </span>
                </div>
                {svc.description && (
                  <p className="mt-2 text-sm text-[#53645B]">{svc.description}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Reviews Section */}
      <section className="mt-12 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm">
            <h2 className="font-display text-xl font-bold text-[#26352D]">Viết đánh giá của bạn</h2>
            {isAuthenticated && hasRole('TOURIST') ? (
              <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                    Số sao
                  </label>
                  <div className="mt-2 flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                          star <= rating
                            ? 'bg-[#D6A85B] text-[#163829]'
                            : 'bg-[#F8F5EF] text-[#53645B]'
                        }`}
                      >
                        {star} ★
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="review-comment"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]"
                  >
                    Nhận xét trải nghiệm
                  </label>
                  <textarea
                    id="review-comment"
                    rows={4}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Chia sẻ cảm nhận về không gian, dịch vụ, thời điểm ghé thăm..."
                    className="mt-2 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 p-3 text-sm text-[#26352D] focus:border-[#1F4D3A] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full rounded-xl bg-[#1F4D3A] py-3 text-sm font-semibold text-[#F8F5EF] transition hover:bg-[#163829] disabled:opacity-50"
                >
                  {submittingReview ? 'Đang gửi...' : 'Gửi đánh giá'}
                </button>
              </form>
            ) : (
              <div className="mt-4 space-y-3 text-sm text-[#53645B]">
                <p>Đăng nhập bằng tài khoản Du khách để gửi đánh giá cho địa điểm này.</p>
                <Link
                  to="/auth/login"
                  className="inline-block rounded-xl bg-[#1F4D3A] px-5 py-2.5 text-sm font-semibold text-[#F8F5EF]"
                >
                  Đăng nhập ngay
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          <h2 className="font-display text-2xl font-bold text-[#26352D]">
            Đánh giá từ du khách ({detail.reviews.length})
          </h2>
          {detail.reviews.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-[#26352D]/10 bg-white p-6 text-sm text-[#53645B]">
              Chưa có đánh giá nào cho địa điểm này. Hãy là người đầu tiên chia sẻ trải nghiệm!
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {detail.reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-2xl border border-[#26352D]/10 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[#26352D]">{rev.tourist_name}</span>
                      <span className="ml-2 text-xs text-[#53645B]">
                        {formatDateVi(rev.created_at)}
                      </span>
                      {rev.is_sample && (
                        <span className="ml-2 text-xs font-medium text-[#53645B]">· Mẫu</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-[#D6A85B] tabular-nums">
                        {'★'.repeat(rev.rating)}
                      </span>
                      {user && hasRole('TOURIST') && rev.tourist_name === user.full_name && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteReview(rev.id)}
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                  </div>
                  {rev.comment && (
                    <p className="mt-2 text-sm leading-relaxed text-[#53645B]">{rev.comment}</p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

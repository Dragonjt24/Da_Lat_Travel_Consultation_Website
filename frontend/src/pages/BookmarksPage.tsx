import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LocationCard from '../components/tourism/LocationCard';
import { LocationCardSkeleton } from '../components/ui/Skeletons';
import { useAuth } from '../context/AuthContext';
import { bookmarksApi } from '../services/dalatApi';
import type { BookmarkItem } from '../types/api';

export default function BookmarksPage() {
  const { isAuthenticated, hasRole } = useAuth();
  const [items, setItems] = useState<BookmarkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBookmarks = useCallback(async () => {
    if (!isAuthenticated || !hasRole('TOURIST')) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await bookmarksApi.list();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách yêu thích');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, hasRole]);

  useEffect(() => {
    void loadBookmarks();
  }, [loadBookmarks]);

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-[#26352D]">Địa điểm yêu thích</h1>
        <p className="mt-3 text-sm text-[#53645B]">
          Đăng nhập tài khoản Du khách để lưu giữ những địa điểm Đà Lạt bạn muốn ghé thăm.
        </p>
        <Link
          to="/auth/login"
          className="mt-6 inline-block rounded-xl bg-[#1F4D3A] px-6 py-3 text-sm font-semibold text-[#F8F5EF]"
        >
          Đăng nhập
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#26352D]/10 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#1F4D3A]">
            Bộ sưu tập cá nhân
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold text-[#26352D]">
            Địa điểm yêu thích
          </h1>
        </div>
        <Link to="/locations" className="text-sm font-semibold text-[#1F4D3A] hover:underline">
          + Khám phá thêm địa điểm
        </Link>
      </div>

      {error && (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {!loading && items.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-[#26352D]/10 bg-white p-12 text-center">
          <h2 className="font-display text-xl font-bold text-[#26352D]">
            Chưa có địa điểm nào được lưu
          </h2>
          <p className="mt-2 text-sm text-[#53645B]">
            Nhấn biểu tượng trái tim trên bất kỳ địa điểm nào để lưu vào đây.
          </p>
          <Link
            to="/locations"
            className="mt-5 inline-block rounded-xl bg-[#1F4D3A] px-5 py-2.5 text-sm font-semibold text-[#F8F5EF]"
          >
            Khám phá địa điểm
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 3 }).map((_, idx) => <LocationCardSkeleton key={idx} />)
            : items.map((bm) => (
                <LocationCard
                  key={bm.id}
                  location={bm.location}
                  bookmarked={true}
                  onBookmarkChange={(id, saved) => {
                    if (!saved) {
                      setItems((prev) => prev.filter((item) => item.location_id !== id));
                    }
                  }}
                />
              ))}
        </div>
      )}
    </div>
  );
}

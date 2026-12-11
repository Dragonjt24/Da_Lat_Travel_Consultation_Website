import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import LocationCard from '../components/tourism/LocationCard';
import { LocationCardSkeleton } from '../components/ui/Skeletons';
import { useAuth } from '../context/AuthContext';
import { bookmarksApi, locationsApi } from '../services/dalatApi';
import type { Category, Location } from '../types/api';

export default function LocationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated, hasRole } = useAuth();

  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [typeId, setTypeId] = useState(searchParams.get('type_id') ?? '');
  const [district, setDistrict] = useState(searchParams.get('district') ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('max_price') ?? '');
  const [sort, setSort] = useState(searchParams.get('sort') ?? 'name');
  const [featuredOnly, setFeaturedOnly] = useState(
    searchParams.get('featured_only') === 'true',
  );

  const [categories, setCategories] = useState<Category[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([locationsApi.categories(), locationsApi.districts()])
      .then(([cats, dists]) => {
        setCategories(cats);
        setDistricts(dists);
      })
      .catch(() => {
        // Handled cleanly in location fetch if backend is unreachable
      });
  }, []);

  const fetchLocations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const parsedMaxPrice = maxPrice ? Number(maxPrice) : undefined;
      const items = await locationsApi.list({
        search: search.trim() || undefined,
        type_id: typeId || undefined,
        district: district || undefined,
        max_price:
          parsedMaxPrice !== undefined && !Number.isNaN(parsedMaxPrice) && parsedMaxPrice >= 0
            ? parsedMaxPrice
            : undefined,
        featured_only: featuredOnly,
        sort,
        limit: 50,
      });
      setLocations(items);

      if (isAuthenticated && hasRole('TOURIST')) {
        try {
          const bms = await bookmarksApi.list();
          setBookmarkedIds(new Set(bms.map((b) => b.location_id)));
        } catch {
          // Ignore optional bookmark sync errors
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách địa điểm');
    } finally {
      setLoading(false);
    }
  }, [search, typeId, district, maxPrice, featuredOnly, sort, isAuthenticated, hasRole]);

  useEffect(() => {
    void fetchLocations();
  }, [fetchLocations]);

  const applyFilterToUrl = (overrides: Record<string, string>) => {
    const next = new URLSearchParams();
    const state: Record<string, string> = {
      search,
      type_id: typeId,
      district,
      max_price: maxPrice,
      sort,
      featured_only: featuredOnly ? 'true' : '',
      ...overrides,
    };
    Object.entries(state).forEach(([k, v]) => {
      if (v) next.set(k, v);
    });
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearch('');
    setTypeId('');
    setDistrict('');
    setMaxPrice('');
    setSort('name');
    setFeaturedOnly(false);
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[#26352D]/10 pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#1F4D3A]">
          Khám phá Đà Lạt
        </p>
        <h1 className="font-display mt-1 text-3xl font-bold text-[#26352D] sm:text-4xl">
          Danh sách địa điểm du lịch
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#53645B]">
          Lọc theo danh mục, khu vực phường/xã, ngân sách vé tham quan và thứ tự đánh giá.
        </p>
      </div>

      {/* Category quick filters */}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setTypeId('');
            applyFilterToUrl({ type_id: '' });
          }}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
            typeId === ''
              ? 'bg-[#1F4D3A] text-[#F8F5EF]'
              : 'border border-[#26352D]/15 bg-white text-[#26352D] hover:bg-[#DDEBE3]/60'
          }`}
        >
          Tất cả danh mục
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setTypeId(cat.id);
              applyFilterToUrl({ type_id: cat.id });
            }}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              typeId === cat.id
                ? 'bg-[#1F4D3A] text-[#F8F5EF]'
                : 'border border-[#26352D]/15 bg-white text-[#26352D] hover:bg-[#DDEBE3]/60'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Filter Toolbar */}
      <div className="mt-5 grid gap-3 rounded-2xl border border-[#26352D]/10 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            applyFilterToUrl({ search: e.target.value });
          }}
          placeholder="Tìm theo tên hoặc địa chỉ..."
          aria-label="Tìm theo tên hoặc địa chỉ"
          className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm text-[#26352D] focus:border-[#1F4D3A] focus:outline-none"
        />

        <select
          value={district}
          onChange={(e) => {
            setDistrict(e.target.value);
            applyFilterToUrl({ district: e.target.value });
          }}
          aria-label="Lọc theo khu vực"
          className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm text-[#26352D] focus:border-[#1F4D3A] focus:outline-none"
        >
          <option value="">Tất cả khu vực</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <input
          type="number"
          min={0}
          step={10000}
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(e.target.value);
            applyFilterToUrl({ max_price: e.target.value });
          }}
          placeholder="Giá tối đa (VNĐ)"
          aria-label="Giá tối đa"
          className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm text-[#26352D] focus:border-[#1F4D3A] focus:outline-none"
        />

        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            applyFilterToUrl({ sort: e.target.value });
          }}
          aria-label="Sắp xếp"
          className="rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm text-[#26352D] focus:border-[#1F4D3A] focus:outline-none"
        >
          <option value="name">Tên A–Z</option>
          <option value="rating">Đánh giá cao nhất</option>
          <option value="price_min">Giá thấp đến cao</option>
          <option value="-price_min">Giá cao đến thấp</option>
        </select>

        <div className="flex items-center justify-between gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-[#26352D]">
            <input
              type="checkbox"
              checked={featuredOnly}
              onChange={(e) => {
                setFeaturedOnly(e.target.checked);
                applyFilterToUrl({ featured_only: e.target.checked ? 'true' : '' });
              }}
              className="h-4 w-4 accent-[#1F4D3A]"
            />
            Nổi bật
          </label>
          <button
            type="button"
            onClick={resetFilters}
            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#1F4D3A] hover:bg-[#DDEBE3]/60"
          >
            Đặt lại
          </button>
        </div>
      </div>

      {/* Results */}
      {error && (
        <div className="mt-6 flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchLocations()}
            className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white"
          >
            Thử lại
          </button>
        </div>
      )}

      {!loading && locations.length === 0 && !error ? (
        <div className="mt-10 rounded-3xl border border-[#26352D]/10 bg-white p-12 text-center">
          <h2 className="font-display text-xl font-bold text-[#26352D]">
            Không tìm thấy địa điểm phù hợp
          </h2>
          <p className="mt-2 text-sm text-[#53645B]">
            Hãy thử điều chỉnh từ khóa, khu vực hoặc xóa bớt bộ lọc.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-xl bg-[#1F4D3A] px-5 py-2.5 text-sm font-semibold text-[#F8F5EF]"
          >
            Xem tất cả địa điểm
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, idx) => <LocationCardSkeleton key={idx} />)
            : locations.map((loc) => (
                <LocationCard
                  key={loc.id}
                  location={loc}
                  bookmarked={bookmarkedIds.has(loc.id)}
                  onBookmarkChange={(id, saved) =>
                    setBookmarkedIds((prev) => {
                      const next = new Set(prev);
                      if (saved) next.add(id);
                      else next.delete(id);
                      return next;
                    })
                  }
                />
              ))}
        </div>
      )}
    </div>
  );
}

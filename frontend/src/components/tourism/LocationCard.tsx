import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import type { Location } from '../../types/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { bookmarksApi } from '../../services/dalatApi';
import { formatPriceRange, formatTimeShort } from '../../utils/formatters';

interface LocationCardProps {
  location: Location;
  bookmarked?: boolean;
  onBookmarkChange?: (locationId: string, saved: boolean) => void;
}

export default function LocationCard({
  location,
  bookmarked = false,
  onBookmarkChange,
}: LocationCardProps) {
  const { isAuthenticated, hasRole } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [isSaved, setIsSaved] = useState(bookmarked);
  const [busy, setBusy] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleToggleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast('Vui lòng đăng nhập tài khoản Du khách để lưu địa điểm yêu thích', 'info');
      navigate('/auth/login');
      return;
    }
    if (!hasRole('TOURIST')) {
      showToast('Chức năng yêu thích dành cho tài khoản Du khách', 'info');
      return;
    }
    setBusy(true);
    try {
      if (isSaved) {
        await bookmarksApi.remove(location.id);
        setIsSaved(false);
        onBookmarkChange?.(location.id, false);
        showToast(`Đã bỏ lưu ${location.name}`, 'info');
      } else {
        await bookmarksApi.add(location.id);
        setIsSaved(true);
        onBookmarkChange?.(location.id, true);
        showToast(`Đã lưu ${location.name} vào yêu thích`, 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật yêu thích', 'error');
    } finally {
      setBusy(false);
    }
  };

  const categoryText =
    location.categories.length > 0
      ? location.categories.map((c) => c.name).slice(0, 2).join(' · ')
      : 'Điểm đến Đà Lạt';

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#26352D]/10 bg-white shadow-sm transition-shadow hover:shadow-lg"
    >
      <Link to={`/locations/${location.id}`} className="relative block aspect-[4/3] overflow-hidden bg-[#DDEBE3]">
        {location.image_url && !imgFailed ? (
          <img
            src={location.image_url}
            alt={location.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1F4D3A] to-[#2F6B51] p-6 text-center text-[#F8F5EF]">
            <svg viewBox="0 0 48 48" className="mb-2 h-10 w-10 text-[#D6A85B]" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M6 38 L18 18 L27 31 L34 21 L42 38 Z" />
              <circle cx="33" cy="12" r="4" />
            </svg>
            <span className="text-xs font-medium tracking-wide uppercase text-[#DDEBE3]">Đà Lạt</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#163829]/60 to-transparent" />

        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          {location.is_featured && (
            <span className="rounded-md bg-[#D6A85B] px-2.5 py-1 text-xs font-semibold text-[#163829] shadow-sm">
              Nổi bật
            </span>
          )}
          {location.is_sample && (
            <span className="rounded-md bg-[#F8F5EF]/95 px-2 py-1 text-[11px] font-medium text-[#26352D]">
              Mẫu tham khảo
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleToggleBookmark}
          disabled={busy}
          aria-label={isSaved ? 'Bỏ khỏi yêu thích' : 'Lưu vào yêu thích'}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#1F4D3A] shadow-sm backdrop-blur transition hover:scale-105 hover:bg-white"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill={isSaved ? '#D6A85B' : 'none'}
            stroke={isSaved ? '#D6A85B' : 'currentColor'}
            strokeWidth="2"
          >
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </button>

        {location.avg_rating > 0 && (
          <div className="absolute bottom-2.5 left-3 flex items-center gap-1 text-xs font-semibold text-[#F8F5EF]">
            <span className="text-[#D6A85B]">★</span>
            <span className="tabular-nums">{location.avg_rating.toFixed(1)}</span>
            <span className="text-[#DDEBE3]/90 tabular-nums">({location.review_count})</span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <p className="truncate text-xs font-medium text-[#1F4D3A]">
          {categoryText}
        </p>
        <Link to={`/locations/${location.id}`} className="mt-1.5 block">
          <h3 className="font-display line-clamp-1 text-lg font-bold text-[#26352D] transition-colors group-hover:text-[#1F4D3A]">
            {location.name}
          </h3>
        </Link>
        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-[#53645B]">
          {location.short_description || location.description || location.address}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#26352D]/10 pt-3 text-xs text-[#53645B]">
          <span className="truncate font-medium text-[#26352D]">
            {location.district || 'Đà Lạt'} · {formatTimeShort(location.opening_time)}–{formatTimeShort(location.closing_time)}
          </span>
          <span className="tabular-nums font-semibold text-[#1F4D3A]">
            {formatPriceRange(location.price_min, location.price_max)}
          </span>
        </div>
      </div>
    </motion.article>
  );
}

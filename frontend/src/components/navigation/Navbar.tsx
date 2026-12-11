import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const navLinkBase =
  'whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition-colors';

export default function Navbar() {
  const { user, isAuthenticated, hasRole, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    showToast('Đã đăng xuất an toàn', 'info');
    navigate('/');
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `${navLinkBase} ${
      isActive
        ? 'bg-[#DDEBE3] text-[#1F4D3A] font-semibold'
        : 'text-[#26352D]/80 hover:bg-[#DDEBE3]/50 hover:text-[#1F4D3A]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#26352D]/10 bg-[#F8F5EF]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1F4D3A] text-[#D6A85B]">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 3l6 8h-3.5l4.5 6H5l4.5-6H6l6-8z" />
              <path d="M12 17v4" />
            </svg>
          </span>
          <span className="font-display text-xl font-bold tracking-tight text-[#1F4D3A]">
            DaLatTravel
          </span>
        </Link>

        {/* Zone 2: Primary Navigation Links */}
        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={navClass}>
            Trang chủ
          </NavLink>
          <NavLink to="/locations" className={navClass}>
            Địa điểm
          </NavLink>
          <NavLink to="/ai" className={navClass}>
            Tư vấn AI
          </NavLink>
          {(!isAuthenticated || hasRole('TOURIST')) && (
            <>
              <NavLink to="/plans" className={navClass}>
                Lịch trình
              </NavLink>
              <NavLink to="/bookmarks" className={navClass}>
                Yêu thích
              </NavLink>
            </>
          )}
          {hasRole('SUPPLIER') && (
            <NavLink to="/supplier" className={navClass}>
              Nhà cung cấp
            </NavLink>
          )}
          {hasRole('ADMIN') && (
            <NavLink to="/admin" className={navClass}>
              Quản trị
            </NavLink>
          )}
        </nav>

        {/* Zone 3: Auth Actions */}
        <div className="hidden shrink-0 items-center gap-2.5 md:flex">
          {isAuthenticated && user ? (
            <>
              <Link
                to="/profile"
                className="whitespace-nowrap shrink-0 rounded-xl border border-[#1F4D3A]/20 bg-white px-3.5 py-2 text-sm font-medium text-[#1F4D3A] transition hover:bg-[#DDEBE3]/60"
              >
                {user.full_name || user.email}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="whitespace-nowrap shrink-0 rounded-xl px-3 py-2 text-sm font-medium text-[#53645B] transition hover:bg-[#26352D]/5 hover:text-[#26352D]"
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link
                to="/auth/login"
                className="whitespace-nowrap shrink-0 rounded-xl px-3.5 py-2 text-sm font-medium text-[#1F4D3A] transition hover:bg-[#DDEBE3]/60"
              >
                Đăng nhập
              </Link>
              <Link
                to="/auth/register"
                className="whitespace-nowrap shrink-0 rounded-xl bg-[#1F4D3A] px-4 py-2 text-sm font-semibold text-[#F8F5EF] shadow-sm transition hover:bg-[#163829]"
              >
                Đăng ký
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Mở menu điều hướng"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#26352D]/15 bg-white text-[#1F4D3A] md:hidden"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
            {menuOpen ? (
              <path d="M6 6l12 12M6 18L18 6" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-[#26352D]/10 bg-[#F8F5EF] md:hidden"
          >
            <div className="flex flex-col gap-1 px-4 py-4">
              <NavLink to="/" end className={navClass} onClick={() => setMenuOpen(false)}>
                Trang chủ
              </NavLink>
              <NavLink to="/locations" className={navClass} onClick={() => setMenuOpen(false)}>
                Địa điểm
              </NavLink>
              <NavLink to="/ai" className={navClass} onClick={() => setMenuOpen(false)}>
                Tư vấn AI
              </NavLink>
              {(!isAuthenticated || hasRole('TOURIST')) && (
                <>
                  <NavLink to="/plans" className={navClass} onClick={() => setMenuOpen(false)}>
                    Lịch trình cá nhân
                  </NavLink>
                  <NavLink to="/bookmarks" className={navClass} onClick={() => setMenuOpen(false)}>
                    Địa điểm yêu thích
                  </NavLink>
                </>
              )}
              {hasRole('SUPPLIER') && (
                <NavLink to="/supplier" className={navClass} onClick={() => setMenuOpen(false)}>
                  Kênh Nhà cung cấp
                </NavLink>
              )}
              {hasRole('ADMIN') && (
                <NavLink to="/admin" className={navClass} onClick={() => setMenuOpen(false)}>
                  Quản trị hệ thống
                </NavLink>
              )}
              <div className="mt-3 flex flex-col gap-2 border-t border-[#26352D]/10 pt-3">
                {isAuthenticated && user ? (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-xl border border-[#1F4D3A]/20 bg-white px-4 py-2.5 text-center text-sm font-medium text-[#1F4D3A]"
                    >
                      Hồ sơ: {user.full_name || user.email}
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="rounded-xl bg-[#26352D]/10 px-4 py-2.5 text-sm font-medium text-[#26352D]"
                    >
                      Đăng xuất
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/auth/login"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-xl border border-[#1F4D3A]/20 bg-white px-4 py-2.5 text-center text-sm font-medium text-[#1F4D3A]"
                    >
                      Đăng nhập
                    </Link>
                    <Link
                      to="/auth/register"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-xl bg-[#1F4D3A] px-4 py-2.5 text-center text-sm font-semibold text-[#F8F5EF]"
                    >
                      Đăng ký
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

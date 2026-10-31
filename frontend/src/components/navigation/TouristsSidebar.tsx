import React from "react";
import { useNavigate } from "react-router-dom";

type SidebarItem = {
  key: string;
  label: string;
  icon: React.ReactNode;
};

type TouristsSidebarProps = {
  activeItem?: string;
  onNavigate?: (key: string) => void;
};

export default function TouristsSidebar({
  activeItem = "overview",
  onNavigate,
}: TouristsSidebarProps) {
  const navigate = useNavigate();

  // Danh sách menu chính của khu vực Tourist
  const menuItems: SidebarItem[] = [
    { key: "overview", label: "Tổng quan", icon: <GridIcon /> },
    { key: "discover", label: "Khám phá", icon: <CompassIcon /> },
    { key: "itinerary", label: "Lịch trình", icon: <CalendarIcon /> },
    { key: "posts", label: "Bài viết", icon: <BookIcon /> },
    { key: "ai-consultation", label: "AI tư vấn", icon: <SparklesIcon /> },
    { key: "favorites", label: "Yêu thích", icon: <HeartIcon /> },
    { key: "statistics", label: "Thống kê", icon: <ChartIcon /> },
  ];

  /**
   * [THÊM MỚI] Xử lý đăng xuất
   * - Xóa dữ liệu đăng nhập demo trong localStorage
   * - Điều hướng về trang chủ HomePage
   * - replace: true để không quay lại dashboard bằng nút Back
   */
  const handleLogout = () => {
    localStorage.removeItem("mock-auth-role");
    localStorage.removeItem("mock-auth-email");
    navigate("/", { replace: true });
  };

  /**
   * [THÊM MỚI] Quay về trang chủ từ sidebar
   * Dùng cho trường hợp muốn cho người dùng thoát nhanh về HomePage
   */
  const handleGoHome = () => {
    navigate("/", { replace: true });
  };

  return (
    <aside className="flex h-screen w-[280px] flex-col border-r border-slate-200 bg-blue-600 text-white shadow-xl">
      {/* Phần logo / thương hiệu */}
      <button
        type="button"
        onClick={handleGoHome}
        className="flex items-center gap-3 px-5 py-5 text-left"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400 shadow-md">
          <MountainLogo />
        </div>

        <div className="leading-tight">
          <h1 className="text-lg font-bold tracking-wide">DaLat Travel</h1>
          <p className="text-xs font-medium uppercase text-blue-100">
            Tourist Portal
          </p>
        </div>
      </button>

      <div className="mx-5 mb-4 h-px bg-white/15" />

      {/* Danh sách điều hướng chính */}
      <nav className="flex-1 px-4">
        <ul className="space-y-2">
          {menuItems.map((item) => {
            const isActive = activeItem === item.key;

            return (
              <li key={item.key}>
                <button
                  type="button"
                  onClick={() => onNavigate?.(item.key)}
                  className={[
                    "flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition-all duration-200",
                    isActive
                      ? "bg-white/15 text-white shadow-sm"
                      : "text-blue-50 hover:bg-white/10 hover:text-white",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                      isActive ? "bg-white/20" : "bg-white/10",
                    ].join(" ")}
                  >
                    {item.icon}
                  </span>

                  <span>{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Khu vực thông tin tài khoản ở phía dưới */}
      <div className="border-t border-white/15 p-4">
        <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-white/20">
              <img
                src="https://i.pravatar.cc/100?img=12"
                alt="Avatar người dùng"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">Trần Thanh Hải</p>
              <p className="truncate text-xs text-blue-100">
                thanthai@email.com
              </p>
            </div>

            <button
              type="button"
              className="rounded-lg p-2 text-blue-100 transition hover:bg-white/10 hover:text-white"
              aria-label="Cài đặt"
            >
              <SettingsIcon />
            </button>
          </div>

          {/* Nút đăng xuất */}
          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-50"
          >
            <LogoutIcon />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>
    </aside>
  );
}

/* =========================
   ICONS
   ========================= */

function MountainLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 text-white" fill="none">
      <path
        d="M4 18L10.5 6.5C11.1 5.4 12.9 5.4 13.5 6.5L20 18H4Z"
        fill="currentColor"
        opacity="0.95"
      />
      <path
        d="M8.2 18L11.8 12.6C12.1 12.1 12.9 12.1 13.2 12.6L16.8 18H8.2Z"
        fill="#10B981"
      />
    </svg>
  );
}

function GridIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
      <path
        d="M4 5H9V10H4V5ZM15 5H20V10H15V5ZM4 14H9V19H4V14ZM15 14H20V19H15V14Z"
        fill="currentColor"
      />
    </svg>
  );
}

function CompassIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
      <path
        d="M12 3L15 9L21 12L15 15L12 21L9 15L3 12L9 9L12 3Z"
        fill="currentColor"
      />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
      <path
        d="M7 2V5M17 2V5M4 8H20M5 4H19C20.1 4 21 4.9 21 6V19C21 20.1 20.1 21 19 21H5C3.9 21 3 20.1 3 19V6C3 4.9 3.9 4 5 4Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
      <path
        d="M5 4H19C20.1 4 21 4.9 21 6V20H7C5.9 20 5 19.1 5 18V4ZM5 4C3.9 4 3 4.9 3 6V18C3 19.1 3.9 20 5 20H7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SparklesIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
      <path
        d="M12 2L13.8 8.2L20 10L13.8 11.8L12 18L10.2 11.8L4 10L10.2 8.2L12 2Z"
        fill="currentColor"
      />
      <path
        d="M18 14L18.8 16.2L21 17L18.8 17.8L18 20L17.2 17.8L15 17L17.2 16.2L18 14Z"
        fill="currentColor"
      />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
      <path
        d="M12 21C12 21 4 15.5 4 9.5C4 6.5 6.2 4 9.1 4C10.8 4 12 4.9 12 4.9C12 4.9 13.2 4 14.9 4C17.8 4 20 6.5 20 9.5C20 15.5 12 21 12 21Z"
        fill="currentColor"
      />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
      <path
        d="M4 19H20M6 16V11M12 16V7M18 16V13"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
      <path
        d="M12 8.5C13.9 8.5 15.5 10.1 15.5 12C15.5 13.9 13.9 15.5 12 15.5C10.1 15.5 8.5 13.9 8.5 12C8.5 10.1 10.1 8.5 12 8.5Z"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M19.4 13.5C19.5 13 19.5 12.5 19.5 12C19.5 11.5 19.5 11 19.4 10.5L21 9.3L19.1 5.8L17.2 6.5C16.4 6 15.6 5.6 14.7 5.4L14.4 3.4H9.6L9.3 5.4C8.4 5.6 7.6 6 6.8 6.5L4.9 5.8L3 9.3L4.6 10.5C4.5 11 4.5 11.5 4.5 12C4.5 12.5 4.5 13 4.6 13.5L3 14.7L4.9 18.2L6.8 17.5C7.6 18 8.4 18.4 9.3 18.6L9.6 20.6H14.4L14.7 18.6C15.6 18.4 16.4 18 17.2 17.5L19.1 18.2L21 14.7L19.4 13.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
      <path
        d="M10 17L15 12L10 7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15 12H4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M20 4V20"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
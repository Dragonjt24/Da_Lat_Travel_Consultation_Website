import React from "react";

/**
 * [THIẾT KẾ]
 * Dữ liệu hồ sơ người dùng hiển thị trong màn hình Tổng quan.
 * Component này được viết theo hướng reusable để sau này nối API thật.
 */
export type TouristOverviewData = {
    name: string;
    email: string;
    phone: string;
    address: string;
    language: string;
    avatarUrl: string;
    roleLabel: string;
    memberSince: string;
    planName: string;
    accountStatus: "active" | "inactive" | "pending";
    preferences: string[];
};

type TouristsOverviewProps = {
    user: TouristOverviewData;

    // [THÊM MỚI] Các chỉ số nhanh để hiển thị trên dashboard
    stats: {
        savedLocations: number;
        travelPlans: number;
        aiConsultations: number;
        reviews: number;
    };

    // [THÊM MỚI] Danh sách hoạt động gần đây
    recentActivities?: Array<{
        title: string;
        description: string;
        time: string;
    }>;

    // [THÊM MỚI] Callback cho thao tác chỉnh sửa hồ sơ
    onEditProfile?: () => void;

    // [THÊM MỚI] Callback cho thao tác xem lịch trình
    onViewPlans?: () => void;

    // [THÊM MỚI] Callback cho thao tác mở AI tư vấn
    onOpenAI?: () => void;
};

export default function TouristsOverview({
    user,
    stats,
    recentActivities = [],
    onEditProfile,
    onViewPlans,
    onOpenAI,
}: TouristsOverviewProps) {
    return (
        <section className="px-6 py-6">
            {/* =========================
          HEADER PHẦN TỔNG QUAN
          ========================= */}
            <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                        Tổng quan tài khoản
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Theo dõi thông tin cá nhân, sở thích và hoạt động sử dụng hệ thống.
                    </p>
                </div>

                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={onEditProfile}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                    >
                        Chỉnh sửa hồ sơ
                    </button>
                    <button
                        type="button"
                        onClick={onViewPlans}
                        className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                    >
                        Xem lịch trình
                    </button>
                </div>
            </div>

            {/* =========================
          GRID CHÍNH
          - Cột trái: hồ sơ người dùng
          - Cột phải: thống kê + hoạt động
          ========================= */}
            <div className="grid gap-6 xl:grid-cols-3">
                {/* =========================
            CARD HỒ SƠ CHÍNH
            ========================= */}
                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm xl:col-span-1">
                    {/* Banner đầu card */}
                    <div className="h-24 bg-gradient-to-r from-blue-600 to-sky-500" />

                    <div className="px-6 pb-6">
                        {/* Avatar + tên */}
                        <div className="-mt-12 flex items-end gap-4">
                            <div className="h-24 w-24 overflow-hidden rounded-3xl border-4 border-white bg-white shadow-lg">
                                <img
                                    src={user.avatarUrl}
                                    alt={user.name}
                                    className="h-full w-full object-cover"
                                />
                            </div>

                            <div className="pb-1">
                                <h3 className="text-xl font-bold text-slate-900">{user.name}</h3>
                                <p className="text-sm text-slate-500">{user.roleLabel}</p>
                            </div>
                        </div>

                        {/* Trạng thái tài khoản */}
                        <div className="mt-5">
                            <StatusBadge status={user.accountStatus} />
                        </div>

                        {/* Thông tin cơ bản */}
                        <div className="mt-6 space-y-4">
                            <InfoRow label="Email" value={user.email} />
                            <InfoRow label="Số điện thoại" value={user.phone} />
                            <InfoRow label="Địa chỉ" value={user.address} />
                            <InfoRow label="Ngôn ngữ" value={user.language} />
                            <InfoRow label="Gói tài khoản" value={user.planName} />
                            <InfoRow label="Tham gia từ" value={user.memberSince} />
                        </div>

                        {/* Sở thích */}
                        <div className="mt-6">
                            <p className="text-sm font-semibold text-slate-700">
                                Sở thích du lịch
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                                {user.preferences.map((item) => (
                                    <span
                                        key={item}
                                        className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
                                    >
                                        {item}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* =========================
            CỘT PHẢI: THỐNG KÊ + HOẠT ĐỘNG
            ========================= */}
                <div className="space-y-6 xl:col-span-2">
                    {/* Thống kê nhanh */}
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                        <StatCard
                            title="Địa điểm đã lưu"
                            value={stats.savedLocations}
                            icon={<BookmarkIcon />}
                        />
                        <StatCard
                            title="Lịch trình"
                            value={stats.travelPlans}
                            icon={<CalendarIcon />}
                        />
                        <StatCard
                            title="Phiên AI"
                            value={stats.aiConsultations}
                            icon={<SparklesIcon />}
                        />
                        <StatCard
                            title="Đánh giá"
                            value={stats.reviews}
                            icon={<StarIcon />}
                        />
                    </div>

                    {/* Khu vực 2 cột: hoạt động gần đây + thao tác nhanh */}
                    <div className="grid gap-6 lg:grid-cols-2">
                        {/* Hoạt động gần đây */}
                        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900">
                                        Hoạt động gần đây
                                    </h3>
                                    <p className="text-sm text-slate-500">
                                        Các thay đổi và hành động mới nhất trên tài khoản.
                                    </p>
                                </div>
                            </div>

                            <div className="mt-5 space-y-4">
                                {recentActivities.length > 0 ? (
                                    recentActivities.map((item, index) => (
                                        <div
                                            key={`${item.title}-${index}`}
                                            className="flex gap-3 rounded-2xl bg-slate-50 p-4"
                                        >
                                            <div className="mt-1 h-3 w-3 rounded-full bg-blue-500" />
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold text-slate-900">
                                                    {item.title}
                                                </p>
                                                <p className="mt-1 text-sm text-slate-500">
                                                    {item.description}
                                                </p>
                                                <p className="mt-2 text-xs text-slate-400">{item.time}</p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                                        <p className="text-sm font-medium text-slate-700">
                                            Chưa có hoạt động gần đây
                                        </p>
                                        <p className="mt-1 text-sm text-slate-500">
                                            Dữ liệu sẽ xuất hiện sau khi người dùng bắt đầu thao tác.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Thao tác nhanh */}
                        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                            <h3 className="text-lg font-bold text-slate-900">Thao tác nhanh</h3>
                            <p className="text-sm text-slate-500">
                                Các chức năng hay dùng cho khách du lịch.
                            </p>

                            <div className="mt-5 space-y-3">
                                <ActionButton
                                    title="Mở AI tư vấn"
                                    description="Tạo gợi ý lịch trình cá nhân hóa"
                                    onClick={onOpenAI}
                                    icon={<SparklesIcon />}
                                />
                                <ActionButton
                                    title="Xem lịch trình"
                                    description="Kiểm tra các kế hoạch đã lưu"
                                    onClick={onViewPlans}
                                    icon={<CalendarIcon />}
                                />
                                <ActionButton
                                    title="Chỉnh sửa hồ sơ"
                                    description="Cập nhật thông tin tài khoản"
                                    onClick={onEditProfile}
                                    icon={<UserIcon />}
                                />
                            </div>

                            {/* Ghi chú ngắn cho hội đồng / người dùng */}
                            <div className="mt-6 rounded-2xl bg-blue-50 p-4">
                                <p className="text-sm font-semibold text-blue-800">
                                    Gợi ý sử dụng
                                </p>
                                <p className="mt-1 text-sm text-blue-700">
                                    Hồ sơ này sẽ được đồng bộ với lịch trình, đánh giá và phiên tư vấn AI
                                    trong các module khác của hệ thống.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

/* =========================
   COMPONENT PHỤ
   ========================= */

/** Một dòng thông tin hồ sơ */
function InfoRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
            <span className="text-sm text-slate-500">{label}</span>
            <span className="max-w-[60%] text-right text-sm font-medium text-slate-900">
                {value}
            </span>
        </div>
    );
}

/** Badge trạng thái tài khoản */
function StatusBadge({
    status,
}: {
    status: "active" | "inactive" | "pending";
}) {
    const config = {
        active: {
            label: "Đang hoạt động",
            className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
        },
        inactive: {
            label: "Không hoạt động",
            className: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
        },
        pending: {
            label: "Chờ xác minh",
            className: "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
        },
    }[status];

    return (
        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${config.className}`}>
            {config.label}
        </span>
    );
}

/** Card thống kê */
function StatCard({
    title,
    value,
    icon,
}: {
    title: string;
    value: number;
    icon: React.ReactNode;
}) {
    return (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
                <div className="rounded-2xl bg-slate-50 p-3 text-slate-600">{icon}</div>
                <span className="text-2xl font-bold text-slate-900">{value}</span>
            </div>
            <p className="mt-4 text-sm text-slate-500">{title}</p>
        </div>
    );
}

/** Nút thao tác nhanh */
function ActionButton({
    title,
    description,
    onClick,
    icon,
}: {
    title: string;
    description: string;
    onClick?: () => void;
    icon: React.ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex w-full items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-left transition hover:border-blue-200 hover:bg-blue-50"
        >
            <div className="rounded-2xl bg-white p-3 text-blue-600 shadow-sm">{icon}</div>
            <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">{title}</p>
                <p className="mt-1 text-sm text-slate-500">{description}</p>
            </div>
        </button>
    );
}

/* =========================
   ICONS
   ========================= */

function BookmarkIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <path
                d="M7 4H17C18.1 4 19 4.9 19 6V21L12 17L5 21V6C5 4.9 5.9 4 7 4Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function CalendarIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <path
                d="M7 2V5M17 2V5M4 8H20M5 4H19C20.1 4 21 4.9 21 6V19C21 20.1 20.1 21 19 21H5C3.9 21 3 20.1 3 19V6C3 4.9 3.9 4 5 4Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
            />
        </svg>
    );
}

function SparklesIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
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

function StarIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-amber-400" fill="none">
            <path
                d="M12 3.5l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17.5 6.6 20.3l1-6.1-4.4-4.3 6.1-.9L12 3.5Z"
                fill="currentColor"
            />
        </svg>
    );
}

function UserIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <path
                d="M20 21a8 8 0 10-16 0"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
            />
            <path
                d="M12 12a4 4 0 100-8 4 4 0 000 8Z"
                stroke="currentColor"
                strokeWidth="2"
            />
        </svg>
    );
}

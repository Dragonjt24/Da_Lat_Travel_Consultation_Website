import React from "react";

export type ProviderOverviewData = {
    name: string;
    email: string;
    phone: string;
    address: string;
    avatarUrl: string;
    roleLabel: string;
    joinedAt: string;
    businessType: string;
    accountStatus: "active" | "inactive" | "pending";
    specialties: string[];
};

type ProvidersOverviewProps = {
    provider: ProviderOverviewData;
    stats: {
        locations: number;
        publishedPosts: number;
        promotions: number;
        feedbacks: number;
    };
    recentActivities?: Array<{
        title: string;
        description: string;
        time: string;
    }>;
    onEditProfile?: () => void;
    onAddLocation?: () => void;
    onViewFeedback?: () => void;
};

export default function ProvidersOverview({
    provider,
    stats,
    recentActivities = [],
    onEditProfile,
    onAddLocation,
    onViewFeedback,
}: ProvidersOverviewProps) {
    return (
        <section className="px-6 py-6">
            {/* Header */}
            <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                        Tổng quan tài khoản
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Theo dõi thông tin chủ địa điểm, số liệu vận hành và hoạt động gần đây.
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
                        onClick={onAddLocation}
                        className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600"
                    >
                        Thêm địa điểm
                    </button>
                </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
                {/* Profile card */}
                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm xl:col-span-1">
                    <div className="h-24 bg-gradient-to-r from-teal-700 to-teal-600" />

                    <div className="px-6 pb-6">
                        <div className="-mt-12 flex items-end gap-4">
                            <div className="h-24 w-24 overflow-hidden rounded-3xl border-4 border-white bg-white shadow-lg">
                                <img
                                    src={provider.avatarUrl}
                                    alt={provider.name}
                                    className="h-full w-full object-cover"
                                />
                            </div>

                            <div className="pb-1">
                                <h3 className="text-xl font-bold text-slate-900">{provider.name}</h3>
                                <p className="text-sm text-slate-500">{provider.roleLabel}</p>
                            </div>
                        </div>

                        <div className="mt-5">
                            <StatusBadge status={provider.accountStatus} />
                        </div>

                        <div className="mt-6 space-y-4">
                            <InfoRow label="Email" value={provider.email} />
                            <InfoRow label="Số điện thoại" value={provider.phone} />
                            <InfoRow label="Địa chỉ" value={provider.address} />
                            <InfoRow label="Loại hình kinh doanh" value={provider.businessType} />
                            <InfoRow label="Tham gia từ" value={provider.joinedAt} />
                        </div>

                        <div className="mt-6">
                            <p className="text-sm font-semibold text-slate-700">Chuyên môn</p>
                            <div className="mt-3 flex flex-wrap gap-2">
                                {provider.specialties.map((item) => (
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

                {/* Right column */}
                <div className="space-y-6 xl:col-span-2">
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                        <StatCard title="Địa điểm" value={stats.locations} icon={<MapPinIcon />} />
                        <StatCard title="Bài viết" value={stats.publishedPosts} icon={<BookIcon />} />
                        <StatCard title="Khuyến mãi" value={stats.promotions} icon={<PercentIcon />} />
                        <StatCard title="Phản hồi" value={stats.feedbacks} icon={<MessageIcon />} />
                    </div>

                    <div className="grid gap-6 lg:grid-cols-2">
                        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900">Hoạt động gần đây</h3>
                                <p className="text-sm text-slate-500">
                                    Các cập nhật mới nhất của tài khoản nhà cung cấp.
                                </p>
                            </div>

                            <div className="mt-5 space-y-4">
                                {recentActivities.length > 0 ? (
                                    recentActivities.map((item, index) => (
                                        <div
                                            key={`${item.title}-${index}`}
                                            className="flex gap-3 rounded-2xl bg-slate-50 p-4"
                                        >
                                            <div className="mt-1 h-3 w-3 rounded-full bg-orange-500" />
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
                                            Dữ liệu sẽ xuất hiện sau khi bạn bắt đầu quản lý nội dung.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                            <h3 className="text-lg font-bold text-slate-900">Thao tác nhanh</h3>
                            <p className="text-sm text-slate-500">
                                Các chức năng thao tác thường dùng cho chủ địa điểm.
                            </p>

                            <div className="mt-5 space-y-3">
                                <ActionButton
                                    title="Thêm địa điểm"
                                    description="Tạo mới một địa điểm du lịch"
                                    onClick={onAddLocation}
                                    icon={<MapPinIcon />}
                                />
                                <ActionButton
                                    title="Xem phản hồi"
                                    description="Kiểm tra đánh giá và góp ý từ khách du lịch"
                                    onClick={onViewFeedback}
                                    icon={<MessageIcon />}
                                />
                                <ActionButton
                                    title="Chỉnh sửa hồ sơ"
                                    description="Cập nhật thông tin tài khoản"
                                    onClick={onEditProfile}
                                    icon={<UserIcon />}
                                />
                            </div>

                            <div className="mt-6 rounded-2xl bg-orange-50 p-4">
                                <p className="text-sm font-semibold text-orange-800">Gợi ý sử dụng</p>
                                <p className="mt-1 text-sm text-orange-700">
                                    Tab này nên nối với API quản lý địa điểm, bài viết, khuyến mãi và phản hồi.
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
            className="flex w-full items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-left transition hover:border-orange-200 hover:bg-orange-50"
        >
            <div className="rounded-2xl bg-white p-3 text-orange-500 shadow-sm">{icon}</div>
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

function MapPinIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <path d="M12 21s6-5.2 6-11a6 6 0 10-12 0c0 5.8 6 11 6 11Z" stroke="currentColor" strokeWidth="2" />
            <path d="M12 10.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3Z" fill="currentColor" />
        </svg>
    );
}

function BookIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <path d="M5 4H19C20.1 4 21 4.9 21 6V20H7C5.9 20 5 19.1 5 18V4ZM5 4C3.9 4 3 4.9 3 6V18C3 19.1 3.9 20 5 20H7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function PercentIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <path d="M7 17L17 7M8 9.5A1.5 1.5 0 109.5 8 1.5 1.5 0 008 9.5ZM14.5 16A1.5 1.5 0 1016 14.5 1.5 1.5 0 0014.5 16Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
    );
}

function MessageIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <path d="M4 5H20C20.6 5 21 5.4 21 6V15C21 15.6 20.6 16 20 16H8L4 20V6C4 5.4 4.4 5 5 5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
    );
}

function UserIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <path d="M20 21a8 8 0 10-16 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M12 12a4 4 0 100-8 4 4 0 000 8Z" stroke="currentColor" strokeWidth="2" />
        </svg>
    );
}

function BellIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <path d="M15 17H9M18 17H6L7.5 15V10.5C7.5 8.01472 9.51472 6 12 6C14.4853 6 16.5 8.01472 16.5 10.5V15L18 17Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12 19C12.8 19 13.5 18.3 13.5 17.5H10.5C10.5 18.3 11.2 19 12 19Z" fill="currentColor" />
        </svg>
    );
}
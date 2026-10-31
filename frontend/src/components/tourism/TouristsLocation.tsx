import React from "react";

export type TouristLocation = {
    id: string | number;
    name: string;
    address: string;
    imageUrl: string;
    category: string;
    zone?: string;
    rating: number;
    reviewCount: number;
    priceLabel: string;
    badgeLabel?: string;
    isFavorite?: boolean;
};

type TouristsLocationProps = {
    locations: TouristLocation[];
    currentPage?: number;
    totalPages?: number;
    onPageChange?: (page: number) => void;
    onViewDetail?: (locationId: TouristLocation["id"]) => void;
    onToggleFavorite?: (locationId: TouristLocation["id"]) => void;
};

export default function TouristsLocation({
    locations,
    currentPage = 1,
    totalPages = 1,
    onPageChange,
    onViewDetail,
    onToggleFavorite,
}: TouristsLocationProps) {
    // Trạng thái rỗng: hiển thị khi chưa có dữ liệu địa điểm
    if (!locations || locations.length === 0) {
        return (
            <section className="px-6 py-8">
                <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center shadow-sm">
                    <p className="text-lg font-semibold text-slate-900">
                        Chưa có địa điểm phù hợp
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                        Hãy thử thay đổi bộ lọc hoặc từ khóa tìm kiếm để xem kết quả khác.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="px-6 py-6">
            {/* Lưới card địa điểm */}
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {locations.map((location) => (
                    <article
                        key={location.id}
                        className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
                    >
                        {/* Ảnh đại diện địa điểm */}
                        <div className="relative h-52 overflow-hidden">
                            <img
                                src={location.imageUrl}
                                alt={location.name}
                                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />

                            {/* Nhãn danh mục ở góc trái trên */}
                            <div className="absolute left-4 top-4">
                                <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-emerald-600 shadow-sm backdrop-blur">
                                    {location.category}
                                </span>
                            </div>

                            {/* Nhãn phụ: ví dụ Thiên nhiên, Văn hóa, etc. */}
                            {location.badgeLabel && (
                                <div className="absolute right-4 top-4">
                                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700 shadow-sm">
                                        {location.badgeLabel}
                                    </span>
                                </div>
                            )}

                            {/* Nút yêu thích nổi trên ảnh */}
                            <button
                                type="button"
                                onClick={() => onToggleFavorite?.(location.id)}
                                className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-md transition hover:bg-slate-50"
                                aria-label="Yêu thích"
                            >
                                <HeartIcon active={!!location.isFavorite} />
                            </button>
                        </div>

                        {/* Nội dung card */}
                        <div className="space-y-4 p-5">
                            <div>
                                <h3 className="line-clamp-1 text-lg font-bold text-slate-900">
                                    {location.name}
                                </h3>

                                <div className="mt-2 flex items-start gap-2 text-sm text-slate-500">
                                    <MapPinIcon />
                                    <span className="line-clamp-1">
                                        {location.address}
                                        {location.zone ? `, ${location.zone}` : ""}
                                    </span>
                                </div>
                            </div>

                            {/* Thông tin đánh giá */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1 text-sm font-semibold text-slate-700">
                                    <StarIcon />
                                    <span>{location.rating.toFixed(1)}</span>
                                    <span className="font-normal text-slate-400">
                                        ({location.reviewCount})
                                    </span>
                                </div>

                                <div className="text-sm font-bold text-blue-600">
                                    {location.priceLabel}
                                </div>
                            </div>

                            {/* Hành động chính */}
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => onViewDetail?.(location.id)}
                                    className="flex-1 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                                >
                                    Xem chi tiết
                                </button>

                                <button
                                    type="button"
                                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50"
                                    aria-label="Lưu vào lịch trình"
                                >
                                    <PlanIcon />
                                </button>

                                <button
                                    type="button"
                                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50"
                                    aria-label="Chia sẻ"
                                >
                                    <ShareIcon />
                                </button>
                            </div>
                        </div>
                    </article>
                ))}
            </div>

            {/* Phân trang */}
            {totalPages > 1 && (
                <div className="mt-8 flex justify-center">
                    <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
                        <PaginationButton
                            label="Trang trước"
                            disabled={currentPage <= 1}
                            onClick={() => onPageChange?.(currentPage - 1)}
                        >
                            <ChevronLeftIcon />
                        </PaginationButton>

                        {buildPagination(currentPage, totalPages).map((page, index) =>
                            page === "..." ? (
                                <span
                                    key={`ellipsis-${index}`}
                                    className="px-3 py-2 text-sm text-slate-400"
                                >
                                    ...
                                </span>
                            ) : (
                                <PaginationButton
                                    key={page}
                                    active={page === currentPage}
                                    onClick={() => onPageChange?.(page)}
                                >
                                    <span className="text-sm font-semibold">{page}</span>
                                </PaginationButton>
                            )
                        )}

                        <PaginationButton
                            label="Trang sau"
                            disabled={currentPage >= totalPages}
                            onClick={() => onPageChange?.(currentPage + 1)}
                        >
                            <ChevronRightIcon />
                        </PaginationButton>
                    </div>
                </div>
            )}
        </section>
    );
}

/* =========================
   COMPONENT PHỤ
   ========================= */

// Nút phân trang tái sử dụng để tránh lặp className
function PaginationButton({
    children,
    active = false,
    disabled = false,
    label,
    onClick,
}: {
    children: React.ReactNode;
    active?: boolean;
    disabled?: boolean;
    label?: string;
    onClick?: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-label={label}
            className={[
                "flex h-10 min-w-10 items-center justify-center rounded-xl px-3 transition",
                active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                disabled ? "cursor-not-allowed opacity-40 hover:bg-white" : "",
            ].join(" ")}
        >
            {children}
        </button>
    );
}

// Tạo pagination kiểu 1 ... 4 5 6 ... 10
function buildPagination(current: number, total: number): Array<number | "..."> {
    const pages: Array<number | "..."> = [];
    const range = 1;

    const start = Math.max(2, current - range);
    const end = Math.min(total - 1, current + range);

    pages.push(1);

    if (start > 2) pages.push("...");

    for (let page = start; page <= end; page += 1) {
        pages.push(page);
    }

    if (end < total - 1) pages.push("...");

    if (total > 1) pages.push(total);

    return pages;
}

/* =========================
   ICONS
   Dùng SVG inline để không phụ thuộc thư viện ngoài
   ========================= */

function MapPinIcon() {
    return (
        <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0" fill="none">
            <path
                d="M12 21s6-5.2 6-11a6 6 0 10-12 0c0 5.8 6 11 6 11Z"
                stroke="currentColor"
                strokeWidth="2"
            />
            <path
                d="M12 10.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3Z"
                fill="currentColor"
            />
        </svg>
    );
}

function StarIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 text-amber-400" fill="none">
            <path
                d="M12 3.5l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17.5 6.6 20.3l1-6.1-4.4-4.3 6.1-.9L12 3.5Z"
                fill="currentColor"
            />
        </svg>
    );
}

function HeartIcon({ active }: { active: boolean }) {
    return (
        <svg
            viewBox="0 0 24 24"
            className={`h-4 w-4 ${active ? "text-rose-500" : "text-slate-400"}`}
            fill="none"
        >
            <path
                d="M12 21s-7-4.5-7-10.5C5 7.6 6.9 6 9.2 6c1.4 0 2.7.7 2.8 1 .1-.3 1.4-1 2.8-1C17.1 6 19 7.6 19 10.5 19 16.5 12 21 12 21Z"
                fill="currentColor"
            />
        </svg>
    );
}

function PlanIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <path
                d="M12 3v18M3 12h18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
            />
        </svg>
    );
}

function ShareIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <path
                d="M16 8a3 3 0 10-2.8-4H13a3 3 0 003 3v1ZM8 14a3 3 0 100-6 3 3 0 000 6Zm8 6a3 3 0 100-6 3 3 0 000 6Z"
                fill="currentColor"
                opacity="0.2"
            />
            <path
                d="M8.8 9.8l6.4-3.2M8.8 12.2l6.4 3.2"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
            />
            <path
                d="M16 8a3 3 0 10-2.8-4H13a3 3 0 003 3v1ZM8 14a3 3 0 100-6 3 3 0 000 6Zm8 6a3 3 0 100-6 3 3 0 000 6Z"
                stroke="currentColor"
                strokeWidth="1.8"
            />
        </svg>
    );
}

function ChevronLeftIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <path
                d="M15 6l-6 6 6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function ChevronRightIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <path
                d="M9 6l6 6-6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

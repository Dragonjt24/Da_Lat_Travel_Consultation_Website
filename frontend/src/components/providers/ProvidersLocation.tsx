import React from "react";

export type ProviderLocation = {
    id: number;
    name: string;
    address: string;
    imageUrl: string;
    category: string;
    zone?: string;
    rating: number;
    reviewCount: number;
    priceLabel: string;
    status: "published" | "draft" | "archived";
    isHighlighted?: boolean;
};

type ProvidersLocationProps = {
    locations: ProviderLocation[];
    currentPage?: number;
    totalPages?: number;
    onPageChange?: (page: number) => void;
    onViewDetail?: (locationId: ProviderLocation["id"]) => void;
    onEdit?: (locationId: ProviderLocation["id"]) => void;
    onToggleStatus?: (locationId: ProviderLocation["id"]) => void;
};

export default function ProvidersLocation({
    locations,
    currentPage = 1,
    totalPages = 1,
    onPageChange,
    onViewDetail,
    onEdit,
    onToggleStatus,
}: ProvidersLocationProps) {
    if (!locations || locations.length === 0) {
        return (
            <section className="px-6 py-8">
                <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center shadow-sm">
                    <p className="text-lg font-semibold text-slate-900">Chưa có địa điểm phù hợp</p>
                    <p className="mt-2 text-sm text-slate-500">
                        Hãy thử thay đổi từ khóa tìm kiếm hoặc bộ lọc để xem kết quả khác.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="px-6 py-6">
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {locations.map((location) => (
                    <article
                        key={location.id}
                        className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
                    >
                        <div className="relative h-52 overflow-hidden">
                            <img
                                src={location.imageUrl}
                                alt={location.name}
                                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />

                            <div className="absolute left-4 top-4 flex gap-2">
                                <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-emerald-600 shadow-sm backdrop-blur">
                                    {location.category}
                                </span>
                                {location.isHighlighted && (
                                    <span className="rounded-full bg-orange-500 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                                        Nổi bật
                                    </span>
                                )}
                            </div>

                            <div className="absolute right-4 top-4">
                                <StatusBadge status={location.status} />
                            </div>
                        </div>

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

                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1 text-sm font-semibold text-slate-700">
                                    <StarIcon />
                                    <span>{location.rating.toFixed(1)}</span>
                                    <span className="font-normal text-slate-400">
                                        ({location.reviewCount})
                                    </span>
                                </div>

                                <div className="text-sm font-bold text-orange-500">
                                    {location.priceLabel}
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => onViewDetail?.(location.id)}
                                    className="flex-1 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
                                >
                                    Xem chi tiết
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onEdit?.(location.id)}
                                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50"
                                    aria-label="Chỉnh sửa"
                                >
                                    <EditIcon />
                                </button>

                                <button
                                    type="button"
                                    onClick={() => onToggleStatus?.(location.id)}
                                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50"
                                    aria-label="Đổi trạng thái"
                                >
                                    <SwapIcon />
                                </button>
                            </div>
                        </div>
                    </article>
                ))}
            </div>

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
                                <span key={`ellipsis-${index}`} className="px-3 py-2 text-sm text-slate-400">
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
                    ? "bg-teal-700 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                disabled ? "cursor-not-allowed opacity-40 hover:bg-white" : "",
            ].join(" ")}
        >
            {children}
        </button>
    );
}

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

function StatusBadge({ status }: { status: ProviderLocation["status"] }) {
    const config = {
        published: {
            label: "Đã đăng",
            className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
        },
        draft: {
            label: "Nháp",
            className: "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
        },
        archived: {
            label: "Đã ẩn",
            className: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
        },
    }[status];

    return (
        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${config.className}`}>
            {config.label}
        </span>
    );
}

/* =========================
   ICONS
   ========================= */

function MapPinIcon() {
    return (
        <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0" fill="none">
            <path d="M12 21s6-5.2 6-11a6 6 0 10-12 0c0 5.8 6 11 6 11Z" stroke="currentColor" strokeWidth="2" />
            <path d="M12 10.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3Z" fill="currentColor" />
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

function EditIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <path
                d="M4 20h4l10.5-10.5a1.4 1.4 0 000-2L16.5 5.5a1.4 1.4 0 00-2 0L4 16v4Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function SwapIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <path
                d="M7 7h11l-2-2M17 17H6l2 2"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function ChevronLeftIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function ChevronRightIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}
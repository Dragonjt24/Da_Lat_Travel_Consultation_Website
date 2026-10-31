import React from "react";

type FilterChip = {
    key: string;
    label: string;
};

type ProvidersHeaderProps = {
    title: string;
    subtitle?: string;
    resultCount?: number;

    userName?: string;
    userPlan?: string;

    searchValue?: string;
    onSearchChange?: (value: string) => void;

    sortValue?: string;
    onSortChange?: (value: string) => void;

    activeFilters?: FilterChip[];
    onRemoveFilter?: (key: string) => void;
    onClearFilters?: () => void;

    onNotificationClick?: () => void;
    onAddClick?: () => void;
};

export default function ProvidersHeader({
    title,
    subtitle,
    resultCount,
    userName = "Chủ địa điểm",
    userPlan = "Free",
    searchValue,
    onSearchChange,
    sortValue,
    onSortChange,
    activeFilters = [],
    onRemoveFilter,
    onClearFilters,
    onNotificationClick,
    onAddClick,
}: ProvidersHeaderProps) {
    return (
        <section className="border-b border-slate-200 bg-white">
            {/* Title / subtitle */}
            <div className="flex flex-col gap-4 px-6 py-5 xl:flex-row xl:items-start xl:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        {title}
                    </h1>
                    {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
                </div>

                <div className="flex items-center gap-3 self-start">
                    {onAddClick && (
                        <button
                            type="button"
                            onClick={onAddClick}
                            className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600"
                        >
                            Thêm mới
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onNotificationClick}
                        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50"
                        aria-label="Thông báo"
                    >
                        <BellIcon />
                        <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-orange-400" />
                    </button>

                    <div className="rounded-full bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-600">
                        {userName} - {userPlan}
                    </div>
                </div>
            </div>

            {/* Search / sort */}
            {(searchValue !== undefined || sortValue !== undefined) && (
                <div className="px-6 pb-4">
                    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 lg:flex-row lg:items-center">
                        {searchValue !== undefined && onSearchChange && (
                            <div className="flex flex-1 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                                <SearchIcon />
                                <input
                                    value={searchValue}
                                    onChange={(e) => onSearchChange(e.target.value)}
                                    type="text"
                                    placeholder="Tìm kiếm địa điểm, dịch vụ..."
                                    className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                                />
                            </div>
                        )}

                        {sortValue !== undefined && onSortChange && (
                            <select
                                value={sortValue}
                                onChange={(e) => onSortChange(e.target.value)}
                                className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-orange-500"
                            >
                                <option value="popular">Phổ biến nhất</option>
                                <option value="rating">Đánh giá cao nhất</option>
                                <option value="newest">Mới nhất</option>
                                <option value="price-asc">Giá thấp đến cao</option>
                                <option value="price-desc">Giá cao đến thấp</option>
                            </select>
                        )}
                    </div>
                </div>
            )}

            {/* Filters / count */}
            {activeFilters.length > 0 && (
                <div className="flex flex-col gap-3 px-6 pb-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-slate-700">Lọc theo:</span>

                        {activeFilters.map((filter) => (
                            <button
                                key={filter.key}
                                type="button"
                                onClick={() => onRemoveFilter?.(filter.key)}
                                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
                            >
                                <span>{filter.label}</span>
                                <span className="text-slate-400">×</span>
                            </button>
                        ))}

                        {onClearFilters && (
                            <button
                                type="button"
                                onClick={onClearFilters}
                                className="rounded-full px-3 py-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-700"
                            >
                                Xóa bộ lọc
                            </button>
                        )}
                    </div>

                    {typeof resultCount === "number" && (
                        <p className="text-sm text-slate-600">
                            Tìm thấy{" "}
                            <span className="font-semibold text-slate-900">{resultCount}</span>{" "}
                            kết quả phù hợp
                        </p>
                    )}
                </div>
            )}
        </section>
    );
}

function SearchIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-slate-400" fill="none">
            <path
                d="M21 21L16.7 16.7M19 10.5C19 15.1944 15.1944 19 10.5 19C5.80558 19 2 15.1944 2 10.5C2 5.80558 5.80558 2 10.5 2C15.1944 2 19 5.80558 19 10.5Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
            />
        </svg>
    );
}

function BellIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <path
                d="M15 17H9M18 17H6L7.5 15V10.5C7.5 8.01472 9.51472 6 12 6C14.4853 6 16.5 8.01472 16.5 10.5V15L18 17Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d="M12 19C12.8 19 13.5 18.3 13.5 17.5H10.5C10.5 18.3 11.2 19 12 19Z"
                fill="currentColor"
            />
        </svg>
    );
}
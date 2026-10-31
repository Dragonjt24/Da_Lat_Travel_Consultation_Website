
import { useEffect, useMemo, useState } from "react";
import TouristsSidebar from "../components/navigation/TouristsSidebar";
import TouristsHeader from "../components/tourism/TouristsHeader";
import TouristsLocation from "../components/tourism/TouristsLocation";
import type { TouristLocation } from "../components/tourism/TouristsLocation";
import TouristsOverview from "../components/tourism/TouristsOverview";
import type { TouristOverviewData } from "../components/tourism/TouristsOverview";

type TouristSection =
    | "overview"
    | "discover"
    | "itinerary"
    | "posts"
    | "ai-consultation"
    | "favorites"
    | "statistics";

type ActiveFilter = {
    key: string;
    label: string;
};

export default function TouristsPage() {
    /**
     * [THÊM MỚI]
     * Menu đang được chọn từ Sidebar.
     * Mặc định mở "Tổng quan".
     */
    const [activeMenu, setActiveMenu] = useState<TouristSection>("overview");

    /**
     * [THÊM MỚI]
     * State riêng cho trang Khám phá.
     */
    const [searchValue, setSearchValue] = useState("");
    const [sortValue, setSortValue] = useState("popular");
    const [activeFilters, setActiveFilters] = useState<ActiveFilter[]>([
        { key: "nature", label: "Thiên nhiên" },
        { key: "dalat", label: "Đà Lạt" },
    ]);
    const [currentPage, setCurrentPage] = useState(1);

    /**
     * [THÊM MỚI]
     * Danh sách yêu thích demo để toggle icon tim.
     */
    const [favoriteIds, setFavoriteIds] = useState<Set<string>>(
        () => new Set(["2", "5"])
    );

    /**
     * [THÊM MỚI]
     * Dữ liệu hồ sơ demo cho phần Tổng quan.
     */
    const user: TouristOverviewData = useMemo(
        () => ({
            name: "Trần Thanh Hải",
            email: "thanthai@email.com",
            phone: "0909 123 456",
            address: "Đà Lạt, Lâm Đồng",
            language: "Tiếng Việt",
            avatarUrl: "https://i.pravatar.cc/300?img=12",
            roleLabel: "Khách du lịch / Tourist",
            memberSince: "01/10/2026",
            planName: "Free",
            accountStatus: "active",
            preferences: [
                "Thiên nhiên",
                "Ẩm thực",
                "Check-in",
                "Lịch trình ngắn ngày",
            ],
        }),
        []
    );

    /**
     * [THÊM MỚI]
     * Thống kê nhanh cho tab Tổng quan.
     */
    const stats = useMemo(
        () => ({
            savedLocations: 18,
            travelPlans: 5,
            aiConsultations: 12,
            reviews: 9,
        }),
        []
    );

    /**
     * [THÊM MỚI]
     * Hoạt động gần đây cho tab Tổng quan.
     */
    const recentActivities = useMemo(
        () => [
            {
                title: "Đã lưu địa điểm",
                description: "Bạn vừa lưu Thung Lũng Tình Yêu vào danh sách yêu thích.",
                time: "5 phút trước",
            },
            {
                title: "Tạo lịch trình",
                description: "Bạn đã tạo kế hoạch du lịch 3 ngày tại Đà Lạt.",
                time: "2 giờ trước",
            },
            {
                title: "Tư vấn AI",
                description: "Bạn vừa nhận đề xuất từ AI cho chuyến đi cuối tuần.",
                time: "Hôm qua",
            },
        ],
        []
    );

    /**
     * [THÊM MỚI]
     * Dữ liệu địa điểm demo cho tab Khám phá.
     */
    const baseLocations: TouristLocation[] = useMemo(
        () => [
            {
                id: 1,
                name: "Thung Lũng Tình Yêu",
                address: "Mai Anh Đào, P.8",
                imageUrl:
                    "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=900&q=80",
                category: "Thiên nhiên",
                zone: "Đà Lạt",
                rating: 4.8,
                reviewCount: 234,
                priceLabel: "250k đ",
                badgeLabel: "Công viên",
            },
            {
                id: 2,
                name: "Thác Datanla",
                address: "Đèo Prenn, P.3",
                imageUrl:
                    "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=900&q=80",
                category: "Giải trí",
                zone: "Đà Lạt",
                rating: 4.6,
                reviewCount: 187,
                priceLabel: "170k đ",
                badgeLabel: "Thác nước",
            },
            {
                id: 3,
                name: "Chùa Linh Phước",
                address: "Trại Mát",
                imageUrl:
                    "https://images.unsplash.com/photo-1526778548025-fa2f459cd5c4?auto=format&fit=crop&w=900&q=80",
                category: "Văn hóa",
                zone: "Trại Mát",
                rating: 4.9,
                reviewCount: 412,
                priceLabel: "Miễn phí",
                badgeLabel: "Di tích",
            },
            {
                id: 4,
                name: "Làng Cù Lần",
                address: "Lát, Lạc Dương",
                imageUrl:
                    "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=900&q=80",
                category: "Thiên nhiên",
                zone: "Lạc Dương",
                rating: 4.4,
                reviewCount: 98,
                priceLabel: "100k đ",
                badgeLabel: "Làng văn hóa",
            },
            {
                id: 5,
                name: "Cối Xay Gió",
                address: "Khu Hòa Bình, P.1",
                imageUrl:
                    "https://images.unsplash.com/photo-1498654896293-37aacf113fd9?auto=format&fit=crop&w=900&q=80",
                category: "Ẩm thực",
                zone: "Đà Lạt",
                rating: 4.3,
                reviewCount: 76,
                priceLabel: "Tùy chọn",
                badgeLabel: "Nhà hàng",
            },
            {
                id: 6,
                name: "Homestay Nhà Gió",
                address: "Hùng Vương, P.11",
                imageUrl:
                    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
                category: "Lưu trú",
                zone: "Đà Lạt",
                rating: 4.7,
                reviewCount: 155,
                priceLabel: "450k đ",
                badgeLabel: "Homestay",
            },
            {
                id: 7,
                name: "Vườn Hoa Thành Phố",
                address: "Trần Quốc Toản, P.8",
                imageUrl:
                    "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=900&q=80",
                category: "Thiên nhiên",
                zone: "Đà Lạt",
                rating: 4.5,
                reviewCount: 203,
                priceLabel: "50k đ",
                badgeLabel: "Công viên hoa",
            },
            {
                id: 8,
                name: "Ga Đà Lạt",
                address: "Quang Trung, P.10",
                imageUrl:
                    "https://images.unsplash.com/photo-1504615755583-2916b52192a3?auto=format&fit=crop&w=900&q=80",
                category: "Văn hóa",
                zone: "Đà Lạt",
                rating: 4.2,
                reviewCount: 141,
                priceLabel: "30k đ",
                badgeLabel: "Di tích",
            },
            {
                id: 9,
                name: "Bánh Tráng Nướng Dốc Nhà Làng",
                address: "Phan Đình Phùng, P.1",
                imageUrl:
                    "https://images.unsplash.com/photo-1478145046317-39f10e56b5e9?auto=format&fit=crop&w=900&q=80",
                category: "Ẩm thực",
                zone: "Đà Lạt",
                rating: 4.7,
                reviewCount: 321,
                priceLabel: "40k đ",
                badgeLabel: "Món ăn vặt",
            },
        ],
        []
    );

    /**
     * [THÊM MỚI]
     * Tính danh sách địa điểm sau khi lọc / tìm kiếm / sắp xếp.
     */
    const filteredLocations = useMemo(() => {
        const keyword = searchValue.trim().toLowerCase();

        const locationsWithFavorite: TouristLocation[] = baseLocations.map((item) => ({
            ...item,
            isFavorite: favoriteIds.has(String(item.id)),
        }));

        let result = locationsWithFavorite.filter((location) => {
            const searchableText = [
                location.name,
                location.address,
                location.category,
                location.zone,
                location.badgeLabel,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            const matchKeyword = keyword.length === 0 || searchableText.includes(keyword);

            const matchFilters = activeFilters.every((filter) => {
                switch (filter.key) {
                    case "nature":
                        return location.category === "Thiên nhiên";
                    case "culture":
                        return location.category === "Văn hóa";
                    case "food":
                        return location.category === "Ẩm thực";
                    case "stay":
                        return location.category === "Lưu trú";
                    case "dalat":
                        return location.zone === "Đà Lạt";
                    default:
                        return true;
                }
            });

            return matchKeyword && matchFilters;
        });

        result = [...result].sort((a, b) => {
            switch (sortValue) {
                case "rating":
                    return b.rating - a.rating;
                case "price-asc":
                    return parsePrice(a.priceLabel) - parsePrice(b.priceLabel);
                case "price-desc":
                    return parsePrice(b.priceLabel) - parsePrice(a.priceLabel);
                case "newest":
                    return Number(b.id) - Number(a.id);
                case "popular":
                default:
                    return b.reviewCount - a.reviewCount;
            }
        });

        return result;
    }, [activeFilters, baseLocations, favoriteIds, searchValue, sortValue]);

    /**
     * [THÊM MỚI]
     * Phân trang cho tab Khám phá.
     */
    const pageSize = 3;
    const totalPages = Math.max(1, Math.ceil(filteredLocations.length / pageSize));

    const pagedLocations = useMemo(() => {
        const startIndex = (currentPage - 1) * pageSize;
        return filteredLocations.slice(startIndex, startIndex + pageSize);
    }, [currentPage, filteredLocations]);

    /**
     * [THÊM MỚI]
     * Reset page nếu bộ lọc làm số trang giảm xuống.
     */
    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(1);
        }
    }, [currentPage, totalPages]);

    /**
     * [THÊM MỚI]
     * Chuyển menu từ sidebar.
     */
    const handleNavigate = (key: string) => {
        setActiveMenu(key as TouristSection);
        if (key === "discover") {
            setCurrentPage(1);
        }
    };

    /**
     * [THÊM MỚI]
     * Toggle yêu thích địa điểm.
     */
    const handleToggleFavorite = (locationId: TouristLocation["id"]) => {
        const id = String(locationId);
        setFavoriteIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    /**
     * [THÊM MỚI]
     * Xử lý phần header theo từng trang menu.
     * Mọi trang đều có TouristsHeader.
     */
    const renderHeader = () => {
        switch (activeMenu) {
            case "overview":
                return (
                    <TouristsHeader
                        title="Tổng quan du lịch"
                        subtitle="Quản lý lịch trình, địa điểm, đánh giá và tư vấn AI cho chuyến đi Đà Lạt"
                        userName="Khách du lịch"
                        userPlan="Free"
                        onNotificationClick={() => console.log("Open notifications")}
                    />
                );

            case "discover":
                return (
                    <TouristsHeader
                        title="Khám phá du lịch"
                        subtitle="Quản lý lịch trình, địa điểm, đánh giá và tư vấn AI cho chuyến đi Đà Lạt"
                        resultCount={filteredLocations.length}
                        searchValue={searchValue}
                        onSearchChange={(value) => {
                            setSearchValue(value);
                            setCurrentPage(1);
                        }}
                        sortValue={sortValue}
                        onSortChange={(value) => {
                            setSortValue(value);
                            setCurrentPage(1);
                        }}
                        activeFilters={activeFilters}
                        onRemoveFilter={(key) => {
                            setActiveFilters((prev) => prev.filter((item) => item.key !== key));
                            setCurrentPage(1);
                        }}
                        onClearFilters={() => {
                            setActiveFilters([]);
                            setCurrentPage(1);
                        }}
                        userName="Khách du lịch"
                        userPlan="Free"
                        onNotificationClick={() => console.log("Open notifications")}
                    />
                );

            case "itinerary":
                return (
                    <TouristsHeader
                        title="Lịch trình du lịch"
                        subtitle="Quản lý các kế hoạch di chuyển, lịch tham quan và ngân sách."
                        userName="Khách du lịch"
                        userPlan="Free"
                        onNotificationClick={() => console.log("Open notifications")}
                    />
                );

            case "posts":
                return (
                    <TouristsHeader
                        title="Bài viết du lịch"
                        subtitle="Theo dõi các bài viết, chia sẻ kinh nghiệm và nội dung đã đăng."
                        userName="Khách du lịch"
                        userPlan="Free"
                        onNotificationClick={() => console.log("Open notifications")}
                    />
                );

            case "ai-consultation":
                return (
                    <TouristsHeader
                        title="AI tư vấn"
                        subtitle="Nhận gợi ý lịch trình, địa điểm phù hợp và đề xuất cá nhân hóa."
                        userName="Khách du lịch"
                        userPlan="Free"
                        onNotificationClick={() => console.log("Open notifications")}
                    />
                );

            case "favorites":
                return (
                    <TouristsHeader
                        title="Yêu thích"
                        subtitle="Danh sách địa điểm bạn đã lưu để quay lại sau."
                        userName="Khách du lịch"
                        userPlan="Free"
                        onNotificationClick={() => console.log("Open notifications")}
                    />
                );

            case "statistics":
                return (
                    <TouristsHeader
                        title="Thống kê"
                        subtitle="Xem tổng hợp hoạt động, mức độ tương tác và hiệu quả sử dụng."
                        userName="Khách du lịch"
                        userPlan="Free"
                        onNotificationClick={() => console.log("Open notifications")}
                    />
                );

            default:
                return (
                    <TouristsHeader
                        title="Tổng quan du lịch"
                        subtitle="Quản lý lịch trình, địa điểm, đánh giá và tư vấn AI cho chuyến đi Đà Lạt"
                        userName="Khách du lịch"
                        userPlan="Free"
                    />
                );
        }
    };

    /**
     * [THÊM MỚI]
     * Nội dung chính theo từng menu.
     */
    const renderContent = () => {
        switch (activeMenu) {
            case "overview":
                return (
                    <TouristsOverview
                        user={user}
                        stats={stats}
                        recentActivities={recentActivities}
                        onEditProfile={() => console.log("Edit profile")}
                        onViewPlans={() => setActiveMenu("itinerary")}
                        onOpenAI={() => setActiveMenu("ai-consultation")}
                    />
                );

            case "discover":
                return (
                    <TouristsLocation
                        locations={pagedLocations}
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={setCurrentPage}
                        onViewDetail={(locationId) =>
                            console.log("View detail location:", locationId)
                        }
                        onToggleFavorite={handleToggleFavorite}
                    />
                );

            case "itinerary":
            case "posts":
            case "ai-consultation":
            case "favorites":
            case "statistics":
                return (
                    <SectionPlaceholder
                        title={getSectionTitle(activeMenu)}
                        description="Nội dung của mục này sẽ được triển khai tiếp theo theo đúng kiến trúc module."
                    />
                );

            default:
                return (
                    <SectionPlaceholder
                        title="Tổng quan"
                        description="Đang hiển thị trang tổng quan tài khoản."
                    />
                );
        }
    };

    return (
        <div className="flex min-h-screen bg-slate-100">
            {/* Sidebar */}
            <div className="hidden md:block">
                <TouristsSidebar activeItem={activeMenu} onNavigate={handleNavigate} />
            </div>

            {/* Khu vực nội dung chính */}
            <main className="min-w-0 flex-1">
                {/* [THAY ĐỔI] Header luôn hiển thị cho mọi trang */}
                {renderHeader()}

                {/* Nội dung theo menu */}
                {renderContent()}
            </main>
        </div>
    );
}

/**
 * [THÊM MỚI]
 * Đổi key menu thành tiêu đề dễ đọc.
 */
function getSectionTitle(section: TouristSection): string {
    switch (section) {
        case "overview":
            return "Tổng quan";
        case "discover":
            return "Khám phá";
        case "itinerary":
            return "Lịch trình";
        case "posts":
            return "Bài viết";
        case "ai-consultation":
            return "AI tư vấn";
        case "favorites":
            return "Yêu thích";
        case "statistics":
            return "Thống kê";
        default:
            return "Tổng quan";
    }
}

/**
 * [THÊM MỚI]
 * Placeholder cho các trang chưa triển khai.
 */
function SectionPlaceholder({
    title,
    description,
}: {
    title: string;
    description: string;
}) {
    return (
        <section className="px-6 py-6">
            <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center shadow-sm">
                <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
                <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-500">
                    {description}
                </p>
            </div>
        </section>
    );
}

/**
 * [THÊM MỚI]
 * Chuyển nhãn giá sang số để sắp xếp.
 */
function parsePrice(priceLabel: string): number {
    const text = priceLabel.toLowerCase().trim();

    if (text.includes("miễn phí")) return 0;
    if (text.includes("tùy chọn")) return 999999;

    const numeric = text.replace(/[^\d]/g, "");
    return numeric ? Number(numeric) : 0;
}

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import ProvidersSidebar from "../components/navigation/ProvidersSidebar";
import ProvidersHeader from "../components/providers/ProvidersHeader";
import ProvidersOverview from "../components/providers/ProvidersOverview";
import type { ProviderOverviewData, } from "../components/providers/ProvidersOverview";
import ProvidersLocation from "../components/providers/ProvidersLocation";
import type { ProviderLocation, } from "../components/providers/ProvidersLocation";

type ProviderSection =
    | "overview"
    | "locations"
    | "posts"
    | "templates"
    | "services"
    | "promotions"
    | "feedback";

type ActiveFilter = {
    key: string;
    label: string;
};

export default function ProvidersPage() {
    const navigate = useNavigate();

    // [THÊM MỚI] Bảo vệ page: nếu chưa có role provider thì quay về HomePage
    useEffect(() => {
        const role = localStorage.getItem("mock-auth-role");
        if (role !== "provider") {
            navigate("/", { replace: true });
        }
    }, [navigate]);

    const [activeMenu, setActiveMenu] = useState<ProviderSection>("overview");
    const [searchValue, setSearchValue] = useState("");
    const [sortValue, setSortValue] = useState("popular");
    const [activeFilters, setActiveFilters] = useState<ActiveFilter[]>([
        { key: "dalat", label: "Đà Lạt" },
    ]);
    const [currentPage, setCurrentPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState<string>("all");

    const provider: ProviderOverviewData = useMemo(
        () => ({
            name: "Trần Thanh Hải",
            email: "thanh.hai@wonder.vn",
            phone: "0909 123 456",
            address: "Đà Lạt, Lâm Đồng",
            avatarUrl: "https://i.pravatar.cc/300?img=18",
            roleLabel: "Chủ địa điểm / Provider",
            joinedAt: "01/10/2026",
            businessType: "Lưu trú - Du lịch",
            accountStatus: "active",
            specialties: ["Homestay", "Tour", "Dịch vụ check-in", "Ẩm thực"],
        }),
        []
    );

    const stats = useMemo(
        () => ({
            locations: 18,
            publishedPosts: 24,
            promotions: 6,
            feedbacks: 128,
        }),
        []
    );

    const recentActivities = useMemo(
        () => [
            {
                title: "Đã đăng địa điểm mới",
                description: "Bạn vừa thêm Homestay Nhà Gió vào hệ thống.",
                time: "15 phút trước",
            },
            {
                title: "Cập nhật khuyến mãi",
                description: "Bạn đã chỉnh sửa chương trình giảm giá cuối tuần.",
                time: "2 giờ trước",
            },
            {
                title: "Phản hồi mới",
                description: "Có 3 phản hồi mới từ khách du lịch.",
                time: "Hôm qua",
            },
        ],
        []
    );

    const baseLocations: ProviderLocation[] = useMemo(
        () => [
            {
                id: 1,
                name: "Homestay Nhà Gió",
                address: "Hùng Vương, P.11",
                imageUrl:
                    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
                category: "Lưu trú",
                zone: "Đà Lạt",
                rating: 4.7,
                reviewCount: 155,
                priceLabel: "450k đ",
                status: "published",
                isHighlighted: true,
            },
            {
                id: 2,
                name: "Cối Xay Gió",
                address: "Khu Hòa Bình, P.1",
                imageUrl:
                    "https://images.unsplash.com/photo-1498654896293-37aacf113fd9?auto=format&fit=crop&w=900&q=80",
                category: "Ẩm thực",
                zone: "Đà Lạt",
                rating: 4.3,
                reviewCount: 76,
                priceLabel: "Tùy chọn",
                status: "draft",
            },
            {
                id: 3,
                name: "Thung Lũng Tình Yêu",
                address: "Mai Anh Đào, P.8",
                imageUrl:
                    "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=900&q=80",
                category: "Thiên nhiên",
                zone: "Đà Lạt",
                rating: 4.8,
                reviewCount: 234,
                priceLabel: "250k đ",
                status: "published",
                isHighlighted: true,
            },
            {
                id: 4,
                name: "Ga Đà Lạt",
                address: "Quang Trung, P.10",
                imageUrl:
                    "https://images.unsplash.com/photo-1504615755583-2916b52192a3?auto=format&fit=crop&w=900&q=80",
                category: "Văn hóa",
                zone: "Đà Lạt",
                rating: 4.2,
                reviewCount: 141,
                priceLabel: "30k đ",
                status: "archived",
            },
            {
                id: 5,
                name: "Thác Datanla",
                address: "Đèo Prenn, P.3",
                imageUrl:
                    "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=900&q=80",
                category: "Giải trí",
                zone: "Đà Lạt",
                rating: 4.6,
                reviewCount: 187,
                priceLabel: "170k đ",
                status: "published",
            },
            {
                id: 6,
                name: "Vườn Hoa Thành Phố",
                address: "Trần Quốc Toản, P.8",
                imageUrl:
                    "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=900&q=80",
                category: "Thiên nhiên",
                zone: "Đà Lạt",
                rating: 4.5,
                reviewCount: 203,
                priceLabel: "50k đ",
                status: "published",
            },
        ],
        []
    );

    const filteredLocations = useMemo(() => {
        const keyword = searchValue.trim().toLowerCase();

        let result = baseLocations.filter((location) => {
            const searchableText = [
                location.name,
                location.address,
                location.category,
                location.zone,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            const matchKeyword = keyword.length === 0 || searchableText.includes(keyword);

            const matchFilters = activeFilters.every((filter) => {
                switch (filter.key) {
                    case "dalat":
                        return location.zone === "Đà Lạt";
                    default:
                        return true;
                }
            });

            const matchStatus =
                statusFilter === "all" ? true : location.status === statusFilter;

            return matchKeyword && matchFilters && matchStatus;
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
                    return b.id - a.id;
                case "popular":
                default:
                    return b.reviewCount - a.reviewCount;
            }
        });

        return result;
    }, [activeFilters, baseLocations, searchValue, sortValue, statusFilter]);

    const pageSize = 3;
    const totalPages = Math.max(1, Math.ceil(filteredLocations.length / pageSize));

    const pagedLocations = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredLocations.slice(start, start + pageSize);
    }, [currentPage, filteredLocations]);

    useEffect(() => {
        if (currentPage > totalPages) setCurrentPage(1);
    }, [currentPage, totalPages]);

    const handleNavigate = (key: string) => {
        setActiveMenu(key as ProviderSection);
        if (key === "locations") setCurrentPage(1);
    };

    const handleLogout = () => {
        localStorage.removeItem("mock-auth-role");
        localStorage.removeItem("mock-auth-email");
        navigate("/", { replace: true });
    };

    const renderHeader = () => {
        switch (activeMenu) {
            case "overview":
                return (
                    <ProvidersHeader
                        title="Tổng quan chủ địa điểm"
                        subtitle="Quản lý thông tin tài khoản, hiệu suất địa điểm và phản hồi khách hàng."
                        userName="Chủ địa điểm"
                        userPlan="Pro"
                        onNotificationClick={() => console.log("Open notifications")}
                    />
                );

            case "locations":
                return (
                    <ProvidersHeader
                        title="Quản lý địa điểm"
                        subtitle="Theo dõi, cập nhật và tối ưu danh sách địa điểm đang vận hành."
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
                        userName="Chủ địa điểm"
                        userPlan="Pro"
                        onNotificationClick={() => console.log("Open notifications")}
                        onAddClick={() => console.log("Add location")}
                    />
                );

            case "posts":
                return (
                    <ProvidersHeader
                        title="Bài viết"
                        subtitle="Quản lý nội dung truyền thông cho địa điểm của bạn."
                        userName="Chủ địa điểm"
                        userPlan="Pro"
                        onNotificationClick={() => console.log("Open notifications")}
                        onAddClick={() => console.log("Add post")}
                    />
                );

            case "templates":
                return (
                    <ProvidersHeader
                        title="Lịch trình mẫu"
                        subtitle="Tạo sẵn lịch trình để gợi ý cho khách du lịch."
                        userName="Chủ địa điểm"
                        userPlan="Pro"
                        onNotificationClick={() => console.log("Open notifications")}
                        onAddClick={() => console.log("Add template")}
                    />
                );

            case "services":
                return (
                    <ProvidersHeader
                        title="Dịch vụ"
                        subtitle="Quản lý các dịch vụ đi kèm cho khách du lịch."
                        userName="Chủ địa điểm"
                        userPlan="Pro"
                        onNotificationClick={() => console.log("Open notifications")}
                        onAddClick={() => console.log("Add service")}
                    />
                );

            case "promotions":
                return (
                    <ProvidersHeader
                        title="Khuyến mãi"
                        subtitle="Tạo và quản lý các chương trình ưu đãi."
                        userName="Chủ địa điểm"
                        userPlan="Pro"
                        onNotificationClick={() => console.log("Open notifications")}
                        onAddClick={() => console.log("Add promotion")}
                    />
                );

            case "feedback":
                return (
                    <ProvidersHeader
                        title="Phản hồi"
                        subtitle="Theo dõi đánh giá và phản hồi từ khách du lịch."
                        userName="Chủ địa điểm"
                        userPlan="Pro"
                        onNotificationClick={() => console.log("Open notifications")}
                    />
                );

            default:
                return (
                    <ProvidersHeader
                        title="Tổng quan chủ địa điểm"
                        subtitle="Quản lý thông tin tài khoản, hiệu suất địa điểm và phản hồi khách hàng."
                        userName="Chủ địa điểm"
                        userPlan="Pro"
                    />
                );
        }
    };

    const renderContent = () => {
        switch (activeMenu) {
            case "overview":
                return (
                    <ProvidersOverview
                        provider={provider}
                        stats={stats}
                        recentActivities={recentActivities}
                        onEditProfile={() => console.log("Edit profile")}
                        onAddLocation={() => setActiveMenu("locations")}
                        onViewFeedback={() => setActiveMenu("feedback")}
                    />
                );

            case "locations":
                return (
                    <ProvidersLocation
                        locations={pagedLocations}
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={setCurrentPage}
                        onViewDetail={(locationId) => console.log("View detail:", locationId)}
                        onEdit={(locationId) => console.log("Edit:", locationId)}
                        onToggleStatus={(locationId) => console.log("Toggle status:", locationId)}
                    />
                );

            case "posts":
            case "templates":
            case "services":
            case "promotions":
            case "feedback":
                return (
                    <SectionPlaceholder
                        title={getSectionTitle(activeMenu)}
                        description="Mục này đã có khung giao diện, sẽ nối API và nghiệp vụ ở bước tiếp theo."
                    />
                );

            default:
                return (
                    <SectionPlaceholder
                        title="Tổng quan chủ địa điểm"
                        description="Đang hiển thị dashboard quản lý dành cho provider."
                    />
                );
        }
    };

    return (
        <div className="flex min-h-screen bg-slate-100">
            <div className="hidden md:block">
                <ProvidersSidebar
                    activeItem={activeMenu}
                    onNavigate={handleNavigate}
                    onLogout={handleLogout}
                />
            </div>

            <main className="min-w-0 flex-1">
                {renderHeader()}
                {renderContent()}
            </main>
        </div>
    );
}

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

function getSectionTitle(section: ProviderSection): string {
    switch (section) {
        case "overview":
            return "Tổng quan";
        case "locations":
            return "Địa điểm";
        case "posts":
            return "Bài viết";
        case "templates":
            return "Lịch trình mẫu";
        case "services":
            return "Dịch vụ";
        case "promotions":
            return "Khuyến mãi";
        case "feedback":
            return "Phản hồi";
        default:
            return "Tổng quan";
    }
}

function parsePrice(priceLabel: string): number {
    const text = priceLabel.toLowerCase().trim();
    if (text.includes("miễn phí")) return 0;
    if (text.includes("tùy chọn")) return 999999;

    const numeric = text.replace(/[^\d]/g, "");
    return numeric ? Number(numeric) : 0;
}
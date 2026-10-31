import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "../styles/AuthPage.css";

type AuthMode = "login" | "register";
type AccountRole = "tourist" | "provider" | "admin";

/* =========================
   [THÊM MỚI] Metadata theo từng vai trò
   Dùng để đổi giao diện và redirect đúng dashboard
   ========================= */
type RoleMeta = {
    label: string;
    description: string;
    accentClass: string;
    accentSoftClass: string;
    dashboardPath: string;
};

const ROLE_META: Record<AccountRole, RoleMeta> = {
    tourist: {
        label: "Tourist",
        description: "Khách du lịch",
        accentClass: "auth-role--tourist",
        accentSoftClass: "auth-role-soft--tourist",
        dashboardPath: "/tourists",
    },
    provider: {
        label: "Provider",
        description: "Chủ địa điểm",
        accentClass: "auth-role--provider",
        accentSoftClass: "auth-role-soft--provider",
        dashboardPath: "/providers",
    },
    admin: {
        label: "Admin",
        description: "Quản trị hệ thống",
        accentClass: "auth-role--admin",
        accentSoftClass: "auth-role-soft--admin",
        dashboardPath: "/admin",
    },
};

/* =========================
   [THÊM MỚI] Tài khoản mẫu để demo nhanh
   ========================= */
type MockAccount = {
    role: AccountRole;
    email: string;
    password: string;
    label: string;
};

const MOCK_ACCOUNTS: MockAccount[] = [
    { role: "tourist", email: "tourist@dalattravel.ai", password: "123456", label: "Tourist" },
    { role: "provider", email: "provider@dalattravel.ai", password: "123456", label: "Provider" },
    { role: "admin", email: "admin@dalattravel.ai", password: "123456", label: "Admin" },
];

export default function AuthPage() {
    const navigate = useNavigate();
    const params = useParams();

    const modeFromUrl = params.mode as AuthMode | undefined;

    const initialMode: AuthMode = useMemo(() => {
        if (modeFromUrl === "register" || modeFromUrl === "login") return modeFromUrl;
        return "login";
    }, [modeFromUrl]);

    const [mode, setMode] = useState<AuthMode>(initialMode);

    /* =========================
       [THÊM MỚI] Vai trò đăng nhập hiện tại
       Mặc định là tourist để UI khớp với khách du lịch
       ========================= */
    const [selectedRole, setSelectedRole] = useState<AccountRole>("tourist");

    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [rememberMe, setRememberMe] = useState(false);

    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState<"success" | "error" | "info">("info");

    const isLogin = mode === "login";
    const roleMeta = ROLE_META[selectedRole];

    /* =========================
       [THÊM MỚI] Nạp tài khoản mẫu theo role
       ========================= */
    const fillMockAccount = (role: AccountRole) => {
        const account = MOCK_ACCOUNTS.find((item) => item.role === role);
        if (!account) return;

        setSelectedRole(role);
        setEmail(account.email);
        setPassword(account.password);
        setConfirmPassword("");
        setMessage(`Đã nạp tài khoản mẫu ${account.label}.`);
        setMessageType("info");
    };

    /* =========================
       [THÊM MỚI] Submit login/register
       ========================= */
    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (isLogin) {
            const matchedAccount = MOCK_ACCOUNTS.find(
                (account) =>
                    account.role === selectedRole &&
                    account.email.toLowerCase() === email.trim().toLowerCase() &&
                    account.password === password
            );

            if (!matchedAccount) {
                setMessage("Email hoặc mật khẩu không đúng với vai trò đã chọn.");
                setMessageType("error");
                return;
            }

            localStorage.setItem("mock-auth-role", matchedAccount.role);
            localStorage.setItem("mock-auth-email", matchedAccount.email);

            setMessage(`Đăng nhập thành công với vai trò ${matchedAccount.label}.`);
            setMessageType("success");

            navigate(ROLE_META[matchedAccount.role].dashboardPath, { replace: true });
            return;
        }

        // Register demo
        if (!firstName.trim() || !lastName.trim()) {
            setMessage("Vui lòng nhập họ và tên.");
            setMessageType("error");
            return;
        }

        if (!email.trim() || !password.trim()) {
            setMessage("Vui lòng nhập email và mật khẩu.");
            setMessageType("error");
            return;
        }

        if (password.length < 6) {
            setMessage("Mật khẩu phải có ít nhất 6 ký tự.");
            setMessageType("error");
            return;
        }

        if (password !== confirmPassword) {
            setMessage("Mật khẩu xác nhận không khớp.");
            setMessageType("error");
            return;
        }

        setMessage(`Đăng ký thành công cho vai trò ${roleMeta.label}.`);
        setMessageType("success");
        setMode("login");
        setConfirmPassword("");
    };

    return (
        <div className={`auth-page ${roleMeta.accentClass}`}>
            <div className="auth-shell">
                <div className="auth-card">
                    {/* =========================
              [THÊM MỚI] PHẦN HERO đổi theo role
              Tourist / Provider sẽ nhìn khác nhau ngay trên UI
              ========================= */}
                    <div className={`auth-hero ${roleMeta.accentSoftClass}`}>
                        <div className="auth-brand">
                            <div className="auth-brand-icon">A</div>
                            <div>
                                <h1>DaLat Travel</h1>
                                <p>
                                    {isLogin
                                        ? `Đăng nhập cho ${roleMeta.description}`
                                        : `Đăng ký tài khoản mới cho ${roleMeta.description}`}
                                </p>
                            </div>
                        </div>

                        <div className="auth-tabs">
                            <button
                                className={isLogin ? "auth-tab active" : "auth-tab"}
                                onClick={() => {
                                    setMode("login");
                                    setMessage("");
                                }}
                                type="button"
                            >
                                Đăng nhập
                            </button>
                            <button
                                className={!isLogin ? "auth-tab active" : "auth-tab"}
                                onClick={() => {
                                    setMode("register");
                                    setMessage("");
                                }}
                                type="button"
                            >
                                Đăng ký
                            </button>
                        </div>
                    </div>

                    <div className="auth-content">
                        <div className="auth-intro">
                            <h2>
                                {isLogin
                                    ? `Chào mừng ${roleMeta.description.toLowerCase()}`
                                    : `Tạo tài khoản ${roleMeta.description.toLowerCase()}`}
                            </h2>
                            <p>
                                {isLogin
                                    ? `Đăng nhập để truy cập giao diện ${roleMeta.description.toLowerCase()}, quản lý dữ liệu và sử dụng tính năng phù hợp.`
                                    : `Đăng ký để bắt đầu với giao diện ${roleMeta.description.toLowerCase()} và đồng bộ trải nghiệm đúng vai trò.`}
                            </p>
                        </div>

                        {/* =========================
                [THÊM MỚI] Chọn vai trò đăng nhập
                Tourist / Provider sẽ đổi UI ngay khi chọn
                ========================= */}
                        <div className="mb-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4">
                            <p className="mb-3 text-sm font-semibold text-slate-800">
                                Chọn vai trò đăng nhập
                            </p>

                            <div className="grid gap-3 md:grid-cols-3">
                                {MOCK_ACCOUNTS.map((account) => (
                                    <button
                                        key={account.role}
                                        type="button"
                                        onClick={() => fillMockAccount(account.role)}
                                        className={[
                                            "rounded-xl border px-4 py-3 text-left shadow-sm transition",
                                            selectedRole === account.role
                                                ? "border-blue-500 bg-white ring-2 ring-blue-100"
                                                : "border-slate-200 bg-white hover:border-slate-300",
                                        ].join(" ")}
                                    >
                                        <div className="text-sm font-bold text-slate-900">
                                            {account.label}
                                        </div>
                                        <div className="mt-1 text-xs text-slate-500">
                                            {ROLE_META[account.role].description}
                                        </div>
                                        <div className="mt-2 text-xs font-medium text-slate-700">
                                            {account.email}
                                        </div>
                                        <div className="text-xs text-slate-400">Mật khẩu: 123456</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {message && (
                            <div
                                className={[
                                    "mb-5 rounded-2xl px-4 py-3 text-sm font-medium",
                                    messageType === "success"
                                        ? "bg-emerald-50 text-emerald-700"
                                        : messageType === "error"
                                            ? "bg-rose-50 text-rose-700"
                                            : "bg-sky-50 text-sky-700",
                                ].join(" ")}
                            >
                                {message}
                            </div>
                        )}

                        <form className="auth-form" onSubmit={handleSubmit}>
                            {!isLogin && (
                                <div className="auth-grid-2">
                                    <div className="field">
                                        <label>Họ</label>
                                        <input
                                            type="text"
                                            placeholder="Nguyễn"
                                            value={firstName}
                                            onChange={(e) => setFirstName(e.target.value)}
                                        />
                                    </div>
                                    <div className="field">
                                        <label>Tên</label>
                                        <input
                                            type="text"
                                            placeholder="Khai"
                                            value={lastName}
                                            onChange={(e) => setLastName(e.target.value)}
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="field">
                                <label>Email</label>
                                <input
                                    type="email"
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>

                            <div className="field">
                                <label>Mật khẩu</label>
                                <input
                                    type="password"
                                    placeholder="Nhập mật khẩu"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>

                            {!isLogin && (
                                <div className="field">
                                    <label>Xác nhận mật khẩu</label>
                                    <input
                                        type="password"
                                        placeholder="Nhập lại mật khẩu"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                    />
                                </div>
                            )}

                            {isLogin && (
                                <div className="auth-row">
                                    <label className="checkbox">
                                        <input
                                            type="checkbox"
                                            checked={rememberMe}
                                            onChange={(e) => setRememberMe(e.target.checked)}
                                        />
                                        <span>Ghi nhớ đăng nhập</span>
                                    </label>

                                    <button
                                        type="button"
                                        className="link-btn"
                                        onClick={() => {
                                            setMessage("Quên mật khẩu sẽ được nối API Python/FastAPI sau.");
                                            setMessageType("info");
                                        }}
                                    >
                                        Quên mật khẩu?
                                    </button>
                                </div>
                            )}

                            <button className="auth-submit" type="submit">
                                {isLogin
                                    ? `Đăng nhập ${roleMeta.label}`
                                    : `Đăng ký ${roleMeta.label}`}
                            </button>

                            <div className="auth-switch">
                                {isLogin ? (
                                    <>
                                        Chưa có tài khoản?{" "}
                                        <button
                                            type="button"
                                            className="link-btn"
                                            onClick={() => setMode("register")}
                                        >
                                            Đăng ký ngay
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        Đã có tài khoản?{" "}
                                        <button
                                            type="button"
                                            className="link-btn"
                                            onClick={() => setMode("login")}
                                        >
                                            Đăng nhập
                                        </button>
                                    </>
                                )}
                            </div>

                            <div className="auth-divider">
                                <span>hoặc</span>
                            </div>

                            <button
                                type="button"
                                className="google-btn"
                                onClick={() => {
                                    setMessage("Google login sẽ được tích hợp ở bước API thực tế.");
                                    setMessageType("info");
                                }}
                            >
                                <span className="google-icon" aria-hidden="true">
                                    G
                                </span>
                                <span>Tiếp tục với Google</span>
                            </button>

                            <button
                                type="button"
                                className="auth-back"
                                onClick={() => navigate("/")}
                            >
                                ← Quay về trang chủ
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}

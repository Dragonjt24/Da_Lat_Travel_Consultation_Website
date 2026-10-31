
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Header.css";

export default function Header() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const navItems = [
    { label: "Trang chủ", href: "#home" },
    { label: "Giới thiệu", href: "#gioi-thieu" },
    { label: "Khám phá", href: "#kham-pha" },
    { label: "Trải nghiệm", href: "#trai-nghiem" },
    { label: "Lịch trình", href: "#lich-trinh" },
    { label: "AI Tư vấn", href: "#ai-tu-van" },
    { label: "Giá cả", href: "#gia-ca" },
  ];

  // [THÊM MỚI] Điều hướng tới trang đăng nhập
  const handleLogin = () => {
    navigate("/auth/login");
  };

  // [THÊM MỚI] Điều hướng tới trang đăng ký
  const handleRegister = () => {
    navigate("/auth/register");
  };

  return (
    <header className="header">
      <div className="header__container">
        <a href="#home" className="header__brand">
          <div className="header__logo">
            <span className="header__logo-icon">⛰</span>
          </div>
          <span className="header__brand-text">DaLat Travel</span>
        </a>

        <nav className="header__nav">
          {navItems.map((item) => (
            <a key={item.label} href={item.href} className="header__link">
              {item.label}
            </a>
          ))}
        </nav>

        <div className="header__actions">
          <button
            type="button"
            className="header__button header__button--ghost"
            onClick={handleLogin}
          >
            Đăng nhập
          </button>

          <button
            type="button"
            className="header__button header__button--primary"
            onClick={handleRegister}
          >
            Đăng ký
          </button>
        </div>

        <button
          type="button"
          className="header__toggle"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label="Mở menu điều hướng"
        >
          ☰
        </button>
      </div>

      <div className={`header__mobile ${isOpen ? "header__mobile--open" : ""}`}>
        {navItems.map((item) => (
          <a
            key={item.label}
            href={item.href}
            className="header__mobile-link"
            onClick={() => setIsOpen(false)}
          >
            {item.label}
          </a>
        ))}

        <div className="header__mobile-actions">
          <button
            type="button"
            className="header__button header__button--ghost header__button--full"
            onClick={handleLogin}
          >
            Đăng nhập
          </button>

          <button
            type="button"
            className="header__button header__button--primary header__button--full"
            onClick={handleRegister}
          >
            Đăng ký
          </button>
        </div>
      </div>
    </header>
  );
}


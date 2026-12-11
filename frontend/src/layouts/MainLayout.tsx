import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/navigation/Navbar';

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8F5EF] text-[#26352D]">
      <Navbar />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-[#26352D]/10 bg-[#1F4D3A] text-[#DDEBE3]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="lg:col-span-2">
            <span className="font-display text-2xl font-bold text-[#F8F5EF]">DaLatTravel</span>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#DDEBE3]/85">
              Nền tảng tư vấn du lịch Đà Lạt tích hợp AI, giúp du khách khám phá địa điểm bản địa,
              xây dựng lịch trình theo ngân sách và kết nối với nhà cung cấp dịch vụ địa phương.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#D6A85B]">Khám phá</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/locations" className="hover:text-[#F8F5EF]">Danh sách địa điểm</Link></li>
              <li><Link to="/ai" className="hover:text-[#F8F5EF]">Tư vấn lịch trình AI</Link></li>
              <li><Link to="/plans" className="hover:text-[#F8F5EF]">Lịch trình cá nhân</Link></li>
              <li><Link to="/bookmarks" className="hover:text-[#F8F5EF]">Địa điểm yêu thích</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#D6A85B]">Tài khoản</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/auth/login" className="hover:text-[#F8F5EF]">Đăng nhập</Link></li>
              <li><Link to="/auth/register" className="hover:text-[#F8F5EF]">Đăng ký Du khách</Link></li>
              <li><Link to="/auth/register-supplier" className="hover:text-[#F8F5EF]">Đăng ký Nhà cung cấp</Link></li>
              <li><Link to="/profile" className="hover:text-[#F8F5EF]">Hồ sơ & Sở thích</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#DDEBE3]/15 py-4 text-center text-xs text-[#DDEBE3]/70">
          © {new Date().getFullYear()} DaLatTravel · Thành phố Đà Lạt, Lâm Đồng
        </div>
      </footer>
    </div>
  );
}
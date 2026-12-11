import MainLayout from './layouts/MainLayout'
import { Route, Routes } from "react-router-dom"; // Import các thành phần điều hướng của React Router.
import HomePage from "./pages/HomePage"; // Import trang chủ của website.
import AuthPage from "./pages/AuthPage"; // Import trang đăng nhập / đăng ký.
import LocationsPage from "./pages/LocationsPage";
import PlaceholderPage from "./pages/PlaceholderPage";
import AiPage from "./pages/AiPage";

// Khai báo component App là điểm ghép toàn bộ route của ứng dụng.
function App() {
  return ( // Bắt đầu phần render giao diện.
    <MainLayout>
    <Routes> {/* Bọc toàn bộ các tuyến đường (route) của ứng dụng. */}

      <Route path="/" element={<HomePage />} /> {/* Trang chủ khi vào root "/". */}

      <Route path="/auth/:mode" element={<AuthPage />} /> {/* Hiển thị form theo mode: login hoặc register. */}
      <Route path="/locations" element={<LocationsPage />} />
      <Route path="/ai" element={<AiPage />} />
      <Route path="/plans" element={<PlaceholderPage title="Lịch trình của tôi" description="Các lịch trình đã lưu sẽ hiển thị tại đây." />} />
      <Route path="/profile" element={<PlaceholderPage title="Hồ sơ cá nhân" description="Quản lý thông tin tài khoản và sở thích du lịch." />} />
      <Route path="/map" element={<PlaceholderPage title="Bản đồ Đà Lạt" description="Bản đồ sẽ hiển thị các địa điểm đã được cung cấp từ API." />} />
      <Route path="/403" element={<PlaceholderPage title="403" description="Bạn không có quyền truy cập trang này." />} />
      <Route path="/500" element={<PlaceholderPage title="500" description="Hệ thống tạm thời gặp sự cố." />} />

      <Route path="*" element={<PlaceholderPage title="404" description="Không tìm thấy trang bạn yêu cầu." />} />

    </Routes> // Kết thúc danh sách route.
    </MainLayout>
  ); // Kết thúc return.
} // Kết thúc component App.

export default App


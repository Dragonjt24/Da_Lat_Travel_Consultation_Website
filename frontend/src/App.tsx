import { Route, Routes } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import AdminPortalPage from './pages/AdminPortalPage';
import AiPage from './pages/AiPage';
import AuthPage from './pages/AuthPage';
import BookmarksPage from './pages/BookmarksPage';
import HomePage from './pages/HomePage';
import LocationDetailPage from './pages/LocationDetailPage';
import LocationsPage from './pages/LocationsPage';
import PlaceholderPage from './pages/PlaceholderPage';
import PlansPage from './pages/PlansPage';
import ProfilePage from './pages/ProfilePage';
import SupplierPortalPage from './pages/SupplierPortalPage';

function App() {
  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/auth/:mode" element={<AuthPage />} />
        <Route path="/locations" element={<LocationsPage />} />
        <Route path="/locations/:locationId" element={<LocationDetailPage />} />
        <Route path="/ai" element={<AiPage />} />
        <Route path="/plans" element={<PlansPage />} />
        <Route path="/bookmarks" element={<BookmarksPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/supplier" element={<SupplierPortalPage />} />
        <Route path="/admin" element={<AdminPortalPage />} />
        <Route
          path="/403"
          element={
            <PlaceholderPage
              title="403 · Không có quyền truy cập"
              description="Tài khoản của bạn không có quyền thực hiện thao tác hoặc truy cập trang này."
            />
          }
        />
        <Route
          path="/500"
          element={
            <PlaceholderPage
              title="500 · Sự cố hệ thống"
              description="Hệ thống tạm thời gặp sự cố. Vui lòng thử lại sau."
            />
          }
        />
        <Route
          path="*"
          element={
            <PlaceholderPage
              title="404 · Không tìm thấy trang"
              description="Đường dẫn bạn truy cập không tồn tại hoặc đã được thay đổi."
            />
          }
        />
      </Routes>
    </MainLayout>
  );
}

export default App;

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authApi } from '../services/apiClient';
import { preferencesApi } from '../services/dalatApi';

export default function ProfilePage() {
  const { user, isAuthenticated, hasRole, refreshUser, logout } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [language, setLanguage] = useState('vi');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [preferredCuisine, setPreferredCuisine] = useState('');
  const [prefBudget, setPrefBudget] = useState(2000000);
  const [prefDays, setPrefDays] = useState(2);
  const [prefPeople, setPrefPeople] = useState(2);
  const [prefTravelType, setPrefTravelType] = useState('Nghỉ dưỡng');

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [savingPref, setSavingPref] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(user.full_name ?? '');
    setPhone(user.phone ?? '');
    setAddress(user.address ?? '');
    setLanguage(user.language ?? 'vi');

    if (hasRole('TOURIST')) {
      preferencesApi
        .get()
        .then((pref) => {
          setPreferredCuisine(pref.preferred_cuisine ?? '');
          if (pref.budget !== null && pref.budget !== undefined) setPrefBudget(pref.budget);
          if (pref.duration_days) setPrefDays(pref.duration_days);
          if (pref.number_of_people) setPrefPeople(pref.number_of_people);
          if (pref.travel_type) setPrefTravelType(pref.travel_type);
        })
        .catch(() => {});
    }
  }, [user, hasRole]);

  if (!isAuthenticated || !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-[#26352D]">Hồ sơ cá nhân</h1>
        <p className="mt-2 text-sm text-[#53645B]">Vui lòng đăng nhập để quản lý thông tin tài khoản.</p>
        <Link
          to="/auth/login"
          className="mt-5 inline-block rounded-xl bg-[#1F4D3A] px-6 py-3 text-sm font-semibold text-[#F8F5EF]"
        >
          Đăng nhập
        </Link>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await authApi.updateProfile({
        full_name: fullName.trim() || undefined,
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
        language,
      });
      await refreshUser();
      showToast('Đã cập nhật thông tin hồ sơ', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật hồ sơ', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      showToast('Đổi mật khẩu thành công', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Đổi mật khẩu thất bại', 'error');
    } finally {
      setSavingPw(false);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPref(true);
    try {
      await preferencesApi.update({
        preferred_cuisine: preferredCuisine.trim() || null,
        budget: prefBudget,
        duration_days: prefDays,
        number_of_people: prefPeople,
        travel_type: prefTravelType,
        preferred_activities: [],
        preferred_categories: [],
      });
      showToast('Đã lưu sở thích du lịch', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu sở thích', 'error');
    } finally {
      setSavingPref(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#26352D]/10 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#1F4D3A]">
            Vai trò: {user.roles.join(', ')} · {user.status}
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold text-[#26352D]">
            {user.full_name || user.email}
          </h1>
          <p className="mt-1 text-sm text-[#53645B]">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="rounded-xl border border-[#26352D]/20 bg-white px-4 py-2 text-sm font-semibold text-[#26352D] hover:bg-[#DDEBE3]"
        >
          Đăng xuất
        </button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm"
        >
          <h2 className="font-display text-xl font-bold text-[#26352D]">Thông tin cá nhân</h2>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
              Họ và tên
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
              Số điện thoại
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
              Địa chỉ
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-xl bg-[#1F4D3A] px-5 py-2.5 text-sm font-semibold text-[#F8F5EF]"
          >
            {savingProfile ? 'Đang lưu...' : 'Cập nhật hồ sơ'}
          </button>
        </form>

        {/* Change Password Form */}
        <form
          onSubmit={handleChangePassword}
          className="space-y-4 rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm"
        >
          <h2 className="font-display text-xl font-bold text-[#26352D]">Đổi mật khẩu</h2>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
              Mật khẩu hiện tại
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
              Mật khẩu mới (tối thiểu 8 ký tự)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingPw}
            className="rounded-xl bg-[#1F4D3A] px-5 py-2.5 text-sm font-semibold text-[#F8F5EF]"
          >
            {savingPw ? 'Đang xử lý...' : 'Đổi mật khẩu'}
          </button>
        </form>

        {/* Travel Preferences for Tourists */}
        {hasRole('TOURIST') && (
          <form
            onSubmit={handleSavePreferences}
            className="space-y-4 rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm lg:col-span-2"
          >
            <h2 className="font-display text-xl font-bold text-[#26352D]">
              Sở thích du lịch mặc định (dùng cho gợi ý AI)
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Ẩm thực ưa thích
                </label>
                <input
                  type="text"
                  value={preferredCuisine}
                  onChange={(e) => setPreferredCuisine(e.target.value)}
                  placeholder="Lẩu gà lá é, đồ nướng..."
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Ngân sách dự kiến (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={prefBudget}
                  onChange={(e) => setPrefBudget(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Số ngày mặc định
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={prefDays}
                  onChange={(e) => setPrefDays(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Phong cách chuyến đi
                </label>
                <input
                  type="text"
                  value={prefTravelType}
                  onChange={(e) => setPrefTravelType(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingPref}
              className="rounded-xl bg-[#D6A85B] px-5 py-2.5 text-sm font-semibold text-[#163829]"
            >
              {savingPref ? 'Đang lưu...' : 'Lưu sở thích du lịch'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

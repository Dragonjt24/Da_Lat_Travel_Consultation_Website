import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authApi } from '../services/apiClient';

type AuthTab = 'login' | 'register';
type RegisterRole = 'TOURIST' | 'SUPPLIER';

export default function AuthPage() {
  const { mode } = useParams<{ mode: string }>();
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const activeTab: AuthTab =
    mode === 'register' || mode === 'register-supplier' ? 'register' : 'login';

  const [registerRole, setRegisterRole] = useState<RegisterRole>(
    mode === 'register-supplier' ? 'SUPPLIER' : 'TOURIST',
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/profile', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const effectiveRole: RegisterRole =
    mode === 'register-supplier' ? 'SUPPLIER' : registerRole;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (activeTab === 'login') {
        const profile = await login(email.trim(), password);
        showToast('Đăng nhập thành công', 'success');
        if (profile.roles.includes('ADMIN')) navigate('/admin');
        else if (profile.roles.includes('SUPPLIER')) navigate('/supplier');
        else navigate('/');
      } else if (effectiveRole === 'SUPPLIER') {
        await authApi.registerSupplier({
          email: email.trim(),
          password,
          business_name: businessName.trim(),
          contact_email: email.trim(),
          phone: phone.trim() || undefined,
          description: description.trim() || undefined,
        });
        showToast('Đã gửi đăng ký Nhà cung cấp (đang chờ Admin phê duyệt)', 'success');
        await login(email.trim(), password);
        navigate('/supplier');
      } else {
        await authApi.registerTourist(email.trim(), password, fullName.trim(), phone.trim());
        const profile = await login(email.trim(), password);
        showToast(`Chào mừng ${profile.full_name || 'bạn'} đến với DaLatTravel`, 'success');
        navigate('/');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xác thực không thành công');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
      <div className="hidden overflow-hidden rounded-3xl bg-[#1F4D3A] text-[#F8F5EF] lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
        <img
          src="/images/dalat-hero.jpg"
          alt="Cảnh quan Đà Lạt"
          className="h-56 w-full object-cover"
        />
        <div className="p-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D6A85B]">
            Cổng thành viên DaLatTravel
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold">
            Hành trình Đà Lạt bắt đầu từ tài khoản của bạn
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#DDEBE3]">
            Du khách lưu điểm đến và tạo lịch trình AI; Nhà cung cấp đăng tải dịch vụ địa phương;
            Quản trị viên theo dõi Dashboard và phê duyệt nội dung chuẩn xác.
          </p>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="rounded-3xl border border-[#26352D]/10 bg-white p-6 shadow-sm sm:p-8">
          <div className="grid grid-cols-2 gap-2 border-b border-[#26352D]/10 pb-4">
            <Link
              to="/auth/login"
              onClick={() => setError(null)}
              className={`rounded-xl px-4 py-2.5 text-center text-sm font-semibold transition ${
                activeTab === 'login'
                  ? 'bg-[#1F4D3A] text-[#F8F5EF]'
                  : 'bg-[#F8F5EF] text-[#53645B] hover:text-[#26352D]'
              }`}
            >
              Đăng nhập
            </Link>
            <Link
              to="/auth/register"
              onClick={() => {
                setError(null);
                setRegisterRole('TOURIST');
              }}
              className={`rounded-xl px-4 py-2.5 text-center text-sm font-semibold transition ${
                activeTab === 'register'
                  ? 'bg-[#1F4D3A] text-[#F8F5EF]'
                  : 'bg-[#F8F5EF] text-[#53645B] hover:text-[#26352D]'
              }`}
            >
              Đăng ký
            </Link>
          </div>

          <h1 className="font-display mt-6 text-2xl font-bold text-[#26352D]">
            {activeTab === 'login' ? 'Đăng nhập tài khoản' : 'Tạo tài khoản mới'}
          </h1>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {activeTab === 'register' && (
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Loại tài khoản
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRegisterRole('TOURIST');
                      if (mode === 'register-supplier') navigate('/auth/register');
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      effectiveRole === 'TOURIST'
                        ? 'border-[#1F4D3A] bg-[#DDEBE3]/60 text-[#1F4D3A]'
                        : 'border-[#26352D]/15 bg-[#F8F5EF]/60 text-[#53645B]'
                    }`}
                  >
                    Du khách
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegisterRole('SUPPLIER')}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      effectiveRole === 'SUPPLIER'
                        ? 'border-[#1F4D3A] bg-[#DDEBE3]/60 text-[#1F4D3A]'
                        : 'border-[#26352D]/15 bg-[#F8F5EF]/60 text-[#53645B]'
                    }`}
                  >
                    Nhà cung cấp
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'register' && effectiveRole === 'TOURIST' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Họ và tên
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Minh Anh"
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
                />
              </div>
            )}

            {activeTab === 'register' && effectiveRole === 'SUPPLIER' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Tên doanh nghiệp / Cơ sở du lịch
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Dalat Pine Retreat"
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ban@example.com"
                className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                {activeTab === 'register' ? 'Mật khẩu (tối thiểu 8 ký tự)' : 'Mật khẩu'}
              </label>
              <input
                type="password"
                required
                minLength={activeTab === 'register' ? 8 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
              />
            </div>

            {activeTab === 'register' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="090xxxxxxx"
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 px-3.5 py-2.5 text-sm"
                />
              </div>
            )}

            {activeTab === 'register' && effectiveRole === 'SUPPLIER' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#53645B]">
                  Giới thiệu ngắn
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả địa điểm hoặc dịch vụ bạn cung cấp tại Đà Lạt..."
                  className="mt-1.5 w-full rounded-xl border border-[#26352D]/15 bg-[#F8F5EF]/60 p-3 text-sm"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#1F4D3A] py-3 text-sm font-semibold text-[#F8F5EF] transition hover:bg-[#163829] disabled:opacity-60"
            >
              {loading
                ? 'Đang xử lý...'
                : activeTab === 'login'
                  ? 'Đăng nhập'
                  : 'Đăng ký'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

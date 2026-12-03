import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, Eye, EyeOff, Lock, User } from 'lucide-react';
import hidjiLogo from '../../assets/logo hidji.jpeg';
import { isMockMode, loginRequest } from '../../api/services';
import { getHomePathByRole, useAuthStore } from '../../store/authStore';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const token = useAuthStore((state) => state.token);
  const currentUser = useAuthStore((state) => state.user);
  const setAuth = useAuthStore((state) => state.setAuth);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [rejectedNotice, setRejectedNotice] = useState('');

  if (token && currentUser?.role) {
    return <Navigate to={getHomePathByRole(currentUser.role)} replace />;
  }

  const mockActive = isMockMode();

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setRejectedNotice('');

    if (!username.trim() || !password) {
      setErrorMessage('Username dan password wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await loginRequest({ username, password });
      setAuth({
        token: result.token,
        role: result.role,
        user: result.user,
        username,
      });

      const requestedPath = location.state?.from?.pathname;
      const defaultPath = getHomePathByRole(result.user?.role || result.role);
      const isRequestedAllowed =
        requestedPath &&
        ((result.role === 'gm' && requestedPath.startsWith('/gm')) ||
          (result.role === 'barista' && requestedPath.startsWith('/barista')));

      navigate(isRequestedAllowed ? requestedPath : defaultPath, { replace: true });
    } catch (error) {
      if (
        error?.code === 'ACCOUNT_PENDING' ||
        error?.code === 'ACCOUNT_PENDING_APPROVAL'
      ) {
        navigate('/pending-approval', {
          replace: true,
          state: {
            username: username.trim(),
            message: error?.message,
          },
        });
        return;
      }

      if (error?.code === 'ACCOUNT_REJECTED') {
        setRejectedNotice(
          error?.message ||
            'Pendaftaran akun Anda ditolak oleh General Manager. Hubungi GM untuk informasi lebih lanjut.'
        );
        return;
      }

      setErrorMessage(
        error?.message || 'Gagal masuk. Periksa kembali username dan password Anda.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function fillMockAccount(demoUsername) {
    setUsername(demoUsername);
    setPassword('demo12345678');
    setErrorMessage('');
    setRejectedNotice('');
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#291D1A] flex flex-col justify-center px-4 py-8">
      <div className="w-full max-w-md mx-auto">
        <div className="mb-6 text-center">
          <img
            src={hidjiLogo}
            alt="Hidji Coffee & Matcha"
            className="h-16 w-auto mx-auto object-contain mix-blend-multiply mb-2"
          />
          <p className="text-sm text-[#6E625E]">
            Sistem Manajemen Persediaan &amp; Smart Restock Advisor
          </p>
        </div>

        <div className="bg-white border border-[#E7E2DC] rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between gap-2 mb-5">
            <h1 className="text-lg font-semibold text-[#291D1A]">Masuk Akun</h1>
            {mockActive && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-[#4A7C59]/15 text-[#4A7C59] border border-[#4A7C59]/30">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4A7C59]" />
                Mode Mock
              </span>
            )}
          </div>

          {rejectedNotice && (
            <div
              role="alert"
              className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 text-sm text-rose-900 flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Pendaftaran Ditolak</p>
                <p className="text-xs mt-0.5 text-rose-800">{rejectedNotice}</p>
              </div>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-800"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="block text-sm font-medium text-[#291D1A] mb-1.5"
              >
                Username
              </label>
              <div className="relative">
                <User
                  className="w-4 h-4 text-[#6E625E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Contoh: masyasa atau barista-demo"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#E7E2DC] bg-[#FAF8F5]/60 text-[#291D1A] placeholder:text-[#6E625E]/70 focus:outline-none focus:ring-2 focus:ring-[#4A7C59] focus:border-[#4A7C59]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-[#291D1A] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-[#6E625E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full min-h-[44px] pl-10 pr-11 py-2.5 text-sm rounded-xl border border-[#E7E2DC] bg-[#FAF8F5]/60 text-[#291D1A] placeholder:text-[#6E625E]/70 focus:outline-none focus:ring-2 focus:ring-[#4A7C59] focus:border-[#4A7C59]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#6E625E] hover:text-[#291D1A]"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[44px] rounded-xl bg-[#4A1C12] hover:bg-[#36130C] disabled:opacity-60 text-[#FAF8F5] text-sm font-semibold transition-colors cursor-pointer"
            >
              {isSubmitting ? 'Memproses...' : 'Masuk'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-[#6E625E]">
            Barista baru?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#4A1C12] hover:underline"
            >
              Ajukan pendaftaran akun
            </Link>
          </p>

          {mockActive && (
            <div className="mt-5 pt-4 border-t border-[#E7E2DC]">
              <p className="text-xs text-[#6E625E] mb-2.5">
                Uji cepat peran (mode simulasi):
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => fillMockAccount('masyasa')}
                  className="min-h-[40px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E7E2DC] bg-[#FAF8F5] hover:border-[#4A1C12] text-[#291D1A] transition-colors cursor-pointer"
                >
                  Isi Akun GM
                </button>
                <button
                  type="button"
                  onClick={() => fillMockAccount('barista-demo')}
                  className="min-h-[40px] px-3 py-2 text-xs font-medium rounded-xl border border-[#E7E2DC] bg-[#FAF8F5] hover:border-[#4A7C59] text-[#291D1A] transition-colors cursor-pointer"
                >
                  Isi Akun Barista
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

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
    <div className="min-h-screen bg-cream text-ink flex flex-col justify-center px-4 py-8">
      <div className="w-full max-w-md mx-auto">
        <div className="mb-6 text-center">
          <img
            src={hidjiLogo}
            alt="Hidji Coffee & Matcha"
            className="h-16 w-auto mx-auto object-contain mix-blend-multiply mb-2"
          />
          <p className="text-sm text-muted-foreground">
            Sistem Manajemen Persediaan &amp; Smart Restock Advisor
          </p>
        </div>

        <div className="bg-surface border border-line rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between gap-2 mb-5">
            <h1 className="text-lg font-semibold text-ink">Masuk Akun</h1>
            {mockActive && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-success-bg text-sage border border-success/30">
                <span className="w-1.5 h-1.5 rounded-full bg-sage" />
                Mode Mock
              </span>
            )}
          </div>

          {rejectedNotice && (
            <div
              role="alert"
              className="mb-4 rounded-md bg-error-bg border border-error/30 px-3.5 py-3 text-sm text-error flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 text-error shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Pendaftaran Ditolak</p>
                <p className="text-xs mt-0.5 text-error">{rejectedNotice}</p>
              </div>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-4 rounded-md bg-error-bg border border-error/30 px-3.5 py-2.5 text-sm text-error"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="block text-label text-ink mb-1.5"
              >
                Username
              </label>
              <div className="relative">
                <User
                  className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Contoh: masyasa atau barista-demo"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm rounded-md border border-line-strong bg-cream/60 text-ink placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-focus focus:border-sage"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-label text-ink mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full min-h-[44px] pl-10 pr-11 py-2.5 text-sm rounded-md border border-line-strong bg-cream/60 text-ink placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-focus focus:border-sage"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-muted-foreground hover:text-ink"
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
              className="w-full min-h-[44px] rounded-md bg-espresso hover:bg-espresso-dark disabled:opacity-60 text-on-primary text-sm font-semibold transition-colors cursor-pointer"
            >
              {isSubmitting ? 'Memproses...' : 'Masuk'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-muted-foreground">
            Barista baru?{' '}
            <Link
              to="/register"
              className="font-semibold text-espresso hover:underline"
            >
              Ajukan pendaftaran akun
            </Link>
          </p>

          {mockActive && (
            <div className="mt-5 pt-4 border-t border-line">
              <p className="text-xs text-muted-foreground mb-2.5">
                Uji cepat peran (mode simulasi):
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => fillMockAccount('masyasa')}
                  className="min-h-[40px] px-3 py-2 text-xs font-medium rounded-md border border-line bg-cream hover:bg-surface-warm text-ink transition-colors cursor-pointer"
                >
                  Isi Akun GM
                </button>
                <button
                  type="button"
                  onClick={() => fillMockAccount('barista-demo')}
                  className="min-h-[40px] px-3 py-2 text-xs font-medium rounded-md border border-line bg-cream hover:border-sage text-ink transition-colors cursor-pointer"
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

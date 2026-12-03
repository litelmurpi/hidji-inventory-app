import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, User, UserPlus } from 'lucide-react';
import hidjiLogo from '../../assets/logo hidji.jpeg';
import { isMockMode, registerBaristaRequest } from '../../api/services';
import { getHomePathByRole, useAuthStore } from '../../store/authStore';

const USERNAME_REGEX = /^[a-z0-9._-]{3,64}$/i;

export default function RegisterPage() {
  const navigate = useNavigate();
  const token = useAuthStore((state) => state.token);
  const currentUser = useAuthStore((state) => state.user);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (token && currentUser?.role) {
    return <Navigate to={getHomePathByRole(currentUser.role)} replace />;
  }

  const mockActive = isMockMode();

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');

    const trimmedUsername = username.trim();
    if (!USERNAME_REGEX.test(trimmedUsername)) {
      setErrorMessage(
        'Username harus 3–64 karakter (huruf, angka, titik, garis bawah, atau tanda hubung).'
      );
      return;
    }

    const passwordBytes = new TextEncoder().encode(password).length;
    if (password.length < 12 || passwordBytes > 72) {
      setErrorMessage('Kata sandi minimal 12 karakter dan maksimal 72 byte.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Konfirmasi kata sandi tidak sama.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await registerBaristaRequest({
        username: trimmedUsername,
        password,
      });

      navigate('/pending-approval', {
        replace: true,
        state: {
          username: created?.username || trimmedUsername,
          justRegistered: true,
        },
      });
    } catch (error) {
      setErrorMessage(
        error?.message || 'Pendaftaran gagal. Silakan periksa kembali data Anda.'
      );
    } finally {
      setIsSubmitting(false);
    }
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
            Pendaftaran Akun Barista Hidji Coffee &amp; Matcha
          </p>
        </div>

        <div className="bg-white border border-[#E7E2DC] rounded-2xl shadow-sm p-6">
          <div className="flex items-center justify-between gap-2 mb-5">
            <h1 className="text-lg font-semibold text-[#291D1A] flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#4A1C12]" aria-hidden="true" />
              Daftar Akun Barista
            </h1>
            {mockActive && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-[#4A7C59]/15 text-[#4A7C59] border border-[#4A7C59]/30">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4A7C59]" />
                Mode Mock
              </span>
            )}
          </div>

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
                htmlFor="reg-username"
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
                  id="reg-username"
                  type="text"
                  autoComplete="username"
                  maxLength={64}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Contoh: budi.barista"
                  aria-describedby="reg-username-hint"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#E7E2DC] bg-[#FAF8F5]/60 text-[#291D1A] placeholder:text-[#6E625E]/70 focus:outline-none focus:ring-2 focus:ring-[#4A7C59] focus:border-[#4A7C59]"
                />
              </div>
              <p id="reg-username-hint" className="text-[11px] text-[#6E625E] mt-1">
                3–64 karakter: huruf, angka, titik (.), garis bawah (_), atau tanda hubung (-).
              </p>
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-sm font-medium text-[#291D1A] mb-1.5"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-[#6E625E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 12 karakter"
                  aria-describedby="reg-password-hint"
                  className="w-full min-h-[44px] pl-10 pr-11 py-2.5 text-sm rounded-xl border border-[#E7E2DC] bg-[#FAF8F5]/60 text-[#291D1A] placeholder:text-[#6E625E]/70 focus:outline-none focus:ring-2 focus:ring-[#4A7C59] focus:border-[#4A7C59]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#6E625E] hover:text-[#291D1A]"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <p id="reg-password-hint" className="text-[11px] text-[#6E625E] mt-1">
                Minimal 12 karakter dan maksimal 72 byte.
              </p>
            </div>

            <div>
              <label
                htmlFor="reg-confirm-password"
                className="block text-sm font-medium text-[#291D1A] mb-1.5"
              >
                Konfirmasi Kata Sandi
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-[#6E625E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="reg-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#E7E2DC] bg-[#FAF8F5]/60 text-[#291D1A] placeholder:text-[#6E625E]/70 focus:outline-none focus:ring-2 focus:ring-[#4A7C59] focus:border-[#4A7C59]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[44px] rounded-xl bg-[#4A1C12] hover:bg-[#36130C] disabled:opacity-60 text-[#FAF8F5] text-sm font-semibold transition-colors cursor-pointer"
            >
              {isSubmitting ? 'Mengirim Pengajuan...' : 'Ajukan Pendaftaran'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#6E625E]">
            Sudah punya akun aktif?{' '}
            <Link
              to="/login"
              className="font-semibold text-[#4A1C12] hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

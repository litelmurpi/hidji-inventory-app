import { Link, useLocation } from 'react-router-dom';
import { Clock, ShieldCheck } from 'lucide-react';
import hidjiLogo from '../../assets/logo hidji.jpeg';

export default function PendingApprovalPage() {
  const location = useLocation();
  const username = location.state?.username;
  const justRegistered = Boolean(location.state?.justRegistered);
  const serverMessage = location.state?.message;

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#291D1A] flex flex-col justify-center px-4 py-8">
      <div className="w-full max-w-md mx-auto">
        <div className="mb-6 text-center">
          <img
            src={hidjiLogo}
            alt="Hidji Coffee & Matcha"
            className="h-16 w-auto mx-auto object-contain mix-blend-multiply mb-2"
          />
        </div>

        <div className="bg-white border border-[#E7E2DC] rounded-2xl shadow-sm p-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-4">
            <Clock className="w-6 h-6" aria-hidden="true" />
          </div>

          <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 mb-3">
            Status: Menunggu Persetujuan GM
          </span>

          <h1 className="text-xl font-bold text-[#291D1A]">
            {justRegistered
              ? 'Pendaftaran Berhasil Dikirim'
              : 'Akun Belum Diaktifkan'}
          </h1>

          <p className="text-sm text-[#6E625E] mt-2 leading-relaxed">
            {serverMessage ||
              'Pengajuan akun Barista Anda sedang menunggu konfirmasi dari General Manager (GM).'}
          </p>

          {username && (
            <div className="mt-4 rounded-xl bg-[#FAF8F5] border border-[#E7E2DC] px-4 py-2.5 text-xs text-[#6E625E]">
              Username terdaftar:{' '}
              <strong className="font-mono text-[#291D1A]">{username}</strong>
            </div>
          )}

          <div className="mt-4 rounded-xl bg-[#4A7C59]/10 border border-[#4A7C59]/25 px-4 py-3 text-left text-xs text-[#291D1A] flex items-start gap-2.5">
            <ShieldCheck
              className="w-4 h-4 text-[#4A7C59] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Setelah GM menyetujui pengajuan di Dasbor GM, silakan masuk kembali
              melalui halaman Login untuk mulai menggunakan layar Barista.
            </span>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <Link
              to="/login"
              className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#4A1C12] hover:bg-[#36130C] text-[#FAF8F5] text-sm font-semibold transition-colors"
            >
              Coba Masuk Ulang
            </Link>
            <Link
              to="/register"
              className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[#E7E2DC] bg-[#FAF8F5] hover:border-[#4A1C12] text-[#291D1A] text-sm font-medium transition-colors"
            >
              Daftar Akun Lain
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import hidjiLogo from './assets/logo hidji.jpeg';
import LoginPage from './pages/auth/LoginPage';
import PendingApprovalPage from './pages/auth/PendingApprovalPage';
import ProtectedRoute from './pages/auth/ProtectedRoute';
import RegisterPage from './pages/auth/RegisterPage';
import GMDashboardPage from './pages/gm/GMDashboardPage';
import { getHomePathByRole, useAuthStore } from './store/authStore';

function RootRedirect() {
  const token = useAuthStore((state) => state.token);
  const role = useAuthStore((state) => state.user?.role);

  if (!token || !role) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getHomePathByRole(role)} replace />;
}

function BaristaWorkspacePlaceholder() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#291D1A] flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white border border-[#E7E2DC] rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-4">
          <img
            src={hidjiLogo}
            alt="Hidji Coffee & Matcha"
            className="h-10 w-auto object-contain mix-blend-multiply"
          />
          <span className="inline-block text-xs font-medium px-2.5 py-1 rounded-full bg-[#4A7C59]/15 text-[#4A7C59] border border-[#4A7C59]/30">
            Role: Barista
          </span>
        </div>
        <h1 className="text-xl font-bold text-[#291D1A]">
          Halo, {user?.name || user?.username || 'Barista'}
        </h1>
        <p className="text-sm text-[#6E625E] mt-2 leading-relaxed">
          Area operasional Barista (Catat Penjualan &amp; Closing Stok) siap disambungkan dengan modul pada folder <code className="text-[#4A1C12]">pages/barista/</code>.
        </p>
        <button
          type="button"
          onClick={logout}
          className="mt-5 w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A1C12] hover:bg-[#36130C] text-[#FAF8F5] text-sm font-semibold transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Keluar
        </button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/pending-approval" element={<PendingApprovalPage />} />

        <Route element={<ProtectedRoute allowedRoles={['gm']} />}>
          <Route path="/gm" element={<GMDashboardPage />} />
          <Route
            path="/gm/restock"
            element={<GMDashboardPage initialSection="restock" />}
          />
          <Route
            path="/gm/approvals"
            element={<GMDashboardPage initialSection="approvals" />}
          />
          <Route path="/restock" element={<Navigate to="/gm/restock" replace />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['barista']} />}>
          <Route path="/barista" element={<BaristaWorkspacePlaceholder />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

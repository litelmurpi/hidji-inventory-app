import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import GmLayout from './components/GmLayout.jsx';
import AccountSettingsPage from './pages/AccountSettingsPage.jsx';
import CashPage from './pages/CashPage.jsx';
import ClosingPage from './pages/ClosingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MenusPage from './pages/MenusPage.jsx';
import PosPage from './pages/PosPage.jsx';
import PosOrderHistory from './pages/PosOrderHistory.jsx';
import StockInPage from './pages/StockInPage.jsx';
import UsersPage from './pages/UsersPage.jsx';
import GMDashboardPage from './pages/gm/GMDashboardPage';
import MasterBahanPage from './pages/gm/MasterBahanPage';
import MutasiPage from './pages/gm/MutasiPage';
import { getHomePathByRole, useAuthStore } from './store/authStore';

function RootRedirect() {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);

  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getHomePathByRole(user.role)} replace />;
}

function ProtectedRoute({ allowedRoles }) {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const location = useLocation();

  if (!user || !token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const role = user.role?.toLowerCase();
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={getHomePathByRole(role)} replace />;
  }

  return <Outlet />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />

        {/* GM Routes unified inside GmLayout (7-item sidebar + global Assistant drawer) */}
        <Route element={<ProtectedRoute allowedRoles={['gm']} />}>
          <Route element={<GmLayout />}>
            <Route path="/gm" element={<GMDashboardPage activeTab="ringkasan" />} />
            <Route path="/gm/restock" element={<GMDashboardPage activeTab="restock" />} />
            <Route path="/gm/stok" element={<GMDashboardPage activeTab="stok" />} />
            <Route path="/gm/master-bahan" element={<MasterBahanPage />} />
            <Route path="/gm/mutasi" element={<MutasiPage />} />
            <Route path="/gm/koreksi-stok" element={<ClosingPage />} />
            <Route path="/menus" element={<MenusPage />} />
            <Route path="/cash" element={<CashPage />} />
            <Route path="/gm/akun" element={<AccountSettingsPage />} />
            <Route path="/users" element={<UsersPage />} />
          </Route>
          <Route path="/closing" element={<Navigate to="/gm/koreksi-stok" replace />} />
          <Route path="/stock-in" element={<StockInPage />} />
          <Route path="/dashboard" element={<Navigate to="/gm" replace />} />
          <Route path="/restock" element={<Navigate to="/gm/restock" replace />} />
          <Route path="/gm/approvals" element={<Navigate to="/users" replace />} />
          <Route path="/gm/asisten" element={<Navigate to="/gm" replace />} />
        </Route>

        {/* Barista Routes */}
        <Route element={<ProtectedRoute allowedRoles={['barista']} />}>
          <Route path="/barista" element={<Navigate to="/pos" replace />} />
          <Route path="/pos" element={<PosPage />} />
          <Route path="/pos/akun" element={<AccountSettingsPage />} />
          <Route path="/pos/riwayat" element={<PosOrderHistory />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

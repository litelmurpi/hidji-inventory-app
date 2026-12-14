import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import GmLayout from './components/GmLayout.jsx';
import CashPage from './pages/CashPage.jsx';
import ClosingPage from './pages/ClosingPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MenusPage from './pages/MenusPage.jsx';
import PosPage from './pages/PosPage.jsx';
import StockInPage from './pages/StockInPage.jsx';
import UsersPage from './pages/UsersPage.jsx';
import AsistenPage from './pages/gm/AsistenPage';
import GMDashboardPage from './pages/gm/GMDashboardPage';
import MutasiPage from './pages/gm/MutasiPage';
import { getHomePathByRole, useAuthStore } from './store/authStore';

function RootRedirect() {
  const user = useAuthStore((state) => state.user);

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getHomePathByRole(user.role)} replace />;
}

function ProtectedRoute({ allowedRoles }) {
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  if (!user) {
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

        {/* GM Routes unified inside GmLayout (Hidji Design System.figcraft v2) */}
        <Route element={<ProtectedRoute allowedRoles={['gm']} />}>
          <Route element={<GmLayout />}>
            <Route
              path="/gm"
              element={<GMDashboardPage activeTab="ringkasan" embedded />}
            />
            <Route
              path="/gm/restock"
              element={<GMDashboardPage activeTab="ringkasan" focusRestock embedded />}
            />
            <Route
              path="/gm/stok"
              element={<GMDashboardPage activeTab="stok" embedded />}
            />
            <Route
              path="/gm/approvals"
              element={<GMDashboardPage activeTab="approvals" embedded />}
            />
            <Route path="/gm/asisten" element={<AsistenPage />} />
            <Route path="/gm/mutasi" element={<MutasiPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/menus" element={<MenusPage />} />
            <Route path="/cash" element={<CashPage />} />
            <Route path="/users" element={<UsersPage />} />
          </Route>
          <Route path="/restock" element={<Navigate to="/gm/restock" replace />} />
        </Route>

        {/* Barista Routes */}
        <Route element={<ProtectedRoute allowedRoles={['barista']} />}>
          <Route path="/barista" element={<Navigate to="/pos" replace />} />
          <Route path="/pos" element={<PosPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['barista', 'gm']} />}>
          <Route path="/stock-in" element={<StockInPage />} />
          <Route path="/closing" element={<ClosingPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

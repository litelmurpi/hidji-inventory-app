import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { useAuth } from './context/useAuth.js'
import GmLayout from './components/GmLayout.jsx'
import LoginPage from './pages/LoginPage.jsx'
import PosPage from './pages/PosPage.jsx'
import StockInPage from './pages/StockInPage.jsx'
import ClosingPage from './pages/ClosingPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import MenusPage from './pages/MenusPage.jsx'
import CashPage from './pages/CashPage.jsx'
import UsersPage from './pages/UsersPage.jsx'

function ProtectedRoute({ allowedRoles, children }) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  const role = user.role.toLowerCase()

  if (!allowedRoles.includes(role)) {
    return <Navigate to={role === 'gm' ? '/dashboard' : '/pos'} replace />
  }

  return children
}

function AppRoutes() {
  const { user } = useAuth()

  useEffect(() => {
    if (user) {
      document.title = 'Hidji Coffee & Matcha'
    }
  }, [user])

  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={user ? (user.role.toLowerCase() === 'gm' ? '/dashboard' : '/pos') : '/login'} replace />}
      />
      <Route
        path="/login"
        element={user ? <Navigate to={user.role.toLowerCase() === 'gm' ? '/dashboard' : '/pos'} replace /> : <LoginPage />}
      />
      <Route
        path="/pos"
        element={
          <ProtectedRoute allowedRoles={['barista']}>
            <PosPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/closing"
        element={
          <ProtectedRoute allowedRoles={['barista', 'gm']}>
            <ClosingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/stock-in"
        element={
          <ProtectedRoute allowedRoles={['barista', 'gm']}>
            <StockInPage />
          </ProtectedRoute>
        }
      />
      <Route element={<ProtectedRoute allowedRoles={['gm']}><GmLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/menus" element={<MenusPage />} />
        <Route path="/cash" element={<CashPage />} />
        <Route path="/users" element={<UsersPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App

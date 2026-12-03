import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { useAuth } from './context/useAuth.js'
import StaffNavbar from './components/StaffNavbar.jsx'
import LoginPage from './pages/LoginPage.jsx'
import PosPage from './pages/PosPage.jsx'
import StockInPage from './pages/StockInPage.jsx'
import ClosingPage from './pages/ClosingPage.jsx'

function ProtectedRoute({ allowedRoles, children }) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'gm' ? '/dashboard' : '/pos'} replace />
  }

  return children
}

function WorkspacePage({ title, description }) {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-cream">
      <StaffNavbar title={title} />
      <main className="flex items-center justify-center px-4 py-10">
        <section className="w-full max-w-xl rounded-3xl border border-line bg-white p-8 shadow-[0_24px_70px_rgba(74,28,18,0.08)] sm:p-10">
          <h1 className="text-3xl font-semibold tracking-tight text-ink">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
          <p className="mt-7 rounded-2xl bg-cream px-4 py-3 text-sm text-muted">
            Masuk sebagai <span className="font-semibold text-ink">{user.username}</span>
          </p>
        </section>
      </main>
    </div>
  )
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
        element={<Navigate to={user ? (user.role === 'gm' ? '/dashboard' : '/pos') : '/login'} replace />}
      />
      <Route
        path="/login"
        element={user ? <Navigate to={user.role === 'gm' ? '/dashboard' : '/pos'} replace /> : <LoginPage />}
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
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={['gm']}>
            <WorkspacePage
              description="Ringkasan operasional dan persediaan akan tersedia di sini."
              title="Dashboard"
            />
          </ProtectedRoute>
        }
      />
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

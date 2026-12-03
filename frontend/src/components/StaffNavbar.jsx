import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Wifi, WifiOff } from 'lucide-react'
import { useAuth } from '../context/useAuth.js'

const staffLinks = [
  { to: '/pos', label: 'Kasir', roles: ['barista'] },
  { to: '/stock-in', label: 'Stok Masuk', roles: ['barista', 'gm'] },
  { to: '/closing', label: 'Closing Stok', roles: ['barista', 'gm'] },
  { to: '/dashboard', label: 'Dasbor', roles: ['gm'] },
]

function StaffNavbar({ title }) {
  const { user, logout } = useAuth()
  const [online, setOnline] = useState(navigator.onLine)

  useEffect(() => {
    function updateOnlineStatus() {
      setOnline(navigator.onLine)
    }

    window.addEventListener('online', updateOnlineStatus)
    window.addEventListener('offline', updateOnlineStatus)
    return () => {
      window.removeEventListener('online', updateOnlineStatus)
      window.removeEventListener('offline', updateOnlineStatus)
    }
  }, [])

  return (
    <header className="sticky top-0 z-20 border-b border-[#E5DFD7] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <img
            alt=""
            className="h-10 w-14 shrink-0 object-cover mix-blend-multiply"
            src="/logo-hidji.png"
          />
          <div className="min-w-0">
            <h1 className="font-semibold leading-tight text-[#4A1C12]">{title}</h1>
            <p className="truncate text-xs text-[#6E625E]">{user?.username || 'Staf'}</p>
          </div>
        </div>

        <nav aria-label="Navigasi staf" className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          {staffLinks
            .filter((link) => link.roles.includes(user?.role))
            .map(({ to, label }) => (
              <NavLink
                className={({ isActive }) => `rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
                  isActive
                    ? 'bg-[#EAEFE8] text-[#4A1C12]'
                    : 'text-[#6E625E] hover:bg-[#FAF8F5] hover:text-[#4A1C12]'
                }`}
                key={to}
                to={to}
              >
                {label}
              </NavLink>
            ))}
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium ${
            online ? 'bg-[#EAEFE8] text-[#4A7C59]' : 'bg-amber-100 text-amber-800'
          }`}>
            {online
              ? <Wifi aria-hidden="true" className="size-3.5" />
              : <WifiOff aria-hidden="true" className="size-3.5" />}
            {online ? 'Online' : 'Offline'}
          </span>
          <button
            className="rounded-lg bg-[#4A1C12] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#36130C] sm:text-sm"
            onClick={logout}
            type="button"
          >
            Keluar
          </button>
        </nav>
      </div>
    </header>
  )
}

export default StaffNavbar

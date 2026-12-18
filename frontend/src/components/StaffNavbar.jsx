import { NavLink } from 'react-router-dom'
import { History, LogOut, Settings, Wifi, WifiOff } from 'lucide-react'
import { useAuth } from '../context/useAuth.js'
import { useOnlineStatus } from '../hooks/useOnlineStatus.js'
import HidjiMark from './ui/HidjiMark.jsx'
import ThemeToggle from './ThemeToggle.jsx'

const staffLinks = [
  { to: '/pos', label: 'Menu', roles: ['barista'] },
  { to: '/stock-in', label: 'Stok Masuk', roles: ['gm'] },
  { to: '/gm', label: 'Dasbor', roles: ['gm'] },
]

function StaffNavbar({ title }) {
  const { user, logout } = useAuth()
  const online = useOnlineStatus()
  const role = user?.role?.toLowerCase()
  const visibleLinks = staffLinks.filter((link) => link.roles.includes(role))

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-screen-2xl flex-col gap-3 px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center justify-between gap-2 md:contents">
          <div className="flex min-w-0 items-center gap-2 md:order-1 md:gap-3">
            <HidjiMark className="h-8 w-auto shrink-0 text-foreground md:h-9" />
            <div className="min-w-0">
              <h1 className="truncate font-semibold leading-tight text-foreground">{title}</h1>
              <p className="truncate text-xs text-muted-foreground">{role || 'Staf'}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 md:order-3 md:gap-2">
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium ${
              online ? 'bg-aman-soft text-aman' : 'bg-menipis-soft text-menipis'
            }`}>
              {online
                ? <Wifi aria-hidden="true" className="size-3.5" />
                : <WifiOff aria-hidden="true" className="size-3.5" />}
              {online ? 'Online' : 'Offline'}
            </span>
            <ThemeToggle />
            <button
              aria-label="Keluar"
              className="flex size-12 shrink-0 items-center justify-center rounded-[10px] bg-primary text-primary-foreground transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background md:w-auto md:px-3"
              onClick={logout}
              title="Keluar"
              type="button"
            >
              <LogOut aria-hidden="true" className="size-4 md:hidden" />
              <span className="hidden text-xs font-semibold sm:text-sm md:inline">Keluar</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Navigasi staf"
          className="flex w-full items-center gap-1 rounded-[10px] bg-muted p-1 md:order-2 md:ml-auto md:w-auto md:shrink-0 md:bg-transparent md:p-0"
        >
          {visibleLinks.map(({ to, label }) => (
            <NavLink
              className={({ isActive }) => `flex min-h-11 flex-1 items-center justify-center rounded-[10px] px-1.5 text-center text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background md:min-h-10 md:px-3 md:text-sm ${
                isActive
                  ? 'bg-card text-brand shadow-sm md:bg-brand-soft md:shadow-none'
                  : 'text-muted-foreground hover:bg-card hover:text-foreground md:hover:bg-muted'
              }`}
              end
              key={to}
              to={to}
            >
              {label}
            </NavLink>
          ))}
          {role === 'barista' && (
            <NavLink
              aria-label="Riwayat pesanan"
              title="Riwayat pesanan"
              to="/pos/riwayat"
              className={({ isActive }) => 'inline-flex size-11 shrink-0 items-center justify-center rounded-[10px] ' +
                'transition-[background-color,scale] duration-150 ease-out motion-safe:active:scale-[0.96] motion-reduce:transition-none ' +
                'focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ' +
                (isActive ? 'bg-brand-soft text-brand' : 'text-muted-foreground hover:bg-card hover:text-foreground')}
            >
              <History aria-hidden="true" className="size-4" />
            </NavLink>
          )}
          <NavLink
            aria-label="Pengaturan Akun"
            title="Pengaturan Akun"
            to={role === 'gm' ? '/gm/akun' : '/pos/akun'}
            className={({ isActive }) => 'inline-flex size-11 shrink-0 items-center justify-center rounded-[10px] ' +
              'focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ' +
              (isActive ? 'bg-brand-soft text-brand' : 'text-muted-foreground hover:bg-card hover:text-foreground')}
          >
            <Settings aria-hidden="true" className="size-4" />
          </NavLink>
        </nav>
      </div>
    </header>
  )
}

export default StaffNavbar

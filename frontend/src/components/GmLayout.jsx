import { useState } from 'react'
import { ArrowDownToLine, LayoutDashboard, LogOut, Menu as MenuIcon, ReceiptText, Users, WalletCards, X } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import ThemeToggle from './ThemeToggle.jsx'
import HidjiMark from './ui/HidjiMark.jsx'

const links = [
  { to: '/dashboard', label: 'Dasbor', icon: LayoutDashboard, group: 'Operasional' },
  { to: '/menus', label: 'Menu & Resep', icon: ReceiptText, group: 'Data' },
  { to: '/cash', label: 'Kas', icon: WalletCards, group: 'Data' },
  { to: '/users', label: 'Pengguna', icon: Users, group: 'Akun' },
]
const groups = ['Operasional', 'Data', 'Akun']

function GmLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const currentPage = links.find((item) => item.to === location.pathname) || links[0]
  const greeting = new Date().getHours() < 11 ? 'Selamat pagi' : new Date().getHours() < 15 ? 'Selamat siang' : new Date().getHours() < 19 ? 'Selamat sore' : 'Selamat malam'
  const today = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())

  function navigation() {
    return groups.map((group) => (
      <div className="mb-5" key={group}>
        <p className="mb-1.5 px-3 text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{group}</p>
        <div className="grid gap-0.5">
          {links.filter((item) => item.group === group).map(({ to, label, icon: Icon }) => (
            <NavLink
              className={({ isActive }) => `flex min-h-9 items-center gap-2.5 rounded-md px-2.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
              key={to}
              onClick={() => setDrawerOpen(false)}
              to={to}
            >
              <Icon aria-hidden="true" className="size-3.5" />
              {label}
            </NavLink>
          ))}
        </div>
      </div>
    ))
  }

  return (
    <div className="min-h-screen bg-background text-foreground lg:flex">
      <aside className="hidden h-dvh shrink-0 border-r border-border bg-card md:sticky md:top-0 md:flex md:w-[132px] md:flex-col lg:w-[190px] xl:w-[210px]">
        <div className="flex h-[58px] items-center gap-2 border-b border-border px-4">
          <HidjiMark className="h-7 w-auto shrink-0" />
          <span className="min-w-0 text-[9px] leading-tight text-muted-foreground">Coffee &amp;<br />Matcha</span>
          <span className="ml-auto rounded bg-brand-soft px-1.5 py-0.5 text-[9px] font-bold text-brand">GM</span>
        </div>
        <nav aria-label="Navigasi General Manager" className="flex-1 overflow-y-auto px-2.5 pt-4">
          {navigation()}
        </nav>
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-[9px] font-bold text-foreground">
              {(user?.name || 'GM').split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[10px] font-semibold">{user?.name || 'General Manager'}</p>
              <p className="truncate text-[9px] text-muted-foreground">GM · @{user?.username}</p>
            </div>
          </div>
          <button className="mt-1 flex min-h-8 w-full items-center gap-2 rounded-md px-1.5 text-[10px] text-muted-foreground hover:bg-muted hover:text-foreground" onClick={logout} type="button">
            <LogOut aria-hidden="true" className="size-3" />Keluar
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
          <div className="flex min-h-[62px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                aria-label={drawerOpen ? 'Tutup navigasi' : 'Buka navigasi'}
                className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border md:hidden"
                onClick={() => setDrawerOpen((open) => !open)}
                type="button"
              >
                {drawerOpen ? <X className="size-4" /> : <MenuIcon className="size-4" />}
              </button>
              <div className="min-w-0">
                <p className="truncate text-[9px] text-muted-foreground">{greeting}, {user?.name || 'General Manager'} · {today}</p>
                <div className="flex items-baseline gap-2">
                  <h1 className="truncate text-[15px] font-bold leading-tight">{currentPage.label}</h1>
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {user?.isDemo && <span className="hidden rounded-full bg-muted px-2 py-1 text-[9px] text-muted-foreground xl:inline-flex">Demo lokal</span>}
              <span className="hidden sm:inline-flex"><ThemeToggle /></span>
              <Link className="hidden min-h-9 items-center gap-1.5 rounded-md bg-primary px-2.5 text-[10px] font-semibold text-primary-foreground hover:opacity-90 md:inline-flex" to="/stock-in">
                <ArrowDownToLine aria-hidden="true" className="size-3" />Stok masuk
              </Link>
              <button aria-label="Keluar" className="flex size-9 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-muted sm:hidden" onClick={logout} type="button"><LogOut className="size-3.5" /></button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] flex-1 px-3 pb-20 pt-3 sm:px-5 sm:pt-4 md:px-4 md:pb-5">
          <Outlet />
        </main>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setDrawerOpen(false)}>
          <aside aria-label="Navigasi GM" className="flex h-full w-[min(80vw,260px)] flex-col bg-card shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex h-[58px] items-center justify-between border-b border-border px-4">
              <HidjiMark className="h-7 w-auto" />
              <button aria-label="Tutup navigasi" className="flex size-9 items-center justify-center rounded-md hover:bg-muted" onClick={() => setDrawerOpen(false)} type="button"><X className="size-4" /></button>
            </div>
            <nav aria-label="Navigasi General Manager" className="flex-1 overflow-y-auto px-2.5 pt-4">{navigation()}</nav>
            <div className="border-t border-border p-3">
              <div className="mb-2 flex items-center gap-2">
                <ThemeToggle />
                <span className="text-xs text-muted-foreground">Tema</span>
              </div>
            </div>
          </aside>
        </div>
      )}
      <nav aria-label="Navigasi GM mobile" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-card/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink className={({ isActive }) => `flex min-h-[56px] flex-col items-center justify-center gap-1 text-[9px] font-semibold ${isActive ? 'text-brand' : 'text-muted-foreground'}`} key={to} to={to}>
            <Icon aria-hidden="true" className="size-4" />{label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default GmLayout

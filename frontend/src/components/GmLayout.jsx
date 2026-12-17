import { useEffect, useState } from 'react';
import {
  useIsFetching,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  ArrowDownToLine,
  Bot,
  Boxes,
  History,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  ReceiptText,
  RefreshCw,
  ShoppingBag,
  ClipboardCheck,
  Users,
  Settings,
  WalletCards,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { getRestockRecommendations, getUsers, postAssistantChat } from '../api/services';
import { useAuth } from '../context/useAuth.js';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import AssistantChatPanel from './dashboard/AssistantChatPanel';
import ThemeToggle from './ThemeToggle.jsx';
import HidjiMark from './ui/HidjiMark.jsx';

const links = [
  {
    to: '/gm',
    end: true,
    label: 'Dasbor',
    subtitle: 'Pendapatan POS, status stok, dan ringkasan harian',
    icon: LayoutDashboard,
    group: 'Operasional',
  },
  {
    to: '/gm/stok',
    label: 'Stok & Bahan',
    subtitle: 'Stok fisik, filter status, dan proyeksi bahan baku',
    icon: Package,
    group: 'Operasional',
  },
  {
    to: '/gm/restock',
    label: 'Restock',
    subtitle: 'Jumlah dihitung sistem, draf pesan disusun asisten',
    icon: ShoppingBag,
    group: 'Operasional',
    badgeKey: 'restock',
  },
  {
    to: '/gm/master-bahan',
    label: 'Master Bahan',
    subtitle: 'Kelola katalog bahan baku, satuan baku, batas minimum, dan supplier',
    icon: Boxes,
    group: 'Data',
  },
  {
    to: '/menus',
    label: 'Menu & Resep',
    subtitle: 'Daftar menu dan status kelengkapan resep bahan',
    icon: ReceiptText,
    group: 'Data',
  },
  {
    to: '/gm/koreksi-stok',
    label: 'Koreksi Stok',
    subtitle: 'Sesuaikan stok berdasarkan hasil hitung fisik',
    icon: ClipboardCheck,
    group: 'Data',
  },
  {
    to: '/gm/mutasi',
    label: 'Riwayat Mutasi',
    subtitle: 'Catatan stok masuk, pemakaian pesanan, dan koreksi',
    icon: History,
    group: 'Data',
  },
  {
    to: '/cash',
    label: 'Kas',
    subtitle: 'Saldo kas di laci dan riwayat penarikan tunai',
    icon: WalletCards,
    group: 'Data',
  },
  {
    to: '/users',
    label: 'Pengguna',
    subtitle: 'Persetujuan pendaftaran akun barista dan daftar akun',
    icon: Users,
    group: 'Akun',
    badgeKey: 'pendingUsers',
  },
  {
    to: '/gm/akun',
    label: 'Pengaturan Akun',
    subtitle: 'Email login dan password',
    icon: Settings,
    group: 'Akun',
  },
];

const groups = ['Operasional', 'Data', 'Akun'];

const mobileLinks = [
  { to: '/gm', end: true, label: 'Dasbor', icon: LayoutDashboard },
  { to: '/gm/stok', label: 'Stok', icon: Package },
  { to: '/gm/restock', label: 'Restock', icon: ShoppingBag },
  { to: '/cash', label: 'Kas', icon: WalletCards },
];

function GmLayout() {
  const { user, logout } = useAuth();
  const isOnline = useOnlineStatus();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isFetching = useIsFetching();

  const [refreshVersion, setRefreshVersion] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);

  const restockQuery = useQuery({
    queryKey: ['restock-recommendations', undefined, false, false],
    queryFn: () => getRestockRecommendations({}),
    staleTime: 60 * 1000,
  });

  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: getUsers,
    staleTime: 60 * 1000,
  });

  const chatMutation = useMutation({
    mutationFn: ({ text }) => postAssistantChat({ text }),
  });

  useEffect(() => {
    if (!isAssistantOpen) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') setIsAssistantOpen(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAssistantOpen]);

  const restockCount = restockQuery.data?.items?.length || 0;
  const pendingUsersCount = (usersQuery.data || []).filter(
    (u) => u.role === 'barista' && u.status === 'pending'
  ).length;

  const badgeCounts = {
    restock: restockCount,
    pendingUsers: pendingUsersCount,
  };

  const currentPage =
    links.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    ) || links[0];

  const hour = new Date().getHours();
  const greeting =
    hour < 11
      ? 'Selamat pagi'
      : hour < 15
        ? 'Selamat siang'
        : hour < 19
          ? 'Selamat sore'
          : 'Selamat malam';

  const today = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const syncTime = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());

  function handleRefreshAll() {
    setRefreshVersion((value) => value + 1);
    queryClient.invalidateQueries();
  }

  function handleAssistantAction(action) {
    if (action?.type !== 'navigate' || !action?.target) return;
    setIsAssistantOpen(false);
    if (action.target.includes('restock')) {
      navigate('/gm/restock');
      return;
    }
    navigate(action.target);
  }

  function renderNavigation(isCompact = false) {
    return groups.map((group) => (
      <div className="mb-4" key={group}>
        {!isCompact && (
          <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {group}
          </p>
        )}
        <div className="grid gap-1">
          {links
            .filter((item) => item.group === group)
            .map(({ to, end, label, icon: Icon, badgeKey }) => {
              const badgeCount = badgeKey ? badgeCounts[badgeKey] : 0;
              return (
                <NavLink
                  className={({ isActive }) =>
                    `flex min-h-10 items-center ${isCompact ? 'justify-center px-2' : 'gap-2.5 px-3'} rounded-[10px] text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`
                  }
                  end={end}
                  key={to}
                  onClick={() => setDrawerOpen(false)}
                  title={isCompact ? label : undefined}
                  to={to}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  {!isCompact && (
                    <>
                      <span className="truncate flex-1">{label}</span>
                      {badgeCount > 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                            badgeKey === 'pendingUsers'
                              ? 'bg-menipis-soft text-menipis'
                              : 'bg-brand-soft text-brand'
                          }`}
                        >
                          {badgeCount}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
        </div>
      </div>
    ));
  }

  return (
    <div className="min-h-screen bg-background text-foreground md:flex">
      <aside
        className={`hidden h-dvh shrink-0 border-r border-border bg-card transition-[width] duration-200 md:sticky md:top-0 md:flex md:flex-col ${
          collapsed ? 'md:w-[72px]' : 'md:w-[228px] lg:w-[244px]'
        }`}
      >
        <div className="flex h-[62px] items-center gap-2 border-b border-border px-3.5">
          <HidjiMark className="h-7 w-auto shrink-0" />
          {!collapsed && (
            <>
              <span className="min-w-0 text-[10px] leading-tight text-muted-foreground">
                Coffee &amp;
                <br />
                Matcha
              </span>
              <span className="ml-auto rounded-md bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                GM
              </span>
            </>
          )}
        </div>

        <nav
          aria-label="Navigasi General Manager"
          className="flex-1 overflow-y-auto px-2.5 pt-4"
        >
          {renderNavigation(collapsed)}
        </nav>

        <div className="border-t border-border p-3 space-y-2">
          {!collapsed && (
            <div className="flex items-center gap-2 rounded-[10px] bg-muted px-2.5 py-2 text-[11px]">
              {isOnline ? (
                <>
                  <Wifi className="size-3.5 shrink-0 text-aman" aria-hidden="true" />
                  <span className="truncate text-muted-foreground">
                    Tersinkron · {syncTime}
                  </span>
                </>
              ) : (
                <>
                  <WifiOff className="size-3.5 shrink-0 text-menipis" aria-hidden="true" />
                  <span className="truncate text-menipis font-medium">Mode offline</span>
                </>
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-bold text-foreground">
              {(user?.name || 'GM')
                .split(/\s+/)
                .map((part) => part[0])
                .slice(0, 2)
                .join('')
                .toUpperCase()}
            </span>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">
                  {user?.name || 'General Manager'}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  GM · @{user?.username || 'gm'}
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              className="flex min-h-9 flex-1 items-center justify-center gap-2 rounded-[10px] px-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
              onClick={logout}
              title="Keluar"
              type="button"
            >
              <LogOut aria-hidden="true" className="size-3.5 shrink-0" />
              {!collapsed && <span>Keluar</span>}
            </button>
            <button
              aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
              className="flex size-9 shrink-0 items-center justify-center rounded-[10px] text-muted-foreground hover:bg-muted hover:text-foreground"
              onClick={() => setCollapsed((prev) => !prev)}
              title={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
              type="button"
            >
              {collapsed ? (
                <PanelLeftOpen aria-hidden="true" className="size-4" />
              ) : (
                <PanelLeftClose aria-hidden="true" className="size-4" />
              )}
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
          <div className="flex min-h-[68px] items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                aria-label={drawerOpen ? 'Tutup navigasi' : 'Buka navigasi'}
                className="flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-border md:hidden"
                onClick={() => setDrawerOpen((open) => !open)}
                type="button"
              >
                {drawerOpen ? <X className="size-4" /> : <MenuIcon className="size-4" />}
              </button>
              <div className="min-w-0">
                <p className="truncate text-[11px] text-muted-foreground">
                  {greeting},{' '}
                  <span className="font-medium text-foreground">
                    {user?.name || 'General Manager'}
                  </span>{' '}
                  · {today}
                </p>
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <h1 className="truncate text-lg sm:text-xl font-semibold tracking-tight text-foreground">
                    {currentPage.label}
                  </h1>
                  <span className="hidden truncate text-xs text-muted-foreground xl:inline">
                    {currentPage.subtitle}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {user?.isDemo && (
                <span className="hidden rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground xl:inline-flex">
                  Demo lokal
                </span>
              )}
              <button
                aria-label="Asisten Stok"
                aria-controls="global-assistant-drawer"
                aria-expanded={isAssistantOpen}
                className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-[10px] border border-brand/40 bg-brand-soft px-2.5 sm:px-3 text-xs font-semibold text-foreground transition-colors hover:border-brand"
                onClick={() => setIsAssistantOpen(true)}
                type="button"
              >
                <Bot aria-hidden="true" className="size-4 text-brand" />
                <span className="hidden sm:inline">Asisten Stok</span>
              </button>
              <button
                aria-label="Muat ulang data"
                className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-[10px] border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted lg:px-3"
                disabled={isFetching > 0}
                onClick={handleRefreshAll}
                type="button"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={`size-3.5 ${isFetching > 0 ? 'animate-spin' : ''}`}
                />
                <span className="hidden lg:inline">Muat Ulang</span>
              </button>
              <span className="hidden sm:inline-flex">
                <ThemeToggle />
              </span>
              <Link
                aria-label="Stok masuk"
                className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-[10px] bg-primary px-2.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 md:px-3"
                to="/stock-in"
              >
                <ArrowDownToLine aria-hidden="true" className="size-3.5" />
                <span className="hidden md:inline">Stok masuk</span>
              </Link>
              <button
                aria-label="Keluar"
                className="flex size-10 items-center justify-center rounded-[10px] border border-border text-muted-foreground hover:bg-muted sm:hidden"
                onClick={logout}
                type="button"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="w-full flex-1 px-4 pb-24 pt-4 sm:px-6 sm:pt-5 md:pb-8">
          <Outlet context={refreshVersion} />
        </main>
      </div>

      {/* Global Asisten Stok Drawer */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity ${
          isAssistantOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsAssistantOpen(false)}
      />
      <aside
        aria-label="Asisten Stok Hidji"
        aria-modal="true"
        className={`fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-border bg-background shadow-2xl transition-transform duration-200 sm:w-[420px] ${
          isAssistantOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        id="global-assistant-drawer"
        inert={!isAssistantOpen}
        role="dialog"
      >
        <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3">
          <div className="flex items-center gap-2">
            <Bot aria-hidden="true" className="size-4 text-brand" />
            <span className="text-sm font-semibold text-foreground">Asisten Stok Hidji</span>
          </div>
          <button
            aria-label="Tutup asisten stok"
            className="inline-flex size-9 items-center justify-center rounded-[10px] text-muted-foreground hover:bg-muted hover:text-foreground"
            onClick={() => setIsAssistantOpen(false)}
            type="button"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <AssistantChatPanel
            isSending={chatMutation.isPending}
            onNavigateAction={handleAssistantAction}
            onSendMessage={(text) => chatMutation.mutateAsync({ text })}
          />
        </div>
      </aside>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            aria-label="Navigasi GM"
            className="flex h-full w-[min(82vw,272px)] flex-col bg-card shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex h-[62px] items-center justify-between border-b border-border px-4">
              <HidjiMark className="h-7 w-auto" />
              <button
                aria-label="Tutup navigasi"
                className="flex size-9 items-center justify-center rounded-[10px] hover:bg-muted"
                onClick={() => setDrawerOpen(false)}
                type="button"
              >
                <X className="size-4" />
              </button>
            </div>
            <nav
              aria-label="Navigasi General Manager"
              className="flex-1 overflow-y-auto px-2.5 pt-4"
            >
              {renderNavigation(false)}
            </nav>
            <div className="border-t border-border p-3 space-y-2">
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <span className="text-xs text-muted-foreground">Tema</span>
              </div>
            </div>
          </aside>
        </div>
      )}

      <nav
        aria-label="Navigasi GM mobile"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-card/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {mobileLinks.map(({ to, end, label, icon: Icon }) => (
          <NavLink
            className={({ isActive }) =>
              `flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
                isActive ? 'text-brand' : 'text-muted-foreground'
              }`
            }
            end={end}
            key={to}
            to={to}
          >
            <Icon aria-hidden="true" className="size-4" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export default GmLayout;

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, CircleUserRound, UserRoundCheck, UserRoundX } from 'lucide-react'
import { apiRequest } from '../services/api.js'
import { Notice, Panel } from '../components/gm/GmPrimitives.jsx'
import { dateLabel } from '../components/gm/gmUtils.js'

const filters = [
  { id: 'ALL', label: 'Semua' },
  { id: 'ACTIVE', label: 'Akun Aktif' },
  { id: 'PENDING', label: 'Menunggu Persetujuan' },
  { id: 'REJECTED', label: 'Ditolak' },
]

function UsersPage() {
  const [users, setUsers] = useState([])
  const [filter, setFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [notice, setNotice] = useState(null)
  const [error, setError] = useState('')

  const loadUsers = useCallback(async () => {
    try {
      const response = await apiRequest('/users')
      const payload = response?.data && !Array.isArray(response.data) ? response.data : response
      const records = response?.users || payload?.users || (Array.isArray(payload) ? payload : payload?.items)
      if (!Array.isArray(records)) throw new Error('Data pengguna tidak valid.')
      setUsers(records)
      setError('')
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Pengguna gagal dimuat.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    Promise.resolve().then(loadUsers)
  }, [loadUsers])

  const pendingUsers = users.filter((user) => getStatus(user) === 'PENDING')
  const visibleUsers = useMemo(() => users.filter((user) => {
    if (filter === 'ALL') return true
    const status = getStatus(user)
    if (filter === 'ACTIVE') return status === 'ACTIVE' || status === 'APPROVED'
    if (filter === 'REJECTED') return status === 'REJECTED'
    return status === filter
  }), [users, filter])

  async function updateUser(user, nextStatus, actionLabel) {
    const name = user.full_name || user.name || user.username
    if (!window.confirm(`${actionLabel} akun ${name}?`)) return
    setBusyId(user.id)
    setNotice(null)
    try {
      const response = await apiRequest(`/users/${encodeURIComponent(user.id)}`, {
        method: 'PATCH',
        body: { status: nextStatus, reviewed_at: new Date().toISOString() },
      })
      const updated = response?.user || response?.data?.user || { ...user, status: nextStatus, reviewed_at: new Date().toISOString() }
      setUsers((current) => current.map((item) => item.id === user.id ? updated : item))
      const result = nextStatus === 'REJECTED'
        ? 'ditolak'
        : nextStatus === 'INACTIVE'
          ? 'dinonaktifkan'
          : getStatus(user) === 'PENDING'
            ? 'disetujui'
            : 'diaktifkan'
      setNotice({ type: 'success', message: `Akun ${name} berhasil ${result}.` })
    } catch (actionError) {
      const failureMessage = nextStatus === 'REJECTED'
        ? `Tidak dapat menolak akun ${name}.`
        : nextStatus === 'INACTIVE'
          ? `Tidak dapat menonaktifkan akun ${name}.`
          : getStatus(user) === 'PENDING'
            ? `Tidak dapat menyetujui akun ${name}.`
            : `Tidak dapat mengaktifkan akun ${name}.`
      setNotice({ type: 'error', message: actionError instanceof Error ? actionError.message : failureMessage })
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="flex flex-col gap-5 text-foreground">
      {error && <Notice notice={{ type: 'error', message: error }} />}
      <Notice notice={notice} onDismiss={() => setNotice(null)} />

      <Panel
        title={`Menunggu Persetujuan (${pendingUsers.length})`}
        subtitle="Tinjau pengajuan akun barista baru sebelum dapat mengakses aplikasi"
      >
        {loading && (
          <p aria-live="polite" className="text-sm text-muted-foreground">
            Memuat pengguna...
          </p>
        )}
        {!loading && pendingUsers.length === 0 && (
          <div className="rounded-[10px] border border-dashed border-border bg-background px-4 py-6 text-center text-sm text-muted-foreground">
            Belum ada akun yang menunggu persetujuan.
          </div>
        )}
        {!loading && pendingUsers.length > 0 && (
          <div className="grid gap-3 md:grid-cols-2">
            {pendingUsers.map((user) => (
              <article
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[12px] border border-border bg-background p-3.5"
                key={user.id}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-foreground">
                    {getInitials(user.full_name || user.name || user.username)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-foreground">
                        @{user.username}
                      </p>
                      <span className="rounded-full bg-menipis-soft px-2 py-0.5 text-[11px] font-semibold text-menipis">
                        Menunggu
                      </span>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {user.full_name || user.name || 'Nama belum diisi'}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[10px] border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
                    disabled={busyId === user.id}
                    onClick={() => updateUser(user, 'REJECTED', 'Tolak')}
                    type="button"
                  >
                    <UserRoundX className="size-3.5" />
                    Tolak
                  </button>
                  <button
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[10px] bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                    disabled={busyId === user.id}
                    onClick={() => updateUser(user, 'ACTIVE', 'Setujui')}
                    type="button"
                  >
                    <Check className="size-3.5" />
                    Setujui
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </Panel>

      <Panel
        title="Daftar Pengguna"
        subtitle="Kelola status aktif seluruh akun Barista dan GM"
      >
        <div className="mb-4 flex flex-wrap gap-2">
          {filters.map((item) => {
            const count = users.filter((user) => {
              const status = getStatus(user)
              if (item.id === 'ALL') return true
              if (item.id === 'ACTIVE') return status === 'ACTIVE' || status === 'APPROVED'
              return status === item.id
            }).length
            const active = filter === item.id
            return (
              <button
                aria-pressed={active}
                className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-foreground hover:bg-muted'
                }`}
                key={item.id}
                onClick={() => setFilter(item.id)}
                type="button"
              >
                <span>{item.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                    active ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
        {loading && <p className="py-4 text-sm text-muted-foreground">Memuat pengguna...</p>}
        {!loading && visibleUsers.length === 0 && (
          <p className="rounded-[10px] border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Tidak ada akun pada kategori ini.
          </p>
        )}
        {!loading && visibleUsers.length > 0 && (
          <>
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[560px] text-left border-collapse">
                <caption className="sr-only">Daftar pengguna dan status akun</caption>
                <thead>
                  <tr className="border-b border-border text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="py-2.5 pr-4" scope="col">Pengguna</th>
                    <th className="py-2.5 pr-4" scope="col">Peran</th>
                    <th className="py-2.5 pr-4" scope="col">Status</th>
                    <th className="py-2.5 pr-4" scope="col">Tanggal Daftar</th>
                    <th className="py-2.5 text-right" scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {visibleUsers.map((user) => (
                    <tr className="hover:bg-muted/50" key={user.id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-foreground">@{user.username}</p>
                        <p className="text-xs text-muted-foreground">{user.full_name || user.name || '—'}</p>
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">{user.role === 'GM' ? 'GM' : 'Barista'}</td>
                      <td className="py-3 pr-4"><StatusBadge status={getStatus(user)} /></td>
                      <td className="whitespace-nowrap py-3 pr-4 text-xs text-muted-foreground tabular-nums">
                        {dateLabel(user.registered_at || user.registeredAt, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3"><UserAction user={user} busy={busyId === user.id} onAction={updateUser} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid gap-2.5 sm:hidden">
              {visibleUsers.map((user) => (
                <article className="flex items-center gap-2.5 rounded-[10px] border border-border bg-background p-3" key={user.id}>
                  <CircleUserRound aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">@{user.username}</p>
                    <p className="truncate text-xs text-muted-foreground">{user.full_name || user.name || '—'} · {dateLabel(user.registered_at || user.registeredAt)}</p>
                  </div>
                  <StatusBadge status={getStatus(user)} />
                  <UserAction user={user} busy={busyId === user.id} onAction={updateUser} />
                </article>
              ))}
            </div>
          </>
        )}
      </Panel>
    </div>
  )
}

function UserAction({ user, busy, onAction }) {
  const status = getStatus(user)
  if (status === 'PENDING') return <span className="block text-right text-xs text-muted-foreground">Menunggu tinjauan</span>
  const active = ['ACTIVE', 'APPROVED'].includes(status)
  return (
    <div className="flex justify-end">
      <button
        aria-label={`${active ? 'Nonaktifkan' : 'Aktifkan'} ${user.username}`}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-[10px] border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40"
        disabled={busy}
        onClick={() => onAction(user, active ? 'INACTIVE' : 'ACTIVE', active ? 'Nonaktifkan' : 'Aktifkan')}
        type="button"
      >
        {active ? <UserRoundX className="size-3.5" /> : <UserRoundCheck className="size-3.5" />}
        <span>{active ? 'Nonaktifkan' : 'Aktifkan'}</span>
      </button>
    </div>
  )
}

function StatusBadge({ status }) {
  const styles = {
    ACTIVE: 'bg-aman-soft text-aman',
    APPROVED: 'bg-aman-soft text-aman',
    PENDING: 'bg-menipis-soft text-menipis',
    REJECTED: 'bg-muted text-muted-foreground',
    INACTIVE: 'bg-muted text-muted-foreground',
  }
  const labels = { ACTIVE: 'Aktif', APPROVED: 'Aktif', PENDING: 'Menunggu', REJECTED: 'Ditolak', INACTIVE: 'Nonaktif' }
  return <span className={`inline-flex rounded-full px-1.5 py-0.5 text-sm font-semibold ${styles[status] || styles.INACTIVE}`}>{labels[status] || status}</span>
}

function getStatus(user) {
  return String(user.status || (user.active ? 'ACTIVE' : 'INACTIVE')).toUpperCase()
}

function getInitials(value) {
  return value.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()
}

export default UsersPage

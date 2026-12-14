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
    <div className="space-y-2.5">
      {error && <Notice notice={{ type: 'error', message: error }} />}
      <Notice notice={notice} onDismiss={() => setNotice(null)} />

      <section>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <h2 className="text-[11px] font-semibold">Menunggu Persetujuan</h2>
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[8px] font-semibold text-muted-foreground">{pendingUsers.length}</span>
          </div>
        </div>
        {loading && <p aria-live="polite" className="rounded-lg border border-border bg-card p-4 text-[10px] text-muted-foreground">Memuat pengguna...</p>}
        {!loading && pendingUsers.length === 0 && <div className="rounded-lg border border-dashed border-border bg-card px-4 py-4 text-center text-[9px] text-muted-foreground">Belum ada akun yang menunggu persetujuan.</div>}
        {!loading && pendingUsers.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {pendingUsers.map((user) => (
              <article className="rounded-lg border border-border bg-card p-2.5 shadow-sm" key={user.id}>
                <div className="flex items-center gap-2">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-[8px] font-bold text-muted-foreground">{getInitials(user.full_name || user.name || user.username)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[10px] font-semibold">@{user.username}</p>
                    <p className="truncate text-[8px] text-muted-foreground">{user.full_name || user.name || 'Nama belum diisi'}</p>
                  </div>
                  <span className="rounded-full bg-menipis-soft px-1.5 py-0.5 text-[7px] font-semibold text-menipis">Menunggu</span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button className="flex min-h-7 items-center justify-center gap-1 rounded-md border border-border text-[8px] font-medium hover:bg-muted disabled:opacity-50" disabled={busyId === user.id} onClick={() => updateUser(user, 'REJECTED', 'Tolak')} type="button"><UserRoundX className="size-3" />Tolak</button>
                  <button className="flex min-h-7 items-center justify-center gap-1 rounded-md bg-primary text-[8px] font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50" disabled={busyId === user.id} onClick={() => updateUser(user, 'ACTIVE', 'Setujui')} type="button"><Check className="size-3" />Setujui</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <Panel className="p-0" title="Daftar Pengguna">
        <div className="flex gap-1.5 overflow-x-auto border-b border-border px-2.5">
          {filters.map((item) => {
            const count = users.filter((user) => {
              const status = getStatus(user)
              if (item.id === 'ALL') return true
              if (item.id === 'ACTIVE') return status === 'ACTIVE' || status === 'APPROVED'
              return status === item.id
            }).length
            return <button aria-pressed={filter === item.id} className={`flex min-h-8 shrink-0 items-center gap-1.5 border-b-2 px-2 text-[9px] font-medium ${filter === item.id ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`} key={item.id} onClick={() => setFilter(item.id)} type="button">{item.label}<span className="rounded-full bg-muted px-1.5 py-0.5 text-[7px]">{count}</span></button>
          })}
        </div>
        {loading && <p className="p-4 text-[10px] text-muted-foreground">Memuat pengguna...</p>}
        {!loading && visibleUsers.length === 0 && <p className="p-7 text-center text-[9px] text-muted-foreground">Tidak ada akun.</p>}
        {!loading && visibleUsers.length > 0 && (
          <>
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[560px] text-left text-[9px]">
                <caption className="sr-only">Daftar pengguna dan status akun</caption>
                <thead className="bg-muted text-[8px] text-muted-foreground">
                  <tr><th className="px-2.5 py-1.5 font-semibold" scope="col">Pengguna</th><th className="px-2.5 py-1.5 font-semibold" scope="col">Peran</th><th className="px-2.5 py-1.5 font-semibold" scope="col">Status</th><th className="px-2.5 py-1.5 font-semibold" scope="col">Tanggal Daftar</th><th className="px-2.5 py-1.5 text-right font-semibold" scope="col">Aksi</th></tr>
                </thead>
                <tbody>
                  {visibleUsers.map((user) => (
                    <tr className="border-b border-border/70 last:border-0" key={user.id}>
                      <td className="px-2.5 py-1.5"><p className="font-medium">@{user.username}</p><p className="text-[8px] text-muted-foreground">{user.full_name || user.name || '—'}</p></td>
                      <td className="px-2.5 py-1.5">{user.role === 'GM' ? 'GM' : 'Barista'}</td>
                      <td className="px-2.5 py-1.5"><StatusBadge status={getStatus(user)} /></td>
                      <td className="whitespace-nowrap px-2.5 py-1.5 text-muted-foreground">{dateLabel(user.registered_at || user.registeredAt, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                      <td className="px-2.5 py-1.5"><UserAction user={user} busy={busyId === user.id} onAction={updateUser} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid gap-1.5 p-2 sm:hidden">
              {visibleUsers.map((user) => (
                <article className="flex items-center gap-2 rounded-md border border-border p-2" key={user.id}>
                  <CircleUserRound aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1"><p className="truncate text-[9px] font-semibold">@{user.username}</p><p className="truncate text-[8px] text-muted-foreground">{user.full_name || user.name || '—'} · {dateLabel(user.registered_at || user.registeredAt)}</p></div>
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
  if (status === 'PENDING') return <span className="block text-right text-[8px] text-muted-foreground">Menunggu</span>
  const active = ['ACTIVE', 'APPROVED'].includes(status)
  return (
    <div className="flex justify-end">
      <button aria-label={`${active ? 'Nonaktifkan' : 'Aktifkan'} ${user.username}`} className="rounded px-1.5 py-1 text-[8px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40" disabled={busy} onClick={() => onAction(user, active ? 'INACTIVE' : 'ACTIVE', active ? 'Nonaktifkan' : 'Aktifkan')} type="button">
        {active ? <UserRoundX className="size-3" /> : <UserRoundCheck className="size-3" />}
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
  return <span className={`inline-flex rounded-full px-1.5 py-0.5 text-[7px] font-semibold ${styles[status] || styles.INACTIVE}`}>{labels[status] || status}</span>
}

function getStatus(user) {
  return String(user.status || (user.active ? 'ACTIVE' : 'INACTIVE')).toUpperCase()
}

function getInitials(value) {
  return value.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()
}

export default UsersPage

import { useEffect, useState } from 'react'
import './App.css'

const apiBase = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '')
const statusLabels = { pending: 'Menunggu', approved: 'Aktif', rejected: 'Ditolak' }
const roleLabels = { gm: 'GM', barista: 'Barista' }

async function request(path, { token, method = 'GET', body, signal } = {}) {
  const response = await fetch(apiBase + '/v1' + path, {
    method,
    signal,
    cache: 'no-store',
    headers: {
      ...(token && { Authorization: 'Bearer ' + token }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  })
  const result = await response.json()
  if (!response.ok) {
    throw Object.assign(new Error(result.error?.message || 'Permintaan gagal.'), { status: response.status })
  }
  return result
}

function AuthForm({ onLogin, expired }) {
  const [register, setRegister] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const body = Object.fromEntries(new FormData(form))
    setBusy(true)
    setError('')
    try {
      const result = await request(register ? '/auth/register' : '/auth/login', { method: 'POST', body })
      if (register) {
        form.reset()
        setRegister(false)
        setMessage('Pendaftaran terkirim. Akun bisa dipakai setelah disetujui GM.')
      } else {
        onLogin(result)
      }
    } catch (err) {
      setError(err.status ? err.message : 'Koneksi gagal. Coba lagi.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-panel">
        <h1>{register ? 'Daftar akun' : 'Masuk'}</h1>
        {expired && !register && <p role="status" className="notice">Sesi berakhir. Silakan masuk kembali.</p>}
        {message && <p role="status" className="notice">{message}</p>}
        <form onSubmit={submit} key={String(register)}>
          <label>Username
            <input name="username" autoComplete="username" required maxLength={64}
              pattern={register ? '[A-Za-z0-9._\\-]{3,64}' : undefined}
              aria-describedby={register ? 'username-hint' : undefined} />
          </label>
          {register && <small id="username-hint">3 sampai 64 karakter. Gunakan huruf, angka, titik, garis bawah, atau tanda hubung.</small>}
          <label>Kata sandi
            <input name="password" type="password" required minLength={register ? 12 : undefined}
              autoComplete={register ? 'new-password' : 'current-password'}
              aria-describedby={register ? 'password-hint' : undefined} />
          </label>
          {register && <small id="password-hint">Minimal 12 karakter, maksimal 72 byte.</small>}
          {error && <p role="alert" className="error">{error}</p>}
          <button className="primary" disabled={busy}>{register ? 'Ajukan pendaftaran' : 'Masuk'}</button>
        </form>
        <button className="text-button" disabled={busy} onClick={() => {
          setRegister(!register)
          setError('')
          setMessage('')
        }}>{register ? 'Kembali ke masuk' : 'Daftar akun'}</button>
      </section>
    </main>
  )
}

function Accounts({ token, onExpired }) {
  const [accounts, setAccounts] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [revision, setRevision] = useState(0)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    const controller = new AbortController()
    request('/users', { token, signal: controller.signal })
      .then(({ data }) => setAccounts(data))
      .catch((err) => {
        if (controller.signal.aborted) return
        if (err.status === 401) onExpired(true)
        else setError(err.status ? err.message : 'Daftar pengguna gagal dimuat.')
      })
    return () => controller.abort()
  }, [token, revision, onExpired])

  async function decide(id, status) {
    setBusy(id)
    setError('')
    try {
      const { data } = await request('/users/' + id + '/approval', { token, method: 'PATCH', body: { status } })
      setAccounts((current) => current.map((account) => account.id === id ? data : account))
    } catch (err) {
      if (err.status === 401) onExpired(true)
      else {
        setError(err.status ? err.message : 'Keputusan gagal dikirim. Muat ulang daftar untuk memeriksa status.')
        setRevision((current) => current + 1)
      }
    } finally {
      setBusy('')
    }
  }

  const visible = accounts?.filter((account) => filter === 'all' || account.status === filter)
  return (
    <main className="dashboard">
      <div className="page-title">
        <h1>Pengguna</h1>
        <label>Status
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">Semua</option>
            {Object.entries(statusLabels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
          </select>
        </label>
      </div>
      {error && <div className="error" role="alert">{error} <button className="text-button" onClick={() => {
        setError('')
        setRevision((current) => current + 1)
      }}>Muat ulang</button></div>}
      {!accounts && !error && <p role="status">Memuat pengguna…</p>}
      {visible?.length === 0 && <p>Belum ada pengguna untuk status ini.</p>}
      {!!visible?.length && <ul className="accounts" aria-label="Daftar pengguna">
        {visible.map((account) => (
          <li className="account" key={account.id}>
            <strong>{account.username}</strong>
            <span>{roleLabels[account.role]}</span>
            <span className={'status ' + account.status}>{statusLabels[account.status]}</span>
            <div className="actions">
              {account.status === 'pending' && <>
                <button className="secondary" disabled={!!busy} aria-label={'Tolak ' + account.username}
                  onClick={() => decide(account.id, 'rejected')}>Tolak</button>
                <button className="primary" disabled={!!busy} aria-label={'Setujui ' + account.username}
                  onClick={() => decide(account.id, 'approved')}>Setujui</button>
              </>}
            </div>
          </li>
        ))}
      </ul>}
    </main>
  )
}

export default function App() {
  const [session, setSession] = useState(null)
  const [expired, setExpired] = useState(false)

  function logout() {
    setSession(null)
    setExpired(false)
  }

  return <>
    <header className="topbar">
      <span className="brand">Hidji <span>Inventori</span></span>
      {session && !expired && <div className="session">
        <span>{roleLabels[session.role]}</span>
        <button className="secondary" onClick={logout}>Keluar</button>
      </div>}
    </header>
    {expired || !session
      ? <AuthForm expired={expired} onLogin={(value) => { setExpired(false); setSession(value) }} />
      : session.role === 'gm'
        ? <Accounts token={session.token} onExpired={setExpired} />
        : <main className="dashboard"><h1>Barista</h1></main>}
  </>
}

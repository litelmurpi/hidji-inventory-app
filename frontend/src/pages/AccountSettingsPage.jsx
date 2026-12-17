import { useRef, useState } from 'react'
import StaffNavbar from '../components/StaffNavbar.jsx'
import { Notice, Panel } from '../components/gm/GmPrimitives.jsx'
import { fieldClass } from '../components/gm/gmUtils.js'
import { useAuth } from '../context/useAuth.js'
import { apiRequest } from '../services/api.js'
import { migrateAccountDraft } from '../utils/accountDrafts.js'

export default function AccountSettingsPage() {
  const { user, logout } = useAuth()
  const [email, setEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const submitting = useRef(false)
  const demo = user.isDemo === true

  async function save(event) {
    event.preventDefault()
    if (submitting.current || demo) return
    const loginEmail = email.trim().toLowerCase()
    if (!loginEmail && !newPassword) {
      setError('Isi email login baru atau password baru.')
      return
    }
    if (newPassword !== confirmation) {
      setError('Konfirmasi password baru belum cocok.')
      return
    }
    if (newPassword && (newPassword.length < 12 || new TextEncoder().encode(newPassword).length > 72)) {
      setError('Password baru harus minimal 12 karakter dan maksimal 72 byte.')
      return
    }

    submitting.current = true
    setSaving(true)
    setError('')
    try {
      if (loginEmail) {
        migrateAccountDraft('hidji-pos-checkout:', user)
        migrateAccountDraft('hidji-stock-receipt:', user)
      }
      await apiRequest('/auth/credentials', {
        method: 'PATCH',
        liveOnly: true,
        body: {
          current_password: currentPassword,
          ...(loginEmail && { login_email: loginEmail }),
          ...(newPassword && { new_password: newPassword }),
        },
      })
      logout({ loginEmail: loginEmail || user.username })
    } catch (requestError) {
      setError(requestError.message || 'Pengaturan akun gagal disimpan.')
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  return (
    <>
      {user.role === 'barista' && <StaffNavbar title="Pengaturan Akun" />}
      <div className={user.role === 'barista' ? 'mx-auto max-w-xl px-4 py-5 sm:px-6' : 'max-w-xl'}>
        <Panel title="Email login dan password">
          <div className="mb-4 rounded-lg bg-muted px-3 py-2">
            <p className="text-xs text-muted-foreground">Login saat ini</p>
            <p className="break-all text-sm font-semibold">{user.username}</p>
          </div>
          {error && <Notice notice={{ type: 'error', message: error }} onDismiss={() => setError('')} />}
          {demo ? <p className="text-sm text-muted-foreground">Masuk dengan akun asli untuk mengubah pengaturan.</p> : (
            <form className="space-y-4" onSubmit={save}>
              <label className="block text-sm font-medium">
                Email login baru
                <input className={fieldClass + ' mt-1'} autoComplete="username" type="email" maxLength={64}
                  value={email} onChange={(event) => setEmail(event.target.value)} disabled={saving} />
              </label>
              <label className="block text-sm font-medium">
                Password baru
                <input className={fieldClass + ' mt-1'} type="password" autoComplete="new-password" minLength={12} maxLength={72}
                  value={newPassword} onChange={(event) => setNewPassword(event.target.value)} disabled={saving} />
              </label>
              {newPassword && (
                <label className="block text-sm font-medium">
                  Konfirmasi password baru
                  <input className={fieldClass + ' mt-1'} type="password" autoComplete="new-password" maxLength={72} required
                    value={confirmation} onChange={(event) => setConfirmation(event.target.value)} disabled={saving} />
                </label>
              )}
              <label className="block text-sm font-medium">
                Password saat ini
                <input className={fieldClass + ' mt-1'} autoComplete="current-password" type="password" maxLength={72} required
                  value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} disabled={saving} />
              </label>
              <p className="text-xs text-muted-foreground">Setelah disimpan, kamu perlu masuk kembali.</p>
              <button type="submit" disabled={saving} className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </form>
          )}
        </Panel>
      </div>
    </>
  )
}

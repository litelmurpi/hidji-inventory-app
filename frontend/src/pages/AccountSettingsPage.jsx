import { useId, useRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import StaffNavbar from '../components/StaffNavbar.jsx'
import { Notice, Panel } from '../components/gm/GmPrimitives.jsx'
import { fieldClass } from '../components/gm/gmUtils.js'
import { useAuth } from '../context/useAuth.js'
import { apiRequest } from '../services/api.js'
import { migrateAccountDraft } from '../utils/accountDrafts.js'

function PasswordField({ label, hint, value, onChange, saving, ...inputProps }) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye

  return (
    <div>
      <label className="block text-sm font-medium" htmlFor={id}>{label}</label>
      <div className="relative mt-1">
        <input
          {...inputProps}
          id={id}
          className={fieldClass + ' h-11 pr-12'}
          aria-describedby={hint ? id + '-hint' : undefined}
          type={visible ? 'text' : 'password'}
          maxLength={72}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={saving}
        />
        <button
          type="button"
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
          aria-label={(visible ? 'Sembunyikan ' : 'Tampilkan ') + label.toLowerCase()}
          aria-controls={id}
          onClick={() => setVisible((shown) => !shown)}
        >
          <Icon className="size-4" aria-hidden="true" />
        </button>
      </div>
      {hint && <p id={id + '-hint'} className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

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
    if (newPassword && newPassword.length < 12) {
      setError('Password baru minimal 12 karakter.')
      return
    }
    if (newPassword && new TextEncoder().encode(newPassword).length > 72) {
      setError('Password baru terlalu panjang. Maksimal 72 byte.')
      return
    }
    if (newPassword && newPassword === currentPassword) {
      setError('Pilih password yang berbeda dari password saat ini.')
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
      setError(requestError.code === 'INCORRECT_PASSWORD'
        ? 'Password saat ini salah. Masukkan password yang kamu pakai untuk login akun ini.'
        : requestError.message || 'Pengaturan akun gagal disimpan.')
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
              <PasswordField label="Password saat ini" autoComplete="current-password" required
                value={currentPassword} onChange={setCurrentPassword} saving={saving} />
              <label className="block text-sm font-medium">
                Email login baru <span className="font-normal text-muted-foreground">(opsional)</span>
                <input className={fieldClass + ' mt-1'} autoComplete="username" type="email" maxLength={64}
                  value={email} onChange={(event) => setEmail(event.target.value)} disabled={saving} />
              </label>
              <PasswordField label="Password baru" autoComplete="new-password" minLength={12}
                hint="Min. 12 karakter"
                value={newPassword} onChange={setNewPassword} saving={saving} />
              {newPassword && (
                <PasswordField label="Konfirmasi password baru" autoComplete="new-password" required
                  value={confirmation} onChange={setConfirmation} saving={saving} />
              )}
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

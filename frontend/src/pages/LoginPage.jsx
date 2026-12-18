import { useEffect, useState } from 'react'
import { AlertCircle, Check, Download, Eye, EyeOff } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import ThemeToggle from '../components/ThemeToggle.jsx'
import HidjiMark from '../components/ui/HidjiMark.jsx'

function LoginPage() {
  const { credentialsLoginEmail, login, registerAccount, loginDemo, demoModeAvailable } = useAuth()
  const [isRegistering, setIsRegistering] = useState(false)
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState(credentialsLoginEmail ?? '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [registrationSuccess, setRegistrationSuccess] = useState(false)
  const [installPrompt, setInstallPrompt] = useState(() => window.__hidjiInstallPrompt || null)
  const [installError, setInstallError] = useState('')
  const navigate = useNavigate()
  const meetsMinimum = [...password].length >= 12
  const exceedsByteLimit = new TextEncoder().encode(password).length > 72

  useEffect(() => {
    function handleInstallAvailable(event) {
      event.preventDefault()
      window.__hidjiInstallPrompt = event
      setInstallPrompt(event)
      setInstallError('')
    }

    function handleAppInstalled() {
      window.__hidjiInstallPrompt = null
      setInstallPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', handleInstallAvailable)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallAvailable)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  async function handleInstall() {
    const prompt = installPrompt || window.__hidjiInstallPrompt
    if (!prompt) {
      setInstallError('Buka menu browser (⋮ / Bagikan) lalu pilih "Instal aplikasi" atau "Tambahkan ke Layar Utama".')
      return
    }

    window.__hidjiInstallPrompt = null
    setInstallPrompt(null)
    setInstallError('')

    try {
      await prompt.prompt()
      await prompt.userChoice
    } catch (promptError) {
      console.error('Prompt instalasi aplikasi gagal dibuka.', promptError)
      setInstallError('Instalasi belum dapat dimulai. Coba lagi dari menu browser.')
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setRegistrationSuccess(false)
    if (isRegistering && (!meetsMinimum || exceedsByteLimit)) {
      setError(exceedsByteLimit ? 'Password maksimal 72 byte.' : 'Password minimal 12 karakter.')
      return
    }
    setLoading(true)

    try {
      if (isRegistering) {
        const account = await registerAccount({
          full_name: fullName,
          username,
          password,
        })
        setUsername(account.username)
        setPassword('')
        setFullName('')
        setIsRegistering(false)
        setRegistrationSuccess(true)
      } else {
        const user = await login(username, password)
        navigate(user.role.toLowerCase() === 'gm' ? '/gm' : '/pos', { replace: true })
      }
    } catch (submitError) {
      setError(submitError instanceof Error
        ? submitError.message
        : isRegistering
          ? 'Pendaftaran gagal. Silakan coba lagi.'
          : 'Login gagal. Silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  function switchForm(registering) {
    setIsRegistering(registering)
    setError('')
    setRegistrationSuccess(false)
    setShowPassword(false)
    setPassword('')
  }

  function handleDemoLogin() {
    setError('')

    try {
      const user = loginDemo('barista')
      navigate(user.role === 'gm' ? '/gm' : '/pos', { replace: true })
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Mode demo gagal dimulai.')
    }
  }

  function handleGmDemoLogin() {
    setError('')
    try {
      loginDemo('gm')
      navigate('/gm', { replace: true })
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Mode demo GM gagal dimulai.')
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-x-hidden bg-background p-4 sm:p-6">
      <div className="mb-4 flex w-full items-center justify-between gap-2 sm:absolute sm:right-6 sm:top-6 sm:w-auto sm:justify-end sm:mb-0">
        <HidjiMark className="h-10 w-auto sm:hidden" />
        <div className="flex items-center gap-2">
          <button
            className="inline-flex min-h-12 items-center gap-2 rounded-[10px] border border-input bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            onClick={handleInstall}
            type="button"
          >
            <Download aria-hidden="true" className="size-4" />
            Install Aplikasi
          </button>
          <ThemeToggle />
        </div>
      </div>
      {installError && (
        <p
          aria-live="polite"
          className="mb-4 max-w-56 text-center text-xs text-muted-foreground sm:absolute sm:right-6 sm:top-20 sm:mb-0 sm:text-right"
          role="alert"
        >
          {installError}
        </p>
      )}

      <div className="w-full max-w-[840px]">
        <section className="grid w-full grid-cols-1 overflow-hidden rounded-2xl border border-border bg-card shadow-sm md:grid-cols-2">
          <aside className="flex flex-col items-center justify-center border-b border-border bg-login-panel p-4 text-center sm:p-5 md:border-r md:border-b-0 md:p-12">
            <HidjiMark className="h-auto w-52" variant="onDark" />
            <p className="mt-4 text-sm font-medium text-[#F5F1EA]/90">
              Stok &amp; Kasir Harian
            </p>
          </aside>

          <div className="flex flex-col justify-center bg-card p-4 sm:p-5 md:p-12">
            <h1 className="text-2xl font-bold text-foreground">
              {isRegistering ? 'Daftar Akun' : 'Masuk'}
            </h1>
            <p className="mt-1 mb-6 text-xs leading-normal text-muted-foreground sm:text-sm">
              {isRegistering
                ? 'Akun baru perlu persetujuan GM sebelum dipakai'
                : 'Masuk dengan akun staf atau GM'}
            </p>

            {credentialsLoginEmail && !isRegistering && (
              <p role="status" className="mb-4 rounded-lg bg-aman-soft p-3 text-sm text-aman">
                Pengaturan akun tersimpan. Silakan masuk kembali.
              </p>
            )}
            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
              {isRegistering && (
                <div>
                  <label className="mb-2 block text-sm font-medium text-foreground" htmlFor="full-name">
                    Nama Lengkap
                  </label>
                  <input
                    autoComplete="name"
                    className="min-h-12 w-full rounded-[10px] border border-input bg-card px-4 py-2.5 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background placeholder:text-muted-foreground"
                    id="full-name"
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Masukkan nama lengkap"
                    required
                    value={fullName}
                  />
                </div>
              )}

              {registrationSuccess && !isRegistering && (
                <div
                  aria-live="polite"
                  className="rounded-[10px] border border-aman/30 bg-aman-soft px-3.5 py-3 text-sm leading-5 text-aman"
                  role="status"
                >
                  Pendaftaran terkirim. Tunggu persetujuan GM sebelum masuk.
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground" htmlFor="username">
                  Email atau username
                </label>
                <input
                  autoComplete="username"
                  className="min-h-12 w-full rounded-[10px] border border-input bg-card px-4 py-2.5 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background placeholder:text-muted-foreground"
                  id="username"
                  maxLength={64}
                  onChange={(event) => setUsername(
                    isRegistering
                      ? event.target.value.toLowerCase().replace(/\s/g, '')
                      : event.target.value,
                  )}
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder={isRegistering ? 'nama@contoh.com atau username' : 'Masukkan email atau username'}
                  required
                  value={username}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground" htmlFor="password">
                  Password
                </label>
                <div className="relative">
                  <input
                    aria-describedby={isRegistering ? 'register-password-hint' : undefined}
                    autoComplete={isRegistering ? 'new-password' : 'current-password'}
                    className="min-h-12 w-full rounded-[10px] border border-input bg-card px-4 py-2.5 pr-12 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background placeholder:text-muted-foreground"
                    id="password"
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={isRegistering ? 'Buat password' : 'Masukkan password'}
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                  />
                  <button
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-3 top-1/2 flex size-12 -translate-y-1/2 items-center justify-center rounded-[10px] text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    onClick={() => setShowPassword((isVisible) => !isVisible)}
                    type="button"
                  >
                    {showPassword
                      ? <EyeOff aria-hidden="true" className="size-[18px]" />
                      : <Eye aria-hidden="true" className="size-[18px]" />}
                  </button>
                </div>
                {isRegistering && (
                  <p
                    id="register-password-hint"
                    aria-live="polite"
                    className={'mt-1.5 flex items-center gap-1.5 text-xs ' +
                      (exceedsByteLimit ? 'text-habis' : meetsMinimum ? 'text-brand' : 'text-muted-foreground')}
                  >
                    {meetsMinimum && !exceedsByteLimit && <Check aria-hidden="true" className="size-4" />}
                    {exceedsByteLimit ? 'Maksimal 72 byte.' : meetsMinimum ? 'Minimal 12 karakter terpenuhi.' : 'Minimal 12 karakter.'}
                  </p>
                )}
              </div>

              {error && (
                <div
                  aria-live="polite"
                  className="flex items-start gap-2.5 rounded-[10px] border border-destructive/30 bg-habis-soft px-3.5 py-3 text-sm leading-5 text-habis"
                  role="alert"
                >
                  <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                className="mt-2 min-h-12 w-full rounded-[10px] bg-primary py-2.5 font-semibold text-primary-foreground transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-45"
                disabled={loading}
                type="submit"
              >
                {loading ? 'Memproses...' : isRegistering ? 'Ajukan Akun' : 'Masuk'}
              </button>

              {isRegistering ? (
                <p className="text-center text-xs text-muted-foreground">
                  Sudah punya akun?{' '}
                  <button
                    className="min-h-12 rounded-[10px] font-medium text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    onClick={() => switchForm(false)}
                    type="button"
                  >
                    Masuk
                  </button>
                </p>
              ) : (
                <>
                  <p className="text-center text-xs text-muted-foreground">
                    Belum punya akun?{' '}
                    <button
                      className="min-h-12 rounded-[10px] font-medium text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      onClick={() => switchForm(true)}
                      type="button"
                    >
                      Daftar
                    </button>
                  </p>
                  {demoModeAvailable && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <button
                        className="min-h-12 rounded-[10px] border border-border px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        onClick={handleDemoLogin}
                        type="button"
                      >
                        Masuk Mode Demo Barista
                      </button>
                      <button
                        className="min-h-12 rounded-[10px] bg-brand px-3 text-xs font-semibold text-white transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        onClick={handleGmDemoLogin}
                        type="button"
                      >
                        Masuk Mode Demo GM
                      </button>
                    </div>
                  )}
                </>
              )}
            </form>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Hidji Coffee &amp; Matcha
        </p>
      </div>
    </main>
  )
}

export default LoginPage

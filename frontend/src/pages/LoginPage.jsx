import { useEffect, useState } from 'react'
import { AlertCircle, Download, Eye, EyeOff } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

function LoginPage() {
  const [isRegistering, setIsRegistering] = useState(false)
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [registrationSuccess, setRegistrationSuccess] = useState(false)
  const [installPrompt, setInstallPrompt] = useState(null)
  const [installError, setInstallError] = useState('')
  const { login, registerAccount, loginDemo, demoModeAvailable } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    function handleInstallAvailable(event) {
      event.preventDefault()
      setInstallPrompt(event)
    }

    function handleAppInstalled() {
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
    if (!installPrompt) return

    const prompt = installPrompt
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
        navigate(user.role === 'gm' ? '/dashboard' : '/pos', { replace: true })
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
      navigate(user.role === 'gm' ? '/dashboard' : '/pos', { replace: true })
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Mode demo gagal dimulai.')
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-[#FAF8F5] p-4 sm:p-6">
      <button
        className="mb-4 inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#DFD9D0] bg-white px-3 text-xs font-medium text-[#4A1C12] transition-colors hover:bg-[#FAF8F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A7C59] disabled:cursor-not-allowed disabled:opacity-55 sm:absolute sm:right-6 sm:top-6 sm:mb-0"
        disabled={!installPrompt}
        onClick={handleInstall}
        type="button"
      >
        <Download aria-hidden="true" className="size-4" />
        Install Aplikasi
      </button>
      {installError && (
        <p
          aria-live="polite"
          className="mb-4 max-w-56 text-center text-xs text-[#6E625E] sm:absolute sm:right-6 sm:top-16 sm:mb-0 sm:text-right"
          role="alert"
        >
          {installError}
        </p>
      )}

      <div className="w-full max-w-[840px]">
        <section className="grid w-full grid-cols-1 overflow-hidden rounded-2xl border border-[#E5DFD7] bg-white shadow-sm md:grid-cols-2">
          <aside className="flex flex-col items-center justify-center border-b border-[#DCE3D9] bg-[#EAEFE8] p-8 text-center md:border-r md:border-b-0 md:p-12">
            <img
              alt="Hidji Coffee & Matcha"
              className="h-auto w-44 object-contain mix-blend-multiply"
              src="/logo-hidji.png"
            />
            <p className="mt-4 text-sm font-medium text-[#4A1C12]/80">
              Stok &amp; Kasir Harian
            </p>
          </aside>

          <div className="flex flex-col justify-center bg-white p-8 md:p-12">
            <h1 className="text-2xl font-bold text-[#4A1C12]">
              {isRegistering ? 'Daftar Akun' : 'Masuk'}
            </h1>
            <p className="mt-1 mb-6 text-xs leading-normal text-[#6E625E] sm:text-sm">
              {isRegistering
                ? 'Akun baru perlu persetujuan GM sebelum dipakai'
                : 'Masuk dengan akun staf atau GM'}
            </p>

            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
              {isRegistering && (
                <div>
                  <label className="mb-2 block text-sm font-medium text-[#291D1A]" htmlFor="full-name">
                    Nama Lengkap
                  </label>
                  <input
                    autoComplete="name"
                    className="w-full rounded-xl border border-[#DFD9D0] px-4 py-2.5 text-sm text-[#291D1A] outline-none transition focus:border-[#4A7C59] focus:ring-4 focus:ring-[#4A7C59]/15 placeholder:text-[#8C827C]"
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
                  className="rounded-xl border border-[#4A7C59]/20 bg-[#EAEFE8] px-3.5 py-3 text-sm leading-5 text-[#365C41]"
                  role="status"
                >
                  Pendaftaran terkirim. Tunggu persetujuan GM sebelum masuk.
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-medium text-[#291D1A]" htmlFor="username">
                  Username
                </label>
                <input
                  autoComplete="username"
                  className="w-full rounded-xl border border-[#DFD9D0] px-4 py-2.5 text-sm text-[#291D1A] outline-none transition focus:border-[#4A7C59] focus:ring-4 focus:ring-[#4A7C59]/15 placeholder:text-[#8C827C]"
                  id="username"
                  maxLength={64}
                  onChange={(event) => setUsername(
                    isRegistering
                      ? event.target.value.toLowerCase().replace(/\s/g, '')
                      : event.target.value,
                  )}
                  placeholder={isRegistering ? 'Buat username' : 'Masukkan username'}
                  required
                  value={username}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[#291D1A]" htmlFor="password">
                  Password
                </label>
                <div className="relative">
                  <input
                    autoComplete={isRegistering ? 'new-password' : 'current-password'}
                    className="w-full rounded-xl border border-[#DFD9D0] px-4 py-2.5 pr-12 text-sm text-[#291D1A] outline-none transition focus:border-[#4A7C59] focus:ring-4 focus:ring-[#4A7C59]/15 placeholder:text-[#8C827C]"
                    id="password"
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={isRegistering ? 'Buat password' : 'Masukkan password'}
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                  />
                  <button
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#6E625E] focus-visible:outline-2 focus-visible:outline-[#4A7C59]"
                    onClick={() => setShowPassword((isVisible) => !isVisible)}
                    type="button"
                  >
                    {showPassword
                      ? <EyeOff aria-hidden="true" className="size-[18px]" />
                      : <Eye aria-hidden="true" className="size-[18px]" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  aria-live="polite"
                  className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm leading-5 text-red-800"
                  role="alert"
                >
                  <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                className="mt-2 w-full rounded-xl bg-[#4A1C12] py-2.5 font-semibold text-white transition-colors hover:bg-[#36130C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A7C59] disabled:cursor-not-allowed disabled:opacity-65"
                disabled={loading}
                type="submit"
              >
                {loading ? 'Memproses...' : isRegistering ? 'Ajukan Akun' : 'Masuk'}
              </button>

              {isRegistering ? (
                <p className="text-center text-xs text-[#6E625E]">
                  Sudah punya akun?{' '}
                  <button
                    className="font-medium text-[#4A7C59] hover:underline"
                    onClick={() => switchForm(false)}
                    type="button"
                  >
                    Masuk
                  </button>
                </p>
              ) : (
                <>
                  <p className="text-center text-xs text-[#6E625E]">
                    Belum punya akun?{' '}
                    <button
                      className="font-medium text-[#4A7C59] hover:underline"
                      onClick={() => switchForm(true)}
                      type="button"
                    >
                      Daftar
                    </button>
                  </p>
                  {demoModeAvailable && (
                    <button
                      className="self-center text-xs font-medium text-[#6E625E] underline decoration-[#DFD9D0] underline-offset-4 transition-colors hover:text-[#4A1C12] focus-visible:outline-2 focus-visible:outline-[#4A7C59]"
                      onClick={handleDemoLogin}
                      type="button"
                    >
                      Masuk Mode Demo Barista
                    </button>
                  )}
                </>
              )}
            </form>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-[#8C827C]">
          Hidji Coffee &amp; Matcha
        </p>
      </div>
    </main>
  )
}

export default LoginPage

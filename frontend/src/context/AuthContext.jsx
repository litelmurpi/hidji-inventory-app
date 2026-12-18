import { useCallback, useEffect, useMemo, useState } from 'react'
import { ApiError, ApiNetworkError, apiRequest, syncOfflineQueue } from '../services/api.js'
import { AuthContext } from './authContext.js'

const VALID_ROLES = new Set(['barista', 'gm', 'BARISTA', 'GM'])
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const demoModeAvailable = USE_MOCK

function getStoredUser() {
  const token = localStorage.getItem('hidji_token')
  const storedUser = localStorage.getItem('hidji_user')

  if (!storedUser) {
    localStorage.removeItem('hidji_token')
    localStorage.removeItem('hidji_user')
    return null
  }

  try {
    const user = JSON.parse(storedUser)
    if (
      typeof user.username === 'string' &&
      VALID_ROLES.has(user.role) &&
      ((user.isDemo === true && demoModeAvailable) || (token && user.auth_mode !== 'demo'))
    ) {
      return user
    }
  } catch {
    localStorage.removeItem('hidji_token')
    localStorage.removeItem('hidji_user')
    return null
  }

  localStorage.removeItem('hidji_token')
  localStorage.removeItem('hidji_user')
  return null
}

function validateCredentials(username, password) {
  const normalizedUsername = typeof username === 'string' ? username.trim() : ''

  if (!normalizedUsername || normalizedUsername.length > 64) {
    throw new Error('Isi email atau username maksimal 64 karakter.')
  }

  if (typeof password !== 'string' || !password) {
    throw new Error('Password wajib diisi.')
  }

  if (new TextEncoder().encode(password).byteLength > 72) {
    throw new Error('Password tidak boleh lebih dari 72 byte.')
  }

  return normalizedUsername
}

function getLocalAccounts(key) {
  const storedAccounts = localStorage.getItem(key)
  if (!storedAccounts) return []

  const accounts = JSON.parse(storedAccounts)
  if (!Array.isArray(accounts)) {
    throw new Error('Data akun lokal tidak valid. Coba muat ulang aplikasi.')
  }

  return accounts
}

function usernamesMatch(account, username) {
  return typeof account?.username === 'string' &&
    account.username.toLowerCase() === username.toLowerCase()
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser)

  const logout = useCallback(() => {
    localStorage.removeItem('hidji_token')
    localStorage.removeItem('hidji_user')
    setUser(null)
  }, [])

  const login = useCallback(async (username, password) => {
    const normalizedUsername = validateCredentials(username, password)
    const pendingAccount = getLocalAccounts('hidji_pending_users')
      .find((account) => usernamesMatch(account, normalizedUsername) && account.status === 'pending')

    if (pendingAccount) {
      throw new Error('Akun masih menunggu persetujuan GM.')
    }

    if (demoModeAvailable) {
      const approvedAccount = getLocalAccounts('hidji_approved_users')
        .find((account) => usernamesMatch(account, normalizedUsername))

      if (approvedAccount && approvedAccount.password === password) {
        const approvedUser = {
          username: approvedAccount.username,
          role: 'barista',
          auth_mode: 'demo',
        }
        localStorage.removeItem('hidji_token')
        localStorage.setItem('hidji_user', JSON.stringify(approvedUser))
        setUser(approvedUser)
        return approvedUser
      }
    }

    let data
    try {
      data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { username: normalizedUsername, password },
      })
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) {
        throw new Error('Akun masih menunggu persetujuan GM.', { cause: error })
      }

      const demoRole = normalizedUsername.toLowerCase()
      if (
        demoModeAvailable &&
        error instanceof ApiNetworkError &&
        VALID_ROLES.has(demoRole)
      ) {
        const demoUser = {
          username: normalizedUsername,
          role: demoRole,
          auth_mode: 'demo',
        }
        localStorage.removeItem('hidji_token')
        localStorage.setItem('hidji_user', JSON.stringify(demoUser))
        setUser(demoUser)
        return demoUser
      }

      throw error
    }

    if (
      typeof data?.token !== 'string' ||
      !data.token ||
      !VALID_ROLES.has(data.role)
    ) {
      throw new Error('Respons login dari server tidak valid. Coba lagi nanti.')
    }

    const authenticatedUser = { username: normalizedUsername, role: data.role }
    localStorage.setItem('hidji_token', data.token)
    localStorage.setItem('hidji_user', JSON.stringify(authenticatedUser))
    setUser(authenticatedUser)

    return authenticatedUser
  }, [])

  const registerAccount = useCallback(async ({ full_name, username, password }) => {
    const fullName = typeof full_name === 'string' ? full_name.trim() : ''
    const normalizedUsername = typeof username === 'string'
      ? username.toLowerCase().replace(/\s/g, '')
      : ''

    if (!fullName) {
      throw new Error('Nama lengkap wajib diisi.')
    }

    if (!normalizedUsername || normalizedUsername.length > 64) {
      throw new Error('Isi email atau username maksimal 64 karakter.')
    }

    validateCredentials(normalizedUsername, password)
    if ([...password].length < 12) throw new Error('Password minimal 12 karakter.')

    const pendingAccounts = getLocalAccounts('hidji_pending_users')
    const approvedAccounts = getLocalAccounts('hidji_approved_users')
    if (
      [...pendingAccounts, ...approvedAccounts]
        .some((account) => usernamesMatch(account, normalizedUsername))
    ) {
      throw new Error('Email atau username sudah terdaftar.')
    }

    const accountDetails = {
      full_name: fullName,
      username: normalizedUsername,
      password,
    }

    try {
      await apiRequest('/auth/register', {
        method: 'POST',
        body: accountDetails,
      })
    } catch (error) {
      if (
        !demoModeAvailable ||
        !(error instanceof ApiNetworkError || (error instanceof ApiError && error.status === 404))
      ) {
        throw error
      }

      localStorage.setItem('hidji_pending_users', JSON.stringify([
        ...pendingAccounts,
        { ...accountDetails, status: 'pending', role: 'barista' },
      ]))
    }

    return { username: normalizedUsername }
  }, [])

  const loginDemo = useCallback((role) => {
    if (!demoModeAvailable || !['barista', 'gm'].includes(role)) {
      throw new Error('Mode demo tidak tersedia.')
    }

    const isGm = role === 'gm'
    const demoUser = {
      username: isGm ? 'gm-demo' : 'barista-demo',
      name: isGm ? 'General Manager Demo' : 'Barista Demo',
      role: isGm ? 'GM' : 'BARISTA',
      auth_mode: 'demo',
      isDemo: true,
    }
    localStorage.setItem('hidji_token', `demo-token-${role}`)
    localStorage.setItem('hidji_user', JSON.stringify(demoUser))
    setUser(demoUser)
    return demoUser
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => setUser(null)
    const handleOnline = () => {
      syncOfflineQueue().catch((error) => {
        console.error('Antrean offline gagal disinkronkan.', error)
      })
    }

    window.addEventListener('hidji:unauthorized', handleUnauthorized)
    window.addEventListener('online', handleOnline)

    return () => {
      window.removeEventListener('hidji:unauthorized', handleUnauthorized)
      window.removeEventListener('online', handleOnline)
    }
  }, [])

  const value = useMemo(
    () => ({ user, login, registerAccount, loginDemo, logout, demoModeAvailable }),
    [user, login, registerAccount, loginDemo, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

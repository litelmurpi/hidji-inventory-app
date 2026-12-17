import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ApiError, ApiNetworkError, apiRequest } from '../services/api.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

function normalizeUser(user, role, fallbackUsername) {
  if (user && typeof user === 'object') {
    return {
      ...user,
      name: user.full_name || user.name || user.username || fallbackUsername,
      role: (user.role || role || '').toLowerCase() || null,
    };
  }
  if (role) {
    const normalizedRole = role.toLowerCase();
    return {
      id: null,
      username: fallbackUsername || normalizedRole,
      name: fallbackUsername || (normalizedRole === 'gm' ? 'General Manager' : 'Barista'),
      role: normalizedRole,
    };
  }
  return null;
}

function validateCredentials(username, password) {
  const normalizedUsername = typeof username === 'string' ? username.trim() : '';
  if (!normalizedUsername || normalizedUsername.length > 64) {
    throw new Error('Username wajib diisi dan maksimal 64 karakter.');
  }
  if (typeof password !== 'string' || !password) {
    throw new Error('Password wajib diisi.');
  }
  if (new TextEncoder().encode(password).byteLength > 72) {
    throw new Error('Password tidak boleh lebih dari 72 byte.');
  }
  return normalizedUsername;
}

export function getHomePathByRole(role) {
  const normalized = role?.toLowerCase();
  if (normalized === 'gm') return '/gm';
  if (normalized === 'barista') return '/pos';
  return '/login';
}

export const useAuthStore = create(
  persist(
    (set, get) => ({
      token: null,
      credentialsLoginEmail: null,
      user: null, // { id, username, name, role: 'gm' | 'barista' }
      demoModeAvailable: USE_MOCK,

      setAuth: ({ token, user = null, role = null, username = null }) => {
        if (token) {
          localStorage.setItem('hidji_token', token);
        } else {
          localStorage.removeItem('hidji_token');
        }
        const normalizedUser = normalizeUser(user, role, username);
        if (normalizedUser) {
          localStorage.setItem('hidji_user', JSON.stringify(normalizedUser));
        } else {
          localStorage.removeItem('hidji_user');
        }
        set({
          token: token || null,
          credentialsLoginEmail: null,
          user: normalizedUser,
        });
      },

      login: async (username, password) => {
        const normalizedUsername = validateCredentials(username, password);
        let data;
        try {
          data = await apiRequest('/auth/login', {
            method: 'POST',
            body: { username: normalizedUsername, password },
          });
        } catch (error) {
          if (error instanceof ApiError && error.code === 'ACCOUNT_PENDING') {
            throw new Error('Akun masih menunggu persetujuan GM.', { cause: error });
          }
          if (error instanceof ApiNetworkError) {
            throw new Error('Server belum dapat dihubungi. Periksa koneksi Anda.', { cause: error });
          }
          throw error;
        }

        const payload = data?.data || data || {};
        const token = payload.token || payload.access_token || null;
        const rawUser = payload.user || { username: normalizedUsername, role: payload.role };
        const normalizedUser = normalizeUser(rawUser, rawUser?.role, normalizedUsername);

        get().setAuth({ token, user: normalizedUser });
        return normalizedUser;
      },

      registerAccount: async ({ full_name, username, password }) => {
        const normalizedUsername = validateCredentials(username, password);
        const normalizedName = typeof full_name === 'string' ? full_name.trim() : '';
        if (!normalizedName) {
          throw new Error('Nama lengkap wajib diisi.');
        }

        const data = await apiRequest('/auth/register', {
          method: 'POST',
          body: { full_name: normalizedName, username: normalizedUsername, password },
        });
        const payload = data?.data || data || {};
        const account = payload.user || payload;
        return account.username ? account : { username: normalizedUsername, full_name: normalizedName };
      },

      loginDemo: (role = 'barista') => {
        if (!USE_MOCK) {
          throw new Error('Mode demo hanya tersedia saat VITE_USE_MOCK=true.');
        }
        const normalizedRole = role.toLowerCase() === 'gm' ? 'gm' : 'barista';
        const demoUser = {
          id: `demo-${normalizedRole}`,
          username: normalizedRole === 'gm' ? 'gm.hidji' : 'barista.hidji',
          name: normalizedRole === 'gm' ? 'General Manager (Demo)' : 'Barista (Demo)',
          role: normalizedRole,
          isDemo: true,
          auth_mode: 'demo',
        };
        get().setAuth({ token: `demo-token-${normalizedRole}`, user: demoUser });
        return demoUser;
      },

      logout: (options) => {
        localStorage.removeItem('hidji_token');
        localStorage.removeItem('hidji_user');
        set({ token: null, user: null, credentialsLoginEmail: options?.loginEmail ?? null });
      },

      isAuthenticated: () => Boolean(get().token || get().user),
      isGM: () => get().user?.role?.toLowerCase() === 'gm',
      isBarista: () => get().user?.role?.toLowerCase() === 'barista',
      hasRole: (allowedRoles = []) => {
        const role = get().user?.role?.toLowerCase();
        return Boolean(role && allowedRoles.map((r) => r.toLowerCase()).includes(role));
      },
    }),
    {
      name: 'hidji-auth-storage',
      partialize: ({ user, token }) => ({ user, token }),
    }
  )
);

export function isDemoSession() {
  return USE_MOCK && useAuthStore.getState().token?.startsWith('demo-token-') === true;
}

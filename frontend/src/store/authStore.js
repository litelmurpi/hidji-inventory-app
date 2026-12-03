import { create } from 'zustand';
import { persist } from 'zustand/middleware';

function normalizeUser(user, role, fallbackUsername) {
  if (user && typeof user === 'object') {
    return {
      ...user,
      role: user.role || role || null,
    };
  }
  if (role) {
    return {
      id: null,
      username: fallbackUsername || role,
      name: fallbackUsername || (role === 'gm' ? 'General Manager' : 'Barista'),
      role,
    };
  }
  return null;
}

export function getHomePathByRole(role) {
  if (role === 'gm') return '/gm';
  if (role === 'barista') return '/barista';
  return '/login';
}

export const useAuthStore = create(
  persist(
    (set, get) => ({
      token: null,
      user: null, // { id, username, name, role: 'gm' | 'barista' }

      setAuth: ({ token, user = null, role = null, username = null }) =>
        set({
          token: token || null,
          user: normalizeUser(user, role, username),
        }),

      logout: () => set({ token: null, user: null }),

      isAuthenticated: () => Boolean(get().token),
      isGM: () => get().user?.role === 'gm',
      isBarista: () => get().user?.role === 'barista',
      hasRole: (allowedRoles = []) => {
        const role = get().user?.role;
        return Boolean(role && allowedRoles.includes(role));
      },
    }),
    {
      name: 'hidji-auth-storage',
    }
  )
);

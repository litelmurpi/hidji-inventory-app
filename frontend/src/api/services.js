import { apiClient } from './client';
import {
  MOCK_AUTH_SESSIONS,
  MOCK_INITIAL_ACCOUNTS,
  MOCK_MATERIALS,
  MOCK_RESTOCK_RECOMMENDATIONS,
  buildMockChatReply,
  buildMockDashboardSummary,
} from './mockData';
import {
  enqueueMutation,
  generateClientRequestId,
  syncPendingMutations,
} from '../offline/queueDb';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const MOCK_ACCOUNTS_STORAGE_KEY = 'hidji-mock-accounts-v1';
const USERNAME_PATTERN = /^[a-z0-9._-]{3,64}$/i;

function delay(ms = 250) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getUtf8ByteLength(value = '') {
  return new TextEncoder().encode(String(value)).length;
}

function loadMockAccounts() {
  try {
    const raw = localStorage.getItem(MOCK_ACCOUNTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Abaikan jika storage corrupt/tidak tersedia
  }
  const seeded = MOCK_INITIAL_ACCOUNTS.map((acc) => ({ ...acc }));
  saveMockAccounts(seeded);
  return seeded;
}

function saveMockAccounts(accounts) {
  try {
    localStorage.setItem(MOCK_ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Abaikan jika localStorage penuh/diblokir
  }
}

export function isMockMode() {
  return USE_MOCK;
}

export async function loginRequest({ username, password }) {
  const trimmedUsername = String(username || '').trim();

  if (!trimmedUsername || !password) {
    throw {
      httpStatus: 400,
      code: 'BAD_REQUEST',
      message: 'Username dan password wajib diisi.',
      details: [],
    };
  }

  if (USE_MOCK) {
    await delay(200);
    const normalized = trimmedUsername.toLowerCase();
    const accounts = loadMockAccounts();
    const matched = accounts.find(
      (acc) => acc.username.toLowerCase() === normalized
    );

    if (matched) {
      if (matched.status === 'pending') {
        throw {
          httpStatus: 403,
          code: 'ACCOUNT_PENDING',
          message: 'Akun menunggu persetujuan GM.',
          details: [],
        };
      }
      if (matched.status === 'rejected') {
        throw {
          httpStatus: 403,
          code: 'ACCOUNT_REJECTED',
          message: 'Pendaftaran akun ditolak.',
          details: [],
        };
      }

      const baseSession =
        matched.role === 'gm'
          ? MOCK_AUTH_SESSIONS.gm
          : MOCK_AUTH_SESSIONS.barista;

      return {
        token: baseSession.token,
        role: matched.role,
        user: {
          id: matched.id,
          username: matched.username,
          name: matched.name || matched.username,
          role: matched.role,
        },
      };
    }

    const isGmUser = normalized === 'masyasa' || normalized.startsWith('gm');
    const session = isGmUser
      ? MOCK_AUTH_SESSIONS.gm
      : MOCK_AUTH_SESSIONS.barista;

    return {
      token: session.token,
      role: session.user.role,
      user: {
        ...session.user,
        username: trimmedUsername,
      },
    };
  }

  const { data } = await apiClient.post('/auth/login', {
    username: trimmedUsername,
    password,
  });

  // Backend /auth/login mengembalikan { token, role }
  return {
    token: data.token,
    role: data.role,
    user: data.user || {
      id: null,
      username: trimmedUsername,
      name: trimmedUsername,
      role: data.role,
    },
  };
}

export async function registerBaristaRequest({ username, password }) {
  const trimmedUsername = String(username || '').trim();
  const rawPassword = String(password || '');

  if (!trimmedUsername || !rawPassword) {
    throw {
      httpStatus: 400,
      code: 'BAD_REQUEST',
      message: 'Username dan kata sandi wajib diisi.',
      details: [],
    };
  }

  if (
    !USERNAME_PATTERN.test(trimmedUsername) ||
    rawPassword.length < 12 ||
    getUtf8ByteLength(rawPassword) > 72
  ) {
    throw {
      httpStatus: 422,
      code: 'VALIDATION_ERROR',
      message:
        'Username harus 3-64 karakter (huruf, angka, ., _, -) dan kata sandi 12-72 karakter.',
      details: [],
    };
  }

  if (USE_MOCK) {
    await delay(220);
    const accounts = loadMockAccounts();
    const exists = accounts.some(
      (acc) => acc.username.toLowerCase() === trimmedUsername.toLowerCase()
    );
    if (exists) {
      throw {
        httpStatus: 409,
        code: 'CONFLICT',
        message: 'Username sudah digunakan.',
        details: [],
      };
    }

    const created = {
      id: generateClientRequestId(),
      username: trimmedUsername,
      name: trimmedUsername,
      role: 'barista',
      status: 'pending',
      reviewedAt: null,
    };

    saveMockAccounts([...accounts, created]);
    return created;
  }

  // Backend /auth/register hanya menerima tepat field { username, password }
  const { data } = await apiClient.post('/auth/register', {
    username: trimmedUsername,
    password: rawPassword,
  });
  return data?.data || data;
}

export async function getUsers() {
  if (USE_MOCK) {
    await delay(180);
    const accounts = loadMockAccounts();
    const statusOrder = { pending: 0, approved: 1, rejected: 2 };
    return [...accounts].sort((a, b) => {
      const orderDiff = (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9);
      return orderDiff !== 0
        ? orderDiff
        : a.username.localeCompare(b.username);
    });
  }

  const { data } = await apiClient.get('/users');
  return Array.isArray(data) ? data : data?.data || [];
}

export async function updateUserApproval(userId, status) {
  if (!['approved', 'rejected'].includes(status)) {
    throw {
      httpStatus: 422,
      code: 'VALIDATION_ERROR',
      message: 'Pilih setujui atau tolak.',
      details: [],
    };
  }

  if (USE_MOCK) {
    await delay(200);
    const accounts = loadMockAccounts();
    const target = accounts.find((acc) => acc.id === userId);
    if (!target) {
      throw {
        httpStatus: 404,
        code: 'NOT_FOUND',
        message: 'Akun tidak ditemukan.',
        details: [],
      };
    }
    if (target.role !== 'barista') {
      throw {
        httpStatus: 409,
        code: 'CONFLICT',
        message: 'Pengajuan ini sudah diputuskan atau tidak dapat diubah.',
        details: [],
      };
    }
    if (target.status !== 'pending' && target.status !== status) {
      throw {
        httpStatus: 409,
        code: 'CONFLICT',
        message: 'Pengajuan ini sudah diputuskan atau tidak dapat diubah.',
        details: [],
      };
    }

    const updated = {
      ...target,
      status,
      reviewedAt: target.reviewedAt || new Date().toISOString(),
    };
    saveMockAccounts(
      accounts.map((acc) => (acc.id === userId ? updated : acc))
    );
    return updated;
  }

  const { data } = await apiClient.patch(`/users/${userId}/approval`, { status });
  return data?.data || data;
}

export async function getMaterials(params = {}) {
  if (USE_MOCK) {
    await delay(180);
    const search = String(params.search || '').trim().toLowerCase();
    const statusFilter = String(params.status || '').trim().toLowerCase();

    return MOCK_MATERIALS.filter((item) => {
      const matchesStatus = !statusFilter || statusFilter === 'all' || item.status === statusFilter;
      const matchesSearch =
        !search ||
        item.name.toLowerCase().includes(search) ||
        item.id.toLowerCase().includes(search) ||
        item.category.toLowerCase().includes(search);
      return matchesStatus && matchesSearch;
    });
  }

  const { data } = await apiClient.get('/materials', { params });
  return Array.isArray(data) ? data : data?.items || data?.materials || [];
}

export async function getMenus() {
  if (USE_MOCK) {
    await delay(150);
    return [];
  }
  const { data } = await apiClient.get('/menus');
  return Array.isArray(data) ? data : data?.menus || data?.items || [];
}

export async function getDashboardSummary(params = {}) {
  if (USE_MOCK) {
    await delay(220);
    return buildMockDashboardSummary(params);
  }

  const { data } = await apiClient.get('/dashboard/summary', { params });
  return data;
}

export async function getRestockRecommendations(params = {}) {
  if (USE_MOCK) {
    await delay(280);
    if (params.simulateEmpty) {
      return {
        status: 'success',
        summary: 'Semua bahan baku berada pada level aman di atas batas minimum.',
        items: [],
        drafts: [],
        fallback_used: false,
        fallback_reason: null,
        model_version: 'gemini-2.5-flash',
      };
    }
    if (params.simulateFallback) {
      return {
        ...MOCK_RESTOCK_RECOMMENDATIONS,
        fallback_used: true,
        fallback_reason: 'llm_quota_exceeded',
        model_version: 'local-template-v1.0',
      };
    }
    return MOCK_RESTOCK_RECOMMENDATIONS;
  }

  const { data } = await apiClient.get('/restock/recommendations', { params });
  return data;
}

export async function postAssistantChat({ text }) {
  const trimmedText = String(text || '').trim();
  if (!trimmedText) {
    throw {
      httpStatus: 422,
      code: 'VALIDATION_ERROR',
      message: 'Pertanyaan tidak boleh kosong.',
      details: [],
    };
  }

  if (USE_MOCK) {
    await delay(260);
    return buildMockChatReply(trimmedText);
  }

  const { data } = await apiClient.post('/assistant/chat', { text: trimmedText });
  return data;
}

export async function getStockMutations(params = {}) {
  if (USE_MOCK) {
    await delay(180);
    return [];
  }
  const { data } = await apiClient.get('/stock/mutations', { params });
  return Array.isArray(data) ? data : data?.mutations || data?.items || [];
}

async function sendIdempotentMutation(endpoint, payload) {
  const enrichedPayload = {
    ...payload,
    client_request_id: payload?.client_request_id || generateClientRequestId(),
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const queuedEntry = await enqueueMutation({
      endpoint,
      method: 'POST',
      payload: enrichedPayload,
    });
    return {
      status: 'queued',
      queued: true,
      client_request_id: queuedEntry.client_request_id,
    };
  }

  if (USE_MOCK) {
    await delay(200);
    return {
      status: 'success',
      queued: false,
      client_request_id: enrichedPayload.client_request_id,
      payload: enrichedPayload,
    };
  }

  try {
    const { data } = await apiClient.post(endpoint, enrichedPayload);
    return { ...data, queued: false };
  } catch (error) {
    if (error?.isOffline) {
      const queuedEntry = await enqueueMutation({
        endpoint,
        method: 'POST',
        payload: enrichedPayload,
      });
      return {
        status: 'queued',
        queued: true,
        client_request_id: queuedEntry.client_request_id,
      };
    }
    throw error;
  }
}

export async function postSales(payload) {
  return sendIdempotentMutation('/sales', payload);
}

export async function postStockClosing(payload) {
  return sendIdempotentMutation('/stock/closing', payload);
}

export async function syncOfflineQueue() {
  return syncPendingMutations(apiClient, { useMock: USE_MOCK });
}

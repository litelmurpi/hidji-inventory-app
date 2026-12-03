import { apiClient } from './client';
import {
  MOCK_AUTH_SESSIONS,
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

function delay(ms = 250) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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
